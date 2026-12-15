"use client";

import { useEffect } from "react";
import { usePlayerStore } from "@/store/player-store";

interface KeyboardShortcutsProps {
  onOpenCommandPalette: () => void;
}

export function KeyboardShortcuts({ onOpenCommandPalette }: KeyboardShortcutsProps) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Command Palette shortcut works everywhere
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onOpenCommandPalette();
        return;
      }

      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target?.isContentEditable) {
        return;
      }

      const store = usePlayerStore.getState();

      switch (e.code) {
        case "Space":
          if (store.currentTrack) {
            e.preventDefault();
            store.togglePlay();
          }
          break;
        case "ArrowRight":
          if (store.currentTrack) {
            e.preventDefault();
            store.seek(store.currentTime + 5);
          }
          break;
        case "ArrowLeft":
          if (store.currentTrack) {
            e.preventDefault();
            store.seek(Math.max(0, store.currentTime - 5));
          }
          break;
        case "ArrowUp":
          if (store.currentTrack) {
            e.preventDefault();
            store.setVolume(store.volume + 0.1, true);
          }
          break;
        case "ArrowDown":
          if (store.currentTrack) {
            e.preventDefault();
            store.setVolume(store.volume - 0.1, true);
          }
          break;
        case "KeyN":
          if (store.currentTrack) {
            e.preventDefault();
            store.next(false);
          }
          break;
        case "KeyP":
          if (store.currentTrack) {
            e.preventDefault();
            store.prev();
          }
          break;
        case "KeyM":
          if (store.currentTrack) {
            e.preventDefault();
            store.toggleMute();
          }
          break;
        case "KeyF":
          if (store.currentTrack) {
            e.preventDefault();
            store.toggleNowPlaying();
          }
          break;
        case "KeyV":
          if (store.currentTrack?.hasVideo) {
            e.preventDefault();
            store.togglePlaybackMode();
          }
          break;
        case "Escape":
          if (store.isNowPlayingOpen) {
            e.preventDefault();
            store.closeNowPlaying();
          }
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onOpenCommandPalette]);

  return null;
}
