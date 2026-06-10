import React, { useEffect, useRef, useCallback, useState } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { RoomView } from '@/components/room/RoomView';
import { VideoGrid } from '@/components/room/VideoGrid';
import { ControlBar } from '@/components/control/ControlBar';
import { TranscriptPanel } from '@/components/transcript/TranscriptPanel';
import { SettingsPanel } from '@/components/control/SettingsPanel';
import AIAssistantPanel from '@/components/ai/AIAssistantPanel';
import { useRoomStore, useUIStore } from '@/store/useRoomStore';
import { useAIAssistantStore } from '@/store/useAIAssistantStore';
import { getSpatialAudioManager } from '@/utils/audio/SpatialAudioManager';
import { getNoiseSuppressor } from '@/utils/audio/NoiseSuppressor';
import type { Participant, TranscriptSegment } from '@/types';
import { v4 as uuidv4 } from 'uuid';
import { Copy, Share2 } from 'lucide-react';

interface LocationState {
  roomName?: string;
  isHost?: boolean;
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

function getRandomColor(index: number): string {
  return PARTICIPANT_COLORS[index % PARTICIPANT_COLORS.length];
}

export const RoomPage: React.FC = () => {
  const { roomId } = useParams<{ roomId: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const locationState = location.state as LocationState;
  const [isJoined, setIsJoined] = useState(false);
  const [copied, setCopied] = useState(false);

  const {
    participants,
    localParticipant,
    transcript,
    isRecording,
    setRoomInfo,
    setLocalParticipant,
    addParticipant,
    removeParticipant,
    updateParticipantPosition,
    addTranscriptSegment,
    resetRoom,
  } = useRoomStore();

  const {
    spatialAudioEnabled,
    spatialAudioConfig,
    acousticConfig,
    masterVolume,
    noiseSuppressionEnabled,
    microphoneMuted,
    cameraOn,
    isTranscriptOpen,
    isAIAssistantOpen,
  } = useUIStore();

  const audioManagerRef = useRef<ReturnType<typeof getSpatialAudioManager> | null>(null);
  const noiseSuppressorRef = useRef<ReturnType<typeof getNoiseSuppressor> | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const audioLevelIntervalRef = useRef<number | null>(null);
  const transcriptIntervalRef = useRef<number | null>(null);
  const audioAnalyserRef = useRef<AnalyserNode | null>(null);

  const initializeAudio = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: cameraOn,
      });

      localStreamRef.current = stream;

      audioManagerRef.current = getSpatialAudioManager();
      noiseSuppressorRef.current = getNoiseSuppressor();

      await audioManagerRef.current.resume();
      await noiseSuppressorRef.current.resume();

      audioManagerRef.current.setEnabled(spatialAudioEnabled);
      audioManagerRef.current.setConfig(spatialAudioConfig);
      audioManagerRef.current.setMasterVolume(masterVolume);
      noiseSuppressorRef.current.setEnabled(noiseSuppressionEnabled);

      if (localParticipant) {
        audioManagerRef.current.setListenerPosition(
          localParticipant.positionX,
          localParticipant.positionY
        );
      }

      if (audioManagerRef.current?.getAudioContext()) {
        const ctx = audioManagerRef.current.getAudioContext();
        if (ctx && stream.getAudioTracks().length > 0) {
          const source = ctx.createMediaStreamSource(stream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 256;
          source.connect(analyser);
          audioAnalyserRef.current = analyser;
          startAudioLevelMonitoring();
        }
      }

      simulateOtherParticipants();
    } catch (error) {
      console.error('Failed to initialize audio:', error);
    }
  }, [spatialAudioEnabled, spatialAudioConfig, masterVolume, noiseSuppressionEnabled, cameraOn, localParticipant]);

  const startAudioLevelMonitoring = useCallback(() => {
    if (audioLevelIntervalRef.current) {
      clearInterval(audioLevelIntervalRef.current);
    }

    audioLevelIntervalRef.current = window.setInterval(() => {
      if (!audioAnalyserRef.current || !localParticipant || microphoneMuted) return;

      const dataArray = new Uint8Array(audioAnalyserRef.current.frequencyBinCount);
      audioAnalyserRef.current.getByteFrequencyData(dataArray);

      const sum = dataArray.reduce((a, b) => a + b, 0);
      const average = sum / dataArray.length;
      const audioLevel = Math.min(1, average / 100);

      if (localParticipant) {
        const isSpeaking = audioLevel > 0.2;
        useRoomStore.setState((state) => ({
          localParticipant: state.localParticipant
            ? { ...state.localParticipant, isSpeaking, audioLevel }
            : null,
        }));
      }
    }, 100);
  }, [localParticipant, microphoneMuted]);

  const simulateOtherParticipants = useCallback(() => {
    const simParticipants: Participant[] = [
      {
        id: uuidv4(),
        name: '张三',
        positionX: 0.3,
        positionY: 0.3,
        isOnline: true,
        isMuted: false,
        isVideoOn: false,
        isSpeaking: false,
        audioLevel: 0,
        color: getRandomColor(1),
      },
      {
        id: uuidv4(),
        name: '李四',
        positionX: 0.7,
        positionY: 0.6,
        isOnline: true,
        isMuted: false,
        isVideoOn: false,
        isSpeaking: false,
        audioLevel: 0,
        color: getRandomColor(2),
      },
      {
        id: uuidv4(),
        name: '王五',
        positionX: 0.2,
        positionY: 0.7,
        isOnline: true,
        isMuted: true,
        isVideoOn: false,
        isSpeaking: false,
        audioLevel: 0,
        color: getRandomColor(3),
      },
    ];

    simParticipants.forEach((p) => addParticipant(p));
  }, [addParticipant]);

  const startTranscriptSimulation = useCallback(() => {
    if (transcriptIntervalRef.current) {
      clearInterval(transcriptIntervalRef.current);
    }

    const sampleTexts = [
      { speaker: '张三', text: '大家好，我们开始今天的会议吧。' },
      { speaker: '你', text: '好的，我这边准备好了。' },
      { speaker: '李四', text: '关于空间音频的效果，我觉得非常棒！' },
      { speaker: '张三', text: '是的，能明显感觉到声音的方位和距离感。' },
      { speaker: '李四', text: '张三负责周五前提交项目报告。' },
      { speaker: '你', text: '王五需要完成用户测试的整理工作。' },
      { speaker: '张三', text: '我认为我们应该采用方案A。' },
      { speaker: '李四', text: '我不同意，方案B更适合当前情况。' },
      { speaker: '你', text: '我觉得方案A的可行性更高。' },
      { speaker: '王五', text: '反对方案A，成本太高了。' },
      { speaker: '张三', text: '李四跟进客户反馈，月底前完成。' },
      { speaker: '李四', text: '安排我来做技术评审吧。' },
    ];

    let currentIndex = 0;
    let sequenceCounter = 0;

    transcriptIntervalRef.current = window.setInterval(() => {
      if (currentIndex >= sampleTexts.length) {
        currentIndex = 0;
      }

      const item = sampleTexts[currentIndex];
      const participant =
        item.speaker === '你'
          ? localParticipant
          : participants.find((p) => p.name === item.speaker);

      if (participant) {
        sequenceCounter++;
        const segment: TranscriptSegment = {
          id: uuidv4(),
          speakerId: participant.id,
          speakerName: participant.name,
          text: item.text,
          startTime: Date.now() / 1000,
          endTime: Date.now() / 1000 + 3,
          timestamp: new Date(),
          sequenceId: sequenceCounter,
          isFinal: true,
        };

        addTranscriptSegment(segment);

        const allParticipants = [localParticipant, ...participants].filter(Boolean) as Participant[];
        useAIAssistantStore.getState().analyzeSegment(segment, allParticipants);

        if (participant.id !== localParticipant?.id) {
          useRoomStore.setState((state) => ({
            participants: state.participants.map((p) =>
              p.id === participant.id ? { ...p, isSpeaking: true } : p
            ),
          }));

          setTimeout(() => {
            useRoomStore.setState((state) => ({
              participants: state.participants.map((p) =>
                p.id === participant.id ? { ...p, isSpeaking: false } : p
              ),
            }));
          }, 3000);
        }
      }

      currentIndex++;
    }, 5000);
  }, [localParticipant, participants, addTranscriptSegment]);

  useEffect(() => {
    if (!roomId) return;

    const userName = localStorage.getItem('userName') || '访客';
    const isHost = locationState?.isHost || false;

    const local: Participant = {
      id: uuidv4(),
      name: userName,
      positionX: 0.5,
      positionY: 0.5,
      isOnline: true,
      isMuted: false,
      isVideoOn: cameraOn,
      isSpeaking: false,
      audioLevel: 0,
      color: getRandomColor(0),
      isHost,
    };

    setLocalParticipant(local);
    setRoomInfo(roomId, locationState?.roomName || '会议室');
    setIsJoined(true);

    return () => {
      if (audioLevelIntervalRef.current) {
        clearInterval(audioLevelIntervalRef.current);
      }
      if (transcriptIntervalRef.current) {
        clearInterval(transcriptIntervalRef.current);
      }
    };
  }, [roomId, locationState, setLocalParticipant, setRoomInfo, cameraOn]);

  useEffect(() => {
    if (isJoined && !audioManagerRef.current) {
      initializeAudio();
    }
  }, [isJoined, initializeAudio]);

  useEffect(() => {
    if (isRecording && isTranscriptOpen) {
      startTranscriptSimulation();
    } else if (transcriptIntervalRef.current) {
      clearInterval(transcriptIntervalRef.current);
      transcriptIntervalRef.current = null;
    }

    return () => {
      if (transcriptIntervalRef.current) {
        clearInterval(transcriptIntervalRef.current);
      }
    };
  }, [isRecording, isTranscriptOpen, startTranscriptSimulation]);

  useEffect(() => {
    if (audioManagerRef.current) {
      audioManagerRef.current.setEnabled(spatialAudioEnabled);
      audioManagerRef.current.setConfig(spatialAudioConfig);
      audioManagerRef.current.setMasterVolume(masterVolume);
    }
  }, [spatialAudioEnabled, spatialAudioConfig, masterVolume]);

  useEffect(() => {
    if (audioManagerRef.current) {
      audioManagerRef.current.setAcousticConfig(acousticConfig);
    }
  }, [acousticConfig]);

  useEffect(() => {
    if (noiseSuppressorRef.current) {
      noiseSuppressorRef.current.setEnabled(noiseSuppressionEnabled);
    }
  }, [noiseSuppressionEnabled]);

  useEffect(() => {
    if (localStreamRef.current) {
      const audioTracks = localStreamRef.current.getAudioTracks();
      audioTracks.forEach((track) => {
        track.enabled = !microphoneMuted;
      });
    }
  }, [microphoneMuted]);

  const handlePositionChange = useCallback(
    (participantId: string, x: number, y: number) => {
      if (participantId === localParticipant?.id) {
        updateParticipantPosition(participantId, x, y);
        if (audioManagerRef.current) {
          audioManagerRef.current.setListenerPosition(x, y);
        }
      }
    },
    [localParticipant, updateParticipantPosition]
  );

  const handleLeaveRoom = () => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
    }
    if (audioLevelIntervalRef.current) {
      clearInterval(audioLevelIntervalRef.current);
    }
    if (transcriptIntervalRef.current) {
      clearInterval(transcriptIntervalRef.current);
    }

    resetRoom();
    navigate('/');
  };

  const handleCopyRoomId = async () => {
    if (roomId) {
      await navigator.clipboard.writeText(roomId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (!isJoined || !localParticipant) {
    return (
      <div className="min-h-screen bg-gradient-dark flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-2 border-neon-cyan border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-white/60">正在加入房间...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-dark flex flex-col p-4 gap-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <h1 className="text-xl font-bold font-display text-white">
            {locationState?.roomName || '虚拟会议室'}
          </h1>
          <button
            onClick={handleCopyRoomId}
            className="flex items-center gap-2 px-3 py-1.5 glass rounded-lg text-sm text-white/60 hover:text-white/90 transition-colors group"
          >
            <span className="font-mono text-xs">{roomId}</span>
            {copied ? (
              <span className="text-green-400 text-xs">已复制</span>
            ) : (
              <Copy size={14} className="opacity-60 group-hover:opacity-100" />
            )}
          </button>
        </div>

        <div className="flex items-center gap-2">
          {isRecording && (
            <div className="flex items-center gap-2 px-3 py-1.5 bg-red-500/20 rounded-lg">
              <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
              <span className="text-sm text-red-400 font-medium">录制中</span>
            </div>
          )}
          <button className="p-2 glass rounded-lg text-white/60 hover:text-white/90 transition-colors">
            <Share2 size={18} />
          </button>
        </div>
      </div>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-4 gap-4 min-h-0">
        <div className="lg:col-span-3 flex flex-col gap-4 min-h-0">
          <div className="flex-1 min-h-0">
            <RoomView
              participants={[...participants, localParticipant].filter((p) => p.isOnline)}
              localParticipantId={localParticipant.id}
              onPositionChange={handlePositionChange}
            />
          </div>

          <VideoGrid
            participants={participants}
            localParticipant={localParticipant}
          />
        </div>

        <div className="lg:col-span-1 min-h-0 flex flex-col">
          {isAIAssistantOpen ? (
            <div className="flex-1 glass rounded-xl overflow-hidden">
              <AIAssistantPanel />
            </div>
          ) : (
            <TranscriptPanel segments={transcript} />
          )}
        </div>
      </div>

      <div className="flex justify-center">
        <div className="w-full max-w-2xl">
          <ControlBar onLeaveRoom={handleLeaveRoom} />
        </div>
      </div>

      <SettingsPanel />
    </div>
  );
};
