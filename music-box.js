const SEMITONES = {
  C: 0,
  'C#': 1,
  Db: 1,
  D: 2,
  'D#': 3,
  Eb: 3,
  E: 4,
  F: 5,
  'F#': 6,
  Gb: 6,
  G: 7,
  'G#': 8,
  Ab: 8,
  A: 9,
  'A#': 10,
  Bb: 10,
  B: 11,
};

function noteToMidi(note) {
  const match = /^([A-G](?:#|b)?)(-?\d)$/.exec(note);
  if (!match) return 60;
  const [, pitch, octStr] = match;
  return (Number(octStr) + 1) * 12 + SEMITONES[pitch];
}

function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/**
 * Helper to compile compact bar/phrase notation into timed note events.
 * Format of voices: array of [noteOrArray, durationBeats, velocity=0.85, isAccent=false]
 */
function buildTrack({ title, subtitle, bpm, melody, accompaniment = [] }) {
  const events = [];
  let cursor = 0;

  for (const item of melody) {
    const [notes, dur, vel = 0.88, accent = false] = item;
    if (notes) {
      const list = Array.isArray(notes) ? notes : [notes];
      list.forEach((n, idx) => {
        events.push({
          beat: cursor,
          midi: noteToMidi(n),
          durationBeats: dur * 1.15,
          velocity: vel,
          isLead: idx === 0,
          isAccent: accent && idx === 0,
        });
      });
    }
    cursor += dur;
  }
  const totalBeats = cursor;

  let accCursor = 0;
  for (const item of accompaniment) {
    const [notes, dur, vel = 0.48] = item;
    if (notes && accCursor < totalBeats) {
      const list = Array.isArray(notes) ? notes : [notes];
      for (const n of list) {
        events.push({
          beat: accCursor,
          midi: noteToMidi(n),
          durationBeats: dur * 1.3,
          velocity: vel,
          isLead: false,
          isAccent: false,
        });
      }
    }
    accCursor += dur;
  }

  events.sort((a, b) => a.beat - b.beat);
  return { title, subtitle, bpm, totalBeats, events };
}

export const SONGS = {
  jingle: buildTrack({
    title: 'Jingle Bells',
    subtitle: 'Nhịp chuông tuần lộc rộn ràng đêm tuyết',
    bpm: 156,
    melody: [
      // Phrase 1
      ['E5', 1, 0.9, true], ['E5', 1, 0.82], ['E5', 2, 0.92, true],
      ['E5', 1, 0.9], ['E5', 1, 0.82], ['E5', 2, 0.92, true],
      ['E5', 1, 0.9], ['G5', 1, 0.95, true], ['C5', 1.5, 0.86], ['D5', 0.5, 0.82],
      ['E5', 4, 0.96, true],
      // Phrase 2
      ['F5', 1, 0.9, true], ['F5', 1, 0.84], ['F5', 1.5, 0.9], ['F5', 0.5, 0.8],
      ['F5', 1, 0.88], ['E5', 1, 0.86], ['E5', 1, 0.85], ['E5', 0.5, 0.78], ['E5', 0.5, 0.78],
      ['E5', 1, 0.88], ['D5', 1, 0.85], ['D5', 1, 0.85], ['E5', 1, 0.88],
      ['D5', 2, 0.92, true], ['G5', 2, 0.96, true],
      // Phrase 3
      ['E5', 1, 0.9, true], ['E5', 1, 0.82], ['E5', 2, 0.92, true],
      ['E5', 1, 0.9], ['E5', 1, 0.82], ['E5', 2, 0.92, true],
      ['E5', 1, 0.9], ['G5', 1, 0.95, true], ['C5', 1.5, 0.86], ['D5', 0.5, 0.82],
      ['E5', 4, 0.96, true],
      // Phrase 4
      ['F5', 1, 0.9, true], ['F5', 1, 0.84], ['F5', 1.5, 0.9], ['F5', 0.5, 0.8],
      ['F5', 1, 0.88], ['E5', 1, 0.86], ['E5', 1, 0.85], ['E5', 0.5, 0.78], ['E5', 0.5, 0.78],
      ['G5', 1, 0.94, true], ['G5', 1, 0.9], ['F5', 1, 0.88], ['D5', 1, 0.86],
      [['C5', 'E5', 'C6'], 4, 0.98, true],
    ],
    accompaniment: [
      [['C4', 'G4'], 2], [['E4', 'G4'], 2],
      [['C4', 'G4'], 2], [['E4', 'G4'], 2],
      [['C4', 'G4'], 2], [['G3', 'F4'], 2],
      ['C4', 1], ['E4', 1], ['G4', 1], ['C5', 1],

      [['F3', 'C4', 'A4'], 2], [['F4', 'A4'], 2],
      [['C4', 'G4'], 2], [['E4', 'G4'], 2],
      [['D4', 'F#4', 'A4'], 2], [['D4', 'A4'], 2],
      [['G3', 'D4'], 2], [['G4', 'B4'], 2],

      [['C4', 'G4'], 2], [['E4', 'G4'], 2],
      [['C4', 'G4'], 2], [['E4', 'G4'], 2],
      [['C4', 'G4'], 2], [['G3', 'F4'], 2],
      ['C4', 1], ['E4', 1], ['G4', 1], ['C5', 1],

      [['F3', 'C4', 'A4'], 2], [['F4', 'A4'], 2],
      [['C4', 'G4'], 2], [['E4', 'G4'], 2],
      [['G3', 'D4', 'B4'], 2], [['G3', 'F4'], 2],
      [['C3', 'G3', 'E4'], 2], [['G4', 'C5'], 2],
    ],
  }),

  wish: buildTrack({
    title: 'We Wish You a Merry Christmas',
    subtitle: 'Điệu valse ấm áp gửi lời chúc năm mới',
    bpm: 138,
    melody: [
      ['D4', 1, 0.8],
      ['G4', 1, 0.92, true], ['G4', 0.5, 0.82], ['A4', 0.5, 0.84], ['G4', 0.5, 0.82], ['F#4', 0.5, 0.8],
      ['E4', 1, 0.9, true], ['E4', 1, 0.85], ['E4', 1, 0.85],
      ['A4', 1, 0.92, true], ['A4', 0.5, 0.84], ['B4', 0.5, 0.86], ['A4', 0.5, 0.84], ['G4', 0.5, 0.82],
      ['F#4', 1, 0.9, true], ['D4', 1, 0.82], ['D4', 1, 0.82],
      ['B4', 1, 0.95, true], ['B4', 0.5, 0.86], ['C5', 0.5, 0.9], ['B4', 0.5, 0.86], ['A4', 0.5, 0.84],
      ['G4', 1, 0.9, true], ['E4', 1, 0.85], ['D4', 0.5, 0.8], ['D4', 0.5, 0.8],
      ['E4', 1, 0.88], ['A4', 1, 0.92, true], ['F#4', 1, 0.86],
      [['G4', 'G5'], 2, 0.96, true],
    ],
    accompaniment: [
      [null, 1],
      ['G3', 1], [['B3', 'D4'], 2],
      ['C3', 1], [['G3', 'C4'], 2],
      ['A3', 1], [['C#4', 'E4'], 2],
      ['D3', 1], [['A3', 'D4'], 2],
      ['B3', 1], [['D#4', 'F#4'], 2],
      ['E3', 1], [['B3', 'E4'], 2],
      [['C3', 'G3'], 2], [['D3', 'A3', 'C4'], 1],
      [['G3', 'D4', 'B4'], 2],
    ],
  }),

  silent: buildTrack({
    title: 'Silent Night',
    subtitle: 'Đêm Thánh vô cùng dịu êm dưới ánh sao',
    bpm: 94,
    melody: [
      ['G4', 1.5, 0.88, true], ['A4', 0.5, 0.8], ['G4', 1, 0.82],
      ['E4', 3, 0.86],
      ['G4', 1.5, 0.88, true], ['A4', 0.5, 0.8], ['G4', 1, 0.82],
      ['E4', 3, 0.86],
      ['D5', 2, 0.94, true], ['D5', 1, 0.86],
      ['B4', 3, 0.9],
      ['C5', 2, 0.94, true], ['C5', 1, 0.86],
      ['G4', 3, 0.88],
      ['A4', 2, 0.9, true], ['A4', 1, 0.84],
      ['C5', 1.5, 0.92], ['B4', 0.5, 0.84], ['A4', 1, 0.84],
      ['G4', 1.5, 0.88, true], ['A4', 0.5, 0.8], ['G4', 1, 0.82],
      ['E4', 3, 0.85],
      ['D5', 2, 0.95, true], ['D5', 1, 0.88],
      ['F5', 1.5, 0.98, true], ['D5', 0.5, 0.88], ['B4', 1, 0.86],
      ['C5', 3, 0.94, true],
      ['E5', 3, 0.96, true],
      ['C5', 1.5, 0.9], ['G4', 0.5, 0.82], ['E4', 1, 0.8],
      ['G4', 1.5, 0.88], ['F4', 0.5, 0.8], ['D4', 1, 0.78],
      [['C4', 'C5'], 3, 0.92, true],
      [['G4', 'E5'], 3, 0.82],
    ],
    accompaniment: [
      ['C3', 1], ['G3', 1], ['E4', 1],
      ['C3', 1], ['G3', 1], ['C4', 1],
      ['C3', 1], ['G3', 1], ['E4', 1],
      ['C3', 1], ['G3', 1], ['C4', 1],
      ['G3', 1], ['D4', 1], ['F4', 1],
      ['G3', 1], ['D4', 1], ['G4', 1],
      ['C3', 1], ['G3', 1], ['E4', 1],
      ['C3', 1], ['G3', 1], ['C4', 1],
      ['F3', 1], ['C4', 1], ['F4', 1],
      ['F3', 1], ['C4', 1], ['F4', 1],
      ['C3', 1], ['G3', 1], ['E4', 1],
      ['C3', 1], ['G3', 1], ['C4', 1],
      ['G3', 1], ['D4', 1], ['F4', 1],
      ['G3', 1], ['D4', 1], ['G4', 1],
      ['C3', 1], ['G3', 1], ['E4', 1],
      ['C3', 1], ['G4', 1], ['C5', 1],
      ['C3', 1], ['G3', 1], ['C4', 1],
      ['G2', 1], ['G3', 1], ['B3', 1],
      ['C3', 1], ['G3', 1], ['E4', 1],
      ['C4', 1], ['G4', 1], ['C5', 1],
    ],
  }),

  carol: buildTrack({
    title: 'Carol of the Bells',
    subtitle: 'Tiếng chuông phép thuật ngân vang dải ngân hà',
    bpm: 166,
    melody: [
      ['Bb4', 1, 0.9, true], ['A4', 0.5, 0.82], ['Bb4', 0.5, 0.85], ['G4', 1, 0.86],
      ['Bb4', 1, 0.9, true], ['A4', 0.5, 0.82], ['Bb4', 0.5, 0.85], ['G4', 1, 0.86],
      ['Bb4', 1, 0.9, true], ['A4', 0.5, 0.82], ['Bb4', 0.5, 0.85], ['G4', 1, 0.86],
      ['Bb4', 1, 0.9, true], ['A4', 0.5, 0.82], ['Bb4', 0.5, 0.85], ['G4', 1, 0.86],

      [['D5', 'Bb4'], 1, 0.94, true], [['C5', 'A4'], 0.5, 0.86], [['D5', 'Bb4'], 0.5, 0.88], [['Bb4', 'G4'], 1, 0.9],
      [['D5', 'Bb4'], 1, 0.94, true], [['C5', 'A4'], 0.5, 0.86], [['D5', 'Bb4'], 0.5, 0.88], [['Bb4', 'G4'], 1, 0.9],
      [['D5', 'Bb4'], 1, 0.94, true], [['C5', 'A4'], 0.5, 0.86], [['D5', 'Bb4'], 0.5, 0.88], [['Bb4', 'G4'], 1, 0.9],
      [['D5', 'Bb4'], 1, 0.94, true], [['C5', 'A4'], 0.5, 0.86], [['D5', 'Bb4'], 0.5, 0.88], [['Bb4', 'G4'], 1, 0.9],

      ['G5', 1, 0.98, true], ['G5', 0.5, 0.9], ['G5', 0.5, 0.9], ['F5', 0.5, 0.88], ['Eb5', 0.5, 0.88],
      ['D5', 1, 0.95, true], ['D5', 0.5, 0.88], ['D5', 0.5, 0.88], ['C5', 0.5, 0.86], ['Bb4', 0.5, 0.86],
      ['C5', 1, 0.92, true], ['C5', 0.5, 0.86], ['C5', 0.5, 0.86], ['D5', 0.5, 0.88], ['C5', 0.5, 0.86],
      ['G4', 1, 0.9], ['A4', 0.5, 0.84], ['Bb4', 0.5, 0.86], ['G4', 1, 0.86],

      ['D4', 0.5, 0.8], ['G4', 0.5, 0.84], ['A4', 0.5, 0.86], ['Bb4', 0.5, 0.88], ['C5', 0.5, 0.9], ['D5', 0.5, 0.94, true],
      ['Eb5', 1, 0.95, true], ['D5', 1, 0.92], ['C5', 1, 0.9],
      ['Bb4', 1, 0.92, true], ['A4', 0.5, 0.84], ['Bb4', 0.5, 0.86], ['G4', 1, 0.88],
      [['G4', 'D5', 'G5'], 3, 0.98, true],
    ],
    accompaniment: [
      ['G3', 3], ['F3', 3], ['Eb3', 3], ['D3', 3],
      [['G2', 'G3'], 3], [['F2', 'F3'], 3], [['Eb2', 'Eb3'], 3], [['D2', 'D3'], 3],
      [['C3', 'G3'], 3], [['Bb2', 'F3'], 3], [['A2', 'E3'], 3], [['D3', 'A3'], 3],
      ['G3', 3], [['C3', 'G3'], 3], [['D3', 'A3'], 3], [['G2', 'D3', 'Bb3'], 3],
    ],
  }),
};

const CHIME_SCALE = [
  'C4', 'D4', 'E4', 'G4', 'A4',
  'C5', 'D5', 'E5', 'G5', 'A5',
  'C6', 'D6', 'E6',
];

export class ChristmasMusicBox {
  constructor({ onNote, onStateChange } = {}) {
    this.onNote = onNote;
    this.onStateChange = onStateChange;

    this.ctx = null;
    this.masterGain = null;
    this.analyser = null;
    this.freqData = null;

    this.currentSongKey = 'jingle';
    this.isPlaying = false;
    this.volume = 0.75;

    this.eventIndex = 0;
    this.loopStartTime = 0;
    this.schedulerTimer = null;
    this.pendingUiTimers = new Set();
  }

  _ensureAudioContext() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
      return;
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioCtx();

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.volume;

    // Gentle compressor so polyphonic music-box chords never clip
    const compressor = this.ctx.createDynamicsCompressor();
    compressor.threshold.value = -16;
    compressor.knee.value = 18;
    compressor.ratio.value = 4;

    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 64;
    this.analyser.smoothingTimeConstant = 0.78;
    this.freqData = new Uint8Array(this.analyser.frequencyBinCount);

    // Algorithmic snowy hall reverb impulse
    this.convolver = this.ctx.createConvolver();
    this.convolver.buffer = this._createReverbImpulse(1.65, 2.4);

    this.dryGain = this.ctx.createGain();
    this.dryGain.gain.value = 0.78;

    this.wetGain = this.ctx.createGain();
    this.wetGain.gain.value = 0.36;

    this.voiceBus = this.ctx.createGain();
    this.voiceBus.connect(this.dryGain);
    this.voiceBus.connect(this.convolver);
    this.convolver.connect(this.wetGain);

    this.dryGain.connect(compressor);
    this.wetGain.connect(compressor);
    compressor.connect(this.masterGain);
    this.masterGain.connect(this.analyser);
    this.analyser.connect(this.ctx.destination);
  }

  _createReverbImpulse(durationSec, decayRate) {
    const rate = this.ctx.sampleRate;
    const length = Math.floor(rate * durationSec);
    const impulse = this.ctx.createBuffer(2, length, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        const t = i / length;
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, decayRate);
      }
    }
    return impulse;
  }

  _scheduleCelestaNote(midi, startTime, durationSec, velocity = 0.8) {
    if (!this.ctx) return;
    const freq = midiToFreq(midi);
    const peakGain = 0.21 * velocity;
    const releaseTime = Math.max(0.45, Math.min(2.2, durationSec * 1.35));

    // Fundamental pure bell tone
    const oscMain = this.ctx.createOscillator();
    oscMain.type = 'sine';
    oscMain.frequency.setValueAtTime(freq, startTime);

    // Warm body harmonic
    const oscWarm = this.ctx.createOscillator();
    oscWarm.type = 'triangle';
    oscWarm.frequency.setValueAtTime(freq, startTime);
    oscWarm.detune.setValueAtTime(3.5, startTime);

    // Metallic music-box tine transient overtone (~3x fundamental)
    const oscTine = this.ctx.createOscillator();
    oscTine.type = 'sine';
    oscTine.frequency.setValueAtTime(freq * 2.995, startTime);

    const envMain = this.ctx.createGain();
    envMain.gain.setValueAtTime(0.0001, startTime);
    envMain.gain.linearRampToValueAtTime(peakGain, startTime + 0.007);
    envMain.gain.exponentialRampToValueAtTime(0.0008, startTime + releaseTime);

    const envWarm = this.ctx.createGain();
    envWarm.gain.setValueAtTime(0.0001, startTime);
    envWarm.gain.linearRampToValueAtTime(peakGain * 0.22, startTime + 0.01);
    envWarm.gain.exponentialRampToValueAtTime(0.0005, startTime + releaseTime * 0.75);

    const envTine = this.ctx.createGain();
    envTine.gain.setValueAtTime(0.0001, startTime);
    envTine.gain.linearRampToValueAtTime(peakGain * 0.26, startTime + 0.003);
    envTine.gain.exponentialRampToValueAtTime(0.0004, startTime + 0.11);

    oscMain.connect(envMain);
    oscWarm.connect(envWarm);
    oscTine.connect(envTine);

    envMain.connect(this.voiceBus);
    envWarm.connect(this.voiceBus);
    envTine.connect(this.voiceBus);

    const stopAt = startTime + releaseTime + 0.05;
    oscMain.start(startTime);
    oscWarm.start(startTime);
    oscTine.start(startTime);

    oscMain.stop(stopAt);
    oscWarm.stop(stopAt);
    oscTine.stop(startTime + 0.15);
  }

  _midiToZone(midi) {
    if (midi < 57) return 0; // Bass -> Lower tree & floor rings
    if (midi < 66) return 1; // Low-Mid -> Lower-middle ornaments & boughs
    if (midi < 74) return 2; // High-Mid -> Upper-middle garlands & baubles
    return 3;                // Treble -> Crown & 3D Topper Star
  }

  _runScheduler() {
    if (!this.isPlaying || !this.ctx) return;

    const song = SONGS[this.currentSongKey];
    const secPerBeat = 60 / song.bpm;
    const scheduleAheadSec = 0.14;

    while (this.eventIndex < song.events.length) {
      const ev = song.events[this.eventIndex];
      const noteTime = this.loopStartTime + ev.beat * secPerBeat;

      if (noteTime > this.ctx.currentTime + scheduleAheadSec) {
        break;
      }

      const durSec = ev.durationBeats * secPerBeat;
      this._scheduleCelestaNote(ev.midi, Math.max(this.ctx.currentTime, noteTime), durSec, ev.velocity);

      const delayMs = Math.max(0, (noteTime - this.ctx.currentTime) * 1000);
      const timerId = window.setTimeout(() => {
        this.pendingUiTimers.delete(timerId);
        if (!this.isPlaying) return;
        if (this.onNote) {
          this.onNote({
            midi: ev.midi,
            zone: this._midiToZone(ev.midi),
            velocity: ev.velocity,
            isAccent: ev.isAccent,
          });
        }
      }, delayMs);
      this.pendingUiTimers.add(timerId);

      this.eventIndex++;
    }

    // Seamlessly loop when reaching the end of the score
    if (this.eventIndex >= song.events.length) {
      this.loopStartTime += song.totalBeats * secPerBeat;
      this.eventIndex = 0;
    }
  }

  play() {
    this._ensureAudioContext();
    if (this.isPlaying) return;

    this.isPlaying = true;
    this.eventIndex = 0;
    this.loopStartTime = this.ctx.currentTime + 0.05;

    this._runScheduler();
    this.schedulerTimer = window.setInterval(() => this._runScheduler(), 25);

    if (this.onStateChange) {
      this.onStateChange({ isPlaying: true, song: SONGS[this.currentSongKey] });
    }
  }

  pause() {
    if (!this.isPlaying) return;
    this.isPlaying = false;

    if (this.schedulerTimer) {
      clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
    for (const id of this.pendingUiTimers) {
      clearTimeout(id);
    }
    this.pendingUiTimers.clear();

    if (this.onStateChange) {
      this.onStateChange({ isPlaying: false, song: SONGS[this.currentSongKey] });
    }
  }

  toggle() {
    if (this.isPlaying) this.pause();
    else this.play();
  }

  selectSong(songKey) {
    if (!SONGS[songKey]) return;
    const wasPlaying = this.isPlaying;
    if (wasPlaying) {
      this.pause();
    }
    this.currentSongKey = songKey;
    if (wasPlaying) {
      this.play();
    } else if (this.onStateChange) {
      this.onStateChange({ isPlaying: false, song: SONGS[this.currentSongKey] });
    }
  }

  setVolume(normValue) {
    this.volume = Math.max(0, Math.min(1, normValue));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.03);
    }
  }

  /**
   * Plays an interactive bell chime when the user taps/clicks directly on the 3D tree!
   */
  pluckByHeight(heightNorm) {
    this._ensureAudioContext();
    const idx = Math.min(
      CHIME_SCALE.length - 1,
      Math.max(0, Math.floor(heightNorm * CHIME_SCALE.length))
    );
    const midi = noteToMidi(CHIME_SCALE[idx]);
    const now = this.ctx.currentTime;
    this._scheduleCelestaNote(midi, now, 0.9, 0.85);

    if (this.onNote) {
      this.onNote({
        midi,
        zone: this._midiToZone(midi),
        velocity: 0.9,
        isAccent: heightNorm > 0.72,
      });
    }
  }

  /**
   * Reads real-time frequency bins (12 bars, 0..1) for the HUD spectrum visualizer.
   */
  getVisualizerLevels(barCount = 12) {
    const levels = new Array(barCount).fill(0.16);
    if (!this.analyser || !this.freqData) return levels;

    this.analyser.getByteFrequencyData(this.freqData);
    for (let i = 0; i < barCount; i++) {
      const bin = Math.min(this.freqData.length - 1, i + 1);
      const norm = this.freqData[bin] / 255;
      levels[i] = Math.max(0.16, Math.min(1.0, 0.16 + norm * 0.95));
    }
    return levels;
  }
}
