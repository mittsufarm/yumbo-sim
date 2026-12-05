import { getYumboModel } from '../config/yumboModels';
import { telemetryRuntime } from '../stores/runtimeRefs';
import { useGameStore } from '../stores/useGameStore';
import { useSettingsStore } from '../stores/useSettingsStore';

class AudioController {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private engineGain: GainNode | null = null;
  private engineOsc: OscillatorNode | null = null;
  private engineSubOsc: OscillatorNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private hydraulicGain: GainNode | null = null;
  private hydraulicOsc: OscillatorNode | null = null;
  private trackGain: GainNode | null = null;
  private trackNoiseSource: AudioBufferSourceNode | null = null;
  private lastDigSoundAt = 0;
  private lastDropSoundAt = 0;
  private lastCollisionSoundAt = 0;
  private activeOneShots = 0;
  private initialized = false;

  unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.setupGraph();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  private setupGraph(): void {
    if (!this.ctx || this.initialized) return;
    this.initialized = true;
    const ctx = this.ctx;

    this.masterGain = ctx.createGain();
    this.masterGain.gain.value = 0;
    this.masterGain.connect(ctx.destination);

    // Diesel engine idle + load synth
    this.engineFilter = ctx.createBiquadFilter();
    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.value = 180;

    this.engineGain = ctx.createGain();
    this.engineGain.gain.value = 0.14;

    this.engineOsc = ctx.createOscillator();
    this.engineOsc.type = 'sawtooth';
    this.engineOsc.frequency.value = 46;

    this.engineSubOsc = ctx.createOscillator();
    this.engineSubOsc.type = 'triangle';
    this.engineSubOsc.frequency.value = 23;

    this.engineOsc.connect(this.engineFilter);
    this.engineSubOsc.connect(this.engineFilter);
    this.engineFilter.connect(this.engineGain);
    this.engineGain.connect(this.masterGain);

    this.engineOsc.start();
    this.engineSubOsc.start();

    // Hydraulic pump whine
    this.hydraulicOsc = ctx.createOscillator();
    this.hydraulicOsc.type = 'sine';
    this.hydraulicOsc.frequency.value = 260;

    const hydraulicFilter = ctx.createBiquadFilter();
    hydraulicFilter.type = 'bandpass';
    hydraulicFilter.frequency.value = 480;
    hydraulicFilter.Q.value = 1.8;

    this.hydraulicGain = ctx.createGain();
    this.hydraulicGain.gain.value = 0;

    this.hydraulicOsc.connect(hydraulicFilter);
    hydraulicFilter.connect(this.hydraulicGain);
    this.hydraulicGain.connect(this.masterGain);
    this.hydraulicOsc.start();

    // Crawler track noise loop
    const bufferSize = ctx.sampleRate;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (i % 1800 < 400 ? 0.9 : 0.25);
    }

    this.trackNoiseSource = ctx.createBufferSource();
    this.trackNoiseSource.buffer = buffer;
    this.trackNoiseSource.loop = true;

    const trackFilter = ctx.createBiquadFilter();
    trackFilter.type = 'lowpass';
    trackFilter.frequency.value = 340;

    this.trackGain = ctx.createGain();
    this.trackGain.gain.value = 0;

    this.trackNoiseSource.connect(trackFilter);
    trackFilter.connect(this.trackGain);
    this.trackGain.connect(this.masterGain);
    this.trackNoiseSource.start();

    document.addEventListener('visibilitychange', () => {
      if (!this.ctx) return;
      if (document.hidden) {
        void this.ctx.suspend();
      } else {
        void this.ctx.resume();
      }
    });
  }

  update(_dt: number): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;

    const { masterVolume, muted, selectedModelId } = useSettingsStore.getState();
    const { screen, playStatus } = useGameStore.getState();
    const isElectric = getYumboModel(selectedModelId).powerSource === 'electric';

    const active =
      !muted && (screen === 'title' || (screen === 'playing' && playStatus === 'running'));
    const targetMaster = active ? masterVolume * (screen === 'title' ? 0.3 : 1.0) : 0;

    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(targetMaster, now, 0.08);

    const workLoad = telemetryRuntime.totalWorkLoad;
    const trackSpeed =
      (Math.abs(telemetryRuntime.trackSpeeds.left) +
        Math.abs(telemetryRuntime.trackSpeeds.right)) *
      0.5;
    const load = Math.min(1, workLoad + trackSpeed * 0.6);

    if (this.engineOsc && this.engineSubOsc && this.engineFilter && this.engineGain) {
      if (isElectric) {
        // Quiet brushless DC motor hum (near-silent at idle, smooth whine under load)
        this.engineOsc.frequency.setTargetAtTime(145 + load * 145, now, 0.08);
        this.engineSubOsc.frequency.setTargetAtTime(72.5 + load * 72.5, now, 0.08);
        this.engineFilter.frequency.setTargetAtTime(220 + load * 320, now, 0.08);
        this.engineGain.gain.setTargetAtTime(0.014 + load * 0.048, now, 0.08);
      } else {
        const pitchMult = 0.88 + load * 0.45;
        this.engineOsc.frequency.setTargetAtTime(46 * pitchMult, now, 0.08);
        this.engineSubOsc.frequency.setTargetAtTime(23 * pitchMult, now, 0.08);
        this.engineFilter.frequency.setTargetAtTime(160 + load * 260, now, 0.08);
        this.engineGain.gain.setTargetAtTime(0.11 + load * 0.09, now, 0.08);
      }
    }

    if (this.hydraulicGain && this.hydraulicOsc) {
      const hydScale = isElectric ? 0.06 : 0.085;
      this.hydraulicGain.gain.setTargetAtTime(workLoad > 0.03 ? workLoad * hydScale : 0, now, 0.06);
      this.hydraulicOsc.frequency.setTargetAtTime((isElectric ? 290 : 240) + workLoad * 180, now, 0.06);
    }

    if (this.trackGain) {
      const trackScale = isElectric ? 0.075 : 0.14;
      this.trackGain.gain.setTargetAtTime(trackSpeed > 0.04 ? trackSpeed * trackScale : 0, now, 0.07);
    }
  }

  private canPlayOneShot(): boolean {
    if (!this.ctx || this.ctx.state !== 'running') return false;
    const { muted, seVolume, masterVolume } = useSettingsStore.getState();
    return !muted && seVolume > 0.01 && masterVolume > 0.01 && this.activeOneShots < 4;
  }

  private getSeLevel(): number {
    const { masterVolume, seVolume } = useSettingsStore.getState();
    return masterVolume * seVolume;
  }

  playDig(): void {
    const nowMs = performance.now();
    if (nowMs - this.lastDigSoundAt < 220 || !this.canPlayOneShot() || !this.ctx) return;
    this.lastDigSoundAt = nowMs;
    this.playNoiseBurst(0.16, 420, 0.18 * this.getSeLevel());
  }

  playSoilDrop(): void {
    const nowMs = performance.now();
    if (nowMs - this.lastDropSoundAt < 180 || !this.canPlayOneShot() || !this.ctx) return;
    this.lastDropSoundAt = nowMs;
    this.playNoiseBurst(0.11, 260, 0.12 * this.getSeLevel());
  }

  playCollision(): void {
    const nowMs = performance.now();
    if (nowMs - this.lastCollisionSoundAt < 400 || !this.canPlayOneShot() || !this.ctx) return;
    this.lastCollisionSoundAt = nowMs;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    this.activeOneShots++;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.22);
    gain.gain.setValueAtTime(0.24 * this.getSeLevel(), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.25);
    osc.onended = () => {
      this.activeOneShots = Math.max(0, this.activeOneShots - 1);
    };
    triggerHaptic([35, 30, 50]);
  }

  playModeSwitch(): void {
    if (!this.canPlayOneShot() || !this.ctx) return;
    this.playTone(520, 680, 0.09, 0.12 * this.getSeLevel());
    triggerHaptic(15);
  }

  playTargetTick(): void {
    if (!this.canPlayOneShot() || !this.ctx) return;
    this.playTone(660, 740, 0.06, 0.09 * this.getSeLevel());
  }

  playTargetComplete(): void {
    if (!this.canPlayOneShot() || !this.ctx) return;
    this.playTone(660, 990, 0.18, 0.18 * this.getSeLevel());
    triggerHaptic(25);
  }

  playMissionClear(): void {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const { muted } = useSettingsStore.getState();
    if (muted) return;
    const lvl = 0.2 * this.getSeLevel();
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      setTimeout(() => this.playTone(freq, freq, 0.22, lvl), i * 95);
    });
    triggerHaptic([40, 40, 80]);
  }

  playMissionFail(): void {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const { muted } = useSettingsStore.getState();
    if (muted) return;
    const lvl = 0.2 * this.getSeLevel();
    [330, 262, 196].forEach((freq, i) => {
      setTimeout(() => this.playTone(freq, freq * 0.92, 0.25, lvl), i * 140);
    });
  }

  private playTone(fStart: number, fEnd: number, duration: number, volume: number): void {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    this.activeOneShots++;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(fStart, now);
    osc.frequency.linearRampToValueAtTime(fEnd, now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.01);
    osc.onended = () => {
      this.activeOneShots = Math.max(0, this.activeOneShots - 1);
    };
  }

  private playNoiseBurst(duration: number, cutoff: number, volume: number): void {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const length = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const ch = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      ch[i] = Math.random() * 2 - 1;
    }
    this.activeOneShots++;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.onended = () => {
      this.activeOneShots = Math.max(0, this.activeOneShots - 1);
    };
  }
}

export function triggerHaptic(pattern: number | number[]): void {
  const { hapticsEnabled } = useSettingsStore.getState();
  if (!hapticsEnabled) return;
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(pattern);
    } catch {
      // Ignore unsupported environments
    }
  }
}

export const audioController = new AudioController();
