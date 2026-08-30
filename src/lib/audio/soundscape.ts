// Pure Web Audio API Synthesizer for Ambient Journaling Sanctuary
// Zero external audio files required — generates rich organic soundscapes in real-time

type SoundscapeType = 'rain' | 'hearth' | 'zen' | 'off';

class SoundscapeEngine {
  private ctx: AudioContext | null = null;
  private currentMode: SoundscapeType = 'off';
  private masterGain: GainNode | null = null;
  private volume: number = 0.35;
  private activeNodes: { stop?: () => void; disconnect: () => void }[] = [];

  private initContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.setValueAtTime(this.volume, this.ctx.currentTime);
        this.masterGain.connect(this.ctx.destination);
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  public setVolume(val: number) {
    this.volume = Math.max(0, Math.min(1, val));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.05);
    }
  }

  public getVolume(): number {
    return this.volume;
  }

  public getMode(): SoundscapeType {
    return this.currentMode;
  }

  public stop() {
    this.activeNodes.forEach(node => {
      try {
        if (node.stop) node.stop();
        node.disconnect();
      } catch (e) {
        // ignore cleanup error
      }
    });
    this.activeNodes = [];
    this.currentMode = 'off';
  }

  public play(mode: SoundscapeType) {
    this.initContext();
    if (!this.ctx || !this.masterGain) return;

    this.stop();
    if (mode === 'off') return;

    this.currentMode = mode;

    if (mode === 'rain') {
      this.startRainSynth();
    } else if (mode === 'hearth') {
      this.startHearthSynth();
    } else if (mode === 'zen') {
      this.startZenHarmonics();
    }
  }

  // 1. Organic Rain & Mist: Low-pass filtered noise with modulated resonance
  private startRainSynth() {
    if (!this.ctx || !this.masterGain) return;

    const bufferSize = 2 * this.ctx.sampleRate;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);

    let lastOut = 0.0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      output[i] = (lastOut + 0.02 * white) / 1.02; // Pink-ish noise filter
      lastOut = output[i];
      output[i] *= 3.5;
    }

    const whiteNoise = this.ctx.createBufferSource();
    whiteNoise.buffer = noiseBuffer;
    whiteNoise.loop = true;

    // Filter 1: Lowpass for rain rumble
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(800, this.ctx.currentTime);
    filter.Q.setValueAtTime(1.2, this.ctx.currentTime);

    // Filter 2: Highpass to eliminate harsh low-end
    const hpFilter = this.ctx.createBiquadFilter();
    hpFilter.type = 'highpass';
    hpFilter.frequency.setValueAtTime(150, this.ctx.currentTime);

    const rainGain = this.ctx.createGain();
    rainGain.gain.setValueAtTime(0.45, this.ctx.currentTime);

    whiteNoise.connect(filter);
    filter.connect(hpFilter);
    hpFilter.connect(rainGain);
    rainGain.connect(this.masterGain);

    whiteNoise.start();
    this.activeNodes.push(whiteNoise, filter, hpFilter, rainGain);
  }

  // 2. Warm Hearth & Vinyl Crackle
  private startHearthSynth() {
    if (!this.ctx || !this.masterGain) return;

    // Deep warm rumble (Brownian noise)
    const bufferSize = 2 * this.ctx.sampleRate;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);

    let lastOut = 0.0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      output[i] = (lastOut + 0.015 * white) / 1.015;
      lastOut = output[i];
      // occasional warm crackle spikes
      if (Math.random() < 0.001) {
        output[i] += (Math.random() * 2 - 1) * 0.8;
      }
      output[i] *= 4.0;
    }

    const noiseSource = this.ctx.createBufferSource();
    noiseSource.buffer = noiseBuffer;
    noiseSource.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(450, this.ctx.currentTime);

    const hearthGain = this.ctx.createGain();
    hearthGain.gain.setValueAtTime(0.5, this.ctx.currentTime);

    noiseSource.connect(filter);
    filter.connect(hearthGain);
    hearthGain.connect(this.masterGain);

    noiseSource.start();
    this.activeNodes.push(noiseSource, filter, hearthGain);
  }

  // 3. Zen Tibetan Harmonic Drone (432Hz Fundamental with gentle phasing)
  private startZenHarmonics() {
    if (!this.ctx || !this.masterGain) return;

    const fundamental = 108; // 432 Hz octave
    const harmonics = [1, 1.5, 2, 2.75, 4]; // harmonic intervals (Root, 5th, Octave, etc.)
    const gains = [0.3, 0.2, 0.15, 0.08, 0.04];

    harmonics.forEach((h, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(fundamental * h, this.ctx.currentTime);

      // Subtle slow detune LFO for organic breath
      const lfo = this.ctx.createOscillator();
      lfo.frequency.setValueAtTime(0.08 + idx * 0.02, this.ctx.currentTime);
      const lfoGain = this.ctx.createGain();
      lfoGain.gain.setValueAtTime(0.8, this.ctx.currentTime);
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);

      const oscGain = this.ctx.createGain();
      oscGain.gain.setValueAtTime(gains[idx] || 0.1, this.ctx.currentTime);

      osc.connect(oscGain);
      oscGain.connect(this.masterGain);

      osc.start();
      lfo.start();
      this.activeNodes.push(osc, lfo, lfoGain, oscGain);
    });
  }
}

export const soundscape = new SoundscapeEngine();
export type { SoundscapeType };
