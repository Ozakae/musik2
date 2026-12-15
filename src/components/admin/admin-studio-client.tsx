"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Disc3,
  Film,
  Music,
  Pause,
  Pencil,
  Play,
  Plus,
  Trash2,
  TrendingUp,
  Upload,
  Users,
  X,
} from "lucide-react";
import { usePlayerStore } from "@/store/player-store";
import type { AlbumSummary, GenreItem, Track } from "@/types/music";
import { cn, FALLBACK_COVER, formatDuration } from "@/lib/format";

interface AdminStudioClientProps {
  initialSongs: Track[];
  initialAlbums: AlbumSummary[];
  initialGenres: GenreItem[];
  artistCount: number;
}

export function AdminStudioClient({
  initialSongs,
  initialAlbums,
  initialGenres,
  artistCount,
}: AdminStudioClientProps) {
  const router = useRouter();
  const currentTrack = usePlayerStore((s) => s.currentTrack);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const playTrack = usePlayerStore((s) => s.playTrack);

  const [songs, setSongs] = useState<Track[]>(initialSongs);
  const [albums, setAlbums] = useState<AlbumSummary[]>(initialAlbums);
  const [genres, setGenres] = useState<GenreItem[]>(initialGenres);

  // Song modal state
  const [songModal, setSongModal] = useState<"create" | "edit" | null>(null);
  const [editingSong, setEditingSong] = useState<Track | null>(null);
  const [songTitle, setSongTitle] = useState("");
  const [songArtist, setSongArtist] = useState("");
  const [songGenreId, setSongGenreId] = useState<number>(initialGenres[0]?.id ?? 1);
  const [songAlbumIds, setSongAlbumIds] = useState<number[]>([]);
  const [songFile, setSongFile] = useState<File | null>(null);
  const [songCover, setSongCover] = useState<File | null>(null);
  const [newGenreName, setNewGenreName] = useState("");
  const [songSaving, setSongSaving] = useState(false);
  const [songError, setSongError] = useState<string | null>(null);

  // Album modal state
  const [albumModal, setAlbumModal] = useState<"create" | "edit" | null>(null);
  const [editingAlbum, setEditingAlbum] = useState<AlbumSummary | null>(null);
  const [albumTitle, setAlbumTitle] = useState("");
  const [albumArtist, setAlbumArtist] = useState("");
  const [albumYear, setAlbumYear] = useState("2026");
  const [albumCover, setAlbumCover] = useState<File | null>(null);
  const [albumSaving, setAlbumSaving] = useState(false);
  const [albumError, setAlbumError] = useState<string | null>(null);

  const totalPlays = songs.reduce((sum, s) => sum + (s.playCount ?? 0), 0);

  const openCreateSong = () => {
    setSongModal("create");
    setEditingSong(null);
    setSongTitle("");
    setSongArtist("");
    setSongGenreId(genres[0]?.id ?? 1);
    setSongAlbumIds([]);
    setSongFile(null);
    setSongCover(null);
    setSongError(null);
  };

  const openEditSong = (track: Track) => {
    setSongModal("edit");
    setEditingSong(track);
    setSongTitle(track.title);
    setSongArtist(track.artistName);
    setSongGenreId(track.genreId);
    setSongAlbumIds(track.albumIds ?? []);
    setSongFile(null);
    setSongCover(null);
    setSongError(null);
  };

  const handleQuickAddGenre = async () => {
    if (!newGenreName.trim()) return;
    const res = await fetch("/api/genres", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newGenreName.trim() }),
    });
    const data = await res.json();
    if (res.ok && data.genre) {
      setGenres((prev) =>
        prev.some((g) => g.id === data.genre.id) ? prev : [...prev, data.genre]
      );
      setSongGenreId(data.genre.id);
      setNewGenreName("");
    }
  };

  const handleSaveSong = async (e: React.FormEvent) => {
    e.preventDefault();
    setSongSaving(true);
    setSongError(null);

    try {
      const fd = new FormData();
      fd.append("title", songTitle);
      fd.append("artistName", songArtist);
      fd.append("genreId", String(songGenreId));
      fd.append("albumIdsProvided", "1");
      songAlbumIds.forEach((aid) => fd.append("albumIds", String(aid)));
      if (songFile) fd.append("file", songFile);
      if (songCover) fd.append("cover", songCover);

      const url =
        songModal === "edit" && editingSong
          ? `/api/songs/${editingSong.id}`
          : "/api/songs";
      const method = songModal === "edit" ? "PATCH" : "POST";

      const res = await fetch(url, { method, body: fd });
      const data = await res.json();

      if (!res.ok) {
        setSongError(data.error ?? "Gagal menyimpan lagu.");
        return;
      }

      if (songModal === "edit" && data.song) {
        setSongs((prev) => prev.map((s) => (s.id === data.song.id ? data.song : s)));
      } else if (data.song) {
        setSongs((prev) => [data.song, ...prev]);
      }

      setSongModal(null);
      router.refresh();
    } finally {
      setSongSaving(false);
    }
  };

  const handleDeleteSong = async (track: Track) => {
    if (!window.confirm(`Hapus permanen "${track.title}" beserta file medianya?`)) {
      return;
    }
    const res = await fetch(`/api/songs/${track.id}`, { method: "DELETE" });
    if (res.ok) {
      setSongs((prev) => prev.filter((s) => s.id !== track.id));
      router.refresh();
    }
  };

  const openCreateAlbum = () => {
    setAlbumModal("create");
    setEditingAlbum(null);
    setAlbumTitle("");
    setAlbumArtist("");
    setAlbumYear("2026");
    setAlbumCover(null);
    setAlbumError(null);
  };

  const openEditAlbum = (album: AlbumSummary) => {
    setAlbumModal("edit");
    setEditingAlbum(album);
    setAlbumTitle(album.title);
    setAlbumArtist(album.artistName);
    setAlbumYear(album.releaseYear ? String(album.releaseYear) : "2026");
    setAlbumCover(null);
    setAlbumError(null);
  };

  const handleSaveAlbum = async (e: React.FormEvent) => {
    e.preventDefault();
    setAlbumSaving(true);
    setAlbumError(null);

    try {
      const fd = new FormData();
      fd.append("title", albumTitle);
      fd.append("artistName", albumArtist);
      if (albumYear) fd.append("releaseYear", albumYear);
      if (albumCover) fd.append("cover", albumCover);

      const url =
        albumModal === "edit" && editingAlbum
          ? `/api/albums/${editingAlbum.id}`
          : "/api/albums";
      const method = albumModal === "edit" ? "PATCH" : "POST";

      const res = await fetch(url, { method, body: fd });
      const data = await res.json();

      if (!res.ok) {
        setAlbumError(data.error ?? "Gagal menyimpan album.");
        return;
      }

      if (albumModal === "edit" && data.album) {
        setAlbums((prev) =>
          prev.map((a) => (a.id === data.album.id ? data.album : a))
        );
      } else if (data.album) {
        setAlbums((prev) => [data.album, ...prev]);
      }

      setAlbumModal(null);
      router.refresh();
    } finally {
      setAlbumSaving(false);
    }
  };

  const handleDeleteAlbum = async (album: AlbumSummary) => {
    if (!window.confirm(`Hapus album "${album.title}"?`)) return;
    const res = await fetch(`/api/albums/${album.id}`, { method: "DELETE" });
    if (res.ok) {
      setAlbums((prev) => prev.filter((a) => a.id !== album.id));
      router.refresh();
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
            Admin Studio
          </h1>
          <p className="mt-1 text-xs text-zinc-400">
            Kelola katalog lagu, Music Video (.mp4), album, dan genre Corael Music.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={openCreateAlbum}
            className="flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-white transition hover:border-[#FF073A]/50 hover:bg-[#FF073A]/15"
          >
            <Plus className="h-3.5 w-3.5 text-[#FF073A]" />
            Tambah Album
          </button>
          <button
            type="button"
            onClick={openCreateSong}
            className="flex items-center gap-1.5 rounded-full bg-[#FF073A] px-5 py-2 text-xs font-semibold text-white transition hover:bg-[#ff214f] crimson-glow"
          >
            <Upload className="h-3.5 w-3.5" />
            Upload Lagu / MV
          </button>
        </div>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl p-4 glass-panel">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Total Lagu & MV</span>
            <Music className="h-4 w-4 text-[#FF073A]" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-white">
            {songs.length}
          </p>
        </div>
        <div className="rounded-2xl p-4 glass-panel">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Total Album</span>
            <Disc3 className="h-4 w-4 text-[#FF073A]" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-white">
            {albums.length}
          </p>
        </div>
        <div className="rounded-2xl p-4 glass-panel">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Artis Terdaftar</span>
            <Users className="h-4 w-4 text-[#FF073A]" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-white">
            {artistCount}
          </p>
        </div>
        <div className="rounded-2xl p-4 glass-panel">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Total Pemutaran</span>
            <TrendingUp className="h-4 w-4 text-[#FF073A]" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-white">
            {totalPlays}
          </p>
        </div>
      </div>

      {/* Songs Table */}
      <section className="rounded-3xl p-5 glass-panel">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-white">
            Daftar Lagu & MV
          </h2>
          <span className="font-mono text-xs text-zinc-500">
            {songs.length} items
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 font-mono text-[11px] uppercase tracking-wider text-zinc-400">
                <th className="pb-3 pr-4">Track</th>
                <th className="pb-3 pr-4">Artis</th>
                <th className="pb-3 pr-4">Genre</th>
                <th className="pb-3 pr-4">Album</th>
                <th className="pb-3 pr-4">Durasi</th>
                <th className="pb-3 pr-4">Plays</th>
                <th className="pb-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/6">
              {songs.map((track) => {
                const isActive = currentTrack?.id === track.id && isPlaying;
                return (
                  <tr key={track.id} className="hover:bg-white/[0.03]">
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={track.coverUrl || FALLBACK_COVER}
                          alt={track.title}
                          className="h-10 w-10 rounded-lg object-cover"
                        />
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-medium text-white">
                              {track.title}
                            </span>
                            {track.hasVideo && (
                              <span className="inline-flex items-center gap-0.5 rounded bg-[#FF073A]/20 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#FF2E5B]">
                                <Film className="h-2.5 w-2.5" />
                                MV
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 pr-4 text-xs text-zinc-300">
                      {track.artistName}
                    </td>
                    <td className="py-3 pr-4 text-xs text-zinc-400">
                      {track.genreName}
                    </td>
                    <td className="py-3 pr-4 text-xs text-zinc-400">
                      {track.albumTitles?.length
                        ? track.albumTitles.join(", ")
                        : "—"}
                    </td>
                    <td className="py-3 pr-4 font-mono text-xs text-zinc-400">
                      {formatDuration(track.durationSec)}
                    </td>
                    <td className="py-3 pr-4 font-mono text-xs text-zinc-400">
                      {track.playCount}
                    </td>
                    <td className="py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => playTrack(track, songs)}
                          className={cn(
                            "rounded-lg border px-2.5 py-1.5 text-xs font-medium transition",
                            isActive
                              ? "border-[#FF073A] bg-[#FF073A] text-white"
                              : "border-white/10 bg-white/5 text-zinc-200 hover:border-[#FF073A]/50"
                          )}
                        >
                          {isActive ? (
                            <Pause className="h-3.5 w-3.5" />
                          ) : (
                            <Play className="h-3.5 w-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditSong(track)}
                          className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-zinc-300 hover:border-amber-400/50 hover:text-amber-300"
                          title="Edit Lagu"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteSong(track)}
                          className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-zinc-400 hover:border-red-500/50 hover:text-red-300"
                          title="Hapus Lagu"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Albums Table */}
      <section className="rounded-3xl p-5 glass-panel">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-white">
            Daftar Album
          </h2>
          <span className="font-mono text-xs text-zinc-500">
            {albums.length} albums
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 font-mono text-[11px] uppercase tracking-wider text-zinc-400">
                <th className="pb-3 pr-4">Album</th>
                <th className="pb-3 pr-4">Artis</th>
                <th className="pb-3 pr-4">Tracks</th>
                <th className="pb-3 pr-4">Tahun</th>
                <th className="pb-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/6">
              {albums.map((album) => (
                <tr key={album.id} className="hover:bg-white/[0.03]">
                  <td className="py-3 pr-4">
                    <div className="flex items-center gap-3">
                      <img
                        src={album.coverUrl || FALLBACK_COVER}
                        alt={album.title}
                        className="h-10 w-10 rounded-lg object-cover"
                      />
                      <span className="font-medium text-white">{album.title}</span>
                    </div>
                  </td>
                  <td className="py-3 pr-4 text-xs text-zinc-300">
                    {album.artistName}
                  </td>
                  <td className="py-3 pr-4 font-mono text-xs text-zinc-400">
                    {album.trackCount}
                  </td>
                  <td className="py-3 pr-4 font-mono text-xs text-zinc-400">
                    {album.releaseYear ?? "—"}
                  </td>
                  <td className="py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <Link
                        href={`/admin/albums/${album.id}`}
                        className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-xs text-zinc-200 hover:border-[#FF073A]/50"
                      >
                        Kelola Lagu
                      </Link>
                      <button
                        type="button"
                        onClick={() => openEditAlbum(album)}
                        className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-zinc-300 hover:border-amber-400/50 hover:text-amber-300"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteAlbum(album)}
                        className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-zinc-400 hover:border-red-500/50 hover:text-red-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Song Modal */}
      {songModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/80 px-4 py-8 backdrop-blur-md"
          onClick={() => setSongModal(null)}
        >
          <div
            className="w-full max-w-lg rounded-3xl p-6 glass-panel"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-white">
                {songModal === "create" ? "Upload Lagu / MV Baru" : "Edit Lagu / MV"}
              </h3>
              <button
                type="button"
                onClick={() => setSongModal(null)}
                className="rounded-lg p-1 text-zinc-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveSong} className="mt-5 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-300">
                  Judul Lagu
                </label>
                <input
                  type="text"
                  required
                  value={songTitle}
                  onChange={(e) => setSongTitle(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-black/50 px-3.5 py-2 text-sm text-white focus:border-[#FF073A] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-300">
                  Nama Artis
                </label>
                <input
                  type="text"
                  required
                  value={songArtist}
                  onChange={(e) => setSongArtist(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-black/50 px-3.5 py-2 text-sm text-white focus:border-[#FF073A] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-300">
                  Genre
                </label>
                <div className="flex gap-2">
                  <select
                    value={songGenreId}
                    onChange={(e) => setSongGenreId(Number(e.target.value))}
                    className="flex-1 rounded-xl border border-white/10 bg-black/70 px-3 py-2 text-sm text-white focus:border-[#FF073A] focus:outline-none"
                  >
                    {genres.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={newGenreName}
                    onChange={(e) => setNewGenreName(e.target.value)}
                    placeholder="Genre baru..."
                    className="w-32 rounded-xl border border-white/10 bg-black/50 px-2.5 py-2 text-xs text-white focus:border-[#FF073A] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleQuickAddGenre}
                    className="rounded-xl border border-white/15 bg-white/5 px-3 text-xs font-semibold text-white hover:border-[#FF073A]"
                  >
                    +
                  </button>
                </div>
              </div>

              {albums.length > 0 && (
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-300">
                    Masukkan ke Album (Opsional)
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {albums.map((a) => {
                      const active = songAlbumIds.includes(a.id);
                      return (
                        <button
                          key={a.id}
                          type="button"
                          onClick={() =>
                            setSongAlbumIds((prev) =>
                              active
                                ? prev.filter((id) => id !== a.id)
                                : [...prev, a.id]
                            )
                          }
                          className={cn(
                            "rounded-full border px-3 py-1 text-xs transition",
                            active
                              ? "border-[#FF073A] bg-[#FF073A]/20 text-white"
                              : "border-white/10 bg-white/5 text-zinc-400"
                          )}
                        >
                          {a.title}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-300">
                  File Audio / MV (.mp3, .wav, .ogg, .m4a, .mp4, .webm)
                </label>
                <input
                  type="file"
                  accept=".mp3,.wav,.ogg,.m4a,.mp4,.webm"
                  required={songModal === "create"}
                  onChange={(e) => setSongFile(e.target.files?.[0] ?? null)}
                  className="w-full rounded-xl border border-dashed border-white/20 bg-black/40 p-2.5 text-xs text-zinc-300 file:mr-3 file:rounded-full file:border-0 file:bg-[#FF073A] file:px-3 file:py-1 file:text-xs file:font-semibold file:text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-300">
                  Cover Art (.jpg, .png, .webp)
                </label>
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp"
                  onChange={(e) => setSongCover(e.target.files?.[0] ?? null)}
                  className="w-full rounded-xl border border-dashed border-white/20 bg-black/40 p-2.5 text-xs text-zinc-300 file:mr-3 file:rounded-full file:border-0 file:bg-white/15 file:px-3 file:py-1 file:text-xs file:font-semibold file:text-white"
                />
              </div>

              {songError && <p className="text-xs text-[#FF2E5B]">{songError}</p>}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSongModal(null)}
                  className="rounded-full border border-white/10 px-4 py-2 text-xs text-zinc-300"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={songSaving}
                  className="rounded-full bg-[#FF073A] px-5 py-2 text-xs font-semibold text-white crimson-glow disabled:opacity-50"
                >
                  {songSaving ? "Mengunggah..." : "Simpan Lagu"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Album Modal */}
      {albumModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-4 backdrop-blur-md"
          onClick={() => setAlbumModal(null)}
        >
          <div
            className="w-full max-w-md rounded-3xl p-6 glass-panel"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-white">
                {albumModal === "create" ? "Tambah Album Baru" : "Edit Album"}
              </h3>
              <button
                type="button"
                onClick={() => setAlbumModal(null)}
                className="rounded-lg p-1 text-zinc-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveAlbum} className="mt-5 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-300">
                  Nama Album
                </label>
                <input
                  type="text"
                  required
                  value={albumTitle}
                  onChange={(e) => setAlbumTitle(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-black/50 px-3.5 py-2 text-sm text-white focus:border-[#FF073A] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-300">
                  Nama Artis
                </label>
                <input
                  type="text"
                  required
                  value={albumArtist}
                  onChange={(e) => setAlbumArtist(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-black/50 px-3.5 py-2 text-sm text-white focus:border-[#FF073A] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-300">
                  Tahun Rilis
                </label>
                <input
                  type="number"
                  value={albumYear}
                  onChange={(e) => setAlbumYear(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-black/50 px-3.5 py-2 text-sm text-white focus:border-[#FF073A] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-300">
                  Cover Album (.jpg, .png, .webp)
                </label>
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp"
                  onChange={(e) => setAlbumCover(e.target.files?.[0] ?? null)}
                  className="w-full rounded-xl border border-dashed border-white/20 bg-black/40 p-2.5 text-xs text-zinc-300 file:mr-3 file:rounded-full file:border-0 file:bg-[#FF073A] file:px-3 file:py-1 file:text-xs file:font-semibold file:text-white"
                />
              </div>

              {albumError && <p className="text-xs text-[#FF2E5B]">{albumError}</p>}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAlbumModal(null)}
                  className="rounded-full border border-white/10 px-4 py-2 text-xs text-zinc-300"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={albumSaving}
                  className="rounded-full bg-[#FF073A] px-5 py-2 text-xs font-semibold text-white crimson-glow disabled:opacity-50"
                >
                  {albumSaving ? "Menyimpan..." : "Simpan Album"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
