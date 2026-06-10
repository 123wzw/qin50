import { create } from 'zustand';
import type { TodoItem, DisputePoint, TranscriptSegment, Participant } from '@/types';
import { extractTodos, detectDisputes } from '@/utils/ai/TranscriptAnalyzer';

interface AIAssistantState {
  todos: TodoItem[];
  disputes: DisputePoint[];
  isAnalyzing: boolean;

  addTodos: (todos: TodoItem[]) => void;
  updateTodoStatus: (id: string, status: TodoItem['status']) => void;
  resolveDispute: (id: string) => void;
  analyzeSegment: (segment: TranscriptSegment, participants: Participant[]) => void;
  clearAll: () => void;
}

export const useAIAssistantStore = create<AIAssistantState>((set, get) => ({
  todos: [],
  disputes: [],
  isAnalyzing: false,

  addTodos: (todos) =>
    set((state) => {
      const existingTexts = new Set(state.todos.map((t) => t.text + t.assigneeId));
      const unique = todos.filter((t) => !existingTexts.has(t.text + t.assigneeId));
      return { todos: [...state.todos, ...unique] };
    }),

  updateTodoStatus: (id, status) =>
    set((state) => ({
      todos: state.todos.map((t) => (t.id === id ? { ...t, status } : t)),
    })),

  resolveDispute: (id) =>
    set((state) => ({
      disputes: state.disputes.map((d) =>
        d.id === id ? { ...d, resolved: true } : d
      ),
    })),

  analyzeSegment: (segment, participants) => {
    set({ isAnalyzing: true });

    try {
      const newTodos = extractTodos(segment, participants);
      if (newTodos.length > 0) {
        get().addTodos(newTodos);
      }

      const state = get();
      const recentSegments = getRecentTranscript();
      const dispute = detectDisputes(segment, recentSegments, participants);
      if (dispute) {
        const isRelated = state.disputes.some(
          (d) =>
            !d.resolved &&
            d.topic === dispute.topic &&
            d.positions.some((p) =>
              dispute.positions.some((np) => np.participantId === p.participantId)
            )
        );
        if (!isRelated) {
          set((s) => ({ disputes: [...s.disputes, dispute] }));
        }
      }
    } finally {
      set({ isAnalyzing: false });
    }
  },

  clearAll: () => set({ todos: [], disputes: [], isAnalyzing: false }),
}));

function getRecentTranscript(): TranscriptSegment[] {
  return [];
}
