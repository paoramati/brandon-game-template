// Sounds are made with code: a note that slides from one pitch to another.
let audio: AudioContext | null = null;

function note(from: number, to: number, seconds: number, wave: OscillatorType) {
  try {
    audio ??= new AudioContext();
    const now = audio.currentTime;
    const tone = audio.createOscillator();
    const volume = audio.createGain();
    tone.type = wave;
    tone.frequency.setValueAtTime(from, now);
    tone.frequency.exponentialRampToValueAtTime(to, now + seconds);
    volume.gain.setValueAtTime(0.08, now);
    volume.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    tone.connect(volume).connect(audio.destination);
    tone.start(now);
    tone.stop(now + seconds);
  } catch {}
}

// TWEAK ME: the sounds. Pitch at the start, pitch at the end, length in seconds.
export const sound = {
  shoot: () => note(700, 180, 0.08, "square"),
  jump: () => note(220, 480, 0.12, "triangle"),
  hit: () => note(300, 120, 0.08, "square"),
  boom: () => note(180, 40, 0.3, "sawtooth"),
  win: () => note(440, 1320, 0.5, "triangle"),
};
