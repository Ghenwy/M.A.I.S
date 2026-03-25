/**
 * AudioService.ts — Web Audio API sound engine
 * Synthesized OS sounds via oscillators (zero external files)
 * Lazy AudioContext creation for browser autoplay policy compliance
 */

import { SettingsService } from './SettingsService';

type OscType = OscillatorType;

interface SoundNote {
  type: OscType;
  frequency: number;
  duration: number;
  gain: number;
  ramp?: 'up' | 'down';
}

type SoundName = 'boot' | 'window-open' | 'window-close' | 'notification' | 'error';

const SOUND_DEFS: Record<SoundName, SoundNote[]> = {
  boot: [
    { type: 'sine', frequency: 523, duration: 60, gain: 0.3 },
    { type: 'sine', frequency: 659, duration: 60, gain: 0.3 },
    { type: 'sine', frequency: 784, duration: 60, gain: 0.3 },
  ],
  'window-open': [
    { type: 'triangle', frequency: 440, duration: 80, gain: 0.2, ramp: 'up' },
  ],
  'window-close': [
    { type: 'triangle', frequency: 330, duration: 80, gain: 0.2, ramp: 'down' },
  ],
  notification: [
    { type: 'sine', frequency: 880, duration: 120, gain: 0.15 },
  ],
  error: [
    { type: 'sawtooth', frequency: 220, duration: 150, gain: 0.12 },
  ],
};

class AudioServiceImpl {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private enabled: boolean = true;
  private volume: number = 50;
  private unsubscribe: (() => void) | null = null;

  init(): void {
    this.enabled = SettingsService.getSync('soundEnabled') ?? true;
    this.volume = SettingsService.getSync('soundVolume') ?? 50;

    this.unsubscribe = SettingsService.subscribe((s) => {
      this.enabled = s.soundEnabled ?? true;
      this.volume = s.soundVolume ?? 50;
      if (this.masterGain) {
        this.masterGain.gain.value = this.volume / 100;
      }
    });
  }

  private ensureContext(): boolean {
    if (this.ctx) return true;
    try {
      const Ctx = window.AudioContext || (window as unknown as Record<string, unknown>).webkitAudioContext;
      if (!Ctx) return false;
      this.ctx = new (Ctx as typeof AudioContext)();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume / 100;
      this.masterGain.connect(this.ctx.destination);
      return true;
    } catch (err) {
      console.debug('[AudioService] ensureContext failed:', err instanceof Error ? err.message : String(err));
      return false;
    }
  }

  play(name: string): void {
    if (!this.enabled) return;
    const def = SOUND_DEFS[name as SoundName];
    if (!def) return;
    if (!this.ensureContext()) return;

    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master) return;

    // Respect autoplay policy: only play if context is running
    // Suspended context will be resumed on first user interaction via resumeOnGesture()
    if (ctx.state === 'suspended') {
      // Silently skip - will play after user interaction
      return;
    }

    let offset = 0;

    for (const note of def) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = note.type;
      osc.frequency.value = note.frequency;

      const baseGain = note.gain * (this.volume / 100);
      const startTime = ctx.currentTime + offset / 1000;
      const endTime = startTime + note.duration / 1000;

      if (note.ramp === 'up') {
        gain.gain.setValueAtTime(0, startTime);
        gain.gain.linearRampToValueAtTime(baseGain, endTime);
      } else if (note.ramp === 'down') {
        gain.gain.setValueAtTime(baseGain, startTime);
        gain.gain.linearRampToValueAtTime(0, endTime);
      } else {
        gain.gain.setValueAtTime(baseGain, startTime);
        gain.gain.linearRampToValueAtTime(0, endTime);
      }

      osc.connect(gain);
      gain.connect(master);
      osc.start(startTime);
      osc.stop(endTime + 0.01);
      offset += note.duration;
    }
  }

  setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(100, vol));
    if (this.masterGain) {
      this.masterGain.gain.value = this.volume / 100;
    }
    SettingsService.set('soundVolume', this.volume).catch((error: unknown) => {
      console.warn('[AudioService] Failed to persist sound volume', error);
    });
  }

  setEnabled(val: boolean): void {
    this.enabled = val;
    SettingsService.set('soundEnabled', val).catch((error: unknown) => {
      console.warn('[AudioService] Failed to persist sound enabled state', error);
    });
  }

  getEnabled(): boolean {
    return this.enabled;
  }

  getVolume(): number {
    return this.volume;
  }

  /**
   * Resume AudioContext after user gesture (required by autoplay policy)
   * Call this on first click/keydown interaction to enable audio
   */
  resumeOnGesture(): void {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch((err) => {
        console.debug('[AudioService] resumeOnGesture failed:', err instanceof Error ? err.message : String(err));
      });
    }
  }

  destroy(): void {
    this.unsubscribe?.();
    this.ctx?.close().catch((error: unknown) => {
      console.warn('[AudioService] Failed to close audio context', error);
    });
    this.ctx = null;
    this.masterGain = null;
  }
}

export const AudioService = new AudioServiceImpl();
export type { SoundName };
