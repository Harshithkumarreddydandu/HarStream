import { useState } from "react";
import { uploadCustomMovie } from "../services/videoService";

function Upload() {
  const [title, setTitle] = useState("");
  const [overview, setOverview] = useState("");
  const [video, setVideo] = useState(null);
  const [poster, setPoster] = useState(null);

  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState("");

  const handleUpload = async (e) => {
    e.preventDefault();

    if (!title || !overview || !video) {
      alert("Please fill all fields");
      return;
    }

    try {
      setUploading(true);
      setProgress(0);
      setMessage("");

      const formData = new FormData();

      formData.append("title", title);
      formData.append("overview", overview);
      formData.append("video", video);

      if (poster) {
        formData.append("poster", poster);
      }

      const result = await uploadCustomMovie(formData, setProgress);
      setMessage(result.message);
    } catch (err) {
      setMessage(err.response?.data?.error || "Upload failed.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div
      style={{
        maxWidth: "700px",
        margin: "50px auto",
        color: "white",
      }}
    >
      <h1>Upload Movie</h1>

      <form onSubmit={handleUpload}>
        <input
          placeholder="Movie Title"
          value={title}
          onChange={(e) =>
            setTitle(e.target.value)
          }
        />

        <br />
        <br />

        <textarea
          placeholder="Overview"
          value={overview}
          onChange={(e) =>
            setOverview(e.target.value)
          }
        />

        <br />
        <br />

        <label>Poster</label>
        <br />
        <input
          type="file"
          accept="image/*"
          onChange={(e) =>
            setPoster(e.target.files[0])
          }
        />

        <br />
        <br />

        <label>Video</label>
        <br />
        <input
          type="file"
          accept="video/*"
          onChange={(e) =>
            setVideo(e.target.files[0])
          }
        />

        <br />
        <br />

        <button
          disabled={uploading}
          type="submit"
        >
          Upload Movie
        </button>
      </form>

      {uploading && (
        <div
          style={{
            marginTop: "30px",
          }}
        >
          <h3>Uploading: {progress}%</h3>

          <div
            style={{
              width: "100%",
              height: "25px",
              background: "#333",
              borderRadius: "10px",
            }}
          >
            <div
              style={{
                width: `${progress}%`,
                height: "100%",
                background: "#E50914",
                borderRadius: "10px",
                transition: "0.3s",
              }}
            />
          </div>
        </div>
      )}

      {message && (
        <h3
          style={{
            color: "lightgreen",
            marginTop: "30px",
          }}
        >
          {message}
        </h3>
      )}
    </div>
  );
}

export default Upload;
