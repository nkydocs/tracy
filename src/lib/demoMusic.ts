/**
 * Tracy v3.0 — Zero-dependency Web Audio API Ambient Lo-Fi Beat Engine (92 BPM).
 * Free, copyright-safe background music synced to the 2-minute Hinglish demo,
 * with automatic volume ducking while voice narration speaks.
 */

const CHORDS = [
  [261.63, 329.63, 392.0, 493.88], // Cmaj7
  [220.0, 261.63, 329.63, 392.0],  // Am7
  [174.61, 220.0, 261.63, 329.63], // Fmaj7
  [196.0, 246.94, 293.66, 329.63], // G6
];

const BASS = [130.81, 110.0, 87.31, 98.0];

export class DemoBeatEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private timer: number | null = null;
  private step = 0;
  private running = false;
  private muted = false;
  private ducked = false;
  private onBeat?: (step: number, strong: boolean) => void;

  setBeatListener(cb?: (step: number, strong: boolean) => void) {
    this.onBeat = cb;
  }

  private ensureContext() {
    if (!this.ctx) {
      const AC = (window as any).AudioContext || (window as any).webkitAudioContext;
      this.ctx = new AC();
      this.master = this.ctx!.createGain();
      this.master.gain.value = this.targetGain();
      this.master.connect(this.ctx!.destination);
    }
    if (this.ctx!.state === 'suspended') {
      this.ctx!.resume().catch(() => {});
    }
  }

  private targetGain() {
    if (this.muted) return 0;
    return this.ducked ? 0.14 : 0.28;
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.targetGain(), this.ctx.currentTime, 0.08);
    }
  }

  setDucked(ducked: boolean) {
    this.ducked = ducked;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.targetGain(), this.ctx.currentTime, 0.12);
    }
  }

  start() {
    if (this.running) return;
    try {
      this.ensureContext();
    } catch {
      return;
    }
    this.running = true;
    // 92 BPM -> eighth note = 326ms
    const stepMs = 326;
    this.tick();
    this.timer = window.setInterval(() => this.tick(), stepMs);
  }

  stop() {
    this.running = false;
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
  }

  destroy() {
    this.stop();
    try {
      this.ctx?.close();
    } catch {}
    this.ctx = null;
    this.master = null;
  }

  private tick() {
    if (!this.ctx || !this.master || !this.running) return;
    const now = this.ctx.currentTime;
    const barStep = this.step % 8;
    const barIdx = Math.floor(this.step / 8) % CHORDS.length;
    const strong = barStep === 0 || barStep === 4;

    this.onBeat?.(this.step, strong);

    if (!this.muted) {
      // Soft kick on 0 and 5
      if (barStep === 0 || barStep === 5) this.playKick(now);
      // Warm gentle clap/snare tick on 2 and 6
      if (barStep === 2 || barStep === 6) this.playHat(now, 0.11, 0.09);
      // Subtle hi-hat pulse
      if (barStep % 2 === 1) this.playHat(now, 0.04, 0.04);
      // Warm pad chord at start of every bar
      if (barStep === 0) {
        this.playChord(now, CHORDS[barIdx], 2.5);
        this.playBass(now, BASS[barIdx], 2.4);
      }
      // Gentle plucky shimmer note
      if (barStep === 3 || barStep === 7) {
        const chord = CHORDS[barIdx];
        this.playPluck(now, chord[barStep === 3 ? 2 : 3] * 2);
      }
    }

    this.step += 1;
  }

  private playKick(time: number) {
    if (!this.ctx || !this.master) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(128, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.16);
    gain.gain.setValueAtTime(0.42, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.22);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(time);
    osc.stop(time + 0.24);
  }

  private playHat(time: number, vol: number, dur: number) {
    if (!this.ctx || !this.master) return;
    const bufferSize = Math.floor(this.ctx.sampleRate * dur);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 5200;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(time);
  }

  private playChord(time: number, freqs: number[], dur: number) {
    if (!this.ctx || !this.master) return;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1100;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(0.11, time + 0.22);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);
    filter.connect(gain);
    gain.connect(this.master);

    freqs.forEach((f) => {
      const osc = this.ctx!.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = f;
      osc.connect(filter);
      osc.start(time);
      osc.stop(time + dur + 0.05);
    });
  }

  private playBass(time: number, freq: number, dur: number) {
    if (!this.ctx || !this.master) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(0.24, time + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(time);
    osc.stop(time + dur + 0.05);
  }

  private playPluck(time: number, freq: number) {
    if (!this.ctx || !this.master) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(0.075, time + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.45);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(time);
    osc.stop(time + 0.5);
  }
}
