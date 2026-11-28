// Sample-based keystroke sound engine.
//
// Key press recordings by eklee, single-key extraction by qubodup.
// Sourced via OpenGameArt "Single Key Press Sounds".
// License: CC Attribution 3.0 (https://creativecommons.org/licenses/by/3.0/)
// Credit must be kept with this software.

import keyMac01 from '../assets/sounds/key-mac-01.m4a';
import keyMac02 from '../assets/sounds/key-mac-02.m4a';
import keyMac03 from '../assets/sounds/key-mac-03.m4a';
import keyMac04 from '../assets/sounds/key-mac-04.m4a';
import keyMac05 from '../assets/sounds/key-mac-05.m4a';
import keyMac06 from '../assets/sounds/key-mac-06.m4a';
import keyMac07 from '../assets/sounds/key-mac-07.m4a';
import keyOld01 from '../assets/sounds/key-old-01.m4a';
import keyOld02 from '../assets/sounds/key-old-02.m4a';
import keyOld03 from '../assets/sounds/key-old-03.m4a';
import keyOld04 from '../assets/sounds/key-old-04.m4a';
import keyOld05 from '../assets/sounds/key-old-05.m4a';
import keyOld06 from '../assets/sounds/key-old-06.m4a';

const SOUND_TYPES = new Set(['typewriter', 'mechanical', 'soft', 'off']);

// Soft modern keyboard presses (default preset).
const SOFT_SAMPLES = [
  keyMac01, keyMac02, keyMac03, keyMac04, keyMac05, keyMac06, keyMac07
];

// Deeper old-style presses (mechanical preset).
const MECHANICAL_SAMPLES = [
  keyOld01, keyOld02, keyOld03, keyOld04, keyOld05, keyOld06
];

const KEY_PROFILES = {
  regular: { rate: 1.0, gain: 0.9 },
  space: { rate: 0.85, gain: 0.8 },
  backspace: { rate: 0.94, gain: 0.95 },
  enter: { rate: 0.9, gain: 1.05 }
};

class KeystrokeSoundEngine {
  constructor() {
    this.ctx = null;
    this.output = null;
    this.buffers = new Map();
    this.pending = new Map();
    this.soundType = 'typewriter';
    this.volume = 0.13;
  }

  setSoundType(soundType) {
    this.soundType = SOUND_TYPES.has(soundType) ? soundType : 'typewriter';
  }

  init() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext) {
        this.ctx = new AudioContext();
        this.createOutput();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  createOutput() {
    const compressor = this.ctx.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-24, this.ctx.currentTime);
    compressor.knee.setValueAtTime(18, this.ctx.currentTime);
    compressor.ratio.setValueAtTime(4, this.ctx.currentTime);
    compressor.attack.setValueAtTime(0.003, this.ctx.currentTime);
    compressor.release.setValueAtTime(0.08, this.ctx.currentTime);

    const masterGain = this.ctx.createGain();
    masterGain.gain.setValueAtTime(0.72, this.ctx.currentTime);
    compressor.connect(masterGain);
    masterGain.connect(this.ctx.destination);
    this.output = compressor;
  }

  loadBuffer(url) {
    if (!this.ctx) return Promise.resolve(null);
    if (this.buffers.has(url)) return Promise.resolve(this.buffers.get(url));
    if (this.pending.has(url)) return this.pending.get(url);

    const promise = fetch(url)
      .then((res) => res.arrayBuffer())
      .then((ab) => this.ctx.decodeAudioData(ab))
      .then((buf) => {
        this.buffers.set(url, buf);
        this.pending.delete(url);
        return buf;
      })
      .catch((err) => {
        console.warn('Keystroke sample failed to load:', url, err);
        this.pending.delete(url);
        return null;
      });
    this.pending.set(url, promise);
    return promise;
  }

  playKey(keyType = 'regular') {
    if (this.soundType === 'off') return;
    this.init();
    if (!this.ctx) return;

    const urls =
      this.soundType === 'mechanical' ? MECHANICAL_SAMPLES : SOFT_SAMPLES;
    const url = urls[(Math.random() * urls.length) | 0];

    this.loadBuffer(url).then((buf) => {
      if (!buf || !this.ctx) return;
      const profile = KEY_PROFILES[keyType] || KEY_PROFILES.regular;
      const rateJitter = 1 + (Math.random() - 0.5) * 0.08;
      const levelJitter = 0.92 + Math.random() * 0.16;

      const source = this.ctx.createBufferSource();
      source.buffer = buf;
      source.playbackRate.value = profile.rate * rateJitter;

      const gain = this.ctx.createGain();
      gain.gain.value = this.volume * profile.gain * levelJitter;

      source.connect(gain);
      gain.connect(this.output);
      source.start(this.ctx.currentTime + Math.random() * 0.004);
    });
  }
}

export const soundManager = new KeystrokeSoundEngine();
