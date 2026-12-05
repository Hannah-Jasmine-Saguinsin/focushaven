import {
  generateSound,
  type SoundType,
} from "./soundGenerators";

interface AudioChannel {
  source: AudioBufferSourceNode;
  gain: GainNode;
}

class AudioEngine {
  private context: AudioContext | null = null;

  private master: GainNode | null = null;

  private channels = new Map<
    SoundType,
    AudioChannel
  >();

  private buffers = new Map<
    SoundType,
    AudioBuffer
  >();

async initialize() {
  if (!this.context) {
    this.context = new AudioContext();

    this.master = this.context.createGain();
    this.master.gain.value = 0.5;

    this.master.connect(
      this.context.destination
    );
  }

  if (this.context.state !== "running") {
    await this.context.resume();
  }

  console.log(
    "Audio context:",
    this.context.state
  );
}

  async play(type: SoundType, volume: number) {
    await this.initialize();

    if (!this.context || !this.master) return;

    if (this.channels.has(type)) {
      this.setVolume(type, volume);
      return;
    }

    let buffer = this.buffers.get(type);

    if (!buffer) {
      buffer = generateSound(
        this.context,
        type
      );

      this.buffers.set(type, buffer);
    }

    const source =
      this.context.createBufferSource();

    const gain = this.context.createGain();

    source.buffer = buffer;
    source.loop = true;

    gain.gain.value = 0;

    source.connect(gain);
    gain.connect(this.master);

    source.start();
    console.log("Playing sound:", type, volume);
    
    this.channels.set(type, {
      source,
      gain,
    });

    this.setVolume(type, volume);
  }

  setVolume(type: SoundType, volume: number) {
    const channel = this.channels.get(type);

    if (!channel || !this.context) return;

    channel.gain.gain.setTargetAtTime(
      Math.max(0, Math.min(1, volume)),
      this.context.currentTime,
      0.08
    );
  }

  setMasterVolume(volume: number) {
    if (!this.master || !this.context) return;

    this.master.gain.setTargetAtTime(
      Math.max(0, Math.min(1, volume)),
      this.context.currentTime,
      0.08
    );
  }

  stop(type: SoundType) {
    const channel = this.channels.get(type);

    if (!channel) return;

    channel.source.stop();
    channel.source.disconnect();
    channel.gain.disconnect();

    this.channels.delete(type);
  }

  stopAll() {
    for (const type of this.channels.keys()) {
      this.stop(type);
    }
  }
}

export const audioEngine = new AudioEngine();