import { useCallback, useEffect, useRef, useState } from "react";
import VideoPlayer from "../player/VideoPlayer.jsx";

export default function PartyPlayer({ movie, isHost, connected, playback, publish }) {
  const mediaRef = useRef(null);
  const [needsPlaybackPermission, setNeedsPlaybackPermission] = useState(false);
  const hasHosted = useRef(false);

  const followHost = useCallback(() => {
    const video = mediaRef.current;
    if (!video || !playback || !Number.isFinite(video.duration)) return;
    const elapsed = playback.playing ? (performance.now() - playback.receivedAt) / 1000 : 0;
    const position = Math.min(playback.position + elapsed * playback.rate, video.duration);
    if (Math.abs(video.currentTime - position) > (playback.playing ? 0.8 : 0.12)) {
      video.currentTime = position;
    }
    if (video.playbackRate !== playback.rate) video.playbackRate = playback.rate;
    if (playback.playing && position < video.duration && video.paused) {
      video.play().then(() => setNeedsPlaybackPermission(false)).catch((error) => {
        if (error.name === "NotAllowedError") setNeedsPlaybackPermission(true);
      });
    } else if (!playback.playing || position >= video.duration) {
      video.pause();
      setNeedsPlaybackPermission(false);
    }
  }, [playback]);

  useEffect(() => {
    const video = mediaRef.current;
    if (!connected) {
      video.pause();
      return;
    }

    if (!isHost) {
      hasHosted.current = false;
      followHost();
      video.addEventListener("loadedmetadata", followHost);
      return () => video.removeEventListener("loadedmetadata", followHost);
    }

    if (!hasHosted.current) {
      followHost();
      hasHosted.current = true;
    }

    const report = () => {
      if (!Number.isFinite(video.duration)) return;
      publish({
        position: video.currentTime,
        rate: video.playbackRate,
        playing: !video.paused && !video.ended,
      });
    };
    const events = ["play", "pause", "seeked", "ratechange", "ended"];
    for (const event of events) video.addEventListener(event, report);
    const timer = setInterval(() => {
      if (!video.paused) report();
    }, 4000);
    return () => {
      for (const event of events) video.removeEventListener(event, report);
      clearInterval(timer);
    };
  }, [connected, followHost, isHost, publish]);

  return (
    <>
      <VideoPlayer
        embedded
        mediaRef={mediaRef}
        playbackLocked={!isHost || !connected}
        resumeSeconds={0}
        movieId={movie.id}
        title={movie.title}
        posterPath={movie.poster_path}
        videoUrl={movie.videoUrl}
      />
      {needsPlaybackPermission && connected && !isHost && (
        <button type="button" className="watch-party__button" onClick={followHost}>Enable playback</button>
      )}
    </>
  );
}
