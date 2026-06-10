import React from 'react';
import { VideoTile } from './VideoTile';
import type { Participant } from '@/types';
import { useUIStore } from '@/store/useRoomStore';

interface VideoGridProps {
  participants: Participant[];
  localParticipant: Participant | null;
}

export const VideoGrid: React.FC<VideoGridProps> = ({ participants, localParticipant }) => {
  const { isVideoGridOpen, toggleVideoGrid } = useUIStore();

  const allParticipants = localParticipant
    ? [localParticipant, ...participants]
    : participants;

  const visibleParticipants = allParticipants.filter((p) => p.isOnline);

  if (!isVideoGridOpen) {
    return null;
  }

  const gridCols =
    visibleParticipants.length <= 1
      ? 'grid-cols-1'
      : visibleParticipants.length <= 2
      ? 'grid-cols-2'
      : visibleParticipants.length <= 4
      ? 'grid-cols-2'
      : 'grid-cols-3';

  return (
    <div className="glass rounded-xl p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold text-white/90 font-display">
          视频 ({visibleParticipants.length})
        </h3>
        <button
          onClick={toggleVideoGrid}
          className="text-xs text-white/50 hover:text-white/80 transition-colors"
        >
          收起
        </button>
      </div>

      <div className={`grid ${gridCols} gap-3`}>
        {visibleParticipants.map((participant) => (
          <VideoTile
            key={participant.id}
            participant={participant}
            isLocal={participant.id === localParticipant?.id}
          />
        ))}
      </div>

      {visibleParticipants.length === 0 && (
        <div className="text-center py-8 text-white/40">
          <p className="text-sm">暂无视频</p>
        </div>
      )}
    </div>
  );
};
