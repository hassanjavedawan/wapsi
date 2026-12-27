import { useEffect } from 'react';
import { X } from 'lucide-react';
import { ResolvedSource } from '../types/wapsi';
import { formatShortTimestamp } from '../utils/sourceResolver';

interface SourceDrawerProps {
  source: ResolvedSource | null;
  onClose: () => void;
}

export function SourceDrawer({ source, onClose }: SourceDrawerProps) {
  useEffect(() => {
    if (!source) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [source, onClose]);

  if (!source) return null;

  const kindLabel =
    source.kind === 'commit'
      ? 'Commit'
      : source.kind === 'chat'
        ? 'Chat thread'
        : source.kind === 'task'
          ? 'Task update'
          : 'Source excerpt';

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#18181B]/25"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="source-drawer-title"
    >
      <aside
        className="flex h-full w-full max-w-[460px] flex-col border-l border-[#E4E4E7] bg-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#E4E4E7] p-6">
          <div className="min-w-0">
            <p className="text-xs text-[#71717A]">{kindLabel}</p>
            <h2
              id="source-drawer-title"
              className="mt-1 text-lg font-medium tracking-tight text-[#18181B] break-words"
            >
              {source.title}
            </h2>
            {source.subtitle && (
              <p className="mt-1 text-xs text-[#71717A] tabular-nums">{source.subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close source panel"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E4E4E7] text-[#52525B] transition-colors hover:border-[#A1A1AA] hover:text-[#18181B]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {source.contextMessages && source.contextMessages.length > 0 ? (
            <div className="space-y-3">
              {source.contextMessages.map((msg) => {
                const isTarget = msg.id === source.highlightedMessageId;
                return (
                  <div
                    key={msg.id}
                    className={`rounded-lg border p-3.5 ${
                      isTarget
                        ? 'border-[#A1A1AA] bg-[#F4F4F5]'
                        : 'border-[#E4E4E7] bg-white'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#71717A]">
                      <span className="font-medium text-[#18181B]">{msg.author}</span>
                      <span className="tabular-nums">
                        {msg.id} · {formatShortTimestamp(msg.timestamp)}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#27272A]">{msg.text}</p>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="space-y-5">
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-[#18181B]">
                {source.body}
              </p>

              {source.files && source.files.length > 0 && (
                <div className="border-t border-[#E4E4E7] pt-4">
                  <p className="mb-2 text-xs text-[#71717A]">Files changed</p>
                  <ul className="space-y-1.5">
                    {source.files.map((file) => (
                      <li
                        key={file}
                        className="rounded-md border border-[#E4E4E7] bg-[#FAFAFA] px-3 py-1.5 text-xs text-[#27272A] break-all"
                      >
                        {file}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
