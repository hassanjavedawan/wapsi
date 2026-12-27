import React, { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { GenerateCardPayload } from '../types/wapsi';

interface PasteDataScreenProps {
  onBack: () => void;
  onGenerate: (payload: GenerateCardPayload) => void;
}

export function PasteDataScreen({ onBack, onGenerate }: PasteDataScreenProps) {
  const [projectName, setProjectName] = useState('');
  const [daysAway, setDaysAway] = useState('5');
  const [gitLog, setGitLog] = useState('');
  const [chatMessages, setChatMessages] = useState('');
  const [taskUpdates, setTaskUpdates] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const hasAnyData = gitLog.trim() || chatMessages.trim() || taskUpdates.trim();
    if (!hasAnyData) {
      setValidationError('Paste at least one source — commits, chat messages, or task updates.');
      return;
    }

    const parsedDays = Number(daysAway);
    if (!Number.isFinite(parsedDays) || parsedDays < 0) {
      setValidationError('Enter a valid number of days away (0 or more).');
      return;
    }

    setValidationError(null);
    const roundedDays = Math.round(parsedDays);
    onGenerate({
      projectName: projectName.trim() || 'Custom project',
      userName: 'you',
      daysAway: roundedDays,
      lastActivity: roundedDays === 1 ? '1 day ago' : `${roundedDays} days ago`,
      gitLog: gitLog.trim(),
      chatMessages: chatMessages.trim(),
      taskUpdates: taskUpdates.trim(),
    });
  };

  return (
    <main className="mx-auto w-full max-w-[680px] px-5 py-10 sm:px-6 sm:py-16">
      <button
        type="button"
        onClick={onBack}
        className="mb-8 inline-flex min-h-[40px] items-center gap-1.5 text-sm text-[#52525B] transition-colors hover:text-[#18181B] whitespace-nowrap shrink-0"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to projects
      </button>

      <div className="rounded-xl border border-[#E4E4E7] bg-white p-6 sm:p-8">
        <header className="mb-8 border-b border-[#E4E4E7] pb-6">
          <h1 className="text-2xl font-semibold tracking-tight text-[#18181B]">
            Paste your own data
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-[#52525B]">
            Include commit hashes, message IDs, or ticket keys so every line in your card links back to its source.
          </p>
        </header>

        <form onSubmit={handleSubmit} className="space-y-6" noValidate>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label
                htmlFor="custom-project-name"
                className="mb-1.5 block text-sm font-medium text-[#18181B]"
              >
                Project name
              </label>
              <input
                id="custom-project-name"
                type="text"
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                placeholder="Billing refactor"
                className="w-full rounded-lg border border-[#D4D4D8] bg-white px-3.5 py-2.5 text-sm text-[#18181B] placeholder:text-[#A1A1AA] focus:border-[#18181B] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="days-away"
                className="mb-1.5 block text-sm font-medium text-[#18181B]"
              >
                How long were you away?
              </label>
              <div className="relative flex items-center">
                <input
                  id="days-away"
                  type="number"
                  min={0}
                  max={365}
                  value={daysAway}
                  onChange={(e) => setDaysAway(e.target.value)}
                  className="w-full rounded-lg border border-[#D4D4D8] bg-white px-3.5 py-2.5 pr-14 text-sm text-[#18181B] tabular-nums focus:border-[#18181B] focus:outline-none"
                />
                <span className="pointer-events-none absolute right-3.5 text-xs text-[#71717A]">
                  days
                </span>
              </div>
            </div>
          </div>

          <div>
            <label
              htmlFor="git-log"
              className="mb-1.5 block text-sm font-medium text-[#18181B]"
            >
              Git log / commits
            </label>
            <textarea
              id="git-log"
              rows={5}
              value={gitLog}
              onChange={(e) => {
                setGitLog(e.target.value);
                if (validationError) setValidationError(null);
              }}
              placeholder={'a3f91c (Dec 21, You) Add guest phone validation\nd84e2b (Dec 23, Nadia) Rewrite validateGuest.ts using schema helper'}
              className="w-full resize-y rounded-lg border border-[#D4D4D8] bg-white px-3.5 py-2.5 text-sm leading-relaxed text-[#18181B] placeholder:text-[#A1A1AA] focus:border-[#18181B] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="chat-messages"
              className="mb-1.5 block text-sm font-medium text-[#18181B]"
            >
              Chat messages
            </label>
            <textarea
              id="chat-messages"
              rows={5}
              value={chatMessages}
              onChange={(e) => {
                setChatMessages(e.target.value);
                if (validationError) setValidationError(null);
              }}
              placeholder={'[msg-12] #checkout (Dec 21, You): Is phone required?\n[msg-19] #checkout-spec (Dec 23, Priya): Phone is now optional for guests.'}
              className="w-full resize-y rounded-lg border border-[#D4D4D8] bg-white px-3.5 py-2.5 text-sm leading-relaxed text-[#18181B] placeholder:text-[#A1A1AA] focus:border-[#18181B] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="task-updates"
              className="mb-1.5 block text-sm font-medium text-[#18181B]"
            >
              Task or ticket updates
            </label>
            <textarea
              id="task-updates"
              rows={4}
              value={taskUpdates}
              onChange={(e) => {
                setTaskUpdates(e.target.value);
                if (validationError) setValidationError(null);
              }}
              placeholder={'[PAY-412] (Dec 23, Priya, Approved): Phone field optional unless SMS updates enabled.'}
              className="w-full resize-y rounded-lg border border-[#D4D4D8] bg-white px-3.5 py-2.5 text-sm leading-relaxed text-[#18181B] placeholder:text-[#A1A1AA] focus:border-[#18181B] focus:outline-none"
            />
          </div>

          {validationError && (
            <div
              role="alert"
              className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#991B1B]"
            >
              {validationError}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[#E4E4E7] pt-6">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex min-h-[42px] items-center rounded-lg border border-[#D4D4D8] bg-white px-4 py-2 text-sm font-medium text-[#18181B] transition-colors hover:border-[#71717A] whitespace-nowrap shrink-0"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex min-h-[42px] items-center rounded-lg bg-[#18181B] px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-[#27272A] whitespace-nowrap shrink-0"
            >
              Generate my card
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
