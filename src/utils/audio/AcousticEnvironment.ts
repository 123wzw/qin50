import type { AcousticPreset, AcousticConfig } from '@/types';

interface RoomAcoustics {
  rt60: number;
  earlyReflections: number;
  lateDiffusion: number;
  absorption: number;
  preDelay: number;
  roomSize: number;
}

const PRESET_ACOUSTICS: Record<AcousticPreset, RoomAcoustics> = {
  none: {
    rt60: 0,
    earlyReflections: 0,
    lateDiffusion: 0,
    absorption: 1,
    preDelay: 0,
    roomSize: 0,
  },
  small_room: {
    rt60: 0.4,
    earlyReflections: 0.15,
    lateDiffusion: 0.05,
    absorption: 0.7,
    preDelay: 0.005,
    roomSize: 0.2,
  },
  cathedral: {
    rt60: 4.0,
    earlyReflections: 0.35,
    lateDiffusion: 0.8,
    absorption: 0.15,
    preDelay: 0.04,
    roomSize: 1.0,
  },
  cave: {
    rt60: 2.5,
    earlyReflections: 0.4,
    lateDiffusion: 0.6,
    absorption: 0.25,
    preDelay: 0.02,
    roomSize: 0.7,
  },
  auditorium: {
    rt60: 1.8,
    earlyReflections: 0.25,
    lateDiffusion: 0.4,
    absorption: 0.45,
    preDelay: 0.015,
    roomSize: 0.6,
  },
  outdoor: {
    rt60: 0.15,
    earlyReflections: 0.02,
    lateDiffusion: 0.01,
    absorption: 0.95,
    preDelay: 0.001,
    roomSize: 0.05,
  },
};

export class AcousticEnvironment {
  private audioContext: AudioContext | null = null;
  private convolver: ConvolverNode | null = null;
  private wetGain: GainNode | null = null;
  private dryGain: GainNode | null = null;
  private inputNode: GainNode | null = null;
  private outputNode: GainNode | null = null;
  private config: AcousticConfig = {
    preset: 'none',
    wetMix: 0.3,
    distanceScaling: true,
  };
  private impulseResponseCache: Map<AcousticPreset, AudioBuffer> = new Map();

  constructor(audioContext: AudioContext) {
    this.audioContext = audioContext;
    this.initNodes();
  }

  private initNodes() {
    this.inputNode = this.audioContext!.createGain();
    this.inputNode.gain.value = 1;

    this.outputNode = this.audioContext!.createGain();
    this.outputNode.gain.value = 1;

    this.dryGain = this.audioContext!.createGain();
    this.dryGain.gain.value = 1;

    this.wetGain = this.audioContext!.createGain();
    this.wetGain.gain.value = 0;

    this.convolver = this.audioContext!.createConvolver();

    this.inputNode.connect(this.dryGain);
    this.dryGain.connect(this.outputNode);

    this.inputNode.connect(this.convolver);
    this.convolver.connect(this.wetGain);
    this.wetGain.connect(this.outputNode);
  }

  public setConfig(config: Partial<AcousticConfig>) {
    const prevPreset = this.config.preset;
    this.config = { ...this.config, ...config };

    if (config.preset !== undefined && config.preset !== prevPreset) {
      this.applyPreset(config.preset);
    }

    if (config.wetMix !== undefined) {
      this.updateWetMix(config.wetMix);
    }
  }

  private async applyPreset(preset: AcousticPreset) {
    if (!this.audioContext || !this.convolver) return;

    if (preset === 'none') {
      this.wetGain!.gain.value = 0;
      this.dryGain!.gain.value = 1;
      return;
    }

    let buffer = this.impulseResponseCache.get(preset);
    if (!buffer) {
      buffer = this.generateImpulseResponse(preset);
      this.impulseResponseCache.set(preset, buffer);
    }

    try {
      this.convolver.buffer = buffer;
      this.updateWetMix(this.config.wetMix);
    } catch (e) {
      console.error('Failed to set impulse response:', e);
    }
  }

  private updateWetMix(mix: number) {
    if (!this.wetGain || !this.dryGain) return;

    const wet = Math.max(0, Math.min(1, mix));
    const dry = 1 - wet * 0.3;

    this.wetGain.gain.setTargetAtTime(wet, this.audioContext!.currentTime, 0.05);
    this.dryGain.gain.setTargetAtTime(dry, this.audioContext!.currentTime, 0.05);
  }

  public updateForDistance(distance: number, maxDistance: number) {
    if (!this.config.distanceScaling || this.config.preset === 'none') return;
    if (!this.wetGain || !this.dryGain) return;

    const normalizedDist = Math.min(distance / maxDistance, 1);
    const acoustics = PRESET_ACOUSTICS[this.config.preset];

    const baseWet = this.config.wetMix;
    const distanceWetBoost = normalizedDist * acoustics.rt60 * 0.15;
    const wet = Math.min(baseWet + distanceWetBoost, 0.9);

    const dry = Math.max(1 - wet * 0.4, 0.3);

    this.wetGain.gain.setTargetAtTime(wet, this.audioContext!.currentTime, 0.1);
    this.dryGain.gain.setTargetAtTime(dry, this.audioContext!.currentTime, 0.1);
  }

  private generateImpulseResponse(preset: AcousticPreset): AudioBuffer {
    const acoustics = PRESET_ACOUSTICS[preset];
    const sampleRate = this.audioContext!.sampleRate;
    const duration = acoustics.rt60 * 1.2 + 0.1;
    const length = Math.floor(sampleRate * duration);

    const buffer = this.audioContext!.createBuffer(2, length, sampleRate);

    for (let channel = 0; channel < 2; channel++) {
      const data = buffer.getChannelData(channel);
      this.fillImpulseChannel(data, acoustics, sampleRate, channel);
    }

    return buffer;
  }

  private fillImpulseChannel(
    data: Float32Array,
    acoustics: RoomAcoustics,
    sampleRate: number,
    channel: number
  ) {
    const length = data.length;
    const panOffset = channel === 0 ? 0.0003 : -0.0003;
    const dirGain = 1 - acoustics.roomSize * 0.3;

    data[0] = dirGain * (0.8 + Math.random() * 0.2);

    const preDelaySamples = Math.floor(acoustics.preDelay * sampleRate);
    for (let i = 1; i < preDelaySamples; i++) {
      data[i] = 0;
    }

    const numEarly = 6 + Math.floor(acoustics.roomSize * 10);
    const earlyStart = preDelaySamples;
    const earlyEnd = Math.floor(earlyStart + 0.08 * sampleRate * (1 + acoustics.roomSize));

    for (let ref = 0; ref < numEarly; ref++) {
      const pos = earlyStart + Math.floor(((earlyEnd - earlyStart) * (ref + 1)) / (numEarly + 1));
      if (pos < length) {
        const interDelay = Math.floor((panOffset + (Math.random() - 0.5) * 0.001) * sampleRate);
        const targetPos = Math.max(0, Math.min(length - 1, pos + interDelay));
        const amplitude = acoustics.earlyReflections * (1 - ref / numEarly) * (0.5 + Math.random() * 0.5);
        data[targetPos] += amplitude;
      }
    }

    const lateStart = earlyEnd;
    const rt60DecayPerSample = Math.pow(10, -3 / (acoustics.rt60 * sampleRate));
    const diffusionFactor = acoustics.lateDiffusion;

    let seed = channel + 1;
    const noise = () => {
      seed = (seed * 16807 + 0) % 2147483647;
      return (seed / 2147483647) * 2 - 1;
    };

    for (let i = lateStart; i < length; i++) {
      const timeFromLate = (i - lateStart) / sampleRate;
      const baseDecay = Math.pow(rt60DecayPerSample, i - lateStart);

      const earlyDecay = Math.exp(-timeFromLate * 6 / Math.max(acoustics.rt60, 0.1));
      const lateDecay = Math.exp(-timeFromLate * 2 / Math.max(acoustics.rt60, 0.1));

      const randomNoise = noise();
      const filtered = randomNoise * diffusionFactor + randomNoise * (1 - diffusionFactor) * 0.5;

      data[i] = filtered * baseDecay * lateDecay * 0.5;
    }

    const endFade = Math.floor(sampleRate * 0.05);
    for (let i = length - endFade; i < length; i++) {
      const fade = (length - i) / endFade;
      data[i] *= fade;
    }

    let peak = 0;
    for (let i = 0; i < length; i++) {
      peak = Math.max(peak, Math.abs(data[i]));
    }
    if (peak > 0) {
      const scale = 0.9 / peak;
      for (let i = 0; i < length; i++) {
        data[i] *= scale;
      }
    }
  }

  public connectInput(sourceNode: AudioNode) {
    if (this.inputNode) {
      sourceNode.connect(this.inputNode);
    }
  }

  public connectOutput(destination: AudioNode) {
    if (this.outputNode) {
      this.outputNode.connect(destination);
    }
  }

  public getInputNode(): GainNode | null {
    return this.inputNode;
  }

  public getOutputNode(): GainNode | null {
    return this.outputNode;
  }

  public dispose() {
    if (this.inputNode) {
      this.inputNode.disconnect();
      this.inputNode = null;
    }
    if (this.convolver) {
      this.convolver.disconnect();
      this.convolver = null;
    }
    if (this.wetGain) {
      this.wetGain.disconnect();
      this.wetGain = null;
    }
    if (this.dryGain) {
      this.dryGain.disconnect();
      this.dryGain = null;
    }
    if (this.outputNode) {
      this.outputNode.disconnect();
      this.outputNode = null;
    }
    this.impulseResponseCache.clear();
  }
}

export const PRESET_LABELS: Record<AcousticPreset, string> = {
  none: '无混响（直通）',
  small_room: '小会议室',
  cathedral: '大教堂',
  cave: '洞穴',
  auditorium: '音乐厅',
  outdoor: '户外',
};

export const PRESET_DESCRIPTIONS: Record<AcousticPreset, string> = {
  none: '无房间声学效果，干声直出',
  small_room: '小型会议室，轻微混响，RT60 ≈ 0.4s',
  cathedral: '大教堂，长混响尾音，RT60 ≈ 4.0s',
  cave: '天然洞穴，中长混响+强早期反射',
  auditorium: '音乐厅，温暖混响，RT60 ≈ 1.8s',
  outdoor: '户外开放空间，几乎无混响',
};
