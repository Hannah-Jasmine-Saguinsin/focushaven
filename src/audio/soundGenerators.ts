export type SoundType =
  | "rain"
  | "fireplace"
  | "ocean"
  | "brownNoise";

export function generateSound(
  context: AudioContext,
  type: SoundType
): AudioBuffer {
  const duration = 20;
  const sampleRate = context.sampleRate;
  const length = sampleRate * duration;

  const buffer = context.createBuffer(
    1,
    length,
    sampleRate
  );

  const data = buffer.getChannelData(0);

  let last = 0;
  let smooth = 0;
  let crackle = 0;

  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    const time = i / sampleRate;

    switch (type) {
      case "rain":
        smooth = smooth * 0.85 + white * 0.15;
        data[i] = (white * 0.2 + smooth * 0.6);
        break;

      case "brownNoise":
        last = (last + 0.02 * white) / 1.02;
        data[i] = last * 3.5;
        break;

      case "ocean": {
        smooth = smooth * 0.98 + white * 0.02;

        const wave =
          0.35 +
          0.65 *
            (Math.sin(time * Math.PI * 0.2) + 1) /
            2;

        data[i] = smooth * wave * 3;
        break;
      }

      case "fireplace":
        smooth = smooth * 0.97 + white * 0.03;

        if (Math.random() < 0.0004) {
          crackle = Math.random() * 0.5;
        }

        crackle *= 0.995;

        data[i] =
          smooth * 1.5 + white * crackle;

        break;
    }

    data[i] = Math.max(
      -1,
      Math.min(1, data[i])
    );
  }

  // Fade the edges to reduce clicks when looping.
  const fadeLength = Math.floor(sampleRate * 0.05);

  for (let i = 0; i < fadeLength; i++) {
    const gain = i / fadeLength;

    data[i] *= gain;
    data[length - 1 - i] *= gain;
  }

  return buffer;
}