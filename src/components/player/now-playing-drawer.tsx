"use client";

import { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Activity,
  BarChart3,
  ChevronDown,
  Film,
  ListMusic,
  Maximize,
  Music,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Sparkles,
} from "lucide-react";
import { usePlayerStore } from "@/store/player-store";
import { mediaEngine } from "@/lib/media-engine";
import { cn, FALLBACK_COVER, formatDuration } from "@/lib/format";

export function NowPlayingDrawer() {
  const cinemaSlotRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const isNowPlayingOpen = usePlayerStore((s) => s.isNowPlayingOpen);
  const currentTrack = usePlayerStore((s) => s.currentTrack);
  const queue = usePlayerStore((s) => s.queue);
  const currentIndex = usePlayerStore((s) => s.currentIndex);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const currentTime = usePlayerStore((s) => s.currentTime);
  const duration = usePlayerStore((s) => s.duration);
  const loopMode = usePlayerStore((s) => s.loopMode);
  const isShuffle = usePlayerStore((s) => s.isShuffle);
  const isUnstoppable = usePlayerStore((s) => s.isUnstoppable);
  const playbackMode = usePlayerStore((s) => s.playbackMode);
  const visualizerStyle = usePlayerStore((s) => s.visualizerStyle);
  const ambientRgb = usePlayerStore((s) => s.ambientRgb);

  const closeNowPlaying = usePlayerStore((s) => s.closeNowPlaying);
  const togglePlay = usePlayerStore((s) => s.togglePlay);
  const next = usePlayerStore((s) => s.next);
  const prev = usePlayerStore((s) => s.prev);
  const seek = usePlayerStore((s) => s.seek);
  const cycleLoopMode = usePlayerStore((s) => s.cycleLoopMode);
  const toggleShuffle = usePlayerStore((s) => s.toggleShuffle);
  const toggleUnstoppable = usePlayerStore((s) => s.toggleUnstoppable);
  const setPlaybackMode = usePlayerStore((s) => s.setPlaybackMode);
  const setVisualizerStyle = usePlayerStore((s) => s.setVisualizerStyle);
  const playQueue = usePlayerStore((s) => s.playQueue);

  const isVideoActive =
    isNowPlayingOpen && Boolean(currentTrack?.hasVideo) && playbackMode === "video";

  // Attach singleton <video> to Cinema MV Stage when Video mode is active inside Drawer
  useEffect(() => {
    if (isVideoActive && cinemaSlotRef.current) {
      mediaEngine.attachVideoToSlot(cinemaSlotRef.current, "contain");
      return () => {
        mediaEngine.attachVideoToSlot(null);
      };
    }
  }, [isVideoActive, currentTrack?.id]);

  // 60fps Web Audio Canvas Visualizer (Song Mode)
  useEffect(() => {
    if (!isNowPlayingOpen || isVideoActive) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    const bufferLength = 128;
    const dataArray = new Uint8Array(bufferLength);

    const draw = () => {
      const dpr = window.devicePixelRatio || 1;
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
        canvas.width = width * dpr;
        canvas.height = height * dpr;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      const analyser = mediaEngine.getAnalyserNode();
      if (analyser && isPlaying) {
        analyser.getByteFrequencyData(dataArray);
      } else {
        for (let i = 0; i < bufferLength; i++) {
          dataArray[i] = Math.max(0, dataArray[i] * 0.9);
        }
      }

      const rgb = ambientRgb || "255 7 58";
      const [r, g, b] = rgb.split(" ").map((v) => Number(v) || 0);

      if (visualizerStyle === "bars") {
        const barCount = 52;
        const gap = 4;
        const barWidth = Math.max(3, (width - gap * (barCount - 1)) / barCount);

        for (let i = 0; i < barCount; i++) {
          const sampleIdx = Math.floor((i / barCount) * (bufferLength * 0.72));
          const val = dataArray[sampleIdx] ?? 0;
          const barHeight = Math.max(4, (val / 255) * (height * 0.88));
          const x = i * (barWidth + gap);
          const y = height - barHeight;

          const grad = ctx.createLinearGradient(x, y, x, height);
          grad.addColorStop(0, `rgba(255, 7, 58, 0.95)`);
          grad.addColorStop(0.55, `rgba(${r}, ${g}, ${b}, 0.8)`);
          grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0.15)`);

          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.roundRect(x, y, barWidth, barHeight, 4);
          ctx.fill();
        }
      } else {
        // Smooth Neon Wave
        ctx.beginPath();
        const slice = width / (bufferLength * 0.65);
        for (let i = 0; i < bufferLength * 0.65; i++) {
          const val = dataArray[i] / 255;
          const x = i * slice;
          const y = height * 0.55 - val * height * 0.42 * Math.sin(i * 0.35 + performance.now() * 0.004);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = `rgba(255, 7, 58, 0.92)`;
        ctx.lineWidth = 3;
        ctx.shadowColor = `rgba(${r}, ${g}, ${b}, 0.8)`;
        ctx.shadowBlur = 16;
        ctx.stroke();
      }

      ctx.restore();
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [isNowPlayingOpen, isVideoActive, isPlaying, visualizerStyle, ambientRgb]);

  const handleNativeFullscreen = () => {
    const slot = cinemaSlotRef.current;
    if (!slot) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      slot.requestFullscreen().catch(() => {});
    }
  };

  if (!currentTrack) return null;

  const effectiveDuration = duration || currentTrack.durationSec || 0;
  const progressPct =
    effectiveDuration > 0 ? Math.min(100, (currentTime / effectiveDuration) * 100) : 0;

  return (
    <AnimatePresence>
      {isNowPlayingOpen && (
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 40 }}
          transition={{ duration: 0.28, ease: "easeOut" }}
          style={{
            background: `radial-gradient(circle at 22% 18%, rgb(${ambientRgb} / 0.34), transparent 58%), radial-gradient(circle at 80% 80%, rgba(255, 7, 58, 0.16), transparent 60%), #060609`,
          }}
          className="fixed inset-0 z-50 flex flex-col overflow-y-auto px-4 py-4 sm:px-8 sm:py-6"
        >
          {/* Top Bar */}
          <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4">
            <button
              type="button"
              onClick={closeNowPlaying}
              className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3.5 py-2 text-xs font-medium text-zinc-200 transition hover:border-white/25 hover:bg-white/10"
            >
              <ChevronDown className="h-4 w-4" />
              Tutup (Esc)
            </button>

            {/* YouTube Music Inspired Song ⇄ Video Switch */}
            {currentTrack.hasVideo ? (
              <div className="inline-flex items-center rounded-full border border-white/15 bg-black/55 p-1 backdrop-blur-xl">
                <button
                  type="button"
                  onClick={() => setPlaybackMode("song")}
                  className={cn(
                    "flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition",
                    playbackMode === "song"
                      ? "bg-white text-black shadow"
                      : "text-zinc-300 hover:text-white"
                  )}
                >
                  <Music className="h-3.5 w-3.5" />
                  Song
                </button>
                <button
                  type="button"
                  onClick={() => setPlaybackMode("video")}
                  className={cn(
                    "flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition",
                    playbackMode === "video"
                      ? "bg-[#FF073A] text-white crimson-glow"
                      : "text-zinc-300 hover:text-white"
                  )}
                >
                  <Film className="h-3.5 w-3.5" />
                  Video MV
                </button>
              </div>
            ) : (
              <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 font-mono text-[11px] uppercase tracking-widest text-zinc-400">
                Crimson Audio Studio
              </span>
            )}

            <div className="flex items-center gap-2">
              {!isVideoActive ? (
                <button
                  type="button"
                  onClick={() =>
                    setVisualizerStyle(visualizerStyle === "bars" ? "wave" : "bars")
                  }
                  className="flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-zinc-200 transition hover:border-[#FF073A]/50"
                >
                  {visualizerStyle === "bars" ? (
                    <>
                      <BarChart3 className="h-3.5 w-3.5 text-[#FF073A]" />
                      Bars
                    </>
                  ) : (
                    <>
                      <Activity className="h-3.5 w-3.5 text-[#FF073A]" />
                      Wave
                    </>
                  )}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleNativeFullscreen}
                  className="flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-zinc-200 transition hover:border-[#FF073A]/50"
                >
                  <Maximize className="h-3.5 w-3.5 text-[#FF073A]" />
                  Fullscreen
                </button>
              )}
            </div>
          </div>

          {/* Main Grid: Stage + Up Next */}
          <div className="mx-auto mt-6 grid w-full max-w-6xl flex-1 grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
            {/* Stage */}
            <div className="flex flex-col items-center lg:col-span-7">
              {isVideoActive ? (
                <div className="w-full overflow-hidden rounded-3xl border border-white/15 bg-black ambient-halo">
                  <div ref={cinemaSlotRef} className="aspect-video w-full bg-black" />
                </div>
              ) : (
                <div className="flex w-full max-w-md flex-col items-center">
                  <div className="relative aspect-square w-72 overflow-hidden rounded-3xl ambient-halo sm:w-80">
                    <img
                      src={currentTrack.coverUrl || FALLBACK_COVER}
                      alt={currentTrack.title}
                      className={cn(
                        "h-full w-full object-cover transition duration-700",
                        isPlaying ? "scale-[1.03]" : "scale-100"
                      )}
                    />
                  </div>
                  <div className="mt-6 h-24 w-full">
                    <canvas ref={canvasRef} className="h-full w-full" />
                  </div>
                </div>
              )}

              {/* Track Info + Scrubber + Transport */}
              <div className="mt-6 w-full max-w-xl">
                <div className="flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <h2 className="truncate font-display text-2xl font-bold text-white sm:text-3xl">
                      {currentTrack.title}
                    </h2>
                    <p className="mt-1 truncate text-sm text-zinc-300">
                      {currentTrack.artistName} •{" "}
                      <span className="text-zinc-400">{currentTrack.genreName}</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={toggleUnstoppable}
                    className={cn(
                      "shrink-0 flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition",
                      isUnstoppable
                        ? "border-[#FF073A]/60 bg-[#FF073A]/20 text-white"
                        : "border-white/10 bg-white/5 text-zinc-400 hover:text-white"
                    )}
                  >
                    <Sparkles className="h-3.5 w-3.5 text-[#FF073A]" />
                    Unstoppable
                  </button>
                </div>

                <div className="mt-5 flex items-center gap-3">
                  <span className="w-11 text-right font-mono text-xs text-zinc-400">
                    {formatDuration(currentTime)}
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={effectiveDuration || 100}
                    step={0.1}
                    value={Math.min(currentTime, effectiveDuration || 100)}
                    onChange={(e) => seek(Number(e.target.value))}
                    style={{
                      background: `linear-gradient(to right, #FF073A ${progressPct}%, rgba(255,255,255,0.16) ${progressPct}%)`,
                    }}
                    className="h-1.5 flex-1 cursor-pointer appearance-none rounded-full accent-[#FF073A]"
                  />
                  <span className="w-11 font-mono text-xs text-zinc-500">
                    {formatDuration(effectiveDuration)}
                  </span>
                </div>

                <div className="mt-5 flex items-center justify-center gap-5">
                  <button
                    type="button"
                    onClick={toggleShuffle}
                    className={cn(
                      "rounded-full p-2.5 transition",
                      isShuffle
                        ? "bg-[#FF073A]/20 text-[#FF073A]"
                        : "text-zinc-400 hover:bg-white/5 hover:text-white"
                    )}
                  >
                    <Shuffle className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={prev}
                    className="rounded-full p-2.5 text-zinc-200 transition hover:bg-white/10"
                  >
                    <SkipBack className="h-6 w-6 fill-current" />
                  </button>
                  <button
                    type="button"
                    onClick={togglePlay}
                    className="flex h-14 w-14 items-center justify-center rounded-full bg-[#FF073A] text-white transition hover:scale-105 crimson-glow"
                  >
                    {isPlaying ? (
                      <Pause className="h-6 w-6 fill-current" />
                    ) : (
                      <Play className="h-6 w-6 translate-x-0.5 fill-current" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => next(false)}
                    className="rounded-full p-2.5 text-zinc-200 transition hover:bg-white/10"
                  >
                    <SkipForward className="h-6 w-6 fill-current" />
                  </button>
                  <button
                    type="button"
                    onClick={cycleLoopMode}
                    className={cn(
                      "rounded-full p-2.5 transition",
                      loopMode !== "off"
                        ? "bg-[#FF073A]/20 text-[#FF073A]"
                        : "text-zinc-400 hover:bg-white/5 hover:text-white"
                    )}
                  >
                    {loopMode === "single" ? (
                      <Repeat1 className="h-5 w-5" />
                    ) : (
                      <Repeat className="h-5 w-5" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Up Next Queue */}
            <div className="flex max-h-[420px] flex-col rounded-3xl p-5 glass-panel lg:col-span-5">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-semibold text-white">
                  <ListMusic className="h-4 w-4 text-[#FF073A]" />
                  Up Next ({queue.length})
                </div>
                <span className="font-mono text-[11px] text-zinc-400">
                  {playbackMode === "video" ? "MV Mode" : "Audio Mode"}
                </span>
              </div>

              <div className="flex-1 space-y-1.5 overflow-y-auto pr-1">
                {queue.map((item, idx) => {
                  const active = idx === currentIndex;
                  return (
                    <button
                      key={`${item.id}-${idx}`}
                      type="button"
                      onClick={() => playQueue(queue, idx)}
                      className={cn(
                        "flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition",
                        active
                          ? "border border-[#FF073A]/40 bg-[#FF073A]/15"
                          : "hover:bg-white/5"
                      )}
                    >
                      <img
                        src={item.coverUrl || FALLBACK_COVER}
                        alt={item.title}
                        className="h-10 w-10 shrink-0 rounded-lg object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <p
                          className={cn(
                            "truncate text-sm font-medium",
                            active ? "text-[#FF2E5B]" : "text-zinc-100"
                          )}
                        >
                          {item.title}
                        </p>
                        <p className="truncate text-xs text-zinc-400">{item.artistName}</p>
                      </div>
                      {item.hasVideo && (
                        <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-zinc-200">
                          MV
                        </span>
                      )}
                      <span className="font-mono text-xs text-zinc-500">
                        {formatDuration(item.durationSec)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
