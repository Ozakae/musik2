"use client";

import { Disc3, Film, Play, Sparkles } from "lucide-react";
import { usePlayerStore } from "@/store/player-store";
import { SongCard } from "@/components/music/song-card";
import { AlbumCard } from "@/components/music/album-card";
import type { AlbumSummary, Track } from "@/types/music";
import { cn, FALLBACK_COVER } from "@/lib/format";

interface HomeCatalogClientProps {
  songs: Track[];
  albums: AlbumSummary[];
}

export function HomeCatalogClient({ songs, albums }: HomeCatalogClientProps) {
  const isUnstoppable = usePlayerStore((s) => s.isUnstoppable);
  const toggleUnstoppable = usePlayerStore((s) => s.toggleUnstoppable);
  const playTrack = usePlayerStore((s) => s.playTrack);
  const playQueue = usePlayerStore((s) => s.playQueue);

  // Pick an MV track for Hero Spotlight if available, otherwise latest song
  const heroTrack = songs.find((s) => s.hasVideo) ?? songs[0] ?? null;

  return (
    <div className="space-y-10">
      {/* Hero Spotlight */}
      {heroTrack && (
        <section className="relative overflow-hidden rounded-3xl border border-white/10 p-6 sm:p-8 glass-panel">
          <div
            className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full blur-3xl opacity-35"
            style={{
              background: `rgb(${heroTrack.accentColor || "255 7 58"})`,
            }}
          />
          <div className="relative grid grid-cols-1 items-center gap-6 md:grid-cols-12">
            <div className="md:col-span-4 lg:col-span-3">
              <div className="relative aspect-square overflow-hidden rounded-2xl ambient-halo">
                <img
                  src={heroTrack.coverUrl || FALLBACK_COVER}
                  alt={heroTrack.title}
                  className="h-full w-full object-cover"
                />
                {heroTrack.hasVideo && (
                  <span className="absolute left-3 top-3 flex items-center gap-1 rounded-full bg-[#FF073A] px-2.5 py-1 font-mono text-[10px] font-bold text-white shadow">
                    <Film className="h-3 w-3" />
                    MV READY
                  </span>
                )}
              </div>
            </div>

            <div className="md:col-span-8 lg:col-span-9">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FF073A]/40 bg-[#FF073A]/15 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-widest text-[#FF2E5B]">
                <Sparkles className="h-3 w-3" />
                Corael Spotlight
              </span>
              <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl">
                {heroTrack.title}
              </h1>
              <p className="mt-2 text-sm text-zinc-300 sm:text-base">
                {heroTrack.artistName} •{" "}
                <span className="text-zinc-400">{heroTrack.genreName}</span>
              </p>
              <p className="mt-3 max-w-2xl text-xs leading-relaxed text-zinc-400 sm:text-sm">
                Nikmati pemutaran audio lossless tanpa putus antar halaman, visualizer spektrum
                60fps, dan perpindahan instan <strong className="text-zinc-200">Song ⇄ Video MV</strong>{" "}
                ala YouTube Music.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => playTrack(heroTrack, songs, "song")}
                  className="flex items-center gap-2 rounded-full bg-[#FF073A] px-6 py-2.5 text-sm font-semibold text-white transition hover:scale-[1.02] hover:bg-[#ff214f] crimson-glow"
                >
                  <Play className="h-4 w-4 fill-current" />
                  Putar Sekarang
                </button>

                {heroTrack.hasVideo && (
                  <button
                    type="button"
                    onClick={() => playTrack(heroTrack, songs, "video")}
                    className="flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-5 py-2.5 text-sm font-semibold text-white transition hover:border-[#FF073A]/60 hover:bg-[#FF073A]/15"
                  >
                    <Film className="h-4 w-4 text-[#FF073A]" />
                    Tonton Video MV
                  </button>
                )}

                {songs.length > 1 && (
                  <button
                    type="button"
                    onClick={() => playQueue(songs, 0)}
                    className="rounded-full border border-white/10 px-5 py-2.5 text-sm font-medium text-zinc-300 transition hover:bg-white/5 hover:text-white"
                  >
                    Putar Semua ({songs.length})
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Albums Section */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Disc3 className="h-5 w-5 text-[#FF073A]" />
            <h2 className="font-display text-xl font-bold text-white sm:text-2xl">
              Albums & Anthologies
            </h2>
          </div>
          <span className="font-mono text-xs text-zinc-500">
            {albums.length} Albums
          </span>
        </div>

        {albums.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-8 text-center text-sm text-zinc-400">
            Belum ada album tersedia.
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {albums.map((album) => (
              <AlbumCard key={album.id} album={album} />
            ))}
          </div>
        )}
      </section>

      {/* All the Music Section */}
      <section>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-white sm:text-2xl">
              All the Music
            </h2>
            <p className="text-xs text-zinc-400">
              {songs.length} lagu & MV siap diputar
            </p>
          </div>

          <button
            type="button"
            onClick={toggleUnstoppable}
            className={cn(
              "flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition",
              isUnstoppable
                ? "border-[#FF073A]/60 bg-[#FF073A]/20 text-white crimson-glow"
                : "border-white/15 bg-white/5 text-zinc-300 hover:border-white/30"
            )}
          >
            <Sparkles className="h-3.5 w-3.5 text-[#FF073A]" />
            Unstoppable Play {isUnstoppable ? "ON" : "OFF"}
          </button>
        </div>

        {songs.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-10 text-center text-sm text-zinc-400">
            Belum ada lagu di katalog. Jalankan seed atau tambahkan lewat Admin Studio.
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {songs.map((track) => (
              <SongCard key={track.id} track={track} queue={songs} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
