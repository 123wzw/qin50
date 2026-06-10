export class NoiseSuppressor {
  private audioContext: AudioContext | null = null;
  private sourceNode: MediaStreamAudioSourceNode | null = null;
  private outputNode: GainNode | null = null;
  private noiseGateNode: DynamicsCompressorNode | null = null;
  private lowPassFilter: BiquadFilterNode | null = null;
  private highPassFilter: BiquadFilterNode | null = null;
  private presenceBoost: BiquadFilterNode | null = null;
  private destination: MediaStreamAudioDestinationNode | null = null;
  private outputStream: MediaStream | null = null;
  private enabled = true;
  private bypassGain: GainNode | null = null;
  private effectGain: GainNode | null = null;

  constructor() {
    this.initAudioContext();
  }

  private initAudioContext() {
    if (typeof window === 'undefined') return;

    this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();

    this.outputNode = this.audioContext.createGain();
    this.outputNode.gain.value = 1;

    this.bypassGain = this.audioContext.createGain();
    this.bypassGain.gain.value = 0;

    this.effectGain = this.audioContext.createGain();
    this.effectGain.gain.value = 1;

    this.highPassFilter = this.audioContext.createBiquadFilter();
    this.highPassFilter.type = 'highpass';
    this.highPassFilter.frequency.value = 60;
    this.highPassFilter.Q.value = 0.5;

    this.lowPassFilter = this.audioContext.createBiquadFilter();
    this.lowPassFilter.type = 'lowpass';
    this.lowPassFilter.frequency.value = 12000;
    this.lowPassFilter.Q.value = 0.5;

    this.presenceBoost = this.audioContext.createBiquadFilter();
    this.presenceBoost.type = 'peaking';
    this.presenceBoost.frequency.value = 2500;
    this.presenceBoost.Q.value = 0.8;
    this.presenceBoost.gain.value = 2;

    this.noiseGateNode = this.audioContext.createDynamicsCompressor();
    this.noiseGateNode.threshold.value = -50;
    this.noiseGateNode.knee.value = 15;
    this.noiseGateNode.ratio.value = 3;
    this.noiseGateNode.attack.value = 0.005;
    this.noiseGateNode.release.value = 0.2;

    this.destination = this.audioContext.createMediaStreamDestination();
    this.outputStream = this.destination.stream;

    this.outputNode.connect(this.destination);
  }

  public resume(): Promise<void> {
    if (this.audioContext?.state === 'suspended') {
      return this.audioContext.resume();
    }
    return Promise.resolve();
  }

  public setEnabled(enabled: boolean) {
    this.enabled = enabled;
    if (this.bypassGain && this.effectGain) {
      this.bypassGain.gain.value = enabled ? 0 : 1;
      this.effectGain.gain.value = enabled ? 1 : 0;
    }
  }

  public processStream(inputStream: MediaStream): MediaStream | null {
    if (!this.audioContext || !this.outputNode) return null;

    if (this.sourceNode) {
      this.sourceNode.disconnect();
    }

    this.sourceNode = this.audioContext.createMediaStreamSource(inputStream);

    if (this.highPassFilter && this.lowPassFilter && this.presenceBoost && this.noiseGateNode) {
      this.sourceNode.connect(this.highPassFilter);
      this.highPassFilter.connect(this.lowPassFilter);
      this.lowPassFilter.connect(this.presenceBoost);
      this.presenceBoost.connect(this.noiseGateNode);
      this.noiseGateNode.connect(this.effectGain!);
      this.effectGain!.connect(this.outputNode!);

      this.sourceNode.connect(this.bypassGain!);
      this.bypassGain!.connect(this.outputNode!);
    }

    return this.outputStream;
  }

  public setNoiseFloor(threshold: number) {
    if (this.noiseGateNode) {
      this.noiseGateNode.threshold.value = threshold;
    }
  }

  public setHighPassFrequency(frequency: number) {
    if (this.highPassFilter) {
      this.highPassFilter.frequency.value = frequency;
    }
  }

  public setLowPassFrequency(frequency: number) {
    if (this.lowPassFilter) {
      this.lowPassFilter.frequency.value = frequency;
    }
  }

  public setPresenceGain(gain: number) {
    if (this.presenceBoost) {
      this.presenceBoost.gain.value = gain;
    }
  }

  public getOutputStream(): MediaStream | null {
    return this.outputStream;
  }

  public dispose() {
    if (this.sourceNode) {
      this.sourceNode.disconnect();
      this.sourceNode = null;
    }

    if (this.highPassFilter) {
      this.highPassFilter.disconnect();
      this.highPassFilter = null;
    }

    if (this.lowPassFilter) {
      this.lowPassFilter.disconnect();
      this.lowPassFilter = null;
    }

    if (this.presenceBoost) {
      this.presenceBoost.disconnect();
      this.presenceBoost = null;
    }

    if (this.noiseGateNode) {
      this.noiseGateNode.disconnect();
      this.noiseGateNode = null;
    }

    if (this.bypassGain) {
      this.bypassGain.disconnect();
      this.bypassGain = null;
    }

    if (this.effectGain) {
      this.effectGain.disconnect();
      this.effectGain = null;
    }

    if (this.outputNode) {
      this.outputNode.disconnect();
      this.outputNode = null;
    }

    if (this.destination) {
      this.destination.disconnect();
      this.destination = null;
    }

    this.outputStream = null;

    if (this.audioContext) {
      this.audioContext.close();
      this.audioContext = null;
    }
  }
}

let noiseSuppressor: NoiseSuppressor | null = null;

export function getNoiseSuppressor(): NoiseSuppressor {
  if (!noiseSuppressor) {
    noiseSuppressor = new NoiseSuppressor();
  }
  return noiseSuppressor;
}
