import { useEffect, useState } from 'react';
import { ArrowLeft, Check } from 'lucide-react';
import { RawProjectData, WapsiCard } from '../types/wapsi';
import { DaysAwayBadge } from './DaysAwayBadge';
import { SourceLink } from './SourceLink';

const LOADING_MESSAGES = [
  'Reading your commits...',
  'Checking what changed...',
  'Finding surprises...',
];

interface WapsiCardScreenProps {
  projectName: string;
  project?: RawProjectData;
  card: WapsiCard | null;
  isLoading: boolean;
  error: string | null;
  onBack: () => void;
  onRetry: () => void;
  onInspectSource: (sourceId: string) => void;
  onOpenReopen: () => void;
}

export function WapsiCardScreen({
  projectName,
  project,
  card,
  isLoading,
  error,
  onBack,
  onRetry,
  onInspectSource,
  onOpenReopen,
}: WapsiCardScreenProps) {
  const [messageIndex, setMessageIndex] = useState(0);
  const [started, setStarted] = useState(false);

  useEffect(() => {
    setStarted(false);
  }, [card?.project_name]);

  useEffect(() => {
    if (!isLoading) {
      setMessageIndex(0);
      return;
    }
    const interval = window.setInterval(() => {
      setMessageIndex((prev) => (prev + 1) % LOADING_MESSAGES.length);
    }, 1500);
    return () => window.clearInterval(interval);
  }, [isLoading]);

  const handleStartWorking = async () => {
    setStarted(true);
    if (card?.next_step.text) {
      try {
        await navigator.clipboard.writeText(card.next_step.text);
      } catch {
        // Clipboard access can be denied in restricted frames; keep quiet confirmation visible.
      }
    }
  };

  return (
    <main className="mx-auto w-full max-w-[680px] px-5 py-10 sm:px-6 sm:py-16">
      <div className="mb-8 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[40px] items-center gap-1.5 text-sm text-[#52525B] transition-colors hover:text-[#18181B] whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to projects
        </button>
      </div>

      {isLoading && (
        <section
          aria-live="polite"
          className="rounded-xl border border-[#E4E4E7] bg-white px-6 py-16 text-center sm:px-8 sm:py-20"
        >
          <p className="text-xs text-[#71717A]">{projectName}</p>
          <p className="mt-3 text-lg font-medium text-[#18181B]">
            {LOADING_MESSAGES[messageIndex]}
          </p>
          <p className="mt-2 text-sm text-[#71717A]">
            Building a short note with everything that matters.
          </p>
        </section>
      )}

      {!isLoading && error && (
        <section
          role="alert"
          className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-6 sm:p-8"
        >
          <p className="text-xs font-medium text-[#991B1B]">Could not generate card</p>
          <h1 className="mt-1 text-xl font-semibold tracking-tight text-[#7F1D1D]">
            {projectName}
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-[#991B1B]">{error}</p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex min-h-[42px] items-center rounded-lg bg-[#18181B] px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-[#27272A] whitespace-nowrap shrink-0"
            >
              Try again
            </button>
            <button
              type="button"
              onClick={onBack}
              className="inline-flex min-h-[42px] items-center rounded-lg border border-[#FCA5A5] bg-white px-4 py-2 text-sm font-medium text-[#7F1D1D] transition-colors hover:border-[#F87171] whitespace-nowrap shrink-0"
            >
              Back to projects
            </button>
          </div>
        </section>
      )}

      {!isLoading && !error && card && (
        <article className="rounded-xl border border-[#E4E4E7] bg-white p-6 sm:p-9">
          {/* a) Header */}
          <header className="border-b border-[#E4E4E7] pb-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1 className="text-2xl font-semibold tracking-tight text-[#18181B] sm:text-[26px]">
                {card.project_name}
              </h1>
              <DaysAwayBadge days={card.days_away} />
            </div>
            <p className="mt-2 text-xs text-[#71717A] tabular-nums">
              Last activity {card.last_activity} · Click any underlined source below to view the original entry
            </p>
          </header>

          {/* b) Where you left off */}
          <section className="border-b border-[#E4E4E7] py-6">
            <h2 className="text-xs font-medium text-[#71717A]">
              Where you left off
            </h2>
            <p className="mt-2.5 text-[15px] leading-relaxed text-[#18181B]">
              {card.where_you_left_off.text}
            </p>
            <SourceLink
              sourceId={card.where_you_left_off.source_id}
              project={project}
              onInspect={onInspectSource}
            />
          </section>

          {/* c) Open question (omitted when null or missing source) */}
          {card.open_question && card.open_question.source_id && (
            <section className="border-b border-[#E4E4E7] py-6">
              <h2 className="text-xs font-medium text-[#71717A]">
                Open question
              </h2>
              <p className="mt-2.5 text-[15px] leading-relaxed text-[#18181B]">
                {card.open_question.text}
              </p>
              <SourceLink
                sourceId={card.open_question.source_id}
                project={project}
                onInspect={onInspectSource}
              />
            </section>
          )}

          {/* d) While you were away */}
          <section className="border-b border-[#E4E4E7] py-6">
            <h2 className="text-xs font-medium text-[#71717A]">
              While you were away
            </h2>

            {card.while_you_were_away.length === 0 ? (
              <p className="mt-2.5 text-[15px] leading-relaxed text-[#52525B]">
                Nothing broke or changed meaningfully while you were gone.
              </p>
            ) : (
              <ul className="mt-3.5 space-y-3">
                {card.while_you_were_away.map((item, idx) => {
                  if (item.severity === 'critical') {
                    return (
                      <li
                        key={`${item.source_id}-${idx}`}
                        className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-4"
                      >
                        <p className="text-xs font-medium text-[#991B1B]">
                          Critical
                        </p>
                        <p className="mt-1 text-[15px] leading-relaxed text-[#7F1D1D]">
                          {item.text}
                        </p>
                        <SourceLink
                          sourceId={item.source_id}
                          project={project}
                          onInspect={onInspectSource}
                          tone="critical"
                        />
                      </li>
                    );
                  }

                  return (
                    <li
                      key={`${item.source_id}-${idx}`}
                      className="border-b border-[#F4F4F5] py-3 first:pt-1 last:border-b-0 last:pb-0"
                    >
                      <p className="text-[15px] leading-relaxed text-[#27272A]">
                        {item.text}
                      </p>
                      <SourceLink
                        sourceId={item.source_id}
                        project={project}
                        onInspect={onInspectSource}
                      />
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* e) Next step (exactly ONE action) */}
          <section className="py-6">
            <h2 className="text-xs font-medium text-[#71717A]">
              Next step
            </h2>
            <p className="mt-2.5 text-base font-medium leading-relaxed text-[#18181B]">
              {card.next_step.text}
            </p>
            <SourceLink
              sourceId={card.next_step.source_id}
              project={project}
              onInspect={onInspectSource}
            />
          </section>

          {started && (
            <div
              role="status"
              className="mb-5 flex items-center gap-2 rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] px-4 py-3 text-sm text-[#18181B]"
            >
              <Check className="h-4 w-4 shrink-0 text-[#18181B]" aria-hidden="true" />
              <span>Ready to begin. Your next step has been copied to your clipboard.</span>
            </div>
          )}

          {/* f) Footer buttons */}
          <footer className="flex flex-wrap items-center gap-3 border-t border-[#E4E4E7] pt-6">
            <button
              type="button"
              onClick={handleStartWorking}
              className="inline-flex min-h-[42px] items-center rounded-lg bg-[#18181B] px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-[#27272A] whitespace-nowrap shrink-0"
            >
              Start working
            </button>
            <button
              type="button"
              onClick={onOpenReopen}
              disabled={card.reopen.length === 0}
              className="inline-flex min-h-[42px] items-center rounded-lg border border-[#D4D4D8] bg-white px-4 py-2 text-sm font-medium text-[#18181B] transition-colors hover:border-[#71717A] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0 tabular-nums"
            >
              Reopen {card.reopen.length} {card.reopen.length === 1 ? 'file' : 'files'}
            </button>
          </footer>
        </article>
      )}
    </main>
  );
}
