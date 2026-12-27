import { ArrowLeft } from 'lucide-react';
import { RawProjectData } from '../types/wapsi';
import { formatShortTimestamp } from '../utils/sourceResolver';
import { DaysAwayBadge } from './DaysAwayBadge';

interface RawClutterScreenProps {
  project: RawProjectData;
  onBack: () => void;
  onRestore: () => void;
}

export function RawClutterScreen({
  project,
  onBack,
  onRestore,
}: RawClutterScreenProps) {
  const orderedMessages = [...project.messages].reverse();
  const orderedCommits = [...project.commits].reverse();
  const orderedTasks = [...project.tasks].reverse();

  return (
    <main className="mx-auto w-full max-w-[1040px] px-4 py-8 sm:px-6 sm:py-12">
      <div className="mb-5 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[40px] items-center gap-1.5 text-sm text-[#52525B] transition-colors hover:text-[#18181B] whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to projects
        </button>
      </div>

      {/* Action bar above the raw clutter */}
      <section className="mb-4 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#D4D4D8] bg-white px-5 py-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-lg font-semibold tracking-tight text-[#18181B]">
              {project.name}
            </h1>
            <DaysAwayBadge days={project.daysAway} />
          </div>
          <p className="mt-1 text-xs text-[#52525B] tabular-nums">
            {project.commits.length} commits · {project.messages.length} unread messages ·{' '}
            {project.tasks.length} ticket updates since {project.lastActivityLabel}
          </p>
          <p className="mt-1.5 text-xs text-[#71717A]">
            This is catching up the old way. Click Restore my context to turn this into one short card.
          </p>
        </div>

        <button
          type="button"
          onClick={onRestore}
          className="inline-flex min-h-[42px] items-center rounded-lg bg-[#18181B] px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-[#27272A] whitespace-nowrap shrink-0"
        >
          Restore my context
        </button>
      </section>

      {/* Intentionally dense, cluttered raw activity dump */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
        {/* Raw unread chat messages */}
        <section className="rounded-lg border border-[#D4D4D8] bg-white lg:col-span-5">
          <div className="border-b border-[#E4E4E7] bg-[#FAFAFA] px-3 py-2 text-xs font-medium text-[#52525B] tabular-nums">
            Unread messages ({project.messages.length})
          </div>
          <div className="max-h-[680px] divide-y divide-[#F4F4F5] overflow-y-auto px-3 py-1">
            {orderedMessages.map((msg) => (
              <div key={msg.id} className="py-2 text-[11px] leading-snug text-[#3F3F46]">
                <div className="flex flex-wrap items-baseline justify-between gap-1 text-[10px] text-[#71717A] tabular-nums">
                  <span>
                    <strong className="font-semibold text-[#18181B]">{msg.author}</strong>{' '}
                    in {msg.channel}
                    {msg.thread ? `/${msg.thread}` : ''}
                  </span>
                  <span>
                    {msg.id} · {formatShortTimestamp(msg.timestamp)}
                  </span>
                </div>
                <p className="mt-0.5 text-[#27272A]">{msg.text}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Raw git commit log */}
        <section className="rounded-lg border border-[#D4D4D8] bg-white lg:col-span-4">
          <div className="border-b border-[#E4E4E7] bg-[#FAFAFA] px-3 py-2 text-xs font-medium text-[#52525B] tabular-nums">
            Commit log ({project.commits.length})
          </div>
          <div className="max-h-[680px] divide-y divide-[#F4F4F5] overflow-y-auto px-3 py-1">
            {orderedCommits.map((commit) => (
              <div key={commit.id} className="py-2 text-[11px] leading-snug text-[#3F3F46]">
                <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] text-[#71717A] tabular-nums">
                  <span className="font-medium text-[#18181B]">
                    commit {commit.id} · {commit.author}
                  </span>
                  <span>{formatShortTimestamp(commit.timestamp)}</span>
                </div>
                <p className="mt-0.5 text-[#27272A]">{commit.message}</p>
                <p className="mt-0.5 break-all text-[10px] text-[#71717A]">
                  {commit.branch ?? 'main'} · {commit.files.join(', ')}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Raw ticket updates */}
        <section className="rounded-lg border border-[#D4D4D8] bg-white lg:col-span-3">
          <div className="border-b border-[#E4E4E7] bg-[#FAFAFA] px-3 py-2 text-xs font-medium text-[#52525B] tabular-nums">
            Ticket updates ({project.tasks.length})
          </div>
          <div className="max-h-[680px] divide-y divide-[#F4F4F5] overflow-y-auto px-3 py-1">
            {orderedTasks.map((task) => (
              <div key={task.id} className="py-2.5 text-[11px] leading-snug text-[#3F3F46]">
                <div className="flex items-center justify-between gap-2 text-[10px] text-[#71717A] tabular-nums">
                  <span className="font-semibold text-[#18181B]">{task.id}</span>
                  <span>{task.status}</span>
                </div>
                <p className="mt-0.5 font-medium text-[#18181B]">{task.title}</p>
                <p className="mt-1 text-[#3F3F46]">{task.update}</p>
                <p className="mt-1 text-[10px] text-[#71717A] tabular-nums">
                  {task.author} · {formatShortTimestamp(task.timestamp)}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
