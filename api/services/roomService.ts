import { v4 as uuidv4 } from 'uuid';

export interface Participant {
  id: string;
  name: string;
  socketId: string;
  positionX: number;
  positionY: number;
  isOnline: boolean;
  isMuted: boolean;
  isVideoOn: boolean;
  isSpeaking: boolean;
  audioLevel: number;
  color: string;
  isHost: boolean;
}

export interface Room {
  id: string;
  name: string;
  hostId: string;
  participants: Map<string, Participant>;
  isRecording: boolean;
  createdAt: Date;
  recordingStartTime?: Date;
}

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

class RoomService {
  private rooms: Map<string, Room> = new Map();

  createRoom(name: string, hostName: string, socketId: string): { room: Room; participant: Participant } {
    const roomId = uuidv4().slice(0, 8);
    const hostId = uuidv4();

    const participant: Participant = {
      id: hostId,
      name: hostName,
      socketId,
      positionX: 0.5,
      positionY: 0.5,
      isOnline: true,
      isMuted: false,
      isVideoOn: true,
      isSpeaking: false,
      audioLevel: 0,
      color: PARTICIPANT_COLORS[0],
      isHost: true,
    };

    const room: Room = {
      id: roomId,
      name,
      hostId,
      participants: new Map(),
      isRecording: false,
      createdAt: new Date(),
    };

    room.participants.set(hostId, participant);
    this.rooms.set(roomId, room);

    return { room, participant };
  }

  joinRoom(roomId: string, name: string, socketId: string): { room: Room; participant: Participant } | null {
    const room = this.rooms.get(roomId);
    if (!room) return null;

    const participantId = uuidv4();
    const participantIndex = room.participants.size % PARTICIPANT_COLORS.length;

    const angle = (room.participants.size * 2 * Math.PI) / Math.max(4, room.participants.size + 1);
    const radius = 0.25;
    const positionX = 0.5 + radius * Math.cos(angle);
    const positionY = 0.5 + radius * Math.sin(angle);

    const participant: Participant = {
      id: participantId,
      name,
      socketId,
      positionX: Math.max(0.1, Math.min(0.9, positionX)),
      positionY: Math.max(0.1, Math.min(0.9, positionY)),
      isOnline: true,
      isMuted: false,
      isVideoOn: true,
      isSpeaking: false,
      audioLevel: 0,
      color: PARTICIPANT_COLORS[participantIndex],
      isHost: false,
    };

    room.participants.set(participantId, participant);

    return { room, participant };
  }

  leaveRoom(roomId: string, participantId: string): Room | null {
    const room = this.rooms.get(roomId);
    if (!room) return null;

    const participant = room.participants.get(participantId);
    if (participant) {
      participant.isOnline = false;
      participant.socketId = '';
    }

    if (room.participants.size === 0 || [...room.participants.values()].every((p) => !p.isOnline)) {
      setTimeout(() => {
        const currentRoom = this.rooms.get(roomId);
        if (currentRoom && [...currentRoom.participants.values()].every((p) => !p.isOnline)) {
          this.rooms.delete(roomId);
        }
      }, 60000);
    }

    return room;
  }

  getRoom(roomId: string): Room | null {
    return this.rooms.get(roomId) || null;
  }

  updateParticipantPosition(
    roomId: string,
    participantId: string,
    positionX: number,
    positionY: number
  ): Participant | null {
    const room = this.rooms.get(roomId);
    if (!room) return null;

    const participant = room.participants.get(participantId);
    if (!participant) return null;

    participant.positionX = positionX;
    participant.positionY = positionY;

    return participant;
  }

  updateParticipant(
    roomId: string,
    participantId: string,
    updates: Partial<Participant>
  ): Participant | null {
    const room = this.rooms.get(roomId);
    if (!room) return null;

    const participant = room.participants.get(participantId);
    if (!participant) return null;

    Object.assign(participant, updates);

    return participant;
  }

  setRecording(roomId: string, isRecording: boolean): Room | null {
    const room = this.rooms.get(roomId);
    if (!room) return null;

    room.isRecording = isRecording;
    room.recordingStartTime = isRecording ? new Date() : undefined;

    return room;
  }

  getParticipants(roomId: string): Participant[] {
    const room = this.rooms.get(roomId);
    if (!room) return [];

    return [...room.participants.values()];
  }

  getParticipantBySocketId(roomId: string, socketId: string): Participant | null {
    const room = this.rooms.get(roomId);
    if (!room) return null;

    for (const participant of room.participants.values()) {
      if (participant.socketId === socketId) {
        return participant;
      }
    }

    return null;
  }

  getAllRooms(): Room[] {
    return [...this.rooms.values()];
  }
}

export const roomService = new RoomService();
