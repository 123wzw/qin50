import type { Server, Socket } from 'socket.io';
import { roomService } from '../services/roomService.js';
import type { Participant } from '../services/roomService.js';

interface JoinRoomData {
  roomId: string;
  name: string;
}

interface CreateRoomData {
  name: string;
  hostName: string;
}

interface UpdatePositionData {
  roomId: string;
  positionX: number;
  positionY: number;
}

interface ToggleAudioData {
  roomId: string;
  isMuted: boolean;
}

interface ToggleVideoData {
  roomId: string;
  isVideoOn: boolean;
}

interface TranscriptData {
  roomId: string;
  text: string;
  startTime: number;
  endTime: number;
  sequenceId: number;
  isFinal: boolean;
}

export function setupSocketHandlers(io: Server) {
  io.on('connection', (socket: Socket) => {
    console.log(`Client connected: ${socket.id}`);

    socket.on('createRoom', async (data: CreateRoomData, callback) => {
      try {
        const { name, hostName } = data;
        const { room, participant } = roomService.createRoom(name, hostName, socket.id);

        socket.join(room.id);

        callback?.({
          success: true,
          roomId: room.id,
          roomName: room.name,
          participant: participantToJSON(participant),
        });
      } catch (error) {
        callback?.({
          success: false,
          error: 'Failed to create room',
        });
      }
    });

    socket.on('joinRoom', async (data: JoinRoomData, callback) => {
      try {
        const { roomId, name } = data;
        const result = roomService.joinRoom(roomId, name, socket.id);

        if (!result) {
          callback?.({
            success: false,
            error: 'Room not found',
          });
          return;
        }

        const { room, participant } = result;
        socket.join(room.id);

        socket.to(room.id).emit('participantJoined', {
          participant: participantToJSON(participant),
        });

        const participants = roomService
          .getParticipants(room.id)
          .filter((p) => p.isOnline && p.id !== participant.id)
          .map(participantToJSON);

        callback?.({
          success: true,
          roomId: room.id,
          roomName: room.name,
          participant: participantToJSON(participant),
          participants,
          isRecording: room.isRecording,
        });
      } catch (error) {
        callback?.({
          success: false,
          error: 'Failed to join room',
        });
      }
    });

    socket.on('leaveRoom', (data: { roomId: string; participantId: string }) => {
      const { roomId, participantId } = data;
      const room = roomService.leaveRoom(roomId, participantId);

      if (room) {
        socket.leave(roomId);
        socket.to(roomId).emit('participantLeft', { participantId });
      }
    });

    socket.on('getRoomState', (data: { roomId: string }, callback) => {
      const room = roomService.getRoom(data.roomId);
      if (!room) {
        callback?.({ success: false, error: 'Room not found' });
        return;
      }

      const participants = roomService
        .getParticipants(data.roomId)
        .filter((p) => p.isOnline)
        .map(participantToJSON);

      callback?.({
        success: true,
        room: {
          id: room.id,
          name: room.name,
          isRecording: room.isRecording,
        },
        participants,
      });
    });

    socket.on('updatePosition', (data: UpdatePositionData) => {
      const { roomId, positionX, positionY } = data;
      const participant = roomService.getParticipantBySocketId(roomId, socket.id);

      if (!participant) return;

      roomService.updateParticipantPosition(roomId, participant.id, positionX, positionY);

      socket.to(roomId).emit('positionUpdated', {
        participantId: participant.id,
        positionX,
        positionY,
      });
    });

    socket.on('toggleAudio', (data: ToggleAudioData) => {
      const { roomId, isMuted } = data;
      const participant = roomService.getParticipantBySocketId(roomId, socket.id);

      if (!participant) return;

      roomService.updateParticipant(roomId, participant.id, { isMuted });

      socket.to(roomId).emit('participantUpdated', {
        participantId: participant.id,
        isMuted,
      });
    });

    socket.on('toggleVideo', (data: ToggleVideoData) => {
      const { roomId, isVideoOn } = data;
      const participant = roomService.getParticipantBySocketId(roomId, socket.id);

      if (!participant) return;

      roomService.updateParticipant(roomId, participant.id, { isVideoOn });

      socket.to(roomId).emit('participantUpdated', {
        participantId: participant.id,
        isVideoOn,
      });
    });

    socket.on('startRecording', (data: { roomId: string }, callback) => {
      const { roomId } = data;
      const participant = roomService.getParticipantBySocketId(roomId, socket.id);

      if (!participant || !participant.isHost) {
        callback?.({ success: false, error: 'Only host can start recording' });
        return;
      }

      const room = roomService.setRecording(roomId, true);
      if (room) {
        io.to(roomId).emit('recordingStarted', {
          startedAt: room.recordingStartTime,
        });
        callback?.({ success: true });
      }
    });

    socket.on('stopRecording', (data: { roomId: string }, callback) => {
      const { roomId } = data;
      const participant = roomService.getParticipantBySocketId(roomId, socket.id);

      if (!participant || !participant.isHost) {
        callback?.({ success: false, error: 'Only host can stop recording' });
        return;
      }

      const room = roomService.setRecording(roomId, false);
      if (room) {
        io.to(roomId).emit('recordingStopped');
        callback?.({ success: true });
      }
    });

    socket.on('transcriptChunk', (data: TranscriptData) => {
      const { roomId, text, startTime, endTime, sequenceId, isFinal } = data;
      const participant = roomService.getParticipantBySocketId(roomId, socket.id);

      if (!participant) return;

      socket.to(roomId).emit('transcriptReceived', {
        id: Date.now().toString(),
        speakerId: participant.id,
        speakerName: participant.name,
        text,
        startTime,
        endTime,
        timestamp: new Date().toISOString(),
        sequenceId,
        isFinal,
      });
    });

    socket.on('speaking', (data: { roomId: string; isSpeaking: boolean; audioLevel: number }) => {
      const { roomId, isSpeaking, audioLevel } = data;
      const participant = roomService.getParticipantBySocketId(roomId, socket.id);

      if (!participant) return;

      roomService.updateParticipant(roomId, participant.id, { isSpeaking, audioLevel });

      socket.to(roomId).emit('participantSpeaking', {
        participantId: participant.id,
        isSpeaking,
        audioLevel,
      });
    });

    socket.on('disconnect', () => {
      console.log(`Client disconnected: ${socket.id}`);

      const rooms = roomService.getAllRooms();
      for (const room of rooms) {
        const participant = [...room.participants.values()].find(
          (p) => p.socketId === socket.id
        );

        if (participant) {
          roomService.leaveRoom(room.id, participant.id);
          socket.to(room.id).emit('participantLeft', {
            participantId: participant.id,
          });
        }
      }
    });
  });
}

function participantToJSON(participant: Participant) {
  return {
    id: participant.id,
    name: participant.name,
    positionX: participant.positionX,
    positionY: participant.positionY,
    isOnline: participant.isOnline,
    isMuted: participant.isMuted,
    isVideoOn: participant.isVideoOn,
    isSpeaking: participant.isSpeaking,
    audioLevel: participant.audioLevel,
    color: participant.color,
    isHost: participant.isHost,
  };
}
