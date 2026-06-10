import React, { useEffect, useRef } from 'react';
import { MessageSquare, X, Copy, Check } from 'lucide-react';
import type { TranscriptSegment } from '@/types';
import { useUIStore } from '@/store/useRoomStore';

interface TranscriptPanelProps {
  segments: TranscriptSegment[];
}

const SPEAKER_COLORS = [
  { bg: 'bg-neon-cyan/20', text: 'text-neon-cyan', border: 'border-neon-cyan/30' },
  { bg: 'bg-neon-purple/20', text: 'text-neon-purple', border: 'border-neon-purple/30' },
  { bg: 'bg-neon-pink/20', text: 'text-neon-pink', border: 'border-neon-pink/30' },
  { bg: 'bg-green-500/20', text: 'text-green-400', border: 'border-green-500/30' },
  { bg: 'bg-yellow-500/20', text: 'text-yellow-400', border: 'border-yellow-500/30' },
];

function getSpeakerColor(speakerId: string, index: number) {
  const hash = speakerId.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return SPEAKER_COLORS[(hash + index) % SPEAKER_COLORS.length];
}

function formatTime(timestamp: Date): string {
  const date = new Date(timestamp);
  return date.toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export const TranscriptPanel: React.FC<TranscriptPanelProps> = ({ segments }) => {
  const { isTranscriptOpen, toggleTranscript } = useUIStore();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = React.useState(false);
  const lastSegmentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (lastSegmentRef.current) {
      lastSegmentRef.current.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [segments.length]);

  const handleCopyAll = async () => {
    const text = segments
      .map((s) => `${s.speakerName}: ${s.text}`)
      .join('\n');
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!isTranscriptOpen) {
    return (
      <button
        onClick={toggleTranscript}
        className="fixed right-4 top-1/2 -translate-y-1/2 glass p-3 rounded-xl hover:bg-white/10 transition-all duration-200 z-40"
        title="打开转写面板"
      >
        <MessageSquare size={20} className="text-neon-cyan" />
      </button>
    );
  }

  return (
    <div className="h-full glass rounded-xl flex flex-col overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
        <div className="flex items-center gap-2">
          <MessageSquare size={18} className="text-neon-cyan" />
          <h3 className="font-semibold text-white/90 font-display text-sm">
            实时转写
          </h3>
          {segments.length > 0 && (
            <span className="text-xs text-white/40">
              {segments.length} 条
            </span>
          )}
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={handleCopyAll}
            className="p-1.5 rounded-lg hover:bg-white/10 text-white/50 hover:text-white/80 transition-colors"
            title="复制全部"
            disabled={segments.length === 0}
          >
            {copied ? (
              <Check size={14} className="text-green-400" />
            ) : (
              <Copy size={14} />
            )}
          </button>
          <button
            onClick={toggleTranscript}
            className="p-1.5 rounded-lg hover:bg-white/10 text-white/50 hover:text-white/80 transition-colors"
            title="关闭"
          >
            <X size={14} />
          </button>
        </div>
      </div>

      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-4 space-y-3"
      >
        {segments.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-white/30">
            <MessageSquare size={32} className="mb-2 opacity-50" />
            <p className="text-sm">暂无转写内容</p>
            <p className="text-xs mt-1">开始说话后将显示转写文本</p>
          </div>
        ) : (
          segments.map((segment, index) => {
            const colors = getSpeakerColor(segment.speakerId, index);
            const isNewSpeaker =
              index === 0 || segments[index - 1].speakerId !== segment.speakerId;

            return (
              <div
                key={segment.id}
                ref={index === segments.length - 1 ? lastSegmentRef : null}
                className={`animate-fade-in ${
                  isNewSpeaker ? 'mt-4' : 'mt-1'
                }`}
                style={{
                  animation: 'fadeIn 0.3s ease-out',
                }}
              >
                {isNewSpeaker && (
                  <div className="flex items-center gap-2 mb-1">
                    <span
                      className={`text-xs font-medium ${colors.text}`}
                    >
                      {segment.speakerName}
                    </span>
                    <span className="text-xs text-white/30">
                      {formatTime(segment.timestamp)}
                    </span>
                  </div>
                )}
                <div
                  className={`px-3 py-2 rounded-lg ${colors.bg} ${colors.border} border text-sm text-white/90 leading-relaxed`}
                >
                  {segment.text}
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className="px-4 py-2 border-t border-white/10">
        <div className="flex items-center gap-2 text-xs text-white/40">
          <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
          <span>实时转写中</span>
        </div>
      </div>

      <style>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </div>
  );
};
