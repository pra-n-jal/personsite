// Subtle paper friction synthesis tied to horizontal wall velocity
export class WallAudio {
  private ctx: AudioContext | null = null;
  private ready = false;
  public muted = false;
  private frictionGain: GainNode | null = null;
  private frictionFilter: BiquadFilterNode | null = null;
  private masterGain: GainNode | null = null;

  init() {
    if (this.ready || typeof window === "undefined") return;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;

      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.muted ? 0 : 0.75, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);

      const len = this.ctx.sampleRate * 2;
      const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const channel = buffer.getChannelData(0);

      let b0 = 0,
        b1 = 0,
        b2 = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.969 * b2 + white * 0.153852;
        channel[i] = (b0 + b1 + b2) * 0.08;
      }

      const src = this.ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;

      this.frictionFilter = this.ctx.createBiquadFilter();
      this.frictionFilter.type = "lowpass";
      this.frictionFilter.frequency.setValueAtTime(400, this.ctx.currentTime);

      this.frictionGain = this.ctx.createGain();
      this.frictionGain.gain.setValueAtTime(0.0001, this.ctx.currentTime);

      src.connect(this.frictionFilter);
      this.frictionFilter.connect(this.frictionGain);
      this.frictionGain.connect(this.masterGain);
      src.start();

      this.ready = true;
    } catch {
      this.ready = true;
    }
  }

  play() {
    if (!this.ready) this.init();
    if (this.ctx?.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }

  toggle(): boolean {
    this.muted = !this.muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.75, this.ctx.currentTime, 0.05);
    }
    return this.muted;
  }

  updateVelocity(velocity: number) {
    if (!this.ready || !this.frictionGain || !this.frictionFilter || !this.ctx || this.muted) return;
    const speed = Math.min(Math.abs(velocity) / 900, 1);
    const targetGain = speed * 0.06;
    const targetFreq = 260 + speed * 950;
    this.frictionGain.gain.setTargetAtTime(Math.max(0.0001, targetGain), this.ctx.currentTime, 0.05);
    this.frictionFilter.frequency.setTargetAtTime(targetFreq, this.ctx.currentTime, 0.05);
  }

  destroy() {
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
