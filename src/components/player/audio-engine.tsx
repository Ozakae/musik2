"use client";

import { useEffect, useRef } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { usePlayerStore } from "@/store/player-store";
import { mediaEngine } from "@/lib/media-engine";
import { extractCoverColor } from "@/lib/color-extract";
import { FALLBACK_COVER } from "@/lib/format";

export function AudioEngine() {
  const parkingRef = useRef<HTMLDivElement | null>(null);
  const lastTrackIdRef = useRef<number | null>(null);
  const lastTrackedPlayIdRef = useRef<number | null>(null);

  const currentTrack = usePlayerStore((s) => s.currentTrack);
  const volume = usePlayerStore((s) => s.volume);
  const isMuted = usePlayerStore((s) => s.isMuted);
  const volumeToast = usePlayerStore((s) => s.volumeToast);

  // Mount parking and attach singleton media event listeners once
  useEffect(() => {
    const video = mediaEngine.getVideoElement();
    if (!video) return;

    if (parkingRef.current) {
      mediaEngine.mountParkingElement(parkingRef.current);
    }

    const store = usePlayerStore.getState;

    video.volume = store().volume;
    video.muted = store().isMuted;

    const handleTimeUpdate = () => {
      store().syncMediaState({ currentTime: video.currentTime || 0 });
    };

    const handleLoadedMetadata = () => {
      if (Number.isFinite(video.duration)) {
        store().syncMediaState({ duration: video.duration, isBuffering: false });
      }
    };

    const handlePlay = () => {
      mediaEngine.ensureAudioGraph();
      store().syncMediaState({ isPlaying: true, isBuffering: false });
      if ("mediaSession" in navigator) {
        navigator.mediaSession.playbackState = "playing";
      }
    };

    const handlePause = () => {
      store().syncMediaState({ isPlaying: false });
      if ("mediaSession" in navigator) {
        navigator.mediaSession.playbackState = "paused";
      }
    };

    const handleWaiting = () => {
      store().syncMediaState({ isBuffering: true });
    };

    const handlePlaying = () => {
      mediaEngine.ensureAudioGraph();
      store().syncMediaState({ isBuffering: false, isPlaying: true });
    };

    const handleEnded = () => {
      store().next(true);
    };

    const handleError = () => {
      store().syncMediaState({ isBuffering: false, isPlaying: false });
    };

    video.addEventListener("timeupdate", handleTimeUpdate);
    video.addEventListener("loadedmetadata", handleLoadedMetadata);
    video.addEventListener("play", handlePlay);
    video.addEventListener("pause", handlePause);
    video.addEventListener("waiting", handleWaiting);
    video.addEventListener("playing", handlePlaying);
    video.addEventListener("ended", handleEnded);
    video.addEventListener("error", handleError);

    if ("mediaSession" in navigator) {
      navigator.mediaSession.setActionHandler("play", () => {
        video.play().catch(() => {});
      });
      navigator.mediaSession.setActionHandler("pause", () => {
        video.pause();
      });
      navigator.mediaSession.setActionHandler("previoustrack", () => {
        store().prev();
      });
      navigator.mediaSession.setActionHandler("nexttrack", () => {
        store().next(false);
      });
      navigator.mediaSession.setActionHandler("seekto", (details) => {
        if (typeof details.seekTime === "number") {
          store().seek(details.seekTime);
        }
      });
    }

    const unlockOnInteraction = () => {
      mediaEngine.unlockAudioFromGesture();
    };
    window.addEventListener("pointerdown", unlockOnInteraction, { passive: true });
    window.addEventListener("keydown", unlockOnInteraction, { passive: true });

    return () => {
      window.removeEventListener("pointerdown", unlockOnInteraction);
      window.removeEventListener("keydown", unlockOnInteraction);
      video.removeEventListener("timeupdate", handleTimeUpdate);
      video.removeEventListener("loadedmetadata", handleLoadedMetadata);
      video.removeEventListener("play", handlePlay);
      video.removeEventListener("pause", handlePause);
      video.removeEventListener("waiting", handleWaiting);
      video.removeEventListener("playing", handlePlaying);
      video.removeEventListener("ended", handleEnded);
      video.removeEventListener("error", handleError);
    };
  }, []);

  // Keep volume & mute synchronized
  useEffect(() => {
    const video = mediaEngine.getVideoElement();
    if (!video) return;
    video.volume = volume;
    video.muted = isMuted;
  }, [volume, isMuted]);

  // Load new track when currentTrack changes
  useEffect(() => {
    const video = mediaEngine.getVideoElement();
    if (!video || !currentTrack) return;

    if (lastTrackIdRef.current !== currentTrack.id) {
      lastTrackIdRef.current = currentTrack.id;
      video.src = currentTrack.fileUrl;
      video.load();
      mediaEngine.ensureAudioGraph();
      video.play().catch(() => {
        usePlayerStore.getState().syncMediaState({ isPlaying: false, isBuffering: false });
      });

      // Fire-and-forget play count increment
      if (lastTrackedPlayIdRef.current !== currentTrack.id) {
        lastTrackedPlayIdRef.current = currentTrack.id;
        fetch(`/api/songs/${currentTrack.id}/play`, { method: "POST" }).catch(() => {});
      }
    }

    // Update dynamic ambient cover color
    const cover = currentTrack.coverUrl || FALLBACK_COVER;
    if (currentTrack.accentColor) {
      usePlayerStore.getState().setAmbientRgb(currentTrack.accentColor);
      document.documentElement.style.setProperty("--ambient-rgb", currentTrack.accentColor);
    }

    extractCoverColor(cover).then((rgb) => {
      if (usePlayerStore.getState().currentTrack?.id === currentTrack.id) {
        usePlayerStore.getState().setAmbientRgb(rgb);
        document.documentElement.style.setProperty("--ambient-rgb", rgb);
      }
    });

    // Update Media Session metadata
    if ("mediaSession" in navigator) {
      const artworkUrl = cover.startsWith("http")
        ? cover
        : `${window.location.origin}${cover}`;
      navigator.mediaSession.metadata = new MediaMetadata({
        title: currentTrack.title,
        artist: currentTrack.artistName,
        album: currentTrack.albumTitles?.[0] ?? "Corael Music",
        artwork: [
          { src: artworkUrl, sizes: "512x512", type: "image/png" },
        ],
      });
    }
  }, [currentTrack]);

  return (
    <>
      {/* Hidden parking container for the singleton <video> when no visible video slot is active */}
      <div
        ref={parkingRef}
        id="corael-media-parking"
        className="pointer-events-none fixed -left-[9999px] -top-[9999px] h-px w-px overflow-hidden opacity-0"
        aria-hidden="true"
      />

      {/* Glass Volume Toast Overlay */}
      <div
        className={`pointer-events-none fixed bottom-28 right-6 z-50 flex items-center gap-2.5 rounded-2xl px-4 py-2.5 text-sm font-medium text-white transition-all duration-300 glass-panel ${
          volumeToast.visible
            ? "translate-y-0 opacity-100"
            : "translate-y-3 opacity-0"
        }`}
      >
        {volumeToast.level === 0 || isMuted ? (
          <VolumeX className="h-4 w-4 text-[#FF073A]" />
        ) : (
          <Volume2 className="h-4 w-4 text-[#FF073A]" />
        )}
        <span className="font-mono text-xs tracking-wider">
          VOL {isMuted ? "0" : volumeToast.level}%
        </span>
      </div>
    </>
  );
}
