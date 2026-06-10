import React from 'react';
import { Mic, MicOff, VideoOff, User } from 'lucide-react';
import type { Participant } from '@/types';

interface VideoTileProps {
  participant: Participant;
  isLocal?: boolean;
}

export const VideoTile: React.FC<VideoTileProps> = ({ participant, isLocal = false }) => {
  const videoRef = React.useRef<HTMLVideoElement>(null);

  React.useEffect(() => {
    if (videoRef.current && isLocal) {
      navigator.mediaDevices.getUserMedia({ video: true })
        .then((stream) => {
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
          }
        })
        .catch(() => {
        });
    }
  }, [isLocal]);

  return (
    <div className="relative rounded-xl overflow-hidden glass aspect-video group">
      {participant.isVideoOn ? (
        <video
          ref={videoRef}
          autoPlay
          muted={isLocal}
          playsInline
          className={`w-full h-full object-cover ${isLocal ? 'scale-x-[-1]' : ''}`}
        />
      ) : (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-dark-800/50">
          <div
            className="w-16 h-16 rounded-full flex items-center justify-center text-white text-xl font-bold mb-2"
            style={{ backgroundColor: participant.color }}
          >
            <User size={28} />
          </div>
          <span className="text-sm text-white/70">{participant.name}</span>
        </div>
      )}

      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent pointer-events-none" />

      <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xs text-white/90 font-medium truncate max-w-[100px]">
            {participant.name}
            {isLocal && <span className="text-white/50 ml-1">(你)</span>}
          </span>
        </div>
        <div className="flex items-center gap-1">
          <div
            className={`p-1 rounded ${
              participant.isMuted
                ? 'bg-red-500/80 text-white'
                : 'bg-white/20 text-white/80'
            }`}
          >
            {participant.isMuted ? (
              <MicOff size={12} />
            ) : (
              <Mic size={12} />
            )}
          </div>
          {!participant.isVideoOn && (
            <div className="p-1 rounded bg-white/20 text-white/80">
              <VideoOff size={12} />
            </div>
          )}
        </div>
      </div>

      {participant.isSpeaking && (
        <div className="absolute inset-0 border-2 border-neon-cyan rounded-xl pointer-events-none speaking-pulse" />
      )}
    </div>
  );
};
