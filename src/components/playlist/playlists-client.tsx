"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ListMusic, Pencil, Plus, Trash2, X } from "lucide-react";
import type { PlaylistSummary } from "@/types/music";
import { FALLBACK_COVER } from "@/lib/format";

interface PlaylistsClientProps {
  initialPlaylists: PlaylistSummary[];
}

export function PlaylistsClient({ initialPlaylists }: PlaylistsClientProps) {
  const router = useRouter();
  const [playlists, setPlaylists] = useState<PlaylistSummary[]>(initialPlaylists);
  const [modalMode, setModalMode] = useState<"create" | "edit" | null>(null);
  const [editing, setEditing] = useState<PlaylistSummary | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const openCreate = () => {
    setModalMode("create");
    setEditing(null);
    setName("");
    setDescription("");
    setError(null);
  };

  const openEdit = (pl: PlaylistSummary) => {
    setModalMode("edit");
    setEditing(pl);
    setName(pl.name);
    setDescription(pl.description ?? "");
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    setError(null);

    try {
      if (modalMode === "create") {
        const res = await fetch("/api/playlists", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: name.trim(),
            description: description.trim() || null,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error ?? "Gagal membuat playlist.");
        } else {
          setPlaylists((prev) => [data.playlist, ...prev]);
          setModalMode(null);
          router.refresh();
        }
      } else if (modalMode === "edit" && editing) {
        const res = await fetch(`/api/playlists/${editing.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: name.trim(),
            description: description.trim() || null,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error ?? "Gagal mengubah playlist.");
        } else {
          setPlaylists((prev) =>
            prev.map((p) =>
              p.id === editing.id
                ? { ...p, name: name.trim(), description: description.trim() || null }
                : p
            )
          );
          setModalMode(null);
          router.refresh();
        }
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (pl: PlaylistSummary) => {
    if (!window.confirm(`Hapus playlist "${pl.name}"?`)) return;
    const res = await fetch(`/api/playlists/${pl.id}`, { method: "DELETE" });
    if (res.ok) {
      setPlaylists((prev) => prev.filter((item) => item.id !== pl.id));
      router.refresh();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
            My Playlists
          </h1>
          <p className="mt-1 text-xs text-zinc-400">
            Kurasi lagu dan Music Video favoritmu dalam koleksi pribadi.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="flex items-center gap-2 rounded-full bg-[#FF073A] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#ff214f] crimson-glow"
        >
          <Plus className="h-4 w-4" />
          Buat Playlist Baru
        </button>
      </div>

      {playlists.length === 0 ? (
        <div className="rounded-3xl p-12 text-center glass-panel">
          <ListMusic className="mx-auto h-10 w-10 text-[#FF073A]" />
          <p className="mt-3 font-display text-base font-semibold text-white">
            Kamu belum memiliki playlist
          </p>
          <p className="mt-1 text-xs text-zinc-400">
            Buat playlist pertama atau klik tombol Playlist pada kartu lagu mana pun.
          </p>
          <button
            type="button"
            onClick={openCreate}
            className="mt-5 rounded-full bg-[#FF073A] px-5 py-2 text-xs font-semibold text-white crimson-glow"
          >
            + Buat Sekarang
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {playlists.map((pl) => (
            <div
              key={pl.id}
              className="group flex flex-col justify-between rounded-2xl border border-white/10 bg-white/[0.03] p-4 transition hover:border-[#FF073A]/45 hover:bg-white/[0.06]"
            >
              <Link href={`/playlists/${pl.id}`} className="flex items-center gap-4">
                <img
                  src={pl.coverUrls[0] || FALLBACK_COVER}
                  alt={pl.name}
                  className="h-16 w-16 shrink-0 rounded-xl object-cover border border-white/10"
                />
                <div className="min-w-0">
                  <h3 className="truncate font-display text-base font-semibold text-white group-hover:text-[#FF2E5B]">
                    {pl.name}
                  </h3>
                  <p className="mt-0.5 truncate text-xs text-zinc-400">
                    {pl.description || "Tanpa deskripsi"}
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-zinc-500">
                    {pl.trackCount} Tracks
                  </p>
                </div>
              </Link>

              <div className="mt-4 flex items-center justify-end gap-2 border-t border-white/8 pt-3">
                <button
                  type="button"
                  onClick={() => openEdit(pl)}
                  className="flex items-center gap-1 rounded-full border border-white/10 px-3 py-1 text-xs text-zinc-300 transition hover:border-white/25 hover:text-white"
                >
                  <Pencil className="h-3 w-3" />
                  Rename
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(pl)}
                  className="flex items-center gap-1 rounded-full border border-white/10 px-3 py-1 text-xs text-zinc-400 transition hover:border-red-500/50 hover:bg-red-500/15 hover:text-red-300"
                >
                  <Trash2 className="h-3 w-3" />
                  Hapus
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalMode && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-4 backdrop-blur-md"
          onClick={() => setModalMode(null)}
        >
          <div
            className="w-full max-w-md rounded-3xl p-6 glass-panel"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-white">
                {modalMode === "create" ? "Buat Playlist Baru" : "Edit Playlist"}
              </h3>
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="rounded-lg p-1 text-zinc-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                  Nama Playlist
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Contoh: Midnight Vocaloid Mix"
                  className="w-full rounded-xl border border-white/10 bg-black/50 px-3.5 py-2.5 text-sm text-white focus:border-[#FF073A] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                  Deskripsi (Opsional)
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Catatan singkat tentang mood playlist ini..."
                  className="w-full rounded-xl border border-white/10 bg-black/50 px-3.5 py-2.5 text-sm text-white focus:border-[#FF073A] focus:outline-none"
                />
              </div>

              {error && <p className="text-xs text-[#FF2E5B]">{error}</p>}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalMode(null)}
                  className="rounded-full border border-white/10 px-4 py-2 text-xs font-medium text-zinc-300"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-full bg-[#FF073A] px-5 py-2 text-xs font-semibold text-white crimson-glow disabled:opacity-50"
                >
                  {saving ? "Menyimpan..." : "Simpan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
