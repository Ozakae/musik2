"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Check, ListMusic, Plus, X } from "lucide-react";
import type { PlaylistSummary, Track } from "@/types/music";
import { FALLBACK_COVER } from "@/lib/format";

interface AddToPlaylistModalProps {
  track: Track;
  isLoggedIn: boolean;
  onClose: () => void;
}

export function AddToPlaylistModal({
  track,
  isLoggedIn,
  onClose,
}: AddToPlaylistModalProps) {
  const [playlists, setPlaylists] = useState<PlaylistSummary[]>([]);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [loading, setLoading] = useState(isLoggedIn);
  const [saving, setSaving] = useState(false);
  const [newName, setNewName] = useState("");
  const [creating, setCreating] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!isLoggedIn) {
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/playlists?songId=${track.id}`);
        if (res.ok && !cancelled) {
          const data = await res.json();
          setPlaylists(data.playlists ?? []);
          setSelectedIds(data.memberPlaylistIds ?? []);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isLoggedIn, track.id]);

  const togglePlaylist = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleQuickCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setCreating(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/playlists", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newName.trim() }),
      });
      const data = await res.json();
      if (res.ok && data.playlist) {
        setPlaylists((prev) => [data.playlist, ...prev]);
        setSelectedIds((prev) => [...prev, data.playlist.id]);
        setNewName("");
      } else {
        setFeedback(data.error ?? "Gagal membuat playlist.");
      }
    } finally {
      setCreating(false);
    }
  };

  const handleSave = async () => {
    if (selectedIds.length === 0) {
      setFeedback("Pilih minimal satu playlist.");
      return;
    }
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/playlists/${selectedIds[0]}/songs`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          songId: track.id,
          playlistIds: selectedIds,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        onClose();
      } else {
        setFeedback(data.error ?? "Gagal menyimpan ke playlist.");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-3xl p-6 glass-panel"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={track.coverUrl || FALLBACK_COVER}
              alt={track.title}
              className="h-12 w-12 rounded-xl object-cover"
            />
            <div className="min-w-0">
              <h3 className="font-display text-base font-bold text-white">
                Simpan ke Playlist
              </h3>
              <p className="truncate text-xs text-zinc-400">
                {track.title} — {track.artistName}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-zinc-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {!isLoggedIn ? (
          <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.03] p-5 text-center">
            <ListMusic className="mx-auto h-8 w-8 text-[#FF073A]" />
            <p className="mt-3 text-sm font-medium text-white">
              Masuk untuk membuat & menyimpan playlist
            </p>
            <p className="mt-1 text-xs text-zinc-400">
              Guest bebas memutar lagu & MV, sedangkan playlist tersimpan ke akunmu.
            </p>
            <div className="mt-4 flex justify-center gap-2">
              <Link
                href="/login"
                onClick={onClose}
                className="rounded-full bg-[#FF073A] px-5 py-2 text-xs font-semibold text-white crimson-glow"
              >
                Login Sekarang
              </Link>
              <Link
                href="/register"
                onClick={onClose}
                className="rounded-full border border-white/15 bg-white/5 px-5 py-2 text-xs font-semibold text-zinc-200"
              >
                Daftar
              </Link>
            </div>
          </div>
        ) : (
          <>
            <form onSubmit={handleQuickCreate} className="mt-5 flex gap-2">
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Buat playlist baru cepat..."
                className="flex-1 rounded-xl border border-white/10 bg-black/50 px-3 py-2 text-xs text-white placeholder:text-zinc-500 focus:border-[#FF073A] focus:outline-none"
              />
              <button
                type="submit"
                disabled={creating || !newName.trim()}
                className="flex items-center gap-1 rounded-xl border border-[#FF073A]/40 bg-[#FF073A]/15 px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#FF073A] disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" />
                Buat
              </button>
            </form>

            <div className="mt-4 max-h-60 space-y-2 overflow-y-auto pr-1">
              {loading ? (
                <p className="py-6 text-center text-xs text-zinc-500">
                  Memuat playlist...
                </p>
              ) : playlists.length === 0 ? (
                <p className="py-6 text-center text-xs text-zinc-400">
                  Kamu belum punya playlist. Buat satu di atas!
                </p>
              ) : (
                playlists.map((pl) => {
                  const checked = selectedIds.includes(pl.id);
                  return (
                    <button
                      key={pl.id}
                      type="button"
                      onClick={() => togglePlaylist(pl.id)}
                      className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition ${
                        checked
                          ? "border-[#FF073A]/60 bg-[#FF073A]/15"
                          : "border-white/10 bg-white/[0.03] hover:bg-white/[0.06]"
                      }`}
                    >
                      <div>
                        <p className="text-sm font-medium text-white">{pl.name}</p>
                        <p className="text-[11px] text-zinc-400">
                          {pl.trackCount} lagu
                        </p>
                      </div>
                      <span
                        className={`flex h-5 w-5 items-center justify-center rounded-md border ${
                          checked
                            ? "border-[#FF073A] bg-[#FF073A] text-white"
                            : "border-white/25 bg-black/40"
                        }`}
                      >
                        {checked && <Check className="h-3.5 w-3.5" />}
                      </span>
                    </button>
                  );
                })
              )}
            </div>

            {feedback && (
              <p className="mt-3 text-center text-xs text-[#FF2E5B]">{feedback}</p>
            )}

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-full border border-white/10 px-4 py-2 text-xs font-medium text-zinc-300 hover:bg-white/5"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={saving || playlists.length === 0}
                onClick={handleSave}
                className="rounded-full bg-[#FF073A] px-5 py-2 text-xs font-semibold text-white transition hover:bg-[#ff214f] disabled:opacity-50 crimson-glow"
              >
                {saving ? "Menyimpan..." : "Simpan ke Playlist"}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
