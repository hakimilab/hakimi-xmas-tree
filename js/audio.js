/**
 * Pure Web Audio API procedural Christmas Music Box synthesizer.
 * Zero external audio files — 100% algorithmic crystalline tines + shimmer reverb.
 * Default state: muted / stopped until user explicitly clicks Play.
 */

const NOTE_FREQ = {
  C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.0, A3: 220.0, B3: 246.94,
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, Bb4: 466.16, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, Fs5: 739.99, G5: 783.99, A5: 880.0, B5: 987.77,
  C6: 1046.5, D6: 1174.66, E6: 1318.51,
};

// Format: [noteOrNull, beats, optionalBassNote]
const JINGLE_BELLS = {
  id: 'jingle',
  title: 'Jingle Bells',
  bpm: 132,
  events: [
    ['E5', 1, 'C4'], ['E5', 1, 'G4'], ['E5', 2, 'E4'],
    ['E5', 1, 'C4'], ['E5', 1, 'G4'], ['E5', 2, 'E4'],
    ['E5', 1, 'C4'], ['G5', 1, 'G4'], ['C5', 1.5, 'E4'], ['D5', 0.5, 'G4'],
    ['E5', 4, 'C4'],
    ['F5', 1, 'F4'], ['F5', 1, 'A4'], ['F5', 1.5, 'C4'], ['F5', 0.5, 'F4'],
    ['F5', 1, 'C4'], ['E5', 1, 'G4'], ['E5', 1, 'E4'], ['E5', 0.5, 'G4'], ['E5', 0.5, 'C4'],
    ['E5', 1, 'G4'], ['D5', 1, 'B3'], ['D5', 1, 'G4'], ['E5', 1, 'C4'],
    ['D5', 2, 'G4'], ['G5', 2, 'B3'],
    ['E5', 1, 'C4'], ['E5', 1, 'G4'], ['E5', 2, 'E4'],
    ['E5', 1, 'C4'], ['E5', 1, 'G4'], ['E5', 2, 'E4'],
    ['E5', 1, 'C4'], ['G5', 1, 'G4'], ['C5', 1.5, 'E4'], ['D5', 0.5, 'G4'],
    ['E5', 4, 'C4'],
    ['F5', 1, 'F4'], ['F5', 1, 'A4'], ['F5', 1.5, 'C4'], ['F5', 0.5, 'F4'],
    ['F5', 1, 'C4'], ['E5', 1, 'G4'], ['E5', 1, 'E4'], ['E5', 0.5, 'G4'], ['E5', 0.5, 'C4'],
    ['G5', 1, 'G4'], ['G5', 1, 'D4'], ['F5', 1, 'B3'], ['D5', 1, 'G4'],
    ['C5', 3.5, 'C4'], [null, 0.5, 'G3'],
  ],
};

const WE_WISH_YOU = {
  id: 'wish',
  title: 'We Wish You a Merry Christmas',
  bpm: 138,
  events: [
    ['G4', 1, 'G3'],
    ['C5', 1, 'C4'], ['C5', 0.5, 'E4'], ['D5', 0.5, 'G4'], ['C5', 0.5, 'E4'], ['B4', 0.5, 'G4'],
    ['A4', 1, 'F4'], ['A4', 1, 'C4'], ['A4', 1, 'F4'],
    ['D5', 1, 'D4'], ['D5', 0.5, 'A4'], ['E5', 0.5, 'D4'], ['D5', 0.5, 'A4'], ['C5', 0.5, 'F4'],
    ['B4', 1, 'G3'], ['G4', 1, 'D4'], ['G4', 1, 'G4'],
    ['E5', 1, 'C4'], ['E5', 0.5, 'G4'], ['F5', 0.5, 'C4'], ['E5', 0.5, 'G4'], ['D5', 0.5, 'E4'],
    ['C5', 1, 'A3'], ['A4', 1, 'E4'], ['G4', 0.5, 'C4'], ['G4', 0.5, 'E4'],
    ['A4', 1, 'F4'], ['D5', 1, 'G4'], ['B4', 1, 'D4'],
    ['C5', 2, 'C4'], ['G4', 1, 'G3'],
    ['C5', 1, 'C4'], ['C5', 1, 'E4'], ['C5', 1, 'G4'],
    ['B4', 2, 'G3'], ['B4', 1, 'D4'],
    ['C5', 1, 'A3'], ['B4', 1, 'E4'], ['A4', 1, 'A3'],
    ['G4', 2, 'D4'], ['D5', 1, 'G3'],
    ['E5', 1, 'C4'], ['D5', 0.5, 'G4'], ['D5', 0.5, 'B3'], ['C5', 0.5, 'G4'], ['C5', 0.5, 'E4'],
    ['G5', 1, 'G4'], ['G4', 1, 'D4'], ['G4', 0.5, 'B3'], ['G4', 0.5, 'D4'],
    ['A4', 1, 'F4'], ['D5', 1, 'G4'], ['B4', 1, 'D4'],
    ['C5', 3, 'C4'],
  ],
};

export const SONGS = [JINGLE_BELLS, WE_WISH_YOU];

export class MusicBoxAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.reverb = null;
    this.playing = false;
    this.songIndex = 0;
    this.eventIndex = 0;
    this.timer = null;
    this.nextTime = 0;
  }

  _ensureContext() {
    if (this.ctx) return true;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;
    this.ctx = new AudioCtx();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.28;

    // Gentle soft compressor so layered bell overtones stay silky
    const comp = this.ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.knee.value = 18;
    comp.ratio.value = 4;

    // Algorithmic stereo shimmer reverb impulse response
    this.reverb = this.ctx.createConvolver();
    this.reverb.buffer = this._createImpulse(2.6, 2.8);
    const reverbGain = this.ctx.createGain();
    reverbGain.gain.value = 0.36;

    const dryGain = this.ctx.createGain();
    dryGain.gain.value = 0.85;

    this.master.connect(dryGain);
    dryGain.connect(comp);
    this.master.connect(this.reverb);
    this.reverb.connect(reverbGain);
    reverbGain.connect(comp);
    comp.connect(this.ctx.destination);
    return true;
  }

  _createImpulse(duration, decay) {
    const rate = this.ctx.sampleRate;
    const length = Math.floor(rate * duration);
    const buffer = this.ctx.createBuffer(2, length, rate);
    for (let ch = 0; ch < 2; ch += 1) {
      const data = buffer.getChannelData(ch);
      for (let i = 0; i < length; i += 1) {
        const env = Math.pow(1 - i / length, decay);
        data[i] = (Math.random() * 2 - 1) * env;
      }
    }
    return buffer;
  }

  _playTine(freq, startTime, duration = 1.6, velocity = 1.0) {
    if (!this.ctx || !freq) return;
    // Fundamental sine (warm core)
    const osc1 = this.ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, startTime);

    // Metallic music-box bell partial (2x + tiny detune shimmer)
    const osc2 = this.ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2.002, startTime);

    // Crystalline sparkle overtone (5.4x steel comb tine)
    const osc3 = this.ctx.createOscillator();
    osc3.type = 'triangle';
    osc3.frequency.setValueAtTime(freq * 4.0, startTime);

    const g1 = this.ctx.createGain();
    const g2 = this.ctx.createGain();
    const g3 = this.ctx.createGain();

    const peak = 0.24 * velocity;
    g1.gain.setValueAtTime(0.0001, startTime);
    g1.gain.linearRampToValueAtTime(peak, startTime + 0.008);
    g1.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    g2.gain.setValueAtTime(0.0001, startTime);
    g2.gain.linearRampToValueAtTime(peak * 0.34, startTime + 0.005);
    g2.gain.exponentialRampToValueAtTime(0.0001, startTime + duration * 0.48);

    g3.gain.setValueAtTime(0.0001, startTime);
    g3.gain.linearRampToValueAtTime(peak * 0.12, startTime + 0.003);
    g3.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.16);

    osc1.connect(g1).connect(this.master);
    osc2.connect(g2).connect(this.master);
    osc3.connect(g3).connect(this.master);

    osc1.start(startTime);
    osc2.start(startTime);
    osc3.start(startTime);

    const stopAt = startTime + duration + 0.08;
    osc1.stop(stopAt);
    osc2.stop(stopAt);
    osc3.stop(stopAt);
  }

  _schedule() {
    if (!this.playing || !this.ctx) return;
    const song = SONGS[this.songIndex];
    const secPerBeat = 60 / song.bpm;
    const lookahead = 0.18;

    while (this.nextTime < this.ctx.currentTime + lookahead) {
      const [note, beats, bass] = song.events[this.eventIndex];
      const dur = beats * secPerBeat;
      if (note && NOTE_FREQ[note]) {
        // Gentle subtle humanize
        const jitter = (Math.random() - 0.5) * 0.012;
        this._playTine(NOTE_FREQ[note], this.nextTime + Math.max(0, jitter), Math.min(2.2, dur * 2.1 + 0.6), 0.92);
      }
      if (bass && NOTE_FREQ[bass]) {
        this._playTine(NOTE_FREQ[bass], this.nextTime, Math.min(2.0, dur * 2.0 + 0.5), 0.42);
      }
      this.nextTime += dur;
      this.eventIndex += 1;
      if (this.eventIndex >= song.events.length) {
        this.eventIndex = 0;
        this.songIndex = (this.songIndex + 1) % SONGS.length;
        this.nextTime += 0.65;
      }
    }
    this.timer = window.setTimeout(() => this._schedule(), 60);
  }

  async toggle() {
    if (this.playing) {
      this.stop();
      return false;
    }
    return this.play();
  }

  async play() {
    if (!this._ensureContext()) return false;
    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }
    if (this.playing) return true;
    this.playing = true;
    this.nextTime = this.ctx.currentTime + 0.06;
    this._schedule();
    return true;
  }

  stop() {
    this.playing = false;
    if (this.timer) {
      window.clearTimeout(this.timer);
      this.timer = null;
    }
  }

  nextSong() {
    this.songIndex = (this.songIndex + 1) % SONGS.length;
    this.eventIndex = 0;
    if (this.playing && this.ctx) {
      this.nextTime = this.ctx.currentTime + 0.06;
    }
    return this.currentSongTitle;
  }

  get currentSongTitle() {
    return SONGS[this.songIndex].title;
  }
}
