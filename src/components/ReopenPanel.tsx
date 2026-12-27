import { useEffect, useState } from 'react';
import { Check, Copy, X } from 'lucide-react';
import { RawProjectData, ReopenItem } from '../types/wapsi';
import { SourceLink } from './SourceLink';

interface ReopenPanelProps {
  isOpen: boolean;
  items: ReopenItem[];
  project?: RawProjectData;
  onClose: () => void;
  onInspectSource: (sourceId: string) => void;
}

export function ReopenPanel({
  isOpen,
  items,
  project,
  onClose,
  onInspectSource,
}: ReopenPanelProps) {
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const toggleItem = (key: string) => {
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const handleCopyList = async () => {
    const text = items.map((item) => item.label).join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#18181B]/25 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="reopen-panel-title"
    >
      <div
        className="w-full max-w-[520px] rounded-xl border border-[#E4E4E7] bg-white p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#E4E4E7] pb-4">
          <div>
            <h2
              id="reopen-panel-title"
              className="text-lg font-medium tracking-tight text-[#18181B]"
            >
              Reopen {items.length} {items.length === 1 ? 'file' : 'files'}
            </h2>
            <p className="mt-1 text-xs text-[#71717A]">
              Check off each file or thread as you open it in your editor.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close reopen list"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E4E4E7] text-[#52525B] transition-colors hover:border-[#A1A1AA] hover:text-[#18181B]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <ul className="mt-4 divide-y divide-[#F4F4F5]">
          {items.map((item, idx) => {
            const key = `${item.label}-${idx}`;
            const isChecked = checked.has(key);
            return (
              <li key={key} className="flex items-start gap-3 py-3">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={isChecked}
                  onClick={() => toggleItem(key)}
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors ${
                    isChecked
                      ? 'border-[#18181B] bg-[#18181B] text-white'
                      : 'border-[#D4D4D8] bg-white hover:border-[#71717A]'
                  }`}
                >
                  {isChecked && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                </button>
                <div className="min-w-0 flex-1">
                  <p
                    className={`text-sm break-words ${
                      isChecked ? 'text-[#71717A] line-through' : 'text-[#18181B]'
                    }`}
                  >
                    {item.label}
                  </p>
                  <SourceLink
                    sourceId={item.source_id}
                    project={project}
                    onInspect={onInspectSource}
                  />
                </div>
              </li>
            );
          })}
        </ul>

        <div className="mt-5 flex items-center justify-between gap-3 border-t border-[#E4E4E7] pt-4">
          <button
            type="button"
            onClick={handleCopyList}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#D4D4D8] bg-white px-3.5 py-2 text-sm font-medium text-[#18181B] transition-colors hover:border-[#71717A] whitespace-nowrap shrink-0"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4" aria-hidden="true" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" aria-hidden="true" />
                Copy paths
              </>
            )}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[40px] items-center rounded-lg bg-[#18181B] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#27272A] whitespace-nowrap shrink-0"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
