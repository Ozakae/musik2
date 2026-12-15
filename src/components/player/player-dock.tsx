"use client";

import { useEffect, useRef } from "react";
import {
  Film,
  Maximize2,
  Music,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Sparkles,
  Volume2,
  VolumeX,
} from "lucide-react";
import { usePlayerStore } from "@/store/player-store";
import { mediaEngine } from "@/lib/media-engine";
import { cn, FALLBACK_COVER, formatDuration } from "@/lib/format";

export function PlayerDock() {
  const miniVideoSlotRef = useRef<HTMLDivElement | null>(null);

  const currentTrack = usePlayerStore((s) => s.currentTrack);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const currentTime = usePlayerStore((s) => s.currentTime);
  const duration = usePlayerStore((s) => s.duration);
  const volume = usePlayerStore((s) => s.volume);
  const isMuted = usePlayerStore((s) => s.isMuted);
  const loopMode = usePlayerStore((s) => s.loopMode);
  const isShuffle = usePlayerStore((s) => s.isShuffle);
  const isUnstoppable = usePlayerStore((s) => s.isUnstoppable);
  const playbackMode = usePlayerStore((s) => s.playbackMode);
  const isNowPlayingOpen = usePlayerStore((s) => s.isNowPlayingOpen);

  const togglePlay = usePlayerStore((s) => s.togglePlay);
  const next = usePlayerStore((s) => s.next);
  const prev = usePlayerStore((s) => s.prev);
  const seek = usePlayerStore((s) => s.seek);
  const setVolume = usePlayerStore((s) => s.setVolume);
  const toggleMute = usePlayerStore((s) => s.toggleMute);
  const cycleLoopMode = usePlayerStore((s) => s.cycleLoopMode);
  const toggleShuffle = usePlayerStore((s) => s.toggleShuffle);
  const toggleUnstoppable = usePlayerStore((s) => s.toggleUnstoppable);
  const setPlaybackMode = usePlayerStore((s) => s.setPlaybackMode);
  const openNowPlaying = usePlayerStore((s) => s.openNowPlaying);

  const showMiniVideo =
    Boolean(currentTrack?.hasVideo) &&
    playbackMode === "video" &&
    !isNowPlayingOpen;

  // Attach singleton <video> to mini dock slot when Video mode is active & drawer closed
  useEffect(() => {
    if (showMiniVideo && miniVideoSlotRef.current) {
      mediaEngine.attachVideoToSlot(miniVideoSlotRef.current, "cover");
      return () => {
        if (!usePlayerStore.getState().isNowPlayingOpen) {
          mediaEngine.attachVideoToSlot(null);
        }
      };
    } else if (!isNowPlayingOpen) {
      mediaEngine.attachVideoToSlot(null);
    }
  }, [showMiniVideo, isNowPlayingOpen]);

  if (!currentTrack) {
    return (
      <div className="pointer-events-none fixed bottom-3 inset-x-3 z-40 md:left-[268px]">
        <div className="pointer-events-auto mx-auto flex max-w-6xl items-center justify-between rounded-2xl px-4 py-2.5 text-xs text-zinc-400 glass-dock">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/5 border border-white/10">
              <Music className="h-4 w-4 text-[#FF073A]" />
            </div>
            <div>
              <p className="font-medium text-zinc-200">Corael Crimson Player Siap</p>
              <p className="text-[11px] text-zinc-500">
                Pilih lagu atau MV untuk memutar • Tekan <kbd className="rounded bg-white/10 px-1 py-0.5 font-mono text-[10px]">Ctrl+K</kbd> untuk mencari
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={toggleUnstoppable}
            className={cn(
              "flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition",
              isUnstoppable
                ? "border-[#FF073A]/60 bg-[#FF073A]/20 text-white"
                : "border-white/10 bg-white/5 text-zinc-400 hover:text-white"
            )}
          >
            <Sparkles className="h-3.5 w-3.5 text-[#FF073A]" />
            Unstoppable {isUnstoppable ? "ON" : "OFF"}
          </button>
        </div>
      </div>
    );
  }

  const effectiveDuration = duration || currentTrack.durationSec || 0;
  const progressPct =
    effectiveDuration > 0 ? Math.min(100, (currentTime / effectiveDuration) * 100) : 0;

  return (
    <div className="pointer-events-none fixed bottom-3 inset-x-3 z-40 md:left-[268px]">
      <div className="pointer-events-auto mx-auto flex max-w-6xl flex-col gap-2 rounded-2xl px-3.5 py-2.5 glass-dock">
        <div className="flex items-center justify-between gap-3">
          {/* Left: Cover or Live Mini-Video Preview + Song/Video micro-toggle */}
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              type="button"
              onClick={openNowPlaying}
              title="Buka Now Playing Full-Screen (F)"
              className="group relative shrink-0 overflow-hidden rounded-xl border border-white/10 bg-black transition hover:border-[#FF073A]/60"
            >
              {showMiniVideo ? (
                <div className="relative h-12 w-20">
                  <div ref={miniVideoSlotRef} className="h-full w-full" />
                  <span className="absolute left-1 top-1 rounded bg-[#FF073A]/90 px-1 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider text-white">
                    MV
                  </span>
                </div>
              ) : (
                <div className="relative h-12 w-12">
                  <img
                    src={currentTrack.coverUrl || FALLBACK_COVER}
                    alt={currentTrack.title}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                  {isPlaying && (
                    <span className="absolute inset-0 flex items-end justify-center gap-0.5 bg-black/35 pb-1.5">
                      <span className="eq-bar h-3 w-0.5 rounded-full bg-[#FF073A]" />
                      <span className="eq-bar h-4 w-0.5 rounded-full bg-white" />
                      <span className="eq-bar h-2.5 w-0.5 rounded-full bg-[#FF073A]" />
                    </span>
                  )}
                </div>
              )}
            </button>

            <div className="min-w-0 flex-1">
              <button
                type="button"
                onClick={openNowPlaying}
                className="block w-full truncate text-left font-display text-sm font-semibold text-white hover:text-[#FF2E5B]"
              >
                {currentTrack.title}
              </button>
              <div className="mt-0.5 flex items-center gap-2">
                <p className="truncate text-xs text-zinc-400">{currentTrack.artistName}</p>
                {currentTrack.hasVideo && (
                  <div className="hidden shrink-0 sm:inline-flex items-center rounded-full border border-white/10 bg-black/40 p-0.5">
                    <button
                      type="button"
                      onClick={() => setPlaybackMode("song")}
                      className={cn(
                        "flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold transition",
                        playbackMode === "song"
                          ? "bg-white/15 text-white"
                          : "text-zinc-400 hover:text-white"
                      )}
                    >
                      <Music className="h-2.5 w-2.5" />
                      Song
                    </button>
                    <button
                      type="button"
                      onClick={() => setPlaybackMode("video")}
                      className={cn(
                        "flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold transition",
                        playbackMode === "video"
                          ? "bg-[#FF073A] text-white shadow-sm"
                          : "text-zinc-400 hover:text-white"
                      )}
                    >
                      <Film className="h-2.5 w-2.5" />
                      Video
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Center: Transport + Scrubber */}
          <div className="flex flex-col items-center gap-1.5 sm:flex-[1.3]">
            <div className="flex items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={toggleShuffle}
                title="Shuffle"
                className={cn(
                  "hidden sm:inline-flex rounded-full p-1.5 transition",
                  isShuffle
                    ? "text-[#FF073A]"
                    : "text-zinc-400 hover:bg-white/5 hover:text-white"
                )}
              >
                <Shuffle className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={prev}
                title="Previous (P)"
                className="rounded-full p-1.5 text-zinc-300 transition hover:bg-white/10 hover:text-white"
              >
                <SkipBack className="h-4 w-4 fill-current" />
              </button>

              <button
                type="button"
                onClick={togglePlay}
                title="Play / Pause (Space)"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-[#FF073A] text-white transition hover:scale-105 hover:bg-[#ff214f] crimson-glow"
              >
                {isPlaying ? (
                  <Pause className="h-4 w-4 fill-current" />
                ) : (
                  <Play className="h-4 w-4 translate-x-0.5 fill-current" />
                )}
              </button>

              <button
                type="button"
                onClick={() => next(false)}
                title="Next (N)"
                className="rounded-full p-1.5 text-zinc-300 transition hover:bg-white/10 hover:text-white"
              >
                <SkipForward className="h-4 w-4 fill-current" />
              </button>

              <button
                type="button"
                onClick={cycleLoopMode}
                title={`Loop: ${loopMode}`}
                className={cn(
                  "hidden sm:inline-flex rounded-full p-1.5 transition",
                  loopMode !== "off"
                    ? "text-[#FF073A]"
                    : "text-zinc-400 hover:bg-white/5 hover:text-white"
                )}
              >
                {loopMode === "single" ? (
                  <Repeat1 className="h-4 w-4" />
                ) : (
                  <Repeat className="h-4 w-4" />
                )}
              </button>
            </div>

            <div className="hidden w-full max-w-md items-center gap-2 sm:flex">
              <span className="w-10 text-right font-mono text-[11px] text-zinc-400">
                {formatDuration(currentTime)}
              </span>
              <input
                type="range"
                min={0}
                max={effectiveDuration || 100}
                step={0.1}
                value={Math.min(currentTime, effectiveDuration || 100)}
                onChange={(e) => seek(Number(e.target.value))}
                aria-label="Seek audio position"
                style={{
                  background: `linear-gradient(to right, #FF073A ${progressPct}%, rgba(255,255,255,0.14) ${progressPct}%)`,
                }}
                className="h-1 flex-1 cursor-pointer appearance-none rounded-full accent-[#FF073A]"
              />
              <span className="w-10 font-mono text-[11px] text-zinc-500">
                {formatDuration(effectiveDuration)}
              </span>
            </div>
          </div>

          {/* Right: Unstoppable, Volume & Expand */}
          <div className="flex flex-1 items-center justify-end gap-2">
            <button
              type="button"
              onClick={toggleUnstoppable}
              title="Unstoppable Play (autoplay tanpa henti di katalog)"
              className={cn(
                "hidden lg:inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition",
                isUnstoppable
                  ? "border-[#FF073A]/60 bg-[#FF073A]/20 text-white"
                  : "border-white/10 bg-white/5 text-zinc-400 hover:text-white"
              )}
            >
              <Sparkles className="h-3 w-3 text-[#FF073A]" />
              Unstoppable
            </button>

            <div className="hidden md:flex items-center gap-1.5">
              <button
                type="button"
                onClick={toggleMute}
                title="Mute (M)"
                className="rounded-full p-1.5 text-zinc-400 hover:bg-white/5 hover:text-white"
              >
                {isMuted || volume === 0 ? (
                  <VolumeX className="h-4 w-4 text-[#FF073A]" />
                ) : (
                  <Volume2 className="h-4 w-4" />
                )}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={isMuted ? 0 : volume}
                onChange={(e) => setVolume(Number(e.target.value), false)}
                aria-label="Volume"
                className="h-1 w-20 cursor-pointer appearance-none rounded-full bg-white/15 accent-[#FF073A]"
              />
            </div>

            <button
              type="button"
              onClick={openNowPlaying}
              title="Full-Screen Now Playing & Visualizer (F)"
              className="rounded-xl border border-white/10 bg-white/5 p-2 text-zinc-200 transition hover:border-[#FF073A]/60 hover:bg-[#FF073A]/15 hover:text-white"
            >
              <Maximize2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
