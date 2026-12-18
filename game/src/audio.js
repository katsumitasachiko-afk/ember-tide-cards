// Ember Tide Cards — synthesized Web Audio effects.
// No samples, files, or network resources are used.

class SoundForge {
  constructor() {
    this.context = null;
    this.master = null;
    this.enabled = true;
    this.noiseSeed = 9137;
  }

  unlock() {
    if (!this.context) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return false;
      this.context = new AudioContextClass();
      this.master = this.context.createGain();
      this.master.gain.value = 0.18;
      this.master.connect(this.context.destination);
    }
    if (this.context.state === 'suspended') {
      this.context.resume().catch(() => {});
    }
    return true;
  }

  setEnabled(enabled) {
    this.enabled = enabled;
    if (this.master && this.context) {
      this.master.gain.setTargetAtTime(enabled ? 0.18 : 0, this.context.currentTime, 0.02);
    }
  }

  tone({ frequency = 220, duration = 0.12, type = 'sine', volume = 0.25,
    delay = 0, endFrequency = null } = {}) {
    if (!this.enabled || !this.unlock()) return;
    const now = this.context.currentTime + delay;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(Math.max(30, frequency), now);
    if (endFrequency) {
      oscillator.frequency.exponentialRampToValueAtTime(
        Math.max(30, endFrequency), now + duration,
      );
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.001, volume), now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    oscillator.connect(gain);
    gain.connect(this.master);
    oscillator.start(now);
    oscillator.stop(now + duration + 0.02);
  }

  noise({ duration = 0.08, volume = 0.12, delay = 0, frequency = 900 } = {}) {
    if (!this.enabled || !this.unlock()) return;
    const now = this.context.currentTime + delay;
    const length = Math.ceil(this.context.sampleRate * duration);
    const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
    const channel = buffer.getChannelData(0);
    let seed = this.noiseSeed;
    for (let index = 0; index < length; index += 1) {
      seed = (seed * 16807) % 2147483647;
      channel[index] = (seed / 2147483647) * 2 - 1;
    }
    this.noiseSeed = seed;
    const source = this.context.createBufferSource();
    const filter = this.context.createBiquadFilter();
    const gain = this.context.createGain();
    source.buffer = buffer;
    filter.type = 'bandpass';
    filter.frequency.value = frequency;
    filter.Q.value = 0.7;
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start(now);
    source.stop(now + duration);
  }

  button() {
    this.tone({ frequency: 420, duration: 0.07, type: 'triangle', volume: 0.14, endFrequency: 520 });
  }

  select(suit = 'ember') {
    const start = suit === 'ember' ? 360 : 300;
    this.tone({ frequency: start, duration: 0.09, type: 'sine', volume: 0.18, endFrequency: start + 90 });
  }

  play(suit = 'ember', transition = false) {
    if (transition) {
      this.weave();
      return;
    }
    const start = suit === 'ember' ? 260 : 210;
    this.tone({ frequency: start, duration: 0.16, type: 'sawtooth', volume: 0.11, endFrequency: start - 45 });
    this.noise({ duration: 0.06, volume: 0.06, frequency: suit === 'ember' ? 1200 : 650 });
  }

  weave() {
    this.tone({ frequency: 330, duration: 0.16, type: 'sine', volume: 0.18, endFrequency: 660 });
    this.tone({ frequency: 495, duration: 0.19, type: 'triangle', volume: 0.11, delay: 0.08, endFrequency: 740 });
    this.noise({ duration: 0.11, volume: 0.07, delay: 0.03, frequency: 1600 });
  }

  burn() {
    this.noise({ duration: 0.16, volume: 0.15, frequency: 720 });
    this.tone({ frequency: 110, duration: 0.2, type: 'sawtooth', volume: 0.11, endFrequency: 70 });
  }

  strike() {
    this.noise({ duration: 0.19, volume: 0.2, frequency: 380 });
    this.tone({ frequency: 145, duration: 0.25, type: 'square', volume: 0.13, endFrequency: 55 });
    this.tone({ frequency: 230, duration: 0.16, type: 'triangle', volume: 0.09, delay: 0.04, endFrequency: 90 });
  }

  guard() {
    this.tone({ frequency: 180, duration: 0.18, type: 'triangle', volume: 0.16, endFrequency: 290 });
    this.tone({ frequency: 580, duration: 0.11, type: 'sine', volume: 0.08, delay: 0.07 });
  }

  heal() {
    this.tone({ frequency: 440, duration: 0.22, type: 'sine', volume: 0.13, endFrequency: 660 });
    this.tone({ frequency: 660, duration: 0.24, type: 'sine', volume: 0.09, delay: 0.11, endFrequency: 880 });
  }

  endTurn() {
    this.tone({ frequency: 250, duration: 0.16, type: 'triangle', volume: 0.12, endFrequency: 180 });
    this.tone({ frequency: 390, duration: 0.18, type: 'sine', volume: 0.08, delay: 0.12, endFrequency: 270 });
  }

  win() {
    [330, 440, 550, 740].forEach((frequency, index) => {
      this.tone({ frequency, duration: 0.32, type: 'triangle', volume: 0.15, delay: index * 0.11 });
    });
  }

  loss() {
    [260, 210, 165, 120].forEach((frequency, index) => {
      this.tone({ frequency, duration: 0.3, type: 'sine', volume: 0.13, delay: index * 0.13, endFrequency: frequency * 0.8 });
    });
  }
}

export const sound = new SoundForge();
