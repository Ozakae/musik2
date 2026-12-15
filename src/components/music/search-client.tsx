"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { SongCard } from "@/components/music/song-card";
import { AlbumCard } from "@/components/music/album-card";
import type { AlbumSummary, GenreItem, Track } from "@/types/music";
import { cn } from "@/lib/format";

interface SearchClientProps {
  initialSongs: Track[];
  initialAlbums: AlbumSummary[];
  genres: GenreItem[];
}

export function SearchClient({
  initialSongs,
  initialAlbums,
  genres,
}: SearchClientProps) {
  const [query, setQuery] = useState("");
  const [selectedGenre, setSelectedGenre] = useState<string>("all");
  const [onlyMv, setOnlyMv] = useState(false);

  const normalized = query.trim().toLowerCase();

  const filteredSongs = useMemo(() => {
    return initialSongs.filter((s) => {
      if (onlyMv && !s.hasVideo) return false;
      if (selectedGenre !== "all" && s.genreName.toLowerCase() !== selectedGenre) {
        return false;
      }
      if (!normalized) return true;
      return (
        s.title.toLowerCase().includes(normalized) ||
        s.artistName.toLowerCase().includes(normalized) ||
        s.genreName.toLowerCase().includes(normalized)
      );
    });
  }, [initialSongs, normalized, selectedGenre, onlyMv]);

  const filteredAlbums = useMemo(() => {
    if (!normalized) return initialAlbums;
    return initialAlbums.filter(
      (a) =>
        a.title.toLowerCase().includes(normalized) ||
        a.artistName.toLowerCase().includes(normalized)
    );
  }, [initialAlbums, normalized]);

  return (
    <div className="space-y-8">
      <div className="rounded-3xl p-6 glass-panel">
        <h1 className="font-display text-2xl font-bold text-white">
          Search & Explore
        </h1>
        <p className="mt-1 text-xs text-zinc-400">
          Temukan lagu, Music Video (MV), artis, atau filter berdasarkan genre.
        </p>

        <div className="mt-4 flex items-center gap-3 rounded-2xl border border-white/10 bg-black/50 px-4 py-3 focus-within:border-[#FF073A]/60">
          <Search className="h-4 w-4 text-[#FF073A]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ketik judul lagu, artis, atau nama album..."
            className="w-full bg-transparent text-sm text-white placeholder:text-zinc-500 focus:outline-none"
          />
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedGenre("all")}
            className={cn(
              "rounded-full border px-3.5 py-1.5 text-xs font-medium transition",
              selectedGenre === "all"
                ? "border-[#FF073A] bg-[#FF073A] text-white"
                : "border-white/10 bg-white/5 text-zinc-300 hover:border-white/25"
            )}
          >
            Semua Genre
          </button>

          {genres.map((g) => {
            const active = selectedGenre === g.name.toLowerCase();
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => setSelectedGenre(g.name.toLowerCase())}
                className={cn(
                  "rounded-full border px-3.5 py-1.5 text-xs font-medium transition",
                  active
                    ? "border-[#FF073A] bg-[#FF073A] text-white"
                    : "border-white/10 bg-white/5 text-zinc-300 hover:border-white/25"
                )}
              >
                {g.name}
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setOnlyMv((v) => !v)}
            className={cn(
              "ml-auto rounded-full border px-3.5 py-1.5 font-mono text-xs font-semibold transition",
              onlyMv
                ? "border-[#FF073A] bg-[#FF073A]/20 text-[#FF2E5B]"
                : "border-white/10 bg-white/5 text-zinc-400 hover:text-white"
            )}
          >
            MV Only
          </button>
        </div>
      </div>

      {filteredAlbums.length > 0 && (
        <section>
          <h2 className="mb-4 font-display text-lg font-bold text-white">
            Albums ({filteredAlbums.length})
          </h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {filteredAlbums.map((album) => (
              <AlbumCard key={album.id} album={album} />
            ))}
          </div>
        </section>
      )}

      <section>
        <h2 className="mb-4 font-display text-lg font-bold text-white">
          Songs & MV ({filteredSongs.length})
        </h2>
        {filteredSongs.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-8 text-center text-sm text-zinc-400">
            Tidak ada lagu yang cocok dengan pencarianmu.
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {filteredSongs.map((track) => (
              <SongCard key={track.id} track={track} queue={filteredSongs} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
