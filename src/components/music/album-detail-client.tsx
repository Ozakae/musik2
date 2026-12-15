"use client";

import Link from "next/link";
import { ArrowLeft, Disc3, Play } from "lucide-react";
import { usePlayerStore } from "@/store/player-store";
import { SongRow } from "@/components/music/song-row";
import type { AlbumDetail } from "@/types/music";
import { FALLBACK_COVER } from "@/lib/format";

interface AlbumDetailClientProps {
  album: AlbumDetail;
}

export function AlbumDetailClient({ album }: AlbumDetailClientProps) {
  const playQueue = usePlayerStore((s) => s.playQueue);

  return (
    <div className="space-y-8">
      <Link
        href="/"
        className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-xs font-medium text-zinc-300 transition hover:bg-white/10 hover:text-white"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Kembali ke Discover
      </Link>

      <div className="relative overflow-hidden rounded-3xl p-6 sm:p-8 glass-panel">
        <div
          className="pointer-events-none absolute -left-20 -top-20 h-64 w-64 rounded-full blur-3xl opacity-30"
          style={{ background: `rgb(${album.accentColor || "255 7 58"})` }}
        />

        <div className="relative flex flex-col items-center gap-6 sm:flex-row sm:items-end">
          <img
            src={album.coverUrl || FALLBACK_COVER}
            alt={album.title}
            className="h-44 w-44 shrink-0 rounded-2xl object-cover ambient-halo sm:h-52 sm:w-52"
          />

          <div className="text-center sm:text-left">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FF073A]/15 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-widest text-[#FF2E5B]">
              <Disc3 className="h-3.5 w-3.5" />
              Album
            </span>
            <h1 className="mt-3 font-display text-3xl font-bold text-white sm:text-4xl">
              {album.title}
            </h1>
            <p className="mt-2 text-sm text-zinc-300">
              {album.artistName} • {album.trackCount} Tracks
              {album.releaseYear ? ` • ${album.releaseYear}` : ""}
            </p>

            {album.tracks.length > 0 && (
              <button
                type="button"
                onClick={() => playQueue(album.tracks, 0)}
                className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#FF073A] px-6 py-2.5 text-sm font-semibold text-white transition hover:scale-[1.02] crimson-glow"
              >
                <Play className="h-4 w-4 fill-current" />
                Putar Album
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="rounded-3xl p-4 sm:p-6 glass-panel">
        <h2 className="mb-3 px-2 font-display text-lg font-bold text-white">
          Tracklist
        </h2>
        {album.tracks.length === 0 ? (
          <p className="py-8 text-center text-sm text-zinc-400">
            Belum ada lagu di album ini.
          </p>
        ) : (
          <div className="space-y-1">
            {album.tracks.map((track, idx) => (
              <SongRow
                key={track.id}
                index={idx}
                track={track}
                queue={album.tracks}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
