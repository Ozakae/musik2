"use client";

import dynamic from "next/dynamic";
import { createContext, useCallback, useContext, useState } from "react";
import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import { AudioEngine } from "@/components/player/audio-engine";
import { PlayerDock } from "@/components/player/player-dock";
import { KeyboardShortcuts } from "@/components/player/keyboard-shortcuts";
import { CommandPalette } from "@/components/layout/command-palette";
import { AddToPlaylistModal } from "@/components/playlist/add-to-playlist-modal";
import type { Track } from "@/types/music";

const NowPlayingDrawer = dynamic(
  () => import("@/components/player/now-playing-drawer").then((m) => m.NowPlayingDrawer),
  { ssr: false }
);

interface PlaylistModalCtxValue {
  openAddToPlaylist: (track: Track) => void;
}

const PlaylistModalContext = createContext<PlaylistModalCtxValue>({
  openAddToPlaylist: () => {},
});

export function usePlaylistModal() {
  return useContext(PlaylistModalContext);
}

interface AppShellProps {
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
  } | null;
  children: React.ReactNode;
}

export function AppShell({ user, children }: AppShellProps) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [modalTrack, setModalTrack] = useState<Track | null>(null);

  const openCommandPalette = useCallback(() => setCmdOpen(true), []);
  const openAddToPlaylist = useCallback((track: Track) => setModalTrack(track), []);

  return (
    <PlaylistModalContext.Provider value={{ openAddToPlaylist }}>
      <div className="min-h-screen ambient-backdrop">
        <Sidebar
          isAdmin={user?.role === "admin"}
          isLoggedIn={Boolean(user)}
          mobileOpen={mobileNavOpen}
          onCloseMobile={() => setMobileNavOpen(false)}
        />

        <div className="flex min-h-screen flex-col md:pl-64">
          <Topbar
            user={user}
            onOpenMobileNav={() => setMobileNavOpen(true)}
            onOpenCommandPalette={openCommandPalette}
          />
          <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-36 pt-6 sm:px-6 lg:px-8">
            {children}
          </main>
        </div>

        {/* Persistent Zero-Interruption Media Engine, Floating Dock, Visualizer Drawer & Shortcuts */}
        <AudioEngine />
        <PlayerDock />
        <NowPlayingDrawer />
        <KeyboardShortcuts onOpenCommandPalette={openCommandPalette} />
        <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} />

        {modalTrack && (
          <AddToPlaylistModal
            track={modalTrack}
            isLoggedIn={Boolean(user)}
            onClose={() => setModalTrack(null)}
          />
        )}
      </div>
    </PlaylistModalContext.Provider>
  );
}
