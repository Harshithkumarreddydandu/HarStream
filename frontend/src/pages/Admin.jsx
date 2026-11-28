import { useState, useEffect } from "react";
import { useAuth } from "../hooks/useAuth";
import { Link, Navigate } from "react-router-dom";
import { uploadCustomMovie, getTranscodeQueue, retryTranscode, deleteCustomMovie, queueVideoAiIndex } from "../services/videoService";
import { FaCloudUploadAlt, FaFilm, FaTrash, FaCheckCircle, FaSpinner, FaTimesCircle } from "react-icons/fa";
import { toast } from "react-hot-toast";

function formatDuration(milliseconds) {
  if (milliseconds < 1000) return `${milliseconds} ms`;
  const seconds = Math.round(milliseconds / 1000);
  return seconds < 60 ? `${seconds} sec` : `${Math.floor(seconds / 60)} min ${seconds % 60} sec`;
}

function VideoAiControls({ movie, settings, busy, onIndex }) {
  const ai = movie.videoAi;
  if (!settings?.enabled || !ai) return null;
  if (ai.status === "queued") return <small className="d-block mt-2">Transcript queued</small>;
  if (ai.status === "indexing") {
    return <small className="d-block mt-2">{ai.stage === "speech" ? "Transcribing audio…" : "Indexing transcript…"}</small>;
  }

  return (
    <details className="mt-2">
      <summary className="small">{ai.status === "ready" ? "Video AI ready" : "Set up Video AI"}</summary>
      {ai.status === "ready" && (
        <div className="small mt-1">
          <div>{ai.passages} transcript passages</div>
          <Link to={`/watch/${encodeURIComponent(movie.id)}`} className="link-info">Open player</Link>
        </div>
      )}
      {ai.error && <small className="text-warning d-block mt-1">{ai.error}</small>}
      {((settings.transcription && ai.status === "idle") || ["stale", "failed"].includes(ai.status)) && (
        <button type="button" className="btn btn-outline-info btn-sm my-1" disabled={busy} onClick={() => onIndex()}>
          {ai.status === "idle" ? "Transcribe audio" : "Reindex transcript"}
        </button>
      )}
      <label className="small d-block mt-1">
        Upload captions (.vtt)
        <input type="file" accept=".vtt,text/vtt" className="form-control form-control-sm" disabled={busy} onChange={(event) => {
          const file = event.currentTarget.files[0];
          event.currentTarget.value = "";
          if (file) onIndex(file);
        }} />
      </label>
    </details>
  );
}

function Admin() {
  const { isAdmin, loading: authLoading } = useAuth();
  
  // Library State
  const [queue, setQueue] = useState(null);
  const [queueError, setQueueError] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [pendingAction, setPendingAction] = useState(null);

  // Form State
  const [title, setTitle] = useState("");
  const [overview, setOverview] = useState("");
  const [releaseYear, setReleaseYear] = useState(new Date().getFullYear().toString());
  const [genres, setGenres] = useState("");
  const [cast, setCast] = useState("");
  const [videoFile, setVideoFile] = useState(null);
  const [posterFile, setPosterFile] = useState(null);

  const [uploadProgress, setUploadProgress] = useState(null);

  useEffect(() => {
    if (!isAdmin) return;
    const controller = new AbortController();
    let timer;

    async function poll() {
      let delay = 10_000;
      try {
        const data = await getTranscodeQueue(controller.signal);
        if (controller.signal.aborted) return;
        setQueue(data);
        setQueueError(false);
        if (data.counts.queued || data.counts.transcoding || data.movies.some(({ videoAi }) =>
          ["queued", "indexing"].includes(videoAi?.status))) delay = 2000;
      } catch {
        if (!controller.signal.aborted) setQueueError(true);
      } finally {
        if (!controller.signal.aborted) timer = setTimeout(poll, delay);
      }
    }

    void poll();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [isAdmin, refresh]);

  const handleFileChange = (e, type) => {
    const file = e.target.files[0];
    if (type === "video") setVideoFile(file);
    if (type === "poster") setPosterFile(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title || !overview || !videoFile) {
      toast.error("Title, overview, and video file are required!");
      return;
    }

    const formData = new FormData();
    formData.append("title", title);
    formData.append("overview", overview);
    formData.append("releaseYear", releaseYear);
    formData.append("genres", genres);
    formData.append("cast", cast);
    formData.append("video", videoFile);
    if (posterFile) {
      formData.append("poster", posterFile);
    }

    try {
      setUploadProgress(0);
      await uploadCustomMovie(formData, setUploadProgress);
      toast.success("Upload saved and queued for encoding.");
      setRefresh((version) => version + 1);

      e.target.reset();
      setTitle("");
      setOverview("");
      setReleaseYear(new Date().getFullYear().toString());
      setGenres("");
      setCast("");
      setVideoFile(null);
      setPosterFile(null);
    } catch (err) {
      toast.error(err.response?.data?.error || "Upload failed");
    } finally {
      setUploadProgress(null);
    }
  };

  const handleAction = async (movie, action) => {
    if (action === "delete" && !window.confirm(`Delete "${movie.title}" and its media?`)) return;
    setPendingAction(movie.id);
    try {
      if (action === "retry") {
        await retryTranscode(movie.id);
        toast.success("Encoding retry queued.");
      } else {
        await deleteCustomMovie(movie.id);
        toast.success("Movie deleted.");
      }
    } catch (err) {
      toast.error(err.response?.data?.error || (action === "retry" ? "Could not retry encoding." : "Could not delete the movie."));
    } finally {
      setPendingAction(null);
      setRefresh((version) => version + 1);
    }
  };

  const handleIndex = async (id, file) => {
    if (file?.size > 450_000) {
      toast.error("Choose a WebVTT file under 450 KB.");
      return;
    }
    setPendingAction(id);
    try {
      await queueVideoAiIndex(id, await file?.text());
      toast.success("Transcript queued.");
    } catch (error) {
      toast.error(error.response?.data?.error || "Could not queue the transcript.");
    } finally {
      setPendingAction(null);
      setRefresh((version) => version + 1);
    }
  };

  if (authLoading) return <div style={{ color: "white", textAlign: "center", padding: "50px" }}>Authenticating...</div>;
  if (!isAdmin) return <Navigate to="/login" replace />;

  return (
    <div
      style={{
        minHeight: "100vh",
        backgroundColor: "#08111F",
        color: "white",
        padding: "120px clamp(12px, 4vw, 64px) 40px",
        fontFamily: "'Outfit', sans-serif"
      }}
      data-bs-theme="dark"
    >
      <div className="container-fluid">
        <h1 className="mb-5" style={{ fontWeight: 800, letterSpacing: "1px" }}>
          📺 HarStream Admin Dashboard
        </h1>

        <div className="row g-5">
          {/* Uploader Column */}
          <div className="col-lg-5">
            <div
              style={{
                background: "rgba(15, 23, 42, 0.45)",
                border: "1px solid rgba(255, 255, 255, 0.08)",
                borderRadius: "20px",
                padding: "30px",
                backdropFilter: "blur(20px)"
              }}
            >
              <h3 className="mb-4" style={{ fontWeight: 600 }}>
                Upload Custom Stream
              </h3>

              <form onSubmit={handleSubmit}>
                <div className="mb-3">
                  <label className="form-label text-muted" htmlFor="movie-title">Movie Title</label>
                  <input
                    id="movie-title"
                    type="text"
                    className="form-control bg-dark text-white border-secondary"
                    placeholder="Enter movie title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                  />
                </div>

                <div className="mb-3">
                  <label className="form-label text-muted" htmlFor="movie-overview">Synopsis / Overview</label>
                  <textarea
                    id="movie-overview"
                    className="form-control bg-dark text-white border-secondary"
                    rows="3"
                    placeholder="Provide overview of the storyline"
                    value={overview}
                    onChange={(e) => setOverview(e.target.value)}
                    required
                  ></textarea>
                </div>

                <div className="row mb-3">
                  <div className="col">
                    <label className="form-label text-muted" htmlFor="release-year">Release Year</label>
                    <input
                      id="release-year"
                      type="text"
                      className="form-control bg-dark text-white border-secondary"
                      placeholder="e.g. 2026"
                      value={releaseYear}
                      onChange={(e) => setReleaseYear(e.target.value)}
                    />
                  </div>
                  <div className="col">
                    <label className="form-label text-muted" htmlFor="movie-genres">Genres (comma sep.)</label>
                    <input
                      id="movie-genres"
                      type="text"
                      className="form-control bg-dark text-white border-secondary"
                      placeholder="Action, Sci-Fi"
                      value={genres}
                      onChange={(e) => setGenres(e.target.value)}
                    />
                  </div>
                </div>

                <div className="mb-3">
                  <label className="form-label text-muted" htmlFor="movie-cast">Cast Crew (comma sep.)</label>
                  <input
                    id="movie-cast"
                    type="text"
                    className="form-control bg-dark text-white border-secondary"
                    placeholder="Leonardo DiCaprio, Cillian Murphy"
                    value={cast}
                    onChange={(e) => setCast(e.target.value)}
                  />
                </div>

                <div className="mb-3">
                  <label className="form-label text-muted" htmlFor="poster-input">Cover artwork</label>
                  <input
                    id="poster-input"
                    type="file"
                    accept="image/*"
                    className="form-control bg-dark text-white border-secondary"
                    onChange={(e) => handleFileChange(e, "poster")}
                  />
                </div>

                <div className="mb-4">
                  <label className="form-label text-muted" htmlFor="video-input">Video file (up to 200 MB)</label>
                  <input
                    id="video-input"
                    type="file"
                    accept=".mp4,.m4v,.mov,.webm,.mkv,.avi,.mpeg,.mpg,.ogv,.3gp,.ts"
                    className="form-control bg-dark text-white border-secondary"
                    onChange={(e) => handleFileChange(e, "video")}
                    required
                  />
                </div>

                {/* Upload progress is separate from encoding progress in the queue. */}
                {uploadProgress !== null ? (
                  <div className="mb-3">
                    <div className="text-muted d-flex justify-content-between mb-1">
                      <span>{uploadProgress === 100 ? "Saving upload" : "Uploading video"}</span>
                      <span>{uploadProgress}%</span>
                    </div>
                    <div className="progress" style={{ height: "8px", background: "rgba(255,255,255,0.1)" }}>
                      <div
                        className="progress-bar bg-danger"
                        role="progressbar"
                        aria-label="Video upload"
                        aria-valuenow={uploadProgress}
                        style={{ width: `${uploadProgress}%` }}
                      ></div>
                    </div>
                  </div>
                ) : (
                  <button type="submit" className="btn btn-danger w-100 py-3 d-flex align-items-center justify-content-center gap-2" style={{ fontWeight: 600, borderRadius: "10px" }}>
                    <FaCloudUploadAlt size={20} />
                    Upload and queue
                  </button>
                )}
              </form>
            </div>
          </div>

          {/* Library Catalog Column */}
          <div className="col-lg-7">
            <div
              style={{
                background: "rgba(15, 23, 42, 0.45)",
                border: "1px solid rgba(255, 255, 255, 0.08)",
                borderRadius: "20px",
                padding: "30px",
                backdropFilter: "blur(20px)",
                minHeight: "400px"
              }}
            >
              <h3 className="mb-4" style={{ fontWeight: 600 }}>
                Transcode queue
              </h3>

              {queueError && <p role="alert" className="text-warning">Could not refresh the queue. HarStream will try again.</p>}
              {queue && (
                <dl className="d-flex flex-wrap gap-3 mb-4">
                  <div><dt>Queued</dt><dd>{queue.counts.queued}</dd></div>
                  <div><dt>Encoding</dt><dd>{queue.counts.transcoding} / {queue.concurrency}</dd></div>
                  <div><dt>Ready</dt><dd>{queue.counts.ready}</dd></div>
                  <div><dt>Failed</dt><dd>{queue.counts.failed}</dd></div>
                </dl>
              )}

              {!queue ? (
                !queueError && <p role="status">Loading queue…</p>
              ) : queue.movies.length === 0 ? (
                <div className="text-center py-5 text-muted">
                  <FaFilm size={50} className="mb-3 opacity-25" />
                  <p>Upload a video to start the queue.</p>
                </div>
              ) : (
                <div className="table-responsive">
                  <table className="table table-dark table-hover align-middle">
                    <thead>
                      <tr>
                        <th>Poster</th>
                        <th>Title</th>
                        <th>Year</th>
                        <th>Transcode Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[...queue.movies].reverse().map((m) => (
                        <tr key={m.id}>
                          <td>
                            <img
                              src={m.poster_path}
                              alt=""
                              style={{ width: "45px", height: "65px", objectFit: "cover", borderRadius: "6px" }}
                            />
                          </td>
                          <td>
                            <h6 className="mb-0">{m.title}</h6>
                            <small className="text-muted d-block" style={{ maxWidth: "200px", textOverflow: "ellipsis", overflow: "hidden", whiteSpace: "nowrap" }}>
                              {m.overview}
                            </small>
                          </td>
                          <td>{m.releaseYear}</td>
                          <td>
                            {m.status === "queued" && (
                              <span className="badge bg-secondary">{m.retryAt ? "Retry scheduled" : "Queued"}</span>
                            )}
                            {m.status === "ready" && (
                              <span className="badge bg-success d-inline-flex align-items-center gap-1">
                                <FaCheckCircle /> Ready
                              </span>
                            )}
                            {m.status === "transcoding" && (
                              <span className="badge bg-warning text-dark d-inline-flex align-items-center gap-1">
                                <FaSpinner className="spin" /> Encoding ({m.progress}%)
                              </span>
                            )}
                            {m.status === "failed" && (
                              <span className="badge bg-danger d-inline-flex align-items-center gap-1">
                                <FaTimesCircle /> Failed
                              </span>
                            )}
                            {m.attempt > 0 && <small className="d-block mt-1">Attempt {m.attempt} of {queue.maxAttempts}</small>}
                            {m.retryAt && <small className="d-block">Retry at {new Date(m.retryAt).toLocaleTimeString()}</small>}
                            {m.error && <small className="text-warning d-block">{m.error}</small>}
                            {m.status === "ready" && m.processingMs !== null && (
                              <small className="d-block">{formatDuration(m.queueWaitMs)} wait · {formatDuration(m.processingMs)} encode</small>
                            )}
                          </td>
                          <td>
                            {m.canRetry && (
                              <button type="button" className="btn btn-outline-warning btn-sm mb-1" disabled={pendingAction !== null} onClick={() => handleAction(m, "retry")}>
                                Retry
                              </button>
                            )}
                            <button
                              type="button"
                              className="btn btn-outline-danger btn-sm border-0"
                              aria-label={`Delete ${m.title}`}
                              disabled={pendingAction !== null}
                              onClick={() => handleAction(m, "delete")}
                            >
                              <FaTrash />
                            </button>
                            <VideoAiControls movie={m} settings={queue.videoAi} busy={pendingAction !== null}
                              onIndex={(file) => handleIndex(m.id, file)} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <style>{`
        .spin {
          animation: spin 1s linear infinite;
        }
        @keyframes spin {
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}

export default Admin;
