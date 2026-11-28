import { useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import Hls from "hls.js";
import {
  FaPlay,
  FaPause,
  FaVolumeUp,
  FaVolumeMute,
  FaVolumeDown,
  FaExpand,
  FaCompress,
  FaArrowLeft,
  FaCog,
  FaForward,
  FaBackward,
  FaClosedCaptioning,
  FaTachometerAlt
} from "react-icons/fa";
import { updateWatchHistory, getWatchHistory } from "../../services/videoService";
import "../../styles/videoPlayer.css";

function VideoPlayer({
  videoUrl, title, movieId, posterPath, resumeSeconds, onClose,
  embedded = false, autoPlay = false, onSaveProgress, onStreamQuality,
  mediaRef, playbackLocked = false, headerAction, preferences,
}) {
  const videoRef = useRef(null);
  useImperativeHandle(mediaRef, () => videoRef.current, []);
  const containerRef = useRef(null);
  const hlsRef = useRef(null);
  const controlsTimeoutRef = useRef(null);
  const savedSpeed = Number.parseFloat(preferences?.playbackSpeed);
  const speedOnOpen = Number.isFinite(savedSpeed) && savedSpeed >= 0.5 && savedSpeed <= 2 ? savedSpeed : 1;
  const videoQuality = preferences?.defaultQuality;
  const saveData = Boolean(preferences?.dataSaver || videoQuality === "Data Saver");
  const captionsOn = Boolean(preferences?.subtitlesEnabled);

  // UI State
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.8);
  const [isMuted, setIsMuted] = useState(autoPlay || playbackLocked);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [playbackError, setPlaybackError] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const [showSpeedMenu, setShowSpeedMenu] = useState(false);
  const [showSubtitleMenu, setShowSubtitleMenu] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(speedOnOpen);
  const [selectedSubtitle, setSelectedSubtitle] = useState(-1); // -1 for off
  const [_isPiPEnabled, setIsPiPEnabled] = useState(false);
  const [_subtitlesEnabled, setSubtitlesEnabled] = useState(false);
  const [subtitleTracks, setSubtitleTracks] = useState([]);

  // Quality Level States
  const [qualities, setQualities] = useState([]);
  const [activeQualityIndex, setActiveQualityIndex] = useState(-1); // -1 is Auto

  // Hover Seek Timeline State
  const [tooltipTime, setTooltipTime] = useState("");
  const [tooltipLeft, setTooltipLeft] = useState(0);
  const [showTooltip, setShowTooltip] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.defaultPlaybackRate = speedOnOpen;
    video.playbackRate = speedOnOpen;
  }, [speedOnOpen, videoUrl]);

  // 1. Initial Load of Playback Progress
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !videoUrl) return;
    const controller = new AbortController();
    let position = resumeSeconds;

    const seekToSavedPosition = () => {
      if (!Number.isFinite(position) || !video.paused || video.currentTime > 0) return;
      if (position > 0 && position < video.duration) video.currentTime = position;
    };
    const onMetadata = () => {
      seekToSavedPosition();
      if (autoPlay) video.play().catch(() => {});
    };
    video.addEventListener("loadedmetadata", onMetadata);

    async function resumePlayback() {
      try {
        const history = await getWatchHistory(controller.signal);
        if (controller.signal.aborted) return;
        const record = history.find((entry) => String(entry.movieId) === String(movieId));
        if (!record || record.watchedSeconds <= 5 || record.watchedSeconds / record.totalDuration >= 0.95) return;
        position = Number(record.watchedSeconds);
        seekToSavedPosition();
      } catch (err) {
        if (!controller.signal.aborted) console.warn("Failed to load playback resume progress:", err);
      }
    }
    if (!Number.isFinite(position) && !onSaveProgress) resumePlayback();
    return () => {
      controller.abort();
      video.removeEventListener("loadedmetadata", onMetadata);
    };
  }, [autoPlay, movieId, onSaveProgress, videoUrl, resumeSeconds]);

  const saveProgress = useCallback(() => {
    const video = videoRef.current;
    if (!video || !Number.isFinite(video.duration) || video.duration <= 0) return;
    const watchedSeconds = video.ended ? video.duration : video.currentTime;
    if (onSaveProgress) {
      onSaveProgress(watchedSeconds);
      return;
    }
    updateWatchHistory(movieId, title, posterPath, watchedSeconds, video.duration)
      .catch((error) => console.error("Error reporting watch history:", error));
  }, [movieId, onSaveProgress, posterPath, title]);

  // 2. Playback progress reporting interval
  useEffect(() => {
    if (!isPlaying || !videoRef.current) return;

    const reportInterval = setInterval(saveProgress, 5000);

    return () => clearInterval(reportInterval);
  }, [isPlaying, saveProgress]);

  // 3. Initialize HLS Playback or Native Player
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !videoUrl) return;

    // Reset video states
    setIsPlaying(false);
    setIsBuffering(true);
    setPlaybackError(false);

    const reportQuality = () => {
      if (video.videoHeight) onStreamQuality?.(video.videoHeight);
    };
    const showPlaybackError = () => {
      setIsBuffering(false);
      setPlaybackError(true);
    };
    video.addEventListener("resize", reportQuality);
    let recoveryAttempts = 0;

    if (Hls.isSupported()) {
      const hls = new Hls({
        maxBufferLength: embedded ? 4 : saveData ? 12 : 30,
        ...(embedded ? { maxMaxBufferLength: 6 } : saveData ? { maxMaxBufferLength: 18 } : {}),
        enableWorker: true
      });
      hlsRef.current = hls;

      hls.loadSource(videoUrl);
      hls.attachMedia(video);

      hls.on(Hls.Events.MANIFEST_PARSED, (_event, _data) => {
        // Quality levels available
        const levels = hls.levels.map((lvl, index) => ({
          index,
          height: lvl.height,
          bitrate: lvl.bitrate
        }));
        setQualities(levels);
        const saverLevel = saveData ? Math.max(0, levels.findLastIndex(({ height }) => height <= 480)) : Infinity;
        if (saveData) hls.autoLevelCapping = saverLevel;
        const defaultLevel = levels.findIndex(({ height }) => `${height}p` === videoQuality);
        if (defaultLevel >= 0) {
          const selected = Math.min(defaultLevel, saverLevel);
          hls.currentLevel = selected;
          setActiveQualityIndex(selected);
        }
        const tracks = hls.subtitleTracks || [];
        setSubtitleTracks(tracks);
        if (captionsOn && tracks.length) {
          hls.subtitleTrack = 0;
          setSelectedSubtitle(0);
        }
        setIsBuffering(false);
      });

      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (!data.fatal) return;
        if (recoveryAttempts++ === 0) {
          if (data.type === Hls.ErrorTypes.NETWORK_ERROR) return hls.startLoad();
          if (data.type === Hls.ErrorTypes.MEDIA_ERROR) return hls.recoverMediaError();
        }
        hls.stopLoad();
        showPlaybackError();
      });
    } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
      // Safari support HLS natively
      video.addEventListener("error", showPlaybackError);
      video.src = videoUrl;
    } else {
      showPlaybackError();
    }

    return () => {
      hlsRef.current?.destroy();
      hlsRef.current = null;
      video.removeEventListener("resize", reportQuality);
      video.removeEventListener("error", showPlaybackError);
    };
  }, [captionsOn, embedded, onStreamQuality, saveData, videoQuality, videoUrl]);

  // 4. Activity detection logic to hide controls
  const handleMouseMove = () => {
    setControlsVisible(true);
    if (controlsTimeoutRef.current) {
      clearTimeout(controlsTimeoutRef.current);
    }
    controlsTimeoutRef.current = setTimeout(() => {
      if (isPlaying) {
        setControlsVisible(false);
        setShowSettings(false);
      }
    }, 3000);
  };

  useEffect(() => {
    return () => {
      if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    };
  }, []);

  // 5. Controls Toggles & Volume Handlers
  const togglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video || playbackLocked) return;

    if (isPlaying) {
      video.pause();
      setIsPlaying(false);
    } else {
      video.play().then(() => {
        setIsPlaying(true);
      }).catch(err => console.error("Playback interrupted:", err));
    }
  }, [isPlaying, playbackLocked]);
  useEffect(() => {
    if (!isPlaying) {
      const t = setTimeout(() => setControlsVisible(true), 0);
      return () => clearTimeout(t);
    }
  }, [isPlaying]);

  const handleVolumeChange = (e) => {
    const val = parseFloat(e.target.value);
    setVolume(val);
    setIsMuted(val === 0);
    if (videoRef.current) {
      videoRef.current.volume = val;
      videoRef.current.muted = val === 0;
    }
  };

  const toggleMute = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    const nextMute = !isMuted;
    setIsMuted(nextMute);
    video.muted = nextMute;
    if (nextMute) {
      video.volume = 0;
    } else {
      video.volume = volume;
    }
  }, [isMuted, volume]);

  const skipForward = () => {
    if (videoRef.current) {
      videoRef.current.currentTime = Math.min(videoRef.current.currentTime + 10, duration);
    }
  };

  const skipBackward = () => {
    if (videoRef.current) {
      videoRef.current.currentTime = Math.max(videoRef.current.currentTime - 10, 0);
    }
  };

  const toggleFullscreen = () => {
    const container = containerRef.current;
    if (!container) return;

    if (!document.fullscreenElement) {
      container.requestFullscreen().then(() => {
        setIsFullscreen(true);
      }).catch(err => console.error("Fullscreen request failed:", err));
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

// Keyboard shortcuts
useEffect(() => {
  const handleKeyDown = (e) => {
    const video = videoRef.current;
    if (!video) return;
    if (embedded && !containerRef.current?.contains(e.target)) return;
    if (e.target instanceof Element && e.target.closest("button, input, select, textarea, a, dialog")) return;

    switch (e.key.toLowerCase()) {
      case " ":
        if (playbackLocked) break;
        e.preventDefault();
        togglePlay();
        break;

      case "arrowright":
        if (playbackLocked) break;
        video.currentTime += 10;
        break;

      case "arrowleft":
        if (playbackLocked) break;
        video.currentTime -= 10;
        break;

      case "f":
        toggleFullscreen();
        break;

      case "m":
        toggleMute();
        break;

      default:
        break;
    }
  };

  window.addEventListener("keydown", handleKeyDown);

  return () => {
    window.removeEventListener("keydown", handleKeyDown);
  };
}, [embedded, playbackLocked, togglePlay, toggleMute]);

  // Video time events
  const handleTimeUpdate = () => {
    if (videoRef.current) {
      setCurrentTime(videoRef.current.currentTime);
    }
  };

  const handleDurationChange = () => {
    if (videoRef.current) {
      setDuration(videoRef.current.duration);
    }
  };

  const handleSeeking = () => {
    setIsBuffering(true);
  };

  const handleSeeked = () => {
    setIsBuffering(false);
  };

  // Scrubber Events
  const formatTime = (timeInSeconds) => {
    if (!Number.isFinite(timeInSeconds)) return "0:00";
    const wholeSeconds = Math.floor(timeInSeconds + 0.001);
    const minutes = Math.floor(wholeSeconds / 60);
    const seconds = wholeSeconds % 60;
    return `${minutes}:${seconds < 10 ? "0" : ""}${seconds}`;
  };

  const handleScrub = (e) => {
    const video = videoRef.current;
    if (!video || !duration || playbackLocked) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const percentage = Math.max(0, Math.min(clickX / rect.width, 1));
    video.currentTime = percentage * duration;
  };

  const handleScrubberMouseMove = (e) => {
    if (!duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const percentage = Math.max(0, Math.min(mouseX / rect.width, 1));
    const seconds = percentage * duration;
    
    setTooltipTime(formatTime(seconds));
    setTooltipLeft(mouseX);
    setShowTooltip(true);
  };

  // Change HLS stream level index
  const selectQuality = (index) => {
    setActiveQualityIndex(index);
    setShowSettings(false);
    if (hlsRef.current) {
      hlsRef.current.currentLevel = index;
    }
  };

  // Playback speed control
  const changePlaybackSpeed = (speed) => {
    setPlaybackSpeed(speed);
    setShowSpeedMenu(false);
    if (videoRef.current) {
      videoRef.current.playbackRate = speed;
    }
  };

  // Picture-in-Picture
  const togglePiP = async () => {
    const video = videoRef.current;
    if (!video) return;

    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
        setIsPiPEnabled(false);
      } else {
        await video.requestPictureInPicture();
        setIsPiPEnabled(true);
      }
    } catch (error) {
      console.error("PiP error:", error);
    }
  };

  // Subtitle selection
  const selectSubtitle = (index) => {
    setSelectedSubtitle(index);
    setShowSubtitleMenu(false);
    setSubtitlesEnabled(index !== -1);
    
    if (videoRef.current && videoRef.current.textTracks) {
      const tracks = videoRef.current.textTracks;
      for (let i = 0; i < tracks.length; i++) {
        tracks[i].mode = i === index ? "showing" : "hidden";
      }
    }
  };



  return (
    <div
  ref={containerRef}
  className={`video-player-container ${embedded ? "video-player-container--embedded" : ""} ${isPlaying ? "" : "paused"}`}
  tabIndex={embedded ? 0 : undefined}
  onMouseMove={handleMouseMove}
  onMouseLeave={() => {
    if (isPlaying) {
      setControlsVisible(false);
    }
  }}
  >
      <video
        ref={videoRef}
        className="video-element"
        poster={embedded ? posterPath : undefined}
        muted={isMuted}
        disablePictureInPicture={playbackLocked}
        onLoadedMetadata={() => setIsBuffering(false)}
        onTimeUpdate={handleTimeUpdate}
        onDurationChange={handleDurationChange}
        onSeeking={handleSeeking}
        onSeeked={handleSeeked}
        onWaiting={handleSeeking}
        onPlay={() => setIsPlaying(true)}
        onPlaying={handleSeeked}
        onPause={() => {
          setIsPlaying(false);
          if (!videoRef.current?.ended) saveProgress();
        }}
        onEnded={() => {
          setIsPlaying(false);
          saveProgress();
        }}
        onClick={togglePlay}
        playsInline
      />

      {/* Buffering Indicator */}
      {playbackError && <p className="player-error" role="alert">This stream could not play. Close the player and try again.</p>}
      {isBuffering && !playbackError && (
        <div className="player-center-state">
          <div className="buffering-spinner"></div>
        </div>
      )}

      {/* Control Overlays */}
      <div className={`video-controls-overlay ${controlsVisible ? "active" : ""}`}>
        {/* Top Header */}
        <div className="player-header">
          {onClose ? <button className="back-btn" aria-label={embedded ? "Close player" : "Go back"} onClick={() => {
            if (onSaveProgress && videoRef.current?.currentTime > 0) saveProgress();
            onClose();
          }}>
            <FaArrowLeft />
            <span>{embedded ? "Close" : "Back"}</span>
          </button> : <span />}
          <span className="video-title">{title}</span>
          {headerAction || <div style={{ width: "40px" }} />}
        </div>

        {/* Bottom Panel */}
        <div className="player-footer">
          {/* Seek Progress Bar */}
          <div
            className="scrubber-container"
            onClick={handleScrub}
            onMouseMove={handleScrubberMouseMove}
            onMouseLeave={() => setShowTooltip(false)}
          >
            <div className="scrubber-bar-bg"></div>
            <div
              className="scrubber-bar-progress"
              style={{ width: `${(currentTime / (duration || 1)) * 100}%` }}
            ></div>
            <div
              className="scrubber-bar-handle"
              style={{ left: `${(currentTime / (duration || 1)) * 100}%` }}
            ></div>

            {showTooltip && (
              <div className="scrubber-tooltip" style={{ left: `${tooltipLeft}px` }}>
                {tooltipTime}
              </div>
            )}
          </div>

          {/* Action Row */}
          <div className="control-buttons-row">
            <div className="controls-left">
              <button className="control-btn" onClick={togglePlay} disabled={playbackLocked} aria-label={isPlaying ? "Pause" : "Play"}>
                {isPlaying ? <FaPause /> : <FaPlay />}
              </button>

              <button className="control-btn" onClick={skipBackward} disabled={playbackLocked} title="-10 Seconds">
                <FaBackward />
              </button>

              <button className="control-btn" onClick={skipForward} disabled={playbackLocked} title="+10 Seconds">
                <FaForward />
              </button>

              {/* Volume Scrubber */}
              <div className="volume-control-wrapper">
                <button className="control-btn" onClick={toggleMute} aria-label={isMuted ? "Unmute" : "Mute"}>
                  {isMuted ? <FaVolumeMute /> : volume > 0.5 ? <FaVolumeUp /> : <FaVolumeDown />}
                </button>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={isMuted ? 0 : volume}
                  aria-label="Volume"
                  onChange={handleVolumeChange}
                  className="volume-slider"
                />
              </div>

              {/* Time stamps */}
              <span className="time-display">
                {formatTime(currentTime)} / {formatTime(duration)}
              </span>
            </div>

            <div className="controls-right">
              {/* Subtitles */}
              <div style={{ position: "relative" }}>
                <button 
                  className="control-btn" 
                  onClick={() => setShowSubtitleMenu(!showSubtitleMenu)}
                  title="Subtitles"
                >
                  <FaClosedCaptioning />
                </button>

                {showSubtitleMenu && (
                  <div className="settings-menu-popover">
                    <div className="settings-menu-title">Subtitles</div>
                    
                    <div
                      className={`settings-option-item ${selectedSubtitle === -1 ? "active" : ""}`}
                      onClick={() => selectSubtitle(-1)}
                    >
                      <span>Off</span>
                      {selectedSubtitle === -1 && <span className="quality-dot"></span>}
                    </div>

                    {subtitleTracks.length > 0 ? (
                      subtitleTracks.map((track, index) => (
                        <div
                          key={index}
                          className={`settings-option-item ${selectedSubtitle === index ? "active" : ""}`}
                          onClick={() => selectSubtitle(index)}
                        >
                          <span>{track.label || `Track ${index + 1}`}</span>
                          {selectedSubtitle === index && <span className="quality-dot"></span>}
                        </div>
                      ))
                    ) : (
                      <div className="settings-option-item disabled">
                        <span>No subtitles available</span>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Playback Speed */}
              <div style={{ position: "relative" }}>
                <button 
                  className="control-btn" 
                  onClick={() => setShowSpeedMenu(!showSpeedMenu)}
                  disabled={playbackLocked}
                  title="Playback Speed"
                >
                  <FaTachometerAlt />
                  <span className="speed-indicator">{playbackSpeed}x</span>
                </button>

                {showSpeedMenu && (
                  <div className="settings-menu-popover">
                    <div className="settings-menu-title">Playback Speed</div>
                    
                    {[0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2].map((speed) => (
                      <div
                        key={speed}
                        className={`settings-option-item ${playbackSpeed === speed ? "active" : ""}`}
                          onClick={playbackLocked ? undefined : () => changePlaybackSpeed(speed)}
                      >
                        <span>{speed}x</span>
                        {playbackSpeed === speed && <span className="quality-dot"></span>}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Settings / Quality Switcher */}
              {qualities.length > 0 && (
                <div style={{ position: "relative" }}>
                  <button className="control-btn" aria-label="Streaming quality" aria-expanded={showSettings} onClick={() => setShowSettings(!showSettings)}>
                    <FaCog />
                  </button>

                  {showSettings && (
                    <div className="settings-menu-popover">
                      <div className="settings-menu-title">Quality</div>
                      
                      <button type="button"
                        className={`settings-option-item ${activeQualityIndex === -1 ? "active" : ""}`}
                        aria-pressed={activeQualityIndex === -1}
                        onClick={() => selectQuality(-1)}
                      >
                        <span>Auto</span>
                        {activeQualityIndex === -1 && <span className="quality-dot"></span>}
                      </button>

                      {qualities.map((q) => (
                        <button type="button"
                          key={q.index}
                          className={`settings-option-item ${activeQualityIndex === q.index ? "active" : ""}`}
                          aria-label={`${q.height}p`}
                          aria-pressed={activeQualityIndex === q.index}
                          onClick={() => selectQuality(q.index)}
                        >
                          <span>{q.height}p</span>
                          <span className="quality-bitrate">{(q.bitrate / 1_000_000).toFixed(1)} Mbps</span>
                          {activeQualityIndex === q.index && <span className="quality-dot"></span>}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Picture-in-Picture */}
              {document.pictureInPictureEnabled && !playbackLocked && (
                <button 
                  className="control-btn" 
                  onClick={togglePiP}
                  title="Picture-in-Picture"
                >
                  <FaExpand />
                </button>
              )}

              <button className="control-btn" onClick={toggleFullscreen} aria-label={isFullscreen ? "Exit fullscreen" : "Fullscreen"}>
                {isFullscreen ? <FaCompress /> : <FaExpand />}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default VideoPlayer;
