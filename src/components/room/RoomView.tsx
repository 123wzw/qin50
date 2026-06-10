import React, { useRef, useEffect, useState, useCallback } from 'react';
import type { Participant, Position } from '@/types';

interface RoomViewProps {
  participants: Participant[];
  localParticipantId: string | null;
  onPositionChange?: (participantId: string, x: number, y: number) => void;
  roomWidth?: number;
  roomHeight?: number;
}

const ROOM_PADDING = 40;

export const RoomView: React.FC<RoomViewProps> = ({
  participants,
  localParticipantId,
  onPositionChange,
  roomWidth = 600,
  roomHeight = 400,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [canvasSize, setCanvasSize] = useState({ width: roomWidth, height: roomHeight });
  const animationRef = useRef<number>();
  const hoveredId = useRef<string | null>(null);

  const getRoomBounds = useCallback(() => {
    return {
      left: ROOM_PADDING,
      top: ROOM_PADDING,
      right: canvasSize.width - ROOM_PADDING,
      bottom: canvasSize.height - ROOM_PADDING,
      width: canvasSize.width - ROOM_PADDING * 2,
      height: canvasSize.height - ROOM_PADDING * 2,
    };
  }, [canvasSize]);

  const getParticipantPosition = useCallback(
    (participant: Participant): Position => {
      const bounds = getRoomBounds();
      return {
        x: bounds.left + participant.positionX * bounds.width,
        y: bounds.top + participant.positionY * bounds.height,
      };
    },
    [getRoomBounds]
  );

  const getPositionFromCoords = useCallback(
    (x: number, y: number): Position => {
      const bounds = getRoomBounds();
      const clampedX = Math.max(0, Math.min(1, (x - bounds.left) / bounds.width));
      const clampedY = Math.max(0, Math.min(1, (y - bounds.top) / bounds.height));
      return { x: clampedX, y: clampedY };
    },
    [getRoomBounds]
  );

  const findParticipantAtPoint = useCallback(
    (x: number, y: number): Participant | null => {
      for (const participant of [...participants].reverse()) {
        const pos = getParticipantPosition(participant);
        const radius = participant.id === localParticipantId ? 18 : 14;
        const dist = Math.sqrt((x - pos.x) ** 2 + (y - pos.y) ** 2);
        if (dist <= radius + 4) {
          return participant;
        }
      }
      return null;
    },
    [participants, localParticipantId, getParticipantPosition]
  );

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { width, height } = canvasSize;
    const bounds = getRoomBounds();

    ctx.clearRect(0, 0, width, height);

    const bgGradient = ctx.createRadialGradient(
      width / 2,
      height / 2,
      0,
      width / 2,
      height / 2,
      width * 0.7
    );
    bgGradient.addColorStop(0, 'rgba(0, 217, 255, 0.05)');
    bgGradient.addColorStop(1, 'rgba(0, 217, 255, 0.01)');
    ctx.fillStyle = bgGradient;
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = 'rgba(0, 217, 255, 0.3)';
    ctx.lineWidth = 2;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.5)';

    const roomX = bounds.left;
    const roomY = bounds.top;
    const roomW = bounds.width;
    const roomH = bounds.height;
    const radius = 12;

    ctx.beginPath();
    ctx.moveTo(roomX + radius, roomY);
    ctx.lineTo(roomX + roomW - radius, roomY);
    ctx.quadraticCurveTo(roomX + roomW, roomY, roomX + roomW, roomY + radius);
    ctx.lineTo(roomX + roomW, roomY + roomH - radius);
    ctx.quadraticCurveTo(roomX + roomW, roomY + roomH, roomX + roomW - radius, roomY + roomH);
    ctx.lineTo(roomX + radius, roomY + roomH);
    ctx.quadraticCurveTo(roomX, roomY + roomH, roomX, roomY + roomH - radius);
    ctx.lineTo(roomX, roomY + radius);
    ctx.quadraticCurveTo(roomX, roomY, roomX + radius, roomY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(0, 217, 255, 0.08)';
    ctx.lineWidth = 1;
    const gridSize = 40;
    for (let x = roomX + gridSize; x < roomX + roomW; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, roomY);
      ctx.lineTo(x, roomY + roomH);
      ctx.stroke();
    }
    for (let y = roomY + gridSize; y < roomY + roomH; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(roomX, y);
      ctx.lineTo(roomX + roomW, y);
      ctx.stroke();
    }

    if (localParticipantId) {
      const local = participants.find((p) => p.id === localParticipantId);
      if (local) {
        const localPos = getParticipantPosition(local);
        ctx.strokeStyle = 'rgba(0, 217, 255, 0.15)';
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(localPos.x, localPos.y, 60, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    participants.forEach((participant) => {
      const pos = getParticipantPosition(participant);
      const isLocal = participant.id === localParticipantId;
      const isHovered = hoveredId.current === participant.id;
      const radius = isLocal ? 16 : 13;

      if (participant.isSpeaking) {
        const gradient = ctx.createRadialGradient(
          pos.x,
          pos.y,
          0,
          pos.x,
          pos.y,
          radius * 2.5
        );
        gradient.addColorStop(0, 'rgba(0, 217, 255, 0.4)');
        gradient.addColorStop(1, 'rgba(0, 217, 255, 0)');
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, radius * 2.5, 0, Math.PI * 2);
        ctx.fill();
      }

      const glowGradient = ctx.createRadialGradient(
        pos.x,
        pos.y,
        radius * 0.5,
        pos.x,
        pos.y,
        radius * 1.5
      );
      glowGradient.addColorStop(0, participant.color + '80');
      glowGradient.addColorStop(1, participant.color + '00');
      ctx.fillStyle = glowGradient;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, radius * 1.5, 0, Math.PI * 2);
      ctx.fill();

      const bodyGradient = ctx.createRadialGradient(
        pos.x - radius * 0.3,
        pos.y - radius * 0.3,
        0,
        pos.x,
        pos.y,
        radius
      );
      bodyGradient.addColorStop(0, lightenColor(participant.color, 30));
      bodyGradient.addColorStop(1, participant.color);
      ctx.fillStyle = bodyGradient;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, radius, 0, Math.PI * 2);
      ctx.fill();

      if (isLocal || isHovered) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, radius + 2, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.fillStyle = '#ffffff';
      ctx.font = isLocal ? 'bold 10px Inter' : '10px Inter';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(participant.name, pos.x, pos.y + radius + 6);

      if (participant.isMuted) {
        ctx.fillStyle = 'rgba(239, 68, 68, 0.9)';
        ctx.beginPath();
        ctx.arc(pos.x + radius * 0.7, pos.y - radius * 0.7, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 8px Inter';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('×', pos.x + radius * 0.7, pos.y - radius * 0.7);
      }
    });

    animationRef.current = requestAnimationFrame(draw);
  }, [participants, localParticipantId, canvasSize, getParticipantPosition]);

  useEffect(() => {
    animationRef.current = requestAnimationFrame(draw);
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [draw]);

  useEffect(() => {
    const handleResize = () => {
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        setCanvasSize({
          width: rect.width,
          height: rect.height,
        });
      }
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const getCanvasCoords = (e: React.MouseEvent | MouseEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    const { x, y } = getCanvasCoords(e);
    const participant = findParticipantAtPoint(x, y);

    if (participant && participant.id === localParticipantId) {
      setDraggingId(participant.id);
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    const { x, y } = getCanvasCoords(e);

    const participant = findParticipantAtPoint(x, y);
    hoveredId.current = participant?.id || null;

    if (draggingId && draggingId === localParticipantId) {
      const pos = getPositionFromCoords(x, y);
      onPositionChange?.(draggingId, pos.x, pos.y);
    }

    if (draggingId && draggingId === localParticipantId) {
      const canvas = canvasRef.current;
      if (canvas) {
        canvas.style.cursor = 'grabbing';
      }
    } else if (hoveredId.current === localParticipantId) {
      const canvas = canvasRef.current;
      if (canvas) {
        canvas.style.cursor = 'grab';
      }
    } else {
      const canvas = canvasRef.current;
      if (canvas) {
        canvas.style.cursor = 'default';
      }
    }
  };

  const handleMouseUp = () => {
    setDraggingId(null);
  };

  const handleMouseLeave = () => {
    setDraggingId(null);
    hoveredId.current = null;
  };

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full glass rounded-xl overflow-hidden"
    >
      <div className="absolute top-3 left-4 z-10">
        <h3 className="text-sm font-semibold text-white/90 font-display">
          虚拟房间
        </h3>
        <p className="text-xs text-white/50">
          {participants.length} 人在线
        </p>
      </div>

      <canvas
        ref={canvasRef}
        width={canvasSize.width}
        height={canvasSize.height}
        className="w-full h-full"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseLeave}
      />

      <div className="absolute bottom-3 left-4 text-xs text-white/40">
        拖拽圆点移动位置
      </div>

      <div className="absolute bottom-3 right-4 flex items-center gap-2 text-xs text-white/40">
        <div className="w-3 h-3 rounded-full bg-neon-cyan" />
        <span>你</span>
      </div>
    </div>
  );
};

function lightenColor(color: string, percent: number): string {
  const num = parseInt(color.replace('#', ''), 16);
  const amt = Math.round(2.55 * percent);
  const R = (num >> 16) + amt;
  const G = ((num >> 8) & 0x00ff) + amt;
  const B = (num & 0x0000ff) + amt;
  return (
    '#' +
    (0x1000000 +
      (R < 255 ? (R < 1 ? 0 : R) : 255) * 0x10000 +
      (G < 255 ? (G < 1 ? 0 : G) : 255) * 0x100 +
      (B < 255 ? (B < 1 ? 0 : B) : 255))
      .toString(16)
      .slice(1)
  );
}
