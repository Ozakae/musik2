"use client";

import { Film, ListPlus, Pause, Play, Repeat1 } from "lucide-react";
import { usePlayerStore } from "@/store/player-store";
import { usePlaylistModal } from "@/components/layout/app-shell";
import type { Track } from "@/types/music";
import { cn, FALLBACK_COVER, formatDuration } from "@/lib/format";

interface SongCardProps {
  track: Track;
  queue: Track[];
}

export function SongCard({ track, queue }: SongCardProps) {
  const currentTrack = usePlayerStore((s) => s.currentTrack);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const loopMode = usePlayerStore((s) => s.loopMode);
  const playTrack = usePlayerStore((s) => s.playTrack);
  const cycleLoopMode = usePlayerStore((s) => s.cycleLoopMode);

  const { openAddToPlaylist } = usePlaylistModal();

  const isCurrent = currentTrack?.id === track.id;
  const isActivePlaying = isCurrent && isPlaying;
  const isSingleLoopActive = isCurrent && loopMode === "single";

  return (
    <div
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-2xl border p-3 transition duration-300",
        isCurrent
          ? "border-[#FF073A]/60 bg-[#FF073A]/[0.08] shadow-[0_0_28px_rgba(255,7,58,0.2)]"
          : "border-white/8 bg-white/[0.03] hover:-translate-y-1 hover:border-white/20 hover:bg-white/[0.06]"
      )}
    >
      <div className="relative aspect-square overflow-hidden rounded-xl bg-black">
        <img
          src={track.coverUrl || FALLBACK_COVER}
          alt={track.title}
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
        />

        {track.hasVideo && (
          <button
            type="button"
            onClick={() => playTrack(track, queue, "video")}
            title="Putar Music Video"
            className="absolute left-2.5 top-2.5 flex items-center gap-1 rounded-full border border-white/20 bg-black/75 px-2 py-0.5 font-mono text-[10px] font-bold text-white backdrop-blur-md transition hover:border-[#FF073A] hover:bg-[#FF073A]"
          >
            <Film className="h-3 w-3 text-[#FF073A]" />
            MV
          </button>
        )}

        <button
          type="button"
          onClick={() => playTrack(track, queue)}
          aria-label={isActivePlaying ? `Pause ${track.title}` : `Play ${track.title}`}
          className={cn(
            "absolute bottom-2.5 right-2.5 flex h-11 w-11 items-center justify-center rounded-full bg-[#FF073A] text-white transition duration-300 crimson-glow",
            isCurrent
              ? "translate-y-0 opacity-100"
              : "translate-y-2 opacity-0 group-hover:translate-y-0 group-hover:opacity-100"
          )}
        >
          {isActivePlaying ? (
            <Pause className="h-5 w-5 fill-current" />
          ) : (
            <Play className="h-5 w-5 translate-x-0.5 fill-current" />
          )}
        </button>
      </div>

      <div className="mt-3 flex-1">
        <div className="flex items-start justify-between gap-2">
          <h3 className="truncate font-display text-sm font-semibold text-white">
            {track.title}
          </h3>
          {isActivePlaying && (
            <span className="mt-1 flex h-3 items-end gap-0.5 shrink-0">
              <span className="eq-bar h-3 w-0.5 rounded-full bg-[#FF073A]" />
              <span className="eq-bar h-2 w-0.5 rounded-full bg-white" />
              <span className="eq-bar h-3 w-0.5 rounded-full bg-[#FF073A]" />
            </span>
          )}
        </div>
        <p className="mt-0.5 truncate text-xs text-zinc-400">{track.artistName}</p>
        <div className="mt-1.5 flex items-center justify-between text-[11px] text-zinc-500">
          <span className="truncate">{track.genreName}</span>
          <span className="font-mono">{formatDuration(track.durationSec)}</span>
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/8 pt-2.5">
        <button
          type="button"
          onClick={() => {
            if (!isCurrent) playTrack(track, queue);
            if (loopMode !== "single") cycleLoopMode();
          }}
          title="Loop lagu ini"
          className={cn(
            "flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition",
            isSingleLoopActive
              ? "border-amber-400/60 bg-amber-400/15 text-amber-300"
              : "border-white/10 text-zinc-400 hover:border-white/25 hover:text-white"
          )}
        >
          <Repeat1 className="h-3 w-3" />
          Loop
        </button>

        <button
          type="button"
          onClick={() => openAddToPlaylist(track)}
          className="flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-medium text-zinc-200 transition hover:border-[#FF073A]/50 hover:bg-[#FF073A]/15"
        >
          <ListPlus className="h-3 w-3 text-[#FF073A]" />
          Playlist
        </button>
      </div>
    </div>
  );
}
