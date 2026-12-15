"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Plus } from "lucide-react";
import { SongRow } from "@/components/music/song-row";
import type { AlbumDetail, Track } from "@/types/music";
import { FALLBACK_COVER } from "@/lib/format";

interface AdminAlbumDetailClientProps {
  album: AlbumDetail;
  allSongs: Track[];
}

export function AdminAlbumDetailClient({
  album,
  allSongs,
}: AdminAlbumDetailClientProps) {
  const router = useRouter();
  const [tracks, setTracks] = useState<Track[]>(album.tracks);
  const [selectedSongId, setSelectedSongId] = useState<string>("");
  const [adding, setAdding] = useState(false);

  const trackIds = new Set(tracks.map((t) => t.id));
  const availableSongs = allSongs.filter((s) => !trackIds.has(s.id));

  const handleAddTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    const songId = Number(selectedSongId);
    if (!songId) return;
    setAdding(true);
    try {
      const res = await fetch(`/api/albums/${album.id}/songs`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ songIds: [songId] }),
      });
      if (res.ok) {
        const added = allSongs.find((s) => s.id === songId);
        if (added) setTracks((prev) => [...prev, added]);
        setSelectedSongId("");
        router.refresh();
      }
    } finally {
      setAdding(false);
    }
  };

  const handleRemoveTrack = async (songId: number) => {
    const res = await fetch(`/api/albums/${album.id}/songs?songId=${songId}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setTracks((prev) => prev.filter((t) => t.id !== songId));
      router.refresh();
    }
  };

  return (
    <div className="space-y-6">
      <Link
        href="/admin"
        className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-xs font-medium text-zinc-300 hover:bg-white/10"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Kembali ke Admin Studio
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl p-6 glass-panel">
        <div className="flex items-center gap-4">
          <img
            src={album.coverUrl || FALLBACK_COVER}
            alt={album.title}
            className="h-20 w-20 rounded-2xl object-cover"
          />
          <div>
            <h1 className="font-display text-2xl font-bold text-white">
              {album.title}
            </h1>
            <p className="text-xs text-zinc-400">
              {album.artistName} • {tracks.length} Tracks
            </p>
          </div>
        </div>

        <form onSubmit={handleAddTrack} className="flex items-center gap-2">
          <select
            value={selectedSongId}
            onChange={(e) => setSelectedSongId(e.target.value)}
            className="rounded-xl border border-white/10 bg-black/60 px-3 py-2 text-xs text-white focus:border-[#FF073A] focus:outline-none"
          >
            <option value="">-- Pilih lagu untuk ditambahkan --</option>
            {availableSongs.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title} — {s.artistName}
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={adding || !selectedSongId}
            className="flex items-center gap-1 rounded-full bg-[#FF073A] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" />
            Tambah
          </button>
        </form>
      </div>

      <div className="rounded-3xl p-4 sm:p-6 glass-panel">
        {tracks.length === 0 ? (
          <p className="py-8 text-center text-sm text-zinc-400">
            Belum ada lagu di album ini.
          </p>
        ) : (
          <div className="space-y-1">
            {tracks.map((track, idx) => (
              <SongRow
                key={track.id}
                index={idx}
                track={track}
                queue={tracks}
                showPlaylistButton={false}
                onRemove={() => handleRemoveTrack(track.id)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
