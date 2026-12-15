"use client";

import { Film, ListPlus, Pause, Play, Trash2 } from "lucide-react";
import { usePlayerStore } from "@/store/player-store";
import { usePlaylistModal } from "@/components/layout/app-shell";
import type { Track } from "@/types/music";
import { cn, FALLBACK_COVER, formatDuration } from "@/lib/format";

interface SongRowProps {
  index: number;
  track: Track;
  queue: Track[];
  onRemove?: () => void;
  showPlaylistButton?: boolean;
}

export function SongRow({
  index,
  track,
  queue,
  onRemove,
  showPlaylistButton = true,
}: SongRowProps) {
  const currentTrack = usePlayerStore((s) => s.currentTrack);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const playTrack = usePlayerStore((s) => s.playTrack);
  const { openAddToPlaylist } = usePlaylistModal();

  const isCurrent = currentTrack?.id === track.id;
  const isActivePlaying = isCurrent && isPlaying;

  return (
    <div
      className={cn(
        "group flex items-center gap-3 rounded-xl px-3 py-2.5 transition",
        isCurrent
          ? "border border-[#FF073A]/40 bg-[#FF073A]/10"
          : "border border-transparent hover:bg-white/[0.04]"
      )}
    >
      <button
        type="button"
        onClick={() => playTrack(track, queue)}
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-mono text-zinc-400 transition hover:bg-[#FF073A] hover:text-white"
      >
        {isActivePlaying ? (
          <Pause className="h-4 w-4 fill-current text-[#FF073A] group-hover:text-white" />
        ) : (
          <>
            <span className="group-hover:hidden">{index + 1}</span>
            <Play className="hidden h-4 w-4 fill-current group-hover:block" />
          </>
        )}
      </button>

      <img
        src={track.coverUrl || FALLBACK_COVER}
        alt={track.title}
        className="h-11 w-11 shrink-0 rounded-lg object-cover"
      />

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => playTrack(track, queue)}
            className={cn(
              "truncate text-left font-display text-sm font-semibold",
              isCurrent ? "text-[#FF2E5B]" : "text-white"
            )}
          >
            {track.title}
          </button>
          {track.hasVideo && (
            <button
              type="button"
              onClick={() => playTrack(track, queue, "video")}
              title="Putar dalam Mode Video MV"
              className="inline-flex shrink-0 items-center gap-1 rounded bg-[#FF073A]/20 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#FF2E5B] hover:bg-[#FF073A] hover:text-white"
            >
              <Film className="h-2.5 w-2.5" />
              MV
            </button>
          )}
        </div>
        <p className="truncate text-xs text-zinc-400">
          {track.artistName} • <span className="text-zinc-500">{track.genreName}</span>
        </p>
      </div>

      <span className="hidden font-mono text-xs text-zinc-500 sm:inline">
        {formatDuration(track.durationSec)}
      </span>

      <div className="flex items-center gap-1.5">
        {showPlaylistButton && (
          <button
            type="button"
            onClick={() => openAddToPlaylist(track)}
            title="Tambah ke Playlist"
            className="rounded-lg border border-white/10 bg-white/5 p-2 text-zinc-300 transition hover:border-[#FF073A]/50 hover:text-white"
          >
            <ListPlus className="h-4 w-4" />
          </button>
        )}

        {onRemove && (
          <button
            type="button"
            onClick={onRemove}
            title="Hapus dari daftar"
            className="rounded-lg border border-white/10 bg-white/5 p-2 text-zinc-400 transition hover:border-red-500/50 hover:bg-red-500/15 hover:text-red-300"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}
