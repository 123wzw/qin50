import { create } from 'zustand';
import type { Participant, RoomState, TranscriptSegment, SpatialAudioConfig, AcousticConfig } from '@/types';

const PARTICIPANT_COLORS = [
  '#00d9ff',
  '#a855f7',
  '#ec4899',
  '#22c55e',
  '#f59e0b',
  '#ef4444',
  '#06b6d4',
  '#8b5cf6',
];

function getRandomColor(index: number): string {
  return PARTICIPANT_COLORS[index % PARTICIPANT_COLORS.length];
}

const MERGE_GAP_MS = 2000;

function isOverlapping(a: string, b: string): boolean {
  if (a.length === 0 || b.length === 0) return false;
  const minLen = Math.min(a.length, b.length);
  for (let len = Math.max(1, minLen - 10); len <= minLen; len++) {
    const suffix = a.slice(-len);
    const prefix = b.slice(0, len);
    if (suffix === prefix && len > 2) return true;
  }
  return false;
}

function mergeOverlappingText(existing: string, incoming: string): string {
  if (isOverlapping(existing, incoming)) {
    const minLen = Math.min(existing.length, incoming.length);
    for (let len = minLen; len >= 3; len--) {
      if (existing.slice(-len) === incoming.slice(0, len)) {
        return existing + incoming.slice(len);
      }
    }
  }
  return existing;
}

function dedupAndMerge(segments: TranscriptSegment[]): TranscriptSegment[] {
  const seen = new Map<string, TranscriptSegment>();
  const ordered: TranscriptSegment[] = [];

  for (const seg of segments) {
    const dedupKey = `${seg.speakerId}:${Math.floor(seg.startTime * 10)}`;

    if (seen.has(dedupKey)) {
      const existing = seen.get(dedupKey)!;
      const mergedText = mergeOverlappingText(existing.text, seg.text);

      if (mergedText.length >= existing.text.length) {
        const updated: TranscriptSegment = {
          ...existing,
          text: mergedText,
          endTime: Math.max(existing.endTime, seg.endTime),
          isFinal: existing.isFinal || seg.isFinal,
        };
        seen.set(dedupKey, updated);
        const idx = ordered.findIndex((s) => s.id === existing.id);
        if (idx !== -1) ordered[idx] = updated;
      }
    } else {
      seen.set(dedupKey, seg);
      ordered.push(seg);
    }
  }

  ordered.sort((a, b) => a.startTime - b.startTime || a.sequenceId - b.sequenceId);

  return ordered;
}

function mergeContiguous(segments: TranscriptSegment[]): TranscriptSegment[] {
  if (segments.length === 0) return [];

  const result: TranscriptSegment[] = [segments[0]];

  for (let i = 1; i < segments.length; i++) {
    const prev = result[result.length - 1];
    const curr = segments[i];
    const gap = (curr.startTime - prev.endTime) * 1000;

    if (
      prev.speakerId === curr.speakerId &&
      gap < MERGE_GAP_MS &&
      !prev.isFinal
    ) {
      result[result.length - 1] = {
        ...prev,
        text: prev.text + curr.text,
        endTime: curr.endTime,
        isFinal: curr.isFinal,
      };
    } else {
      result.push(curr);
    }
  }

  return result;
}

function processTranscript(segments: TranscriptSegment[]): TranscriptSegment[] {
  const deduped = dedupAndMerge(segments);
  return mergeContiguous(deduped);
}

interface RoomStore extends RoomState {
  setRoomInfo: (roomId: string, roomName: string) => void;
  setLocalParticipant: (participant: Participant) => void;
  addParticipant: (participant: Participant) => void;
  removeParticipant: (participantId: string) => void;
  updateParticipant: (participantId: string, updates: Partial<Participant>) => void;
  updateParticipantPosition: (participantId: string, x: number, y: number) => void;
  setIsRecording: (isRecording: boolean) => void;
  setIsConnected: (isConnected: boolean) => void;
  addTranscriptSegment: (segment: TranscriptSegment) => void;
  clearTranscript: () => void;
  resetRoom: () => void;
  getParticipantColor: (index: number) => string;
}

interface UIStore {
  isTranscriptOpen: boolean;
  isVideoGridOpen: boolean;
  isSettingsOpen: boolean;
  isAIAssistantOpen: boolean;
  noiseSuppressionEnabled: boolean;
  spatialAudioEnabled: boolean;
  spatialAudioConfig: SpatialAudioConfig;
  acousticConfig: AcousticConfig;
  masterVolume: number;
  microphoneMuted: boolean;
  cameraOn: boolean;
  toggleTranscript: () => void;
  toggleVideoGrid: () => void;
  toggleSettings: () => void;
  toggleAIAssistant: () => void;
  toggleNoiseSuppression: () => void;
  toggleSpatialAudio: () => void;
  setSpatialAudioConfig: (config: Partial<SpatialAudioConfig>) => void;
  setAcousticConfig: (config: Partial<AcousticConfig>) => void;
  setMasterVolume: (volume: number) => void;
  toggleMicrophone: () => void;
  toggleCamera: () => void;
  setMicrophoneMuted: (muted: boolean) => void;
  setCameraOn: (on: boolean) => void;
}

export const useRoomStore = create<RoomStore>((set) => ({
  roomId: null,
  roomName: null,
  localParticipant: null,
  participants: [],
  isRecording: false,
  isConnected: false,
  transcript: [],

  setRoomInfo: (roomId, roomName) => set({ roomId, roomName }),

  setLocalParticipant: (participant) => set({ localParticipant: participant }),

  addParticipant: (participant) =>
    set((state) => ({
      participants: [...state.participants, participant],
    })),

  removeParticipant: (participantId) =>
    set((state) => ({
      participants: state.participants.filter((p) => p.id !== participantId),
    })),

  updateParticipant: (participantId, updates) =>
    set((state) => ({
      participants: state.participants.map((p) =>
        p.id === participantId ? { ...p, ...updates } : p
      ),
    })),

  updateParticipantPosition: (participantId, x, y) =>
    set((state) => ({
      participants: state.participants.map((p) =>
        p.id === participantId ? { ...p, positionX: x, positionY: y } : p
      ),
      localParticipant:
        state.localParticipant?.id === participantId
          ? { ...state.localParticipant, positionX: x, positionY: y }
          : state.localParticipant,
    })),

  setIsRecording: (isRecording) => set({ isRecording }),

  setIsConnected: (isConnected) => set({ isConnected }),

  addTranscriptSegment: (segment) =>
    set((state) => {
      const raw = [...state.transcript, segment];
      const processed = processTranscript(raw);
      return { transcript: processed };
    }),

  clearTranscript: () => set({ transcript: [] }),

  resetRoom: () =>
    set({
      roomId: null,
      roomName: null,
      localParticipant: null,
      participants: [],
      isRecording: false,
      isConnected: false,
      transcript: [],
    }),

  getParticipantColor: (index) => getRandomColor(index),
}));

export const useUIStore = create<UIStore>((set) => ({
  isTranscriptOpen: true,
  isVideoGridOpen: true,
  isSettingsOpen: false,
  isAIAssistantOpen: false,
  noiseSuppressionEnabled: true,
  spatialAudioEnabled: true,
  spatialAudioConfig: {
    distanceModel: 'inverse',
    refDistance: 1,
    maxDistance: 100,
    rolloffFactor: 1,
    panningModel: 'HRTF',
    useHRTF: true,
    outputMode: 'headphones',
    speakerCrosstalk: 0.4,
  },
  acousticConfig: {
    preset: 'none',
    wetMix: 0.3,
    distanceScaling: true,
  },
  masterVolume: 0.8,
  microphoneMuted: false,
  cameraOn: true,

  toggleTranscript: () =>
    set((state) => ({ isTranscriptOpen: !state.isTranscriptOpen })),

  toggleVideoGrid: () =>
    set((state) => ({ isVideoGridOpen: !state.isVideoGridOpen })),

  toggleSettings: () =>
    set((state) => ({ isSettingsOpen: !state.isSettingsOpen })),

  toggleAIAssistant: () =>
    set((state) => ({ isAIAssistantOpen: !state.isAIAssistantOpen })),

  toggleNoiseSuppression: () =>
    set((state) => ({ noiseSuppressionEnabled: !state.noiseSuppressionEnabled })),

  toggleSpatialAudio: () =>
    set((state) => ({ spatialAudioEnabled: !state.spatialAudioEnabled })),

  setSpatialAudioConfig: (config) =>
    set((state) => ({
      spatialAudioConfig: { ...state.spatialAudioConfig, ...config },
    })),

  setAcousticConfig: (config) =>
    set((state) => ({
      acousticConfig: { ...state.acousticConfig, ...config },
    })),

  setMasterVolume: (volume) => set({ masterVolume: volume }),

  toggleMicrophone: () =>
    set((state) => ({ microphoneMuted: !state.microphoneMuted })),

  toggleCamera: () => set((state) => ({ cameraOn: !state.cameraOn })),

  setMicrophoneMuted: (muted) => set({ microphoneMuted: muted }),

  setCameraOn: (on) => set({ cameraOn: on }),
}));
