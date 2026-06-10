import type { SpatialAudioConfig, OutputMode, AcousticConfig, AcousticPreset } from '@/types';
import { AcousticEnvironment } from './AcousticEnvironment';

const DEFAULT_CONFIG: SpatialAudioConfig = {
  distanceModel: 'inverse',
  refDistance: 1,
  maxDistance: 100,
  rolloffFactor: 1,
  panningModel: 'HRTF',
  useHRTF: true,
  outputMode: 'headphones',
  speakerCrosstalk: 0.4,
};

function effectivePanningModel(config: SpatialAudioConfig): PanningModelType {
  if (config.outputMode === 'speakers') {
    return 'equalpower';
  }
  return config.panningModel as PanningModelType;
}

export class SpatialAudioManager {
  private audioContext: AudioContext | null = null;
  private listener: AudioListener | null = null;
  private masterGain: GainNode | null = null;
  private mixCompressor: DynamicsCompressorNode | null = null;
  private crosstalkNode: ChannelMergerNode | null = null;
  private crosstalkSplitter: ChannelSplitterNode | null = null;
  private crosstalkGainL: GainNode | null = null;
  private crosstalkGainR: GainNode | null = null;
  private sources: Map<string, SpatialAudioSource> = new Map();
  private config: SpatialAudioConfig = { ...DEFAULT_CONFIG };
  private acousticConfig: AcousticConfig = {
    preset: 'none',
    wetMix: 0.3,
    distanceScaling: true,
  };
  private listenerPosition = { x: 0, y: 0, z: 0 };
  private hrtfBuffer: AudioBuffer | null = null;
  private enabled = true;

  constructor() {
    this.initAudioContext();
  }

  private initAudioContext() {
    if (typeof window === 'undefined') return;

    this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    this.listener = this.audioContext.listener;

    this.masterGain = this.audioContext.createGain();
    this.masterGain.gain.value = 0.8;

    this.mixCompressor = this.audioContext.createDynamicsCompressor();
    this.mixCompressor.threshold.value = -24;
    this.mixCompressor.knee.value = 12;
    this.mixCompressor.ratio.value = 6;
    this.mixCompressor.attack.value = 0.003;
    this.mixCompressor.release.value = 0.15;

    this.masterGain.connect(this.mixCompressor);
    this.mixCompressor.connect(this.audioContext.destination);

    this.generateHRTF();
  }

  private generateHRTF() {
    if (!this.audioContext) return;

    const sampleRate = this.audioContext.sampleRate;
    const duration = 0.02;
    const length = Math.floor(sampleRate * duration);

    this.hrtfBuffer = this.audioContext.createBuffer(2, length, sampleRate);

    for (let channel = 0; channel < 2; channel++) {
      const data = this.hrtfBuffer.getChannelData(channel);
      for (let i = 0; i < length; i++) {
        const t = i / sampleRate;
        const envelope = Math.exp(-t * 300);
        const delay = channel === 0 ? 0 : 0.0003;
        const phase = channel === 0 ? 0 : Math.PI * 0.3;
        data[i] = envelope * Math.sin(2 * Math.PI * 1000 * (t - delay) + phase) * 0.1;
      }
    }
  }

  private applyOutputMode() {
    if (!this.audioContext || !this.masterGain) return;

    this.disconnectCrosstalk();

    if (this.config.outputMode === 'speakers') {
      this.setupCrosstalk(this.config.speakerCrosstalk);
    }

    this.sources.forEach((source) => {
      source.setOutputMode(this.config.outputMode);
    });
  }

  private setupCrosstalk(amount: number) {
    if (!this.audioContext || !this.masterGain || !this.mixCompressor) return;

    this.crosstalkSplitter = this.audioContext.createChannelSplitter(2);
    this.crosstalkGainL = this.audioContext.createGain();
    this.crosstalkGainL.gain.value = amount;
    this.crosstalkGainR = this.audioContext.createGain();
    this.crosstalkGainR.gain.value = amount;

    this.crosstalkNode = this.audioContext.createChannelMerger(2);

    this.masterGain.connect(this.crosstalkSplitter);
    this.masterGain.connect(this.mixCompressor);

    this.crosstalkSplitter.connect(this.crosstalkGainL, 0);
    this.crosstalkSplitter.connect(this.crosstalkGainR, 1);

    this.crosstalkGainL.connect(this.crosstalkNode, 0, 1);
    this.crosstalkGainR.connect(this.crosstalkNode, 0, 0);

    this.crosstalkNode.connect(this.mixCompressor);
  }

  private disconnectCrosstalk() {
    if (this.crosstalkSplitter) {
      this.crosstalkSplitter.disconnect();
      this.crosstalkSplitter = null;
    }
    if (this.crosstalkGainL) {
      this.crosstalkGainL.disconnect();
      this.crosstalkGainL = null;
    }
    if (this.crosstalkGainR) {
      this.crosstalkGainR.disconnect();
      this.crosstalkGainR = null;
    }
    if (this.crosstalkNode) {
      this.crosstalkNode.disconnect();
      this.crosstalkNode = null;
    }
  }

  public resume(): Promise<void> {
    if (this.audioContext?.state === 'suspended') {
      return this.audioContext.resume();
    }
    return Promise.resolve();
  }

  public setEnabled(enabled: boolean) {
    this.enabled = enabled;
    this.sources.forEach((source) => {
      source.setEnabled(enabled);
    });
  }

  public setConfig(config: Partial<SpatialAudioConfig>) {
    const prevOutputMode = this.config.outputMode;
    this.config = { ...this.config, ...config };

    const effectivePanning = effectivePanningModel(this.config);
    this.sources.forEach((source) => {
      source.updateConfig({ ...this.config, panningModel: effectivePanning as any });
    });

    if (config.outputMode !== undefined && config.outputMode !== prevOutputMode) {
      this.applyOutputMode();
    }

    if (config.speakerCrosstalk !== undefined && this.config.outputMode === 'speakers') {
      this.disconnectCrosstalk();
      this.setupCrosstalk(config.speakerCrosstalk);
    }
  }

  public setAcousticConfig(config: Partial<AcousticConfig>) {
    this.acousticConfig = { ...this.acousticConfig, ...config };

    this.sources.forEach((source) => {
      source.updateAcousticConfig(this.acousticConfig);
    });
  }

  public setMasterVolume(volume: number) {
    if (this.masterGain) {
      this.masterGain.gain.value = volume;
    }
  }

  public setListenerPosition(x: number, y: number) {
    this.listenerPosition = { x, y, z: 0 };

    if (this.listener) {
      if ('positionX' in this.listener) {
        this.listener.positionX.value = x;
        this.listener.positionY.value = y;
        this.listener.positionZ.value = 0;
      } else {
        (this.listener as any).setPosition(x, y, 0);
      }
    }

    this.sources.forEach((source) => {
      const dist = this.computeDistance(source.getPosition());
      source.updateDistanceForAcoustics(dist, this.config.maxDistance);
    });
  }

  private computeDistance(pos: { x: number; y: number; z: number }): number {
    const dx = pos.x - this.listenerPosition.x;
    const dy = pos.y - this.listenerPosition.y;
    return Math.sqrt(dx * dx + dy * dy);
  }

  public setListenerOrientation(forwardX: number, forwardY: number, forwardZ: number, upX: number, upY: number, upZ: number) {
    if (this.listener) {
      if ('forwardX' in this.listener) {
        this.listener.forwardX.value = forwardX;
        this.listener.forwardY.value = forwardY;
        this.listener.forwardZ.value = forwardZ;
        this.listener.upX.value = upX;
        this.listener.upY.value = upY;
        this.listener.upZ.value = upZ;
      } else {
        (this.listener as any).setOrientation(forwardX, forwardY, forwardZ, upX, upY, upZ);
      }
    }
  }

  public addSource(id: string, stream: MediaStream): MediaStream | null {
    if (!this.audioContext || !this.masterGain) return null;

    const effectivePanning = effectivePanningModel(this.config);
    const sourceConfig = { ...this.config, panningModel: effectivePanning as any };

    const source = new SpatialAudioSource(
      this.audioContext,
      sourceConfig,
      this.hrtfBuffer,
      this.enabled
    );

    source.setAcousticEnvironment(new AcousticEnvironment(this.audioContext));
    source.updateAcousticConfig(this.acousticConfig);

    source.connectInput(stream);
    source.connectOutput(this.masterGain);

    this.sources.set(id, source);

    return source.getOutputStream();
  }

  public removeSource(id: string) {
    const source = this.sources.get(id);
    if (source) {
      source.dispose();
      this.sources.delete(id);
    }
  }

  public updateSourcePosition(id: string, x: number, y: number) {
    const source = this.sources.get(id);
    if (source) {
      source.setPosition(x, y, 0);

      const dist = this.computeDistance({ x, y, z: 0 });
      source.updateDistanceForAcoustics(dist, this.config.maxDistance);
    }
  }

  public setSourceVolume(id: string, volume: number) {
    const source = this.sources.get(id);
    if (source) {
      source.setVolume(volume);
    }
  }

  public getAudioContext(): AudioContext | null {
    return this.audioContext;
  }

  public dispose() {
    this.disconnectCrosstalk();
    this.sources.forEach((source) => source.dispose());
    this.sources.clear();

    if (this.mixCompressor) {
      this.mixCompressor.disconnect();
      this.mixCompressor = null;
    }

    if (this.masterGain) {
      this.masterGain.disconnect();
      this.masterGain = null;
    }

    if (this.audioContext) {
      this.audioContext.close();
      this.audioContext = null;
    }
  }
}

class SpatialAudioSource {
  private audioContext: AudioContext;
  private panner: PannerNode;
  private gainNode: GainNode;
  private convolver: ConvolverNode | null = null;
  private sourceNode: MediaStreamAudioSourceNode | null = null;
  private outputNode: GainNode;
  private directGain: GainNode;
  private hrtfGain: GainNode;
  private config: SpatialAudioConfig;
  private enabled: boolean;
  private position = { x: 0, y: 0, z: 0 };
  private hrtfBuffer: AudioBuffer | null;
  private outputStream: MediaStream | null = null;
  private destination: MediaStreamAudioDestinationNode | null = null;
  private outputMode: OutputMode = 'headphones';
  private acousticEnv: AcousticEnvironment | null = null;
  private acousticConfig: AcousticConfig = {
    preset: 'none',
    wetMix: 0.3,
    distanceScaling: true,
  };

  constructor(
    audioContext: AudioContext,
    config: SpatialAudioConfig,
    hrtfBuffer: AudioBuffer | null,
    enabled: boolean
  ) {
    this.audioContext = audioContext;
    this.config = config;
    this.hrtfBuffer = hrtfBuffer;
    this.enabled = enabled;
    this.outputMode = config.outputMode;

    this.panner = audioContext.createPanner();
    this.panner.panningModel = effectivePanningModel(config);
    this.panner.distanceModel = config.distanceModel;
    this.panner.refDistance = config.refDistance;
    this.panner.maxDistance = config.maxDistance;
    this.panner.rolloffFactor = config.rolloffFactor;
    this.panner.coneInnerAngle = 360;
    this.panner.coneOuterAngle = 0;
    this.panner.coneOuterGain = 1;

    const sourceCount = 6;
    const perSourceGain = 1 / Math.sqrt(sourceCount);

    this.gainNode = audioContext.createGain();
    this.gainNode.gain.value = perSourceGain;

    this.directGain = audioContext.createGain();
    this.directGain.gain.value = 1;

    this.hrtfGain = audioContext.createGain();
    this.hrtfGain.gain.value = (config.useHRTF && config.outputMode === 'headphones') ? 0.7 : 0;

    this.outputNode = audioContext.createGain();
    this.outputNode.gain.value = enabled ? 1 : 1;

    if (hrtfBuffer && config.useHRTF && config.outputMode === 'headphones') {
      this.convolver = audioContext.createConvolver();
      this.convolver.buffer = hrtfBuffer;
    }
  }

  public setAcousticEnvironment(env: AcousticEnvironment) {
    this.acousticEnv = env;
  }

  public connectInput(stream: MediaStream) {
    this.sourceNode = this.audioContext.createMediaStreamSource(stream);
    this.sourceNode.connect(this.panner);
    this.panner.connect(this.gainNode);

    this.gainNode.connect(this.directGain);

    if (this.acousticEnv && this.acousticConfig.preset !== 'none') {
      this.directGain.connect(this.acousticEnv.getInputNode()!);
      this.acousticEnv.connectOutput(this.outputNode);
      this.acousticEnv.setConfig(this.acousticConfig);
    } else {
      this.directGain.connect(this.outputNode);
    }

    if (this.convolver) {
      this.gainNode.connect(this.convolver);
      this.convolver.connect(this.hrtfGain);
      this.hrtfGain.connect(this.outputNode);
    }
  }

  public connectOutput(destination: AudioNode) {
    this.outputNode.connect(destination);
  }

  public getOutputStream(): MediaStream | null {
    if (!this.outputStream) {
      this.destination = this.audioContext.createMediaStreamDestination();
      this.outputNode.connect(this.destination);
      this.outputStream = this.destination.stream;
    }
    return this.outputStream;
  }

  public getPosition(): { x: number; y: number; z: number } {
    return this.position;
  }

  public setPosition(x: number, y: number, z: number) {
    this.position = { x, y, z };

    if ('positionX' in this.panner) {
      this.panner.positionX.value = x;
      this.panner.positionY.value = y;
      this.panner.positionZ.value = z;
    } else {
      (this.panner as any).setPosition(x, y, z);
    }
  }

  public setVolume(volume: number) {
    this.gainNode.gain.value = volume;
  }

  public setEnabled(enabled: boolean) {
    this.enabled = enabled;
    if (enabled) {
      this.panner.panningModel = effectivePanningModel(this.config);
      this.hrtfGain.gain.value =
        (this.config.useHRTF && this.config.outputMode === 'headphones') ? 0.7 : 0;
    } else {
      this.panner.panningModel = 'equalpower';
      this.hrtfGain.gain.value = 0;
    }
  }

  public setOutputMode(mode: OutputMode) {
    this.outputMode = mode;

    this.panner.panningModel = effectivePanningModel(this.config);

    if (mode === 'speakers') {
      this.hrtfGain.gain.value = 0;

      if (this.convolver) {
        try {
          this.gainNode.disconnect(this.convolver);
          this.convolver.disconnect(this.hrtfGain);
        } catch (_) {}
      }
    } else {
      if (this.config.useHRTF && this.convolver) {
        this.hrtfGain.gain.value = 0.7;
        try {
          this.gainNode.connect(this.convolver);
          this.convolver.connect(this.hrtfGain);
        } catch (_) {}
      }
    }
  }

  public updateAcousticConfig(config: AcousticConfig) {
    this.acousticConfig = config;
    if (this.acousticEnv) {
      this.acousticEnv.setConfig(config);
    }
  }

  public updateDistanceForAcoustics(distance: number, maxDistance: number) {
    if (this.acousticEnv && this.acousticConfig.distanceScaling) {
      this.acousticEnv.updateForDistance(distance, maxDistance);
    }
  }

  public updateConfig(config: SpatialAudioConfig) {
    this.config = config;
    this.panner.panningModel = effectivePanningModel(config);
    this.panner.distanceModel = config.distanceModel;
    this.panner.refDistance = config.refDistance;
    this.panner.maxDistance = config.maxDistance;
    this.panner.rolloffFactor = config.rolloffFactor;

    if (config.outputMode === 'headphones' && this.convolver) {
      this.hrtfGain.gain.value = config.useHRTF ? 0.7 : 0;
    }
  }

  public dispose() {
    if (this.sourceNode) {
      this.sourceNode.disconnect();
    }

    this.panner.disconnect();
    this.gainNode.disconnect();
    this.directGain.disconnect();
    this.hrtfGain.disconnect();
    this.outputNode.disconnect();

    if (this.convolver) {
      this.convolver.disconnect();
    }

    if (this.acousticEnv) {
      this.acousticEnv.dispose();
      this.acousticEnv = null;
    }

    if (this.destination) {
      this.destination.disconnect();
    }
  }
}

let spatialAudioManager: SpatialAudioManager | null = null;

export function getSpatialAudioManager(): SpatialAudioManager {
  if (!spatialAudioManager) {
    spatialAudioManager = new SpatialAudioManager();
  }
  return spatialAudioManager;
}
