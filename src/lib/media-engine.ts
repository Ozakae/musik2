"use client";

class CoraelMediaEngine {
  private videoEl: HTMLVideoElement | null = null;
  private parkingEl: HTMLElement | null = null;
  private audioCtx: AudioContext | null = null;
  private sourceNode: MediaElementAudioSourceNode | null = null;
  private analyser: AnalyserNode | null = null;

  getVideoElement(): HTMLVideoElement | null {
    if (typeof window === "undefined") return null;

    if (!this.videoEl) {
      const video = document.createElement("video");
      video.playsInline = true;
      video.crossOrigin = "anonymous";
      video.preload = "metadata";
      video.className = "w-full h-full object-contain bg-black";
      this.videoEl = video;
    }

    return this.videoEl;
  }

  mountParkingElement(el: HTMLElement | null): void {
    this.parkingEl = el;
    const video = this.getVideoElement();
    if (el && video && !video.parentElement) {
      video.className = "w-full h-full object-contain";
      el.appendChild(video);
    }
  }

  /**
   * Moves the singleton <video> directly into a visible slot (Cinema MV Stage or Mini-Video Dock)
   * or returns it to the hidden parking element without interrupting playback.
   */
  attachVideoToSlot(
    slot: HTMLElement | null,
    fitMode: "contain" | "cover" = "contain"
  ): void {
    const video = this.getVideoElement();
    if (!video) return;

    const target = slot ?? this.parkingEl;
    if (!target) return;

    const desiredClass =
      fitMode === "cover"
        ? "w-full h-full object-cover bg-black"
        : "w-full h-full object-contain bg-black";

    if (video.className !== desiredClass) {
      video.className = desiredClass;
    }

    if (video.parentElement === target) return;

    const wasPlaying = !video.paused && !video.ended;
    target.appendChild(video);

    if (wasPlaying && video.paused) {
      video.play().catch(() => {
        // Browser autoplay guard fallback
      });
    }
  }

  private createOrGetAudioContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.audioCtx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.audioCtx = new AudioCtx();
    }
    return this.audioCtx;
  }

  private connectSourceIfRunning(): void {
    const video = this.getVideoElement();
    if (!video || !this.audioCtx) return;
    if (this.audioCtx.state !== "running") return;
    if (this.sourceNode) return;

    try {
      this.sourceNode = this.audioCtx.createMediaElementSource(video);
      this.analyser = this.audioCtx.createAnalyser();
      this.analyser.fftSize = 256;
      this.analyser.smoothingTimeConstant = 0.82;

      this.sourceNode.connect(this.analyser);
      this.analyser.connect(this.audioCtx.destination);
    } catch {
      // Never block native audio playback if Web Audio fails
    }
  }

  /**
   * Must be called synchronously inside user click / keydown handlers so browser
   * unlocks AudioContext without muting native <video> audio.
   */
  unlockAudioFromGesture(): void {
    const ctx = this.createOrGetAudioContext();
    if (!ctx) return;

    if (ctx.state === "running") {
      this.connectSourceIfRunning();
      return;
    }

    ctx
      .resume()
      .then(() => {
        this.connectSourceIfRunning();
      })
      .catch(() => {
        // Keep native <video> audio path untouched while suspended
      });
  }

  ensureAudioGraph(): AnalyserNode | null {
    const ctx = this.createOrGetAudioContext();
    if (!ctx) return null;

    if (ctx.state === "running") {
      this.connectSourceIfRunning();
    } else {
      ctx
        .resume()
        .then(() => {
          this.connectSourceIfRunning();
        })
        .catch(() => {});
    }

    return this.analyser;
  }

  getAnalyserNode(): AnalyserNode | null {
    return this.analyser;
  }
}

export const mediaEngine = new CoraelMediaEngine();
