import type { TranscriptSegment, TodoItem, DisputePoint, Participant } from '@/types';

const ACTION_PATTERNS: RegExp[] = [
  /(.+?)负责(.+)/,
  /(.+?)需要(.+)/,
  /(.+?)要(.+)/,
  /(.+?)必须(.+)/,
  /(.+?)应该(.+)/,
  /(.+?)得去(.+)/,
  /(.+?)来做(.+)/,
  /安排(.+?)做(.+)/,
  /让(.+?)(.+)/,
  /指派(.+?)(.+)/,
  /分配(.+?)给(.+)/,
  /(.+?)跟进(.+)/,
  /(.+?)完成(.+)/,
  /(.+?)提交(.+)/,
  /(.+?)整理(.+)/,
  /(.+?)确认(.+)/,
  /(.+?)更新(.+)/,
  /(.+?)准备(.+)/,
];

const DEADLINE_PATTERNS: RegExp[] = [
  /周五?前/,
  /周[一二三四五六日]前/,
  /今天?前/,
  /明天?前/,
  /这周?前/,
  /下周?前/,
  /月底前/,
  /年底前/,
  /\d+号前/,
  /\d+月\d+日?前/,
  /下个?月/,
  /本周/,
  /下周/,
  /明天/,
  /后天/,
  /end\s+of\s+\w+/i,
  /by\s+\w+/i,
  /before\s+\w+/i,
  /before\s+\d/i,
];

const NEGATION_PATTERNS: RegExp[] = [
  /不(?:同意|认同|赞成|支持|认可|觉得|认为|想|希望)/,
  /反对/,
  /不太(?:同意|认同|赞成|支持|认可|觉得|认为)/,
  /我觉得不/,
  /我(?:不)?认为不/,
  /(?:不同意|反对|不行|不可以|不对|不对吧)/,
  /(?:不是|不能|不应该|不可以)/,
  /(?:有问题|有异议|有不同意见)/,
  /(?:不对吧|不对吧|我觉得有问题)/,
  /(?:不妥|不合适|不太好)/,
];

const AFFIRMATION_PATTERNS: RegExp[] = [
  /(?:同意|认同|赞成|支持|认可)/,
  /我觉得(?:对|可以|没问题|好|行)/,
  /我(?:也)?认为/,
  /(?:没问题|可以的|同意|赞同)/,
  /(?:对|是的|没错)/,
  /(?:应该|必须|肯定)/,
];

function generateId(): string {
  return Math.random().toString(36).substring(2, 15) + Date.now().toString(36);
}

function extractDeadline(text: string): string | null {
  for (const pattern of DEADLINE_PATTERNS) {
    const match = text.match(pattern);
    if (match) return match[0];
  }
  return null;
}

function matchParticipantName(
  text: string,
  participants: Participant[]
): { id: string; name: string } | null {
  const sorted = [...participants].sort((a, b) => b.name.length - a.name.length);
  for (const p of sorted) {
    if (text.includes(p.name)) {
      return { id: p.id, name: p.name };
    }
  }
  return null;
}

export function extractTodos(
  segment: TranscriptSegment,
  participants: Participant[]
): TodoItem[] {
  const todos: TodoItem[] = [];
  const text = segment.text;

  for (const pattern of ACTION_PATTERNS) {
    const match = text.match(pattern);
    if (!match) continue;

    const fullMatch = match[0];
    const assignee = matchParticipantName(fullMatch, participants);
    const deadline = extractDeadline(text);

    const todo: TodoItem = {
      id: generateId(),
      text: fullMatch.length > 4 ? fullMatch : text,
      assigneeId: assignee?.id ?? null,
      assigneeName: assignee?.name ?? null,
      deadline,
      sourceSegmentId: segment.id,
      confidence: assignee ? 0.9 : 0.6,
      status: 'pending',
      createdAt: new Date(),
    };

    const isDuplicate = todos.some(
      (t) => t.text === todo.text && t.assigneeId === todo.assigneeId
    );
    if (!isDuplicate) {
      todos.push(todo);
    }
  }

  if (todos.length === 0) {
    const hasActionVerb =
      /(?:完成|提交|发送|整理|准备|确认|更新|检查|修复|实现|部署|发布|测试|审核|联系|通知|安排|协调|推进|落实)/.test(
        text
      );
    const hasAssignee = matchParticipantName(text, participants);

    if (hasActionVerb && hasAssignee) {
      const deadline = extractDeadline(text);
      todos.push({
        id: generateId(),
        text,
        assigneeId: hasAssignee.id,
        assigneeName: hasAssignee.name,
        deadline,
        sourceSegmentId: segment.id,
        confidence: 0.5,
        status: 'pending',
        createdAt: new Date(),
      });
    }
  }

  return todos;
}

export function detectDisputes(
  newSegment: TranscriptSegment,
  recentSegments: TranscriptSegment[],
  participants: Participant[]
): DisputePoint | null {
  const windowMs = 15000;
  const cutoffTime = newSegment.startTime - windowMs / 1000;
  const window = recentSegments.filter((s) => s.startTime >= cutoffTime);

  const speakerStance: Map<
    string,
    { stance: 'for' | 'against' | 'neutral'; quote: string }
  > = new Map();

  for (const seg of window) {
    const text = seg.text;
    let stance: 'for' | 'against' | 'neutral' = 'neutral';

    const isAgainst = NEGATION_PATTERNS.some((p) => p.test(text));
    const isFor = AFFIRMATION_PATTERNS.some((p) => p.test(text));

    if (isAgainst) stance = 'against';
    else if (isFor) stance = 'for';

    if (stance !== 'neutral') {
      speakerStance.set(seg.speakerId, { stance, quote: text });
    }
  }

  const newText = newSegment.text;
  const newIsAgainst = NEGATION_PATTERNS.some((p) => p.test(newText));
  const newIsFor = AFFIRMATION_PATTERNS.some((p) => p.test(newText));

  let newStance: 'for' | 'against' | 'neutral' = 'neutral';
  if (newIsAgainst) newStance = 'against';
  else if (newIsFor) newStance = 'for';

  if (newStance !== 'neutral') {
    speakerStance.set(newSegment.speakerId, { stance: newStance, quote: newText });
  }

  const forSpeakers: { id: string; name: string; quote: string }[] = [];
  const againstSpeakers: { id: string; name: string; quote: string }[] = [];

  for (const [speakerId, data] of speakerStance) {
    const p = participants.find((p) => p.id === speakerId);
    const name = p?.name ?? 'Unknown';
    if (data.stance === 'for') {
      forSpeakers.push({ id: speakerId, name, quote: data.quote });
    } else if (data.stance === 'against') {
      againstSpeakers.push({ id: speakerId, name, quote: data.quote });
    }
  }

  if (forSpeakers.length > 0 && againstSpeakers.length > 0) {
    const positions = [
      ...forSpeakers.map((s) => ({
        participantId: s.id,
        participantName: s.name,
        stance: 'for' as const,
        quote: s.quote,
      })),
      ...againstSpeakers.map((s) => ({
        participantId: s.id,
        participantName: s.name,
        stance: 'against' as const,
        quote: s.quote,
      })),
    ];

    const totalInvolved = forSpeakers.length + againstSpeakers.length;
    const severity: 'low' | 'medium' | 'high' =
      totalInvolved >= 4 ? 'high' : totalInvolved >= 3 ? 'medium' : 'low';

    return {
      id: generateId(),
      topic: extractTopic(newText),
      positions,
      sourceSegmentIds: [...window.map((s) => s.id), newSegment.id],
      severity,
      resolved: false,
      createdAt: new Date(),
    };
  }

  return null;
}

function extractTopic(text: string): string {
  const topicPatterns: RegExp[] = [
    /关于(.+?)(?:的|，|,|。|\.)/,
    /(?:讨论|决定|确定)(.+?)(?:的|，|,|。|\.)/,
    /(.+?)(?:怎么|如何|是否)/,
    /(.{2,15})(?:方面|问题|方案|计划|方向)/,
  ];

  for (const pattern of topicPatterns) {
    const match = text.match(pattern);
    if (match && match[1] && match[1].length >= 2) {
      return match[1].trim();
    }
  }

  const trimmed = text.length > 30 ? text.substring(0, 30) + '…' : text;
  return trimmed;
}
