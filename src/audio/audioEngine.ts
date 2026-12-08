import {
  generateSound,
  type SoundType,
} from "./soundGenerators";

interface AudioChannel {
  source: AudioBufferSourceNode;
  gain: GainNode;
  stopTimer?: number;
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
      this.master.connect(this.context.destination);
    }

    const context = this.context;
    if (context.state !== "running") await context.resume();
    return this.context === context && context.state === "running";
  }

  playCompletion(volume: number) {
    const { context, master } = this;
    if (!context || !master || context.state !== "running" || volume === 0) return;
    this.setMasterVolume(volume);

    [523.25, 659.25, 783.99].forEach((frequency, index) => {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      const start = context.currentTime + index * 0.12;
      oscillator.type = "sine";
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(0.08, start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.25);
      oscillator.connect(gain);
      gain.connect(master);
      oscillator.onended = () => {
        oscillator.disconnect();
        gain.disconnect();
      };
      oscillator.start(start);
      oscillator.stop(start + 0.26);
    });
  }

  lock() {
    this.stopAll(true);
    const { context, master } = this;
    this.context = null;
    this.master = null;
    this.buffers.clear();
    master?.disconnect();
    if (context) void context.close().catch(() => {});
  }

  play(type: SoundType, volume: number) {
    if (!this.context || !this.master || this.context.state !== "running") return;

    const channel = this.channels.get(type);
    if (channel) {
      window.clearTimeout(channel.stopTimer);
      channel.stopTimer = undefined;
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

  stop(type: SoundType, immediate = false) {
    const channel = this.channels.get(type);

    if (!channel) return;

    const dispose = () => {
      channel.source.stop();
      channel.source.disconnect();
      channel.gain.disconnect();
      this.channels.delete(type);
    };
    if (immediate || !this.context || this.context.state !== "running") {
      window.clearTimeout(channel.stopTimer);
      dispose();
    } else if (channel.stopTimer === undefined) {
      channel.gain.gain.setTargetAtTime(0, this.context.currentTime, .01);
      channel.stopTimer = window.setTimeout(dispose, 60);
    }
  }

  stopAll(immediate = false) {
    for (const type of this.channels.keys()) {
      this.stop(type, immediate);
    }
  }
}

export const audioEngine = new AudioEngine();
