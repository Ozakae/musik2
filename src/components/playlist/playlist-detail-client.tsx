"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ListMusic, Play } from "lucide-react";
import { usePlayerStore } from "@/store/player-store";
import { SongRow } from "@/components/music/song-row";
import type { PlaylistDetail } from "@/types/music";
import { FALLBACK_COVER } from "@/lib/format";

interface PlaylistDetailClientProps {
  initialPlaylist: PlaylistDetail;
}

export function PlaylistDetailClient({
  initialPlaylist,
}: PlaylistDetailClientProps) {
  const router = useRouter();
  const playQueue = usePlayerStore((s) => s.playQueue);
  const [tracks, setTracks] = useState(initialPlaylist.tracks);

  const handleRemoveSong = async (songId: number) => {
    const res = await fetch(
      `/api/playlists/${initialPlaylist.id}/songs?songId=${songId}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      setTracks((prev) => prev.filter((t) => t.id !== songId));
      router.refresh();
    }
  };

  return (
    <div className="space-y-8">
      <Link
        href="/playlists"
        className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-xs font-medium text-zinc-300 transition hover:bg-white/10 hover:text-white"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Semua Playlist
      </Link>

      <div className="relative overflow-hidden rounded-3xl p-6 sm:p-8 glass-panel">
        <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-end">
          <img
            src={tracks[0]?.coverUrl || FALLBACK_COVER}
            alt={initialPlaylist.name}
            className="h-44 w-44 shrink-0 rounded-2xl object-cover ambient-halo"
          />

          <div className="text-center sm:text-left">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FF073A]/15 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-widest text-[#FF2E5B]">
              <ListMusic className="h-3.5 w-3.5" />
              Playlist
            </span>
            <h1 className="mt-3 font-display text-3xl font-bold text-white sm:text-4xl">
              {initialPlaylist.name}
            </h1>
            {initialPlaylist.description && (
              <p className="mt-2 text-sm text-zinc-300">
                {initialPlaylist.description}
              </p>
            )}
            <p className="mt-1 font-mono text-xs text-zinc-400">
              {tracks.length} Tracks
            </p>

            {tracks.length > 0 && (
              <button
                type="button"
                onClick={() => playQueue(tracks, 0)}
                className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#FF073A] px-6 py-2.5 text-sm font-semibold text-white transition hover:scale-[1.02] crimson-glow"
              >
                <Play className="h-4 w-4 fill-current" />
                Putar Playlist
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="rounded-3xl p-4 sm:p-6 glass-panel">
        {tracks.length === 0 ? (
          <div className="py-10 text-center">
            <p className="text-sm text-zinc-400">
              Belum ada lagu di playlist ini.
            </p>
            <Link
              href="/"
              className="mt-3 inline-block rounded-full border border-[#FF073A]/50 px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#FF073A]/20"
            >
              Jelajahi Katalog
            </Link>
          </div>
        ) : (
          <div className="space-y-1">
            {tracks.map((track, idx) => (
              <SongRow
                key={track.id}
                index={idx}
                track={track}
                queue={tracks}
                showPlaylistButton={false}
                onRemove={() => handleRemoveSong(track.id)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
