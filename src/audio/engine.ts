import type { Mix } from './mix';

/** D: the root of everything in tune here. */
const ROOT = 36.71;

/** Pink-ish noise: equal energy per octave, which is how wind sounds. White noise is only hiss. */
function createNoise(context: BaseAudioContext, seconds: number) {
  const buffer = context.createBuffer(1, context.sampleRate * seconds, context.sampleRate);
  const data = buffer.getChannelData(0);
  let [slow, mid, fast] = [0, 0, 0];
  for (let i = 0; i < data.length; i++) {
    const white = Math.random() * 2 - 1;
    slow = 0.997 * slow + 0.03 * white;
    mid = 0.963 * mid + 0.08 * white;
    fast = 0.57 * fast + 0.3 * white;
    data[i] = (slow + mid + fast * 0.5) * 0.5;
  }
  return buffer;
}

/** A large empty place: noise dying away, different in each ear. Used as a reverb impulse. */
function createRoom(context: BaseAudioContext, seconds: number) {
  const buffer = context.createBuffer(2, context.sampleRate * seconds, context.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 3;
  }
  return buffer;
}

/**
 * The instruments: no recordings, only oscillators and noise, so nothing to license and nothing to download.
 * It plays on any context, so it can also be measured with an OfflineAudioContext, without speakers.
 * Every change goes through setTargetAtTime: no jumps, no clicks.
 */
export function createEngine<C extends BaseAudioContext>(context: C) {
  const gain = (value: number, ...to: (AudioNode | AudioParam)[]) => {
    const node = new GainNode(context, { gain: value });
    for (const target of to) target instanceof AudioParam ? node.connect(target) : node.connect(target);
    return node;
  };
  const tone = (frequency: number, to: AudioNode | AudioParam, options: OscillatorOptions = {}) => {
    const node = new OscillatorNode(context, { frequency, ...options });
    to instanceof AudioParam ? node.connect(to) : node.connect(to);
    node.start();
    return node;
  };

  // everything → master → limiter → speakers
  const limiter = new DynamicsCompressorNode(context, { threshold: -10, knee: 8, ratio: 12, attack: 0.003, release: 0.25 });
  limiter.connect(context.destination);
  const master = gain(0, limiter);
  const room = new ConvolverNode(context, { buffer: createRoom(context, 4.5) });
  room.connect(gain(0.7, master));

  const deep = gain(0, master, gain(0.25, room));
  const deepTone = new BiquadFilterNode(context, { type: 'lowpass', frequency: 170, Q: 0.6 });
  deepTone.connect(deep);
  tone(ROOT, gain(0.5, deepTone));
  // pairs a hair apart beat slowly against each other: the drone breathes on its own
  for (const [ratio, level] of [[2, 0.3], [3, 0.1]] as const) for (const detune of [-5, 5]) tone(ROOT * ratio, gain(level / 2, deepTone), { type: 'sawtooth', detune });

  const chord = gain(0, gain(0.5, master), gain(0.7, room));
  const chordTone = new BiquadFilterNode(context, { type: 'lowpass', frequency: 380, Q: 0.4 });
  chordTone.connect(chord);
  // root, fifth, ninth, third, seventh; each voice swells at its own slow pace
  [4, 6, 9, 10, 15].forEach((ratio, i) => {
    const side = new StereoPannerNode(context, { pan: (i % 2 ? 1 : -1) * 0.15 * i });
    side.connect(chordTone);
    const voice = gain(0.06, side);
    tone(0.043 + i * 0.017, gain(0.04, voice.gain));
    for (const detune of [-7, 6]) tone(ROOT * ratio, voice, { type: 'sawtooth', detune });
  });

  const rush = gain(0, master, gain(0.3, room));
  const rushTone = new BiquadFilterNode(context, { type: 'bandpass', frequency: 300, Q: 0.6 });
  rushTone.connect(rush);
  const wind = new AudioBufferSourceNode(context, { buffer: createNoise(context, 11), loop: true }); // long enough not to hear it loop
  wind.connect(rushTone);
  wind.start();

  const ease = (param: AudioParam, value: number, seconds = 0.12) => param.setTargetAtTime(value, context.currentTime, seconds);

  return {
    context,
    /** Up to full volume, or down to silence, without a click. */
    fade: (on: boolean) => ease(master.gain, on ? 0.8 : 0, on ? 0.6 : 0.15),
    update(mix: Mix) {
      ease(deep.gain, mix.deep);
      ease(chord.gain, mix.chord);
      ease(chordTone.frequency, mix.chordTone, 0.25);
      ease(rush.gain, mix.rush);
      ease(rushTone.frequency, mix.rushTone);
    },
    /** A soft struck tone: passing into a new chapter. */
    pulse(step: number) {
      const at = context.currentTime;
      const ring = gain(0, master, gain(0.6, room));
      const pitch = ROOT * 8 * [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3][step % 5]!;
      const voice = tone(pitch, ring, { type: 'triangle' });
      ring.gain.setValueAtTime(0, at);
      ring.gain.linearRampToValueAtTime(0.12, at + 0.01);
      ring.gain.exponentialRampToValueAtTime(0.0001, at + 2.5);
      voice.stop(at + 2.6);
    },
  };
}
