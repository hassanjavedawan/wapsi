import { ChatMessage, RawProjectData, ResolvedSource } from '../types/wapsi';

export interface SourceLookupContext {
  project?: RawProjectData;
  rawText?: {
    gitLog: string;
    chatMessages: string;
    taskUpdates: string;
  };
}

export function formatShortTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatSourceLabel(sourceId: string, project?: RawProjectData): string {
  const clean = sourceId.trim();
  if (!project) return clean;

  const lower = clean.toLowerCase();
  const normalizedHash = lower.replace(/^commit\s+/i, '').trim();

  const commit = project.commits.find((c) => c.id.toLowerCase() === normalizedHash);
  if (commit) {
    return `commit ${commit.id}`;
  }

  const message = project.messages.find((m) => m.id.toLowerCase() === lower);
  if (message) {
    return `${message.channel} (${message.id})`;
  }

  const task = project.tasks.find((t) => t.id.toLowerCase() === lower);
  if (task) {
    return `${task.id} · ${task.status}`;
  }

  return clean;
}

export function resolveSource(sourceId: string, ctx: SourceLookupContext): ResolvedSource {
  const clean = sourceId.trim();
  const lower = clean.toLowerCase();

  if (ctx.project) {
    const project = ctx.project;
    const normalizedHash = lower.replace(/^commit\s+/i, '').trim();

    // 1. Exact or substring commit ID match
    const commit =
      project.commits.find((c) => c.id.toLowerCase() === normalizedHash) ||
      project.commits.find((c) => lower.includes(c.id.toLowerCase()));
    if (commit) {
      return {
        id: commit.id,
        kind: 'commit',
        title: `commit ${commit.id}`,
        subtitle: `${commit.author} · ${formatShortTimestamp(commit.timestamp)}${commit.branch ? ` · ${commit.branch}` : ''}`,
        body: commit.message,
        files: commit.files,
      };
    }

    // 2. Exact or substring chat message ID match
    const message =
      project.messages.find((m) => m.id.toLowerCase() === lower) ||
      project.messages.find((m) => lower.includes(m.id.toLowerCase()));
    if (message) {
      let contextMessages: ChatMessage[];
      if (message.thread) {
        contextMessages = project.messages.filter(
          (m) => m.channel === message.channel && m.thread === message.thread,
        );
      } else {
        const idx = project.messages.findIndex((m) => m.id === message.id);
        const start = Math.max(0, idx - 2);
        const end = Math.min(project.messages.length, idx + 3);
        contextMessages = project.messages.slice(start, end);
      }

      return {
        id: message.id,
        kind: 'chat',
        title: message.thread ? `${message.channel} thread` : message.channel,
        subtitle: `${message.author} · ${formatShortTimestamp(message.timestamp)}`,
        body: message.text,
        contextMessages,
        highlightedMessageId: message.id,
      };
    }

    // 3. Exact or substring task ID match
    const task =
      project.tasks.find((t) => t.id.toLowerCase() === lower) ||
      project.tasks.find((t) => lower.includes(t.id.toLowerCase()));
    if (task) {
      return {
        id: task.id,
        kind: 'task',
        title: `${task.id}: ${task.title}`,
        subtitle: `${task.author} · ${task.status} · ${formatShortTimestamp(task.timestamp)}`,
        body: task.update,
      };
    }

    // 4. Channel or thread label fallback
    const channelMatch = project.messages.filter(
      (m) => lower.includes(m.channel.toLowerCase()) || (m.thread && lower.includes(m.thread.toLowerCase())),
    );
    if (channelMatch.length > 0) {
      const target = channelMatch[channelMatch.length - 1];
      return {
        id: clean,
        kind: 'chat',
        title: `${target.channel} messages`,
        subtitle: `${channelMatch.length} related messages`,
        body: target.text,
        contextMessages: channelMatch.slice(-8),
        highlightedMessageId: target.id,
      };
    }
  }

  // 5. Pasted raw text fallback: search matching lines
  if (ctx.rawText) {
    const sections = [
      { label: 'Git log / commits', text: ctx.rawText.gitLog },
      { label: 'Chat messages', text: ctx.rawText.chatMessages },
      { label: 'Task or ticket updates', text: ctx.rawText.taskUpdates },
    ];
    const token = clean.replace(/^commit\s+/i, '').trim().toLowerCase();

    for (const section of sections) {
      if (!section.text) continue;
      const lines = section.text.split('\n');
      const hitIndex = lines.findIndex((line) => token && line.toLowerCase().includes(token));
      if (hitIndex !== -1) {
        const start = Math.max(0, hitIndex - 1);
        const end = Math.min(lines.length, hitIndex + 3);
        return {
          id: clean,
          kind: 'raw',
          title: clean,
          subtitle: `Matched in ${section.label}`,
          body: lines.slice(start, end).join('\n'),
        };
      }
    }
  }

  return {
    id: clean,
    kind: 'raw',
    title: clean,
    subtitle: 'Source reference',
    body: `Referenced ID "${clean}" from your project history.`,
  };
}
