import { ArrowRight } from 'lucide-react';
import { RawProjectData } from '../types/wapsi';
import { DaysAwayBadge } from './DaysAwayBadge';

interface ProjectListScreenProps {
  projects: RawProjectData[];
  cachedIds: Set<string>;
  oldWayEnabled: boolean;
  onToggleOldWay: (enabled: boolean) => void;
  onSelectProject: (project: RawProjectData) => void;
  onOpenPaste: () => void;
}

const HOW_IT_WORKS_STEPS = [
  {
    step: '1',
    title: 'Reads your trail',
    description: 'Scans commits, chat threads, and ticket updates from while you were away.',
  },
  {
    step: '2',
    title: 'Surfaces surprises',
    description: 'Flags overwritten files, changed specs, and work that is no longer needed.',
  },
  {
    step: '3',
    title: 'Gives one next step',
    description: 'Links every line to its source and ends with a single action to take first.',
  },
];

export function ProjectListScreen({
  projects,
  cachedIds,
  oldWayEnabled,
  onToggleOldWay,
  onSelectProject,
  onOpenPaste,
}: ProjectListScreenProps) {
  return (
    <main className="mx-auto w-full max-w-[780px] px-5 py-12 sm:px-6 sm:py-16">
      {/* Intro */}
      <header className="mb-10 sm:mb-12">
        <h1 className="text-3xl font-semibold tracking-tight text-[#18181B] sm:text-4xl">
          Wapsi
        </h1>
        <p className="mt-2 text-lg font-medium tracking-tight text-[#27272A]">
          Pick up where you left off
        </p>
        <p className="mt-2.5 max-w-[60ch] text-sm leading-relaxed text-[#52525B] sm:text-[15px]">
          When you return to a paused project days later, Wapsi turns your raw commits, chat messages, and ticket updates into one quiet card you can read in 30 seconds.
        </p>
      </header>

      {/* How it works — single white hairline container divided cleanly */}
      <section
        aria-label="How Wapsi works"
        className="mb-10 rounded-xl border border-[#E4E4E7] bg-white sm:mb-12"
      >
        <div className="border-b border-[#E4E4E7] px-5 py-3.5 sm:px-6">
          <h2 className="text-xs font-medium text-[#71717A]">How it works</h2>
        </div>
        <div className="grid grid-cols-1 divide-y divide-[#E4E4E7] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          {HOW_IT_WORKS_STEPS.map((item) => (
            <div key={item.step} className="p-5 sm:p-6">
              <p className="text-xs font-medium text-[#71717A] tabular-nums">
                Step {item.step}
              </p>
              <h3 className="mt-1.5 text-sm font-semibold text-[#18181B]">
                {item.title}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#52525B]">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Demo projects */}
      <section aria-labelledby="projects-heading">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <h2
            id="projects-heading"
            className="text-sm font-semibold tracking-tight text-[#18181B]"
          >
            Try a sample project
          </h2>
          <p className="text-xs text-[#71717A]">
            Click any project to generate its Wapsi Card
          </p>
        </div>

        <div className="space-y-3.5">
          {projects.map((project) => {
            const isCached = cachedIds.has(project.id);
            const isHeroDemo = project.id === 'checkout-redesign';

            return (
              <div
                key={project.id}
                className="group rounded-xl border border-[#E4E4E7] bg-white transition-colors duration-150 hover:border-[#A1A1AA]"
              >
                <button
                  type="button"
                  onClick={() => onSelectProject(project)}
                  className="block w-full p-5 text-left sm:p-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <h3 className="text-lg font-medium tracking-tight text-[#18181B]">
                      {project.name}
                    </h3>
                    <DaysAwayBadge days={project.daysAway} />
                  </div>

                  <p className="mt-2 text-sm leading-relaxed text-[#52525B]">
                    {project.hint}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-[#F4F4F5] pt-3.5 text-xs text-[#71717A]">
                    <span className="tabular-nums">
                      Last activity {project.lastActivityLabel} · {project.commits.length} commits ·{' '}
                      {project.messages.length} messages · {project.tasks.length} tickets
                      {isCached ? ' · Ready' : ''}
                    </span>
                    <span className="inline-flex items-center gap-1 whitespace-nowrap font-medium text-[#18181B] transition-transform duration-150 group-hover:translate-x-0.5">
                      {isHeroDemo && oldWayEnabled ? 'Open raw trail' : 'Restore context'}
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </div>
                </button>

                {isHeroDemo && (
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#F4F4F5] px-5 py-3.5 sm:px-6">
                    <div className="min-w-0">
                      <label
                        htmlFor="old-way-toggle"
                        className="block cursor-pointer select-none text-xs font-medium text-[#27272A]"
                      >
                        Show me the old way
                      </label>
                      <p className="mt-0.5 text-xs text-[#71717A]">
                        See all raw commits, messages, and tickets first before generating the card.
                      </p>
                    </div>
                    <button
                      id="old-way-toggle"
                      type="button"
                      role="switch"
                      aria-checked={oldWayEnabled}
                      onClick={() => onToggleOldWay(!oldWayEnabled)}
                      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors duration-150 ${
                        oldWayEnabled
                          ? 'border-[#18181B] bg-[#18181B]'
                          : 'border-[#D4D4D8] bg-[#F4F4F5]'
                      }`}
                    >
                      <span
                        className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform duration-150 ${
                          oldWayEnabled ? 'translate-x-[18px]' : 'translate-x-[2px]'
                        }`}
                      />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Custom data path */}
      <section className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E4E4E7] bg-white px-5 py-5 sm:px-6">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-[#18181B]">
            Use your own project history
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[#52525B]">
            Paste a git log, chat thread, or ticket updates to generate a custom Wapsi Card.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenPaste}
          className="inline-flex min-h-[42px] items-center rounded-lg border border-[#D4D4D8] bg-white px-4 py-2 text-sm font-medium text-[#18181B] transition-colors duration-150 hover:border-[#71717A] whitespace-nowrap shrink-0"
        >
          Paste my own data
        </button>
      </section>
    </main>
  );
}
