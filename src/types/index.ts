export interface Participant {
  id: string;
  name: string;
  positionX: number;
  positionY: number;
  isOnline: boolean;
  isMuted: boolean;
  isVideoOn: boolean;
  isSpeaking: boolean;
  audioLevel: number;
  color: string;
  isHost?: boolean;
}

export interface Room {
  id: string;
  name: string;
  hostId: string;
  participants: Participant[];
  isRecording: boolean;
  createdAt: Date;
}

export interface TranscriptSegment {
  id: string;
  speakerId: string;
  speakerName: string;
  text: string;
  startTime: number;
  endTime: number;
  timestamp: Date;
  sequenceId: number;
  isFinal: boolean;
}

export interface Recording {
  id: string;
  roomId: string;
  title: string;
  audioUrl: string;
  duration: number;
  startedAt: Date;
  endedAt?: Date;
  segments: TranscriptSegment[];
}

export interface Position {
  x: number;
  y: number;
}

export type OutputMode = 'headphones' | 'speakers';

export interface SpatialAudioConfig {
  distanceModel: 'linear' | 'inverse' | 'exponential';
  refDistance: number;
  maxDistance: number;
  rolloffFactor: number;
  panningModel: 'equalpower' | 'HRTF';
  useHRTF: boolean;
  outputMode: OutputMode;
  speakerCrosstalk: number;
}

export interface RoomState {
  roomId: string | null;
  roomName: string | null;
  localParticipant: Participant | null;
  participants: Participant[];
  isRecording: boolean;
  isConnected: boolean;
  transcript: TranscriptSegment[];
}

export interface AudioDevice {
  deviceId: string;
  label: string;
}

export interface TodoItem {
  id: string;
  text: string;
  assigneeId: string | null;
  assigneeName: string | null;
  deadline: string | null;
  sourceSegmentId: string;
  confidence: number;
  status: 'pending' | 'in_progress' | 'done';
  createdAt: Date;
}

export interface DisputePoint {
  id: string;
  topic: string;
  positions: {
    participantId: string;
    participantName: string;
    stance: 'for' | 'against' | 'neutral';
    quote: string;
  }[];
  sourceSegmentIds: string[];
  severity: 'low' | 'medium' | 'high';
  resolved: boolean;
  createdAt: Date;
}

export type AcousticPreset = 'none' | 'small_room' | 'cathedral' | 'cave' | 'auditorium' | 'outdoor';

export interface AcousticConfig {
  preset: AcousticPreset;
  wetMix: number;
  distanceScaling: boolean;
}

export type ConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'error';
