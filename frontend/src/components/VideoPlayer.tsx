import type Hls from "hls.js";
import { useEffect, useRef } from "react";

interface VideoPlayerProps {
  src: string;
  poster?: string | null;
  startAt?: number;
  onProgress?: (positionSeconds: number, durationSeconds: number) => void;
  onPause?: (positionSeconds: number, durationSeconds: number) => void;
  onEnded?: () => void;
}

export default function VideoPlayer({
  src,
  poster,
  startAt = 0,
  onProgress,
  onPause,
  onEnded,
}: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const appliedStartRef = useRef(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    appliedStartRef.current = false;
    let hls: Hls | null = null;
    let cancelled = false;

    // hls.js solo se descarga cuando hace falta, para no engordar el bundle inicial.
    const setup = async () => {
      const isHls = src.endsWith(".m3u8");
      const nativeHls = video.canPlayType("application/vnd.apple.mpegurl");

      if (isHls && !nativeHls) {
        const { default: HlsPlayer } = await import("hls.js");
        if (cancelled) return;
        if (HlsPlayer.isSupported()) {
          hls = new HlsPlayer({ enableWorker: true, lowLatencyMode: false });
          hls.loadSource(src);
          hls.attachMedia(video);
          return;
        }
      }
      if (!cancelled) video.src = src;
    };

    void setup();

    return () => {
      cancelled = true;
      if (hls) {
        hls.destroy();
      } else {
        video.removeAttribute("src");
        video.load();
      }
    };
  }, [src]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const handleLoadedMetadata = () => {
      if (!appliedStartRef.current && startAt > 2) {
        const safePosition = Math.min(
          startAt,
          Math.max(0, (video.duration || startAt) - 3),
        );
        video.currentTime = safePosition;
      }
      appliedStartRef.current = true;
    };

    video.addEventListener("loadedmetadata", handleLoadedMetadata);
    return () => video.removeEventListener("loadedmetadata", handleLoadedMetadata);
  }, [startAt, src]);

  if (!src) {
    return (
      <div className="player-error">
        Este título no tiene un vídeo asociado todavía. Añádelo desde el panel de
        administración.
      </div>
    );
  }

  return (
    <video
      ref={videoRef}
      className="player-video"
      controls
      playsInline
      poster={poster ?? undefined}
      onTimeUpdate={(event) => {
        if (onProgress) {
          onProgress(event.currentTarget.currentTime, event.currentTarget.duration || 0);
        }
      }}
      onPause={(event) => {
        const position = event.currentTarget.currentTime;
        const duration = event.currentTarget.duration || 0;
        if (onPause) onPause(position, duration);
        else if (onProgress) onProgress(position, duration);
      }}
      onEnded={() => {
        if (onEnded) onEnded();
      }}
    />
  );
}
