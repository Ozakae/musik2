"use client";

import Link from "next/link";
import { Disc3, Play } from "lucide-react";
import type { AlbumSummary } from "@/types/music";
import { FALLBACK_COVER } from "@/lib/format";

interface AlbumCardProps {
  album: AlbumSummary;
}

export function AlbumCard({ album }: AlbumCardProps) {
  return (
    <Link
      href={`/albums/${album.id}`}
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-white/8 bg-white/[0.03] p-3.5 transition duration-300 hover:-translate-y-1 hover:border-[#FF073A]/45 hover:bg-white/[0.06]"
    >
      <div className="relative aspect-square overflow-hidden rounded-xl bg-black">
        <img
          src={album.coverUrl || FALLBACK_COVER}
          alt={album.title}
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
        />
        <span className="absolute bottom-2.5 right-2.5 flex h-10 w-10 translate-y-2 items-center justify-center rounded-full bg-[#FF073A] text-white opacity-0 transition duration-300 group-hover:translate-y-0 group-hover:opacity-100 crimson-glow">
          <Play className="h-4 w-4 translate-x-0.5 fill-current" />
        </span>
      </div>

      <div className="mt-3">
        <h3 className="truncate font-display text-sm font-semibold text-white">
          {album.title}
        </h3>
        <p className="mt-0.5 truncate text-xs text-zinc-400">{album.artistName}</p>
        <div className="mt-2 flex items-center gap-1.5 text-[11px] text-zinc-500">
          <Disc3 className="h-3 w-3 text-[#FF073A]" />
          <span>{album.trackCount} Tracks</span>
          {album.releaseYear && <span>• {album.releaseYear}</span>}
        </div>
      </div>
    </Link>
  );
}
