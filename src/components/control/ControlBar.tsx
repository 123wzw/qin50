import React from 'react';
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  PhoneOff,
  MessageSquare,
  Users,
  Settings,
  Circle,
  Square,
  Volume2,
  Sparkles,
  Bot,
} from 'lucide-react';
import { useRoomStore, useUIStore } from '@/store/useRoomStore';

interface ControlBarProps {
  onLeaveRoom: () => void;
}

export const ControlBar: React.FC<ControlBarProps> = ({ onLeaveRoom }) => {
  const { isRecording, setIsRecording } = useRoomStore();
  const {
    microphoneMuted,
    cameraOn,
    toggleMicrophone,
    toggleCamera,
    isTranscriptOpen,
    toggleTranscript,
    isVideoGridOpen,
    toggleVideoGrid,
    isSettingsOpen,
    toggleSettings,
    isAIAssistantOpen,
    toggleAIAssistant,
    noiseSuppressionEnabled,
    toggleNoiseSuppression,
    spatialAudioEnabled,
    toggleSpatialAudio,
  } = useUIStore();

  const handleToggleRecording = () => {
    setIsRecording(!isRecording);
  };

  return (
    <div className="glass rounded-2xl px-4 py-3 flex items-center justify-between">
      <div className="flex items-center gap-2">
        <button
          onClick={toggleMicrophone}
          className={`p-3 rounded-xl transition-all duration-200 ${
            microphoneMuted
              ? 'bg-red-500/20 text-red-400 hover:bg-red-500/30'
              : 'bg-white/5 text-white/80 hover:bg-white/10'
          }`}
          title={microphoneMuted ? '取消静音' : '静音'}
        >
          {microphoneMuted ? (
            <MicOff size={20} />
          ) : (
            <Mic size={20} />
          )}
        </button>

        <button
          onClick={toggleCamera}
          className={`p-3 rounded-xl transition-all duration-200 ${
            !cameraOn
              ? 'bg-red-500/20 text-red-400 hover:bg-red-500/30'
              : 'bg-white/5 text-white/80 hover:bg-white/10'
          }`}
          title={cameraOn ? '关闭摄像头' : '开启摄像头'}
        >
          {cameraOn ? (
            <Video size={20} />
          ) : (
            <VideoOff size={20} />
          )}
        </button>

        <div className="w-px h-8 bg-white/10 mx-2" />

        <button
          onClick={toggleNoiseSuppression}
          className={`p-3 rounded-xl transition-all duration-200 relative group ${
            noiseSuppressionEnabled
              ? 'bg-neon-cyan/20 text-neon-cyan hover:bg-neon-cyan/30'
              : 'bg-white/5 text-white/50 hover:bg-white/10'
          }`}
          title="AI降噪"
        >
          <Sparkles size={20} />
          {noiseSuppressionEnabled && (
            <span className="absolute -top-1 -right-1 w-2 h-2 bg-neon-cyan rounded-full" />
          )}
        </button>

        <button
          onClick={toggleSpatialAudio}
          className={`p-3 rounded-xl transition-all duration-200 relative group ${
            spatialAudioEnabled
              ? 'bg-neon-purple/20 text-neon-purple hover:bg-neon-purple/30'
              : 'bg-white/5 text-white/50 hover:bg-white/10'
          }`}
          title="空间音频"
        >
          <Volume2 size={20} />
          {spatialAudioEnabled && (
            <span className="absolute -top-1 -right-1 w-2 h-2 bg-neon-purple rounded-full" />
          )}
        </button>
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={handleToggleRecording}
          className={`p-3 rounded-xl transition-all duration-200 flex items-center gap-2 ${
            isRecording
              ? 'bg-red-500/20 text-red-400 hover:bg-red-500/30'
              : 'bg-white/5 text-white/80 hover:bg-white/10'
          }`}
          title={isRecording ? '停止录制' : '开始录制'}
        >
          {isRecording ? (
            <>
              <Square size={20} className="fill-current" />
              <span className="text-sm font-medium hidden sm:inline">录制中</span>
            </>
          ) : (
            <>
              <Circle size={20} className="fill-current" />
              <span className="text-sm font-medium hidden sm:inline">录制</span>
            </>
          )}
        </button>

        <div className="w-px h-8 bg-white/10 mx-2" />

        <button
          onClick={toggleVideoGrid}
          className={`p-3 rounded-xl transition-all duration-200 ${
            isVideoGridOpen
              ? 'bg-neon-cyan/20 text-neon-cyan hover:bg-neon-cyan/30'
              : 'bg-white/5 text-white/50 hover:bg-white/10'
          }`}
          title="视频网格"
        >
          <Users size={20} />
        </button>

        <button
          onClick={toggleTranscript}
          className={`p-3 rounded-xl transition-all duration-200 ${
            isTranscriptOpen
              ? 'bg-neon-cyan/20 text-neon-cyan hover:bg-neon-cyan/30'
              : 'bg-white/5 text-white/50 hover:bg-white/10'
          }`}
          title="实时转写"
        >
          <MessageSquare size={20} />
        </button>

        <button
          onClick={toggleAIAssistant}
          className={`p-3 rounded-xl transition-all duration-200 relative ${
            isAIAssistantOpen
              ? 'bg-amber-400/20 text-amber-400 hover:bg-amber-400/30'
              : 'bg-white/5 text-white/50 hover:bg-white/10'
          }`}
          title="AI会议助手"
        >
          <Bot size={20} />
        </button>

        <button
          onClick={toggleSettings}
          className={`p-3 rounded-xl transition-all duration-200 ${
            isSettingsOpen
              ? 'bg-neon-cyan/20 text-neon-cyan hover:bg-neon-cyan/30'
              : 'bg-white/5 text-white/50 hover:bg-white/10'
          }`}
          title="设置"
        >
          <Settings size={20} />
        </button>

        <div className="w-px h-8 bg-white/10 mx-2" />

        <button
          onClick={onLeaveRoom}
          className="p-3 rounded-xl bg-red-500 text-white hover:bg-red-600 transition-all duration-200"
          title="离开会议"
        >
          <PhoneOff size={20} />
        </button>
      </div>
    </div>
  );
};
