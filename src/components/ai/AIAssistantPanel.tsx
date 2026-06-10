import React, { useState } from 'react';
import {
  Bot,
  CheckSquare,
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  User,
  Clock,
  Shield,
  Check,
  Circle,
  Loader2,
} from 'lucide-react';
import { useAIAssistantStore } from '@/store/useAIAssistantStore';
import type { TodoItem, DisputePoint } from '@/types';

const SEVERITY_COLORS = {
  low: 'text-yellow-400 bg-yellow-400/10 border-yellow-400/20',
  medium: 'text-orange-400 bg-orange-400/10 border-orange-400/20',
  high: 'text-red-400 bg-red-400/10 border-red-400/20',
};

const STANCE_COLORS = {
  for: 'text-emerald-400',
  against: 'text-red-400',
  neutral: 'text-white/50',
};

const STANCE_LABELS = {
  for: '赞同',
  against: '反对',
  neutral: '中立',
};

function TodoCard({ todo }: { todo: TodoItem }) {
  const updateTodoStatus = useAIAssistantStore((s) => s.updateTodoStatus);
  const [expanded, setExpanded] = useState(false);

  const statusIcon =
    todo.status === 'done' ? (
      <Check size={14} className="text-emerald-400" />
    ) : todo.status === 'in_progress' ? (
      <Loader2 size={14} className="text-blue-400 animate-spin" />
    ) : (
      <Circle size={14} className="text-white/30" />
    );

  return (
    <div
      className={`group p-3 rounded-lg border transition-all ${
        todo.status === 'done'
          ? 'bg-emerald-500/5 border-emerald-500/20 opacity-60'
          : 'bg-white/[0.03] border-white/10 hover:border-neon-cyan/30'
      }`}
    >
      <div className="flex items-start gap-2">
        <button
          onClick={() => {
            const next =
              todo.status === 'pending'
                ? 'in_progress'
                : todo.status === 'in_progress'
                ? 'done'
                : 'pending';
            updateTodoStatus(todo.id, next);
          }}
          className="mt-0.5 flex-shrink-0 hover:scale-110 transition-transform"
        >
          {statusIcon}
        </button>
        <div className="flex-1 min-w-0">
          <p
            className={`text-sm leading-relaxed ${
              todo.status === 'done' ? 'line-through text-white/40' : 'text-white/80'
            }`}
          >
            {todo.text}
          </p>
          <div className="flex items-center gap-3 mt-1.5 flex-wrap">
            {todo.assigneeName && (
              <span className="flex items-center gap-1 text-xs text-neon-cyan">
                <User size={10} />
                {todo.assigneeName}
              </span>
            )}
            {todo.deadline && (
              <span className="flex items-center gap-1 text-xs text-amber-400">
                <Clock size={10} />
                {todo.deadline}
              </span>
            )}
            <span className="text-xs text-white/20">
              置信度 {Math.round(todo.confidence * 100)}%
            </span>
            {!todo.assigneeName && (
              <span className="text-xs text-white/30 italic">未分配</span>
            )}
          </div>
        </div>
        <button
          onClick={() => setExpanded(!expanded)}
          className="flex-shrink-0 text-white/20 hover:text-white/50 transition-colors"
        >
          {expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
        </button>
      </div>
      {expanded && todo.confidence < 0.7 && (
        <div className="mt-2 pt-2 border-t border-white/5">
          <p className="text-xs text-amber-400/70 flex items-center gap-1">
            <AlertTriangle size={10} />
            低置信度 — 建议 AI 可能不准确，请人工确认
          </p>
        </div>
      )}
    </div>
  );
}

function DisputeCard({ dispute }: { dispute: DisputePoint }) {
  const resolveDispute = useAIAssistantStore((s) => s.resolveDispute);
  const [expanded, setExpanded] = useState(!dispute.resolved);

  return (
    <div
      className={`p-3 rounded-lg border transition-all ${
        dispute.resolved
          ? 'bg-white/[0.02] border-white/5 opacity-50'
          : `${SEVERITY_COLORS[dispute.severity]} border`
      }`}
    >
      <div className="flex items-start gap-2">
        <AlertTriangle
          size={14}
          className={`mt-0.5 flex-shrink-0 ${
            dispute.resolved ? 'text-white/20' : dispute.severity === 'high' ? 'text-red-400' : 'text-amber-400'
          }`}
        />
        <div className="flex-1 min-w-0">
          <p
            className={`text-sm font-medium ${
              dispute.resolved ? 'text-white/30 line-through' : 'text-white/80'
            }`}
          >
            {dispute.topic}
          </p>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-xs text-white/30">
              {dispute.positions.length} 人参与
            </span>
            {!dispute.resolved && (
              <span className="text-xs text-white/20">·</span>
            )}
            {!dispute.resolved && (
              <span
                className={`text-xs ${
                  dispute.severity === 'high'
                    ? 'text-red-400'
                    : dispute.severity === 'medium'
                    ? 'text-orange-400'
                    : 'text-yellow-400'
                }`}
              >
                {dispute.severity === 'high'
                  ? '严重分歧'
                  : dispute.severity === 'medium'
                  ? '明显分歧'
                  : '轻微分歧'}
              </span>
            )}
          </div>
        </div>
        <div className="flex gap-1 flex-shrink-0">
          {!dispute.resolved && (
            <button
              onClick={() => resolveDispute(dispute.id)}
              className="px-2 py-1 text-xs bg-white/5 hover:bg-emerald-500/20 text-white/50 hover:text-emerald-400 rounded transition-colors"
              title="标记为已解决"
            >
              <Shield size={12} />
            </button>
          )}
          <button
            onClick={() => setExpanded(!expanded)}
            className="text-white/20 hover:text-white/50 transition-colors"
          >
            {expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
          </button>
        </div>
      </div>
      {expanded && (
        <div className="mt-2 space-y-1.5 pl-6">
          {dispute.positions.map((pos, i) => (
            <div
              key={i}
              className="flex items-start gap-2 text-xs py-1"
            >
              <span className={`font-medium ${STANCE_COLORS[pos.stance]}`}>
                {STANCE_LABELS[pos.stance]}
              </span>
              <span className="text-white/40">{pos.participantName}:</span>
              <span className="text-white/60 italic">"{pos.quote}"</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function AIAssistantPanel() {
  const [activeTab, setActiveTab] = useState<'todos' | 'disputes'>('todos');
  const todos = useAIAssistantStore((s) => s.todos);
  const disputes = useAIAssistantStore((s) => s.disputes);
  const isAnalyzing = useAIAssistantStore((s) => s.isAnalyzing);

  const pendingTodos = todos.filter((t) => t.status !== 'done');
  const doneTodos = todos.filter((t) => t.status === 'done');
  const activeDisputes = disputes.filter((d) => !d.resolved);
  const resolvedDisputes = disputes.filter((d) => d.resolved);

  return (
    <div className="h-full flex flex-col">
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
        <div className="flex items-center gap-2">
          <Bot size={16} className="text-neon-cyan" />
          <h3 className="text-sm font-semibold text-white/90">AI 会议助手</h3>
          {isAnalyzing && (
            <Loader2 size={12} className="text-neon-cyan animate-spin" />
          )}
        </div>
        <div className="flex items-center gap-1">
          {pendingTodos.length > 0 && (
            <span className="px-1.5 py-0.5 text-xs bg-neon-cyan/20 text-neon-cyan rounded-full">
              {pendingTodos.length}
            </span>
          )}
          {activeDisputes.length > 0 && (
            <span className="px-1.5 py-0.5 text-xs bg-red-400/20 text-red-400 rounded-full">
              {activeDisputes.length}
            </span>
          )}
        </div>
      </div>

      <div className="flex border-b border-white/10">
        <button
          onClick={() => setActiveTab('todos')}
          className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2 text-xs transition-colors ${
            activeTab === 'todos'
              ? 'text-neon-cyan border-b-2 border-neon-cyan bg-neon-cyan/5'
              : 'text-white/40 hover:text-white/60'
          }`}
        >
          <CheckSquare size={12} />
          待办 ({todos.length})
        </button>
        <button
          onClick={() => setActiveTab('disputes')}
          className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2 text-xs transition-colors ${
            activeTab === 'disputes'
              ? 'text-neon-cyan border-b-2 border-neon-cyan bg-neon-cyan/5'
              : 'text-white/40 hover:text-white/60'
          }`}
        >
          <AlertTriangle size={12} />
          争议 ({disputes.length})
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-2 scrollbar-thin">
        {activeTab === 'todos' && (
          <>
            {pendingTodos.length === 0 && doneTodos.length === 0 && (
              <div className="flex flex-col items-center justify-center py-8 text-white/20">
                <CheckSquare size={24} className="mb-2" />
                <p className="text-xs">暂无待办事项</p>
                <p className="text-xs mt-1 text-white/10">
                  AI 会自动从会议转写中提取待办
                </p>
              </div>
            )}
            {pendingTodos.map((todo) => (
              <TodoCard key={todo.id} todo={todo} />
            ))}
            {doneTodos.length > 0 && (
              <div className="pt-2">
                <p className="text-xs text-white/20 mb-2">已完成</p>
                {doneTodos.map((todo) => (
                  <TodoCard key={todo.id} todo={todo} />
                ))}
              </div>
            )}
          </>
        )}

        {activeTab === 'disputes' && (
          <>
            {activeDisputes.length === 0 && resolvedDisputes.length === 0 && (
              <div className="flex flex-col items-center justify-center py-8 text-white/20">
                <AlertTriangle size={24} className="mb-2" />
                <p className="text-xs">暂无争议点</p>
                <p className="text-xs mt-1 text-white/10">
                  AI 会自动识别意见分歧
                </p>
              </div>
            )}
            {activeDisputes.map((dispute) => (
              <DisputeCard key={dispute.id} dispute={dispute} />
            ))}
            {resolvedDisputes.length > 0 && (
              <div className="pt-2">
                <p className="text-xs text-white/20 mb-2">已解决</p>
                {resolvedDisputes.map((dispute) => (
                  <DisputeCard key={dispute.id} dispute={dispute} />
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
