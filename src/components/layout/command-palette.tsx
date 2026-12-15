"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Disc3, Film, Play, Search, X } from "lucide-react";
import { usePlayerStore } from "@/store/player-store";
import type { AlbumSummary, Track } from "@/types/music";
import { cn, FALLBACK_COVER, formatDuration } from "@/lib/format";

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
}

export function CommandPalette({ open, onClose }: CommandPaletteProps) {
  const router = useRouter();
  const playTrack = usePlayerStore((s) => s.playTrack);

  const [query, setQuery] = useState("");
  const [songs, setSongs] = useState<Track[]>([]);
  const [albums, setAlbums] = useState<AlbumSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      setLoading(true);
      setActiveIdx(0);
      try {
        const q = encodeURIComponent(query.trim());
        const [songsRes, albumsRes] = await Promise.all([
          fetch(`/api/songs?q=${q}`),
          fetch(`/api/albums?q=${q}`),
        ]);
        if (cancelled) return;
        const songsData = songsRes.ok ? await songsRes.json() : { songs: [] };
        const albumsData = albumsRes.ok ? await albumsRes.json() : { albums: [] };
        setSongs((songsData.songs ?? []).slice(0, 6));
        setAlbums((albumsData.albums ?? []).slice(0, 4));
      } catch {
        // ignore network hiccup
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 160);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [open, query]);

  const items = useMemo(
    () => [
      ...songs.map((s) => ({ kind: "song" as const, data: s })),
      ...albums.map((a) => ({ kind: "album" as const, data: a })),
    ],
    [songs, albums]
  );

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIdx((prev) => (items.length ? (prev + 1) % items.length : 0));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIdx((prev) => (items.length ? (prev - 1 + items.length) % items.length : 0));
      } else if (e.key === "Enter" && items[activeIdx]) {
        e.preventDefault();
        const item = items[activeIdx];
        if (item.kind === "song") {
          playTrack(item.data, songs);
          onClose();
        } else {
          router.push(`/albums/${item.data.id}`);
          onClose();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, items, activeIdx, onClose, playTrack, songs, router]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/75 px-4 pt-20 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl glass-panel"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-white/10 px-4 py-3.5">
          <Search className="h-4 w-4 text-[#FF073A]" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari lagu, artis, MV, atau album..."
            className="w-full bg-transparent text-sm text-white placeholder:text-zinc-500 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-zinc-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-96 overflow-y-auto p-2">
          {loading && items.length === 0 ? (
            <p className="py-8 text-center text-xs text-zinc-500">Mencari di Corael Studio...</p>
          ) : items.length === 0 ? (
            <p className="py-8 text-center text-xs text-zinc-500">Tidak ada hasil cocok.</p>
          ) : (
            <div className="space-y-1">
              {items.map((item, idx) => {
                const isSelected = idx === activeIdx;
                if (item.kind === "song") {
                  const song = item.data;
                  return (
                    <button
                      key={`song-${song.id}`}
                      type="button"
                      onMouseEnter={() => setActiveIdx(idx)}
                      onClick={() => {
                        playTrack(song, songs);
                        onClose();
                      }}
                      className={cn(
                        "flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition",
                        isSelected ? "bg-[#FF073A]/20" : "hover:bg-white/5"
                      )}
                    >
                      <img
                        src={song.coverUrl || FALLBACK_COVER}
                        alt={song.title}
                        className="h-10 w-10 rounded-lg object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-white">{song.title}</p>
                        <p className="truncate text-xs text-zinc-400">{song.artistName}</p>
                      </div>
                      {song.hasVideo && (
                        <span className="inline-flex items-center gap-1 rounded bg-[#FF073A]/20 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#FF2E5B]">
                          <Film className="h-2.5 w-2.5" />
                          MV
                        </span>
                      )}
                      <span className="font-mono text-xs text-zinc-500">
                        {formatDuration(song.durationSec)}
                      </span>
                      <Play className="h-3.5 w-3.5 text-[#FF073A]" />
                    </button>
                  );
                }

                const album = item.data;
                return (
                  <button
                    key={`album-${album.id}`}
                    type="button"
                    onMouseEnter={() => setActiveIdx(idx)}
                    onClick={() => {
                      router.push(`/albums/${album.id}`);
                      onClose();
                    }}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition",
                      isSelected ? "bg-[#FF073A]/20" : "hover:bg-white/5"
                    )}
                  >
                    <img
                      src={album.coverUrl || FALLBACK_COVER}
                      alt={album.title}
                      className="h-10 w-10 rounded-lg object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-white">{album.title}</p>
                      <p className="truncate text-xs text-zinc-400">Album • {album.artistName}</p>
                    </div>
                    <Disc3 className="h-4 w-4 text-zinc-400" />
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
