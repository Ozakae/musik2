"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { LoopMode, PlaybackMode, Track, VisualizerStyle } from "@/types/music";
import { mediaEngine } from "@/lib/media-engine";

interface PlayerState {
  queue: Track[];
  currentIndex: number;
  currentTrack: Track | null;
  isPlaying: boolean;
  isBuffering: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  loopMode: LoopMode;
  isShuffle: boolean;
  isUnstoppable: boolean;
  playbackMode: PlaybackMode;
  visualizerStyle: VisualizerStyle;
  isNowPlayingOpen: boolean;
  ambientRgb: string;
  volumeToast: { visible: boolean; level: number };

  playTrack: (track: Track, queue?: Track[], preferredMode?: PlaybackMode) => void;
  playQueue: (tracks: Track[], startIndex?: number, preferredMode?: PlaybackMode) => void;
  togglePlay: () => void;
  next: (fromEnded?: boolean) => void;
  prev: () => void;
  seek: (seconds: number) => void;
  setVolume: (volume: number, showToast?: boolean) => void;
  toggleMute: () => void;
  cycleLoopMode: () => void;
  toggleShuffle: () => void;
  toggleUnstoppable: () => void;
  setPlaybackMode: (mode: PlaybackMode) => void;
  togglePlaybackMode: () => void;
  setVisualizerStyle: (style: VisualizerStyle) => void;
  openNowPlaying: () => void;
  closeNowPlaying: () => void;
  toggleNowPlaying: () => void;
  setAmbientRgb: (rgb: string) => void;
  syncMediaState: (patch: Partial<Pick<PlayerState, "isPlaying" | "isBuffering" | "currentTime" | "duration">>) => void;
}

let toastTimer: ReturnType<typeof setTimeout> | null = null;

function pickRandomIndex(length: number, excludeIndex: number): number {
  if (length <= 1) return 0;
  let nextIdx = Math.floor(Math.random() * length);
  if (nextIdx === excludeIndex) {
    nextIdx = (excludeIndex + 1) % length;
  }
  return nextIdx;
}

export const usePlayerStore = create<PlayerState>()(
  persist(
    (set, get) => ({
      queue: [],
      currentIndex: -1,
      currentTrack: null,
      isPlaying: false,
      isBuffering: false,
      currentTime: 0,
      duration: 0,
      volume: 0.85,
      isMuted: false,
      loopMode: "off",
      isShuffle: false,
      isUnstoppable: false,
      playbackMode: "song",
      visualizerStyle: "bars",
      isNowPlayingOpen: false,
      ambientRgb: "255 7 58",
      volumeToast: { visible: false, level: 85 },

      playTrack: (track, queue, preferredMode) => {
        mediaEngine.unlockAudioFromGesture();
        const state = get();
        if (state.currentTrack?.id === track.id && !preferredMode) {
          state.togglePlay();
          return;
        }

        const video = mediaEngine.getVideoElement();
        if (video) {
          video.volume = state.volume;
          video.muted = state.isMuted;
        }

        const nextQueue = queue && queue.length > 0 ? queue : [track];
        const foundIdx = nextQueue.findIndex((t) => t.id === track.id);
        const startIdx = foundIdx >= 0 ? foundIdx : 0;

        const nextMode: PlaybackMode = track.hasVideo
          ? preferredMode ?? state.playbackMode
          : "song";

        set({
          queue: nextQueue,
          currentIndex: startIdx,
          currentTrack: track,
          playbackMode: nextMode,
          currentTime: 0,
          duration: track.durationSec ?? 0,
          isBuffering: true,
          isPlaying: true,
          isNowPlayingOpen: preferredMode === "video" ? true : state.isNowPlayingOpen,
        });
      },

      playQueue: (tracks, startIndex = 0, preferredMode) => {
        if (!tracks.length) return;
        mediaEngine.unlockAudioFromGesture();
        const state = get();
        const video = mediaEngine.getVideoElement();
        if (video) {
          video.volume = state.volume;
          video.muted = state.isMuted;
        }

        const safeIndex = Math.max(0, Math.min(startIndex, tracks.length - 1));
        const track = tracks[safeIndex];
        const nextMode: PlaybackMode = track.hasVideo
          ? preferredMode ?? state.playbackMode
          : "song";

        set({
          queue: tracks,
          currentIndex: safeIndex,
          currentTrack: track,
          playbackMode: nextMode,
          currentTime: 0,
          duration: track.durationSec ?? 0,
          isBuffering: true,
          isPlaying: true,
          isNowPlayingOpen: preferredMode === "video" ? true : state.isNowPlayingOpen,
        });
      },

      togglePlay: () => {
        mediaEngine.unlockAudioFromGesture();
        const video = mediaEngine.getVideoElement();
        if (!video || !get().currentTrack) return;

        mediaEngine.ensureAudioGraph();
        if (video.paused) {
          video.play().catch(() => {});
        } else {
          video.pause();
        }
      },

      next: (fromEnded = false) => {
        const { queue, currentIndex, loopMode, isShuffle, isUnstoppable, playbackMode } = get();
        if (!queue.length) return;

        if (fromEnded && loopMode === "single") {
          const video = mediaEngine.getVideoElement();
          if (video) {
            video.currentTime = 0;
            video.play().catch(() => {});
          }
          return;
        }

        let targetIdx: number;
        if (isShuffle && queue.length > 1) {
          targetIdx = pickRandomIndex(queue.length, currentIndex);
        } else {
          const candidate = currentIndex + 1;
          if (candidate >= queue.length) {
            if (isUnstoppable || loopMode === "playlist") {
              targetIdx = 0;
            } else {
              if (fromEnded) {
                set({ isPlaying: false, currentTime: 0 });
              }
              return;
            }
          } else {
            targetIdx = candidate;
          }
        }

        const nextTrack = queue[targetIdx];
        set({
          currentIndex: targetIdx,
          currentTrack: nextTrack,
          playbackMode: nextTrack.hasVideo ? playbackMode : "song",
          currentTime: 0,
          duration: nextTrack.durationSec ?? 0,
          isBuffering: true,
          isPlaying: true,
        });
      },

      prev: () => {
        const { queue, currentIndex, currentTime, loopMode, isUnstoppable, playbackMode } = get();
        const video = mediaEngine.getVideoElement();
        if (video && currentTime > 3) {
          video.currentTime = 0;
          return;
        }
        if (!queue.length) return;

        let targetIdx = currentIndex - 1;
        if (targetIdx < 0) {
          targetIdx = isUnstoppable || loopMode === "playlist" ? queue.length - 1 : 0;
        }

        const prevTrack = queue[targetIdx];
        set({
          currentIndex: targetIdx,
          currentTrack: prevTrack,
          playbackMode: prevTrack.hasVideo ? playbackMode : "song",
          currentTime: 0,
          duration: prevTrack.durationSec ?? 0,
          isBuffering: true,
          isPlaying: true,
        });
      },

      seek: (seconds) => {
        const video = mediaEngine.getVideoElement();
        if (!video || !Number.isFinite(seconds)) return;
        const clamped = Math.max(0, Math.min(seconds, video.duration || get().duration || 0));
        video.currentTime = clamped;
        set({ currentTime: clamped });
      },

      setVolume: (volume, showToast = false) => {
        const clamped = Math.max(0, Math.min(1, volume));
        const video = mediaEngine.getVideoElement();
        if (video) {
          video.volume = clamped;
          video.muted = clamped === 0;
        }

        if (showToast) {
          if (toastTimer) clearTimeout(toastTimer);
          set({
            volume: clamped,
            isMuted: clamped === 0,
            volumeToast: { visible: true, level: Math.round(clamped * 100) },
          });
          toastTimer = setTimeout(() => {
            set((s) => ({ volumeToast: { ...s.volumeToast, visible: false } }));
          }, 1200);
        } else {
          set({ volume: clamped, isMuted: clamped === 0 });
        }
      },

      toggleMute: () => {
        const { isMuted, volume } = get();
        const video = mediaEngine.getVideoElement();
        const nextMuted = !isMuted;
        if (video) {
          video.muted = nextMuted;
          if (!nextMuted && video.volume === 0) {
            video.volume = volume > 0 ? volume : 0.7;
          }
        }
        set({
          isMuted: nextMuted,
          volume: !nextMuted && volume === 0 ? 0.7 : volume,
        });
      },

      cycleLoopMode: () => {
        const order: LoopMode[] = ["off", "playlist", "single"];
        const current = get().loopMode;
        const next = order[(order.indexOf(current) + 1) % order.length];
        set({ loopMode: next });
      },

      toggleShuffle: () => set((s) => ({ isShuffle: !s.isShuffle })),

      toggleUnstoppable: () => set((s) => ({ isUnstoppable: !s.isUnstoppable })),

      setPlaybackMode: (mode) => {
        const track = get().currentTrack;
        if (mode === "video" && !track?.hasVideo) return;
        set({ playbackMode: mode });
      },

      togglePlaybackMode: () => {
        const { currentTrack, playbackMode } = get();
        if (!currentTrack?.hasVideo) return;
        set({ playbackMode: playbackMode === "song" ? "video" : "song" });
      },

      setVisualizerStyle: (style) => set({ visualizerStyle: style }),

      openNowPlaying: () => set({ isNowPlayingOpen: true }),
      closeNowPlaying: () => set({ isNowPlayingOpen: false }),
      toggleNowPlaying: () => set((s) => ({ isNowPlayingOpen: !s.isNowPlayingOpen })),

      setAmbientRgb: (rgb) => set({ ambientRgb: rgb }),

      syncMediaState: (patch) => set(patch),
    }),
    {
      name: "corael-player-prefs-v1",
      partialize: (state) => ({
        volume: state.volume,
        isMuted: state.isMuted,
        loopMode: state.loopMode,
        isShuffle: state.isShuffle,
        isUnstoppable: state.isUnstoppable,
        visualizerStyle: state.visualizerStyle,
      }),
    }
  )
);
