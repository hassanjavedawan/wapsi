import { useCallback, useRef, useState } from 'react';
import { PasteDataScreen } from './components/PasteDataScreen';
import { ProjectListScreen } from './components/ProjectListScreen';
import { RawClutterScreen } from './components/RawClutterScreen';
import { ReopenPanel } from './components/ReopenPanel';
import { SourceDrawer } from './components/SourceDrawer';
import { WapsiCardScreen } from './components/WapsiCardScreen';
import { DEMO_PROJECTS, formatProjectForPrompt } from './data/demoProjects';
import {
  GenerateCardPayload,
  RawProjectData,
  ResolvedSource,
  WapsiCard,
} from './types/wapsi';
import { generateWapsiCard } from './utils/api';
import { resolveSource } from './utils/sourceResolver';

type Screen = 'list' | 'paste' | 'raw' | 'card';

interface ActiveSession {
  cacheKey: string;
  projectName: string;
  payload: GenerateCardPayload;
  project?: RawProjectData;
}

function buildCustomCacheKey(payload: GenerateCardPayload): string {
  return `custom:${payload.projectName ?? ''}:${payload.daysAway}:${payload.gitLog.length}:${payload.chatMessages.length}:${payload.taskUpdates.length}:${payload.gitLog.slice(0, 48)}:${payload.chatMessages.slice(0, 48)}`;
}

export default function App() {
  const [screen, setScreen] = useState<Screen>('list');
  const [activeSession, setActiveSession] = useState<ActiveSession | null>(null);
  const [activeCard, setActiveCard] = useState<WapsiCard | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cachedIds, setCachedIds] = useState<Set<string>>(() => new Set());
  const [oldWayEnabled, setOldWayEnabled] = useState(false);
  const [inspectedSource, setInspectedSource] = useState<ResolvedSource | null>(null);
  const [reopenOpen, setReopenOpen] = useState(false);

  const cardCacheRef = useRef<Map<string, WapsiCard>>(new Map());
  const abortRef = useRef<AbortController | null>(null);

  const cancelInFlight = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
  }, []);

  const runGeneration = useCallback(
    async (session: ActiveSession) => {
      cancelInFlight();
      const cached = cardCacheRef.current.get(session.cacheKey);
      if (cached) {
        setActiveSession(session);
        setActiveCard(cached);
        setError(null);
        setIsLoading(false);
        setScreen('card');
        return;
      }

      const controller = new AbortController();
      abortRef.current = controller;

      setActiveSession(session);
      setActiveCard(null);
      setError(null);
      setIsLoading(true);
      setScreen('card');

      try {
        const card = await generateWapsiCard(session.payload, controller.signal);
        if (controller.signal.aborted) return;

        cardCacheRef.current.set(session.cacheKey, card);
        setCachedIds((prev) => {
          const next = new Set(prev);
          next.add(session.cacheKey);
          return next;
        });
        setActiveCard(card);
        setIsLoading(false);
      } catch (err: unknown) {
        if (controller.signal.aborted) return;
        const message =
          err instanceof Error ? err.message : 'Something went wrong while building your card.';
        setError(message);
        setIsLoading(false);
      } finally {
        if (abortRef.current === controller) {
          abortRef.current = null;
        }
      }
    },
    [cancelInFlight],
  );

  const handleSelectProject = useCallback(
    (project: RawProjectData) => {
      const { gitLog, chatMessages, taskUpdates } = formatProjectForPrompt(project);
      const session: ActiveSession = {
        cacheKey: project.id,
        projectName: project.name,
        project,
        payload: {
          projectName: project.name,
          userName: project.userName,
          daysAway: project.daysAway,
          lastActivity: project.lastActivityLabel,
          gitLog,
          chatMessages,
          taskUpdates,
        },
      };

      if (project.id === 'checkout-redesign' && oldWayEnabled) {
        cancelInFlight();
        setActiveSession(session);
        setActiveCard(null);
        setError(null);
        setIsLoading(false);
        setScreen('raw');
        return;
      }

      void runGeneration(session);
    },
    [cancelInFlight, oldWayEnabled, runGeneration],
  );

  const handleRestoreFromRaw = useCallback(() => {
    if (!activeSession) return;
    void runGeneration(activeSession);
  }, [activeSession, runGeneration]);

  const handleGenerateCustom = useCallback(
    (payload: GenerateCardPayload) => {
      const session: ActiveSession = {
        cacheKey: buildCustomCacheKey(payload),
        projectName: payload.projectName || 'Custom project',
        payload,
      };
      void runGeneration(session);
    },
    [runGeneration],
  );

  const handleBackToList = useCallback(() => {
    cancelInFlight();
    setIsLoading(false);
    setError(null);
    setInspectedSource(null);
    setReopenOpen(false);
    setScreen('list');
  }, [cancelInFlight]);

  const handleRetry = useCallback(() => {
    if (!activeSession) return;
    cardCacheRef.current.delete(activeSession.cacheKey);
    void runGeneration(activeSession);
  }, [activeSession, runGeneration]);

  const handleInspectSource = useCallback(
    (sourceId: string) => {
      if (!activeSession) return;
      const resolved = resolveSource(sourceId, {
        project: activeSession.project,
        rawText: activeSession.project
          ? undefined
          : {
              gitLog: activeSession.payload.gitLog,
              chatMessages: activeSession.payload.chatMessages,
              taskUpdates: activeSession.payload.taskUpdates,
            },
      });
      setInspectedSource(resolved);
    },
    [activeSession],
  );

  return (
    <div className="min-h-screen bg-[#F4F4F5] text-[#18181B]">
      {screen === 'list' && (
        <ProjectListScreen
          projects={DEMO_PROJECTS}
          cachedIds={cachedIds}
          oldWayEnabled={oldWayEnabled}
          onToggleOldWay={setOldWayEnabled}
          onSelectProject={handleSelectProject}
          onOpenPaste={() => {
            cancelInFlight();
            setScreen('paste');
          }}
        />
      )}

      {screen === 'paste' && (
        <PasteDataScreen
          onBack={handleBackToList}
          onGenerate={handleGenerateCustom}
        />
      )}

      {screen === 'raw' && activeSession?.project && (
        <RawClutterScreen
          project={activeSession.project}
          onBack={handleBackToList}
          onRestore={handleRestoreFromRaw}
        />
      )}

      {screen === 'card' && activeSession && (
        <WapsiCardScreen
          projectName={activeSession.projectName}
          project={activeSession.project}
          card={activeCard}
          isLoading={isLoading}
          error={error}
          onBack={handleBackToList}
          onRetry={handleRetry}
          onInspectSource={handleInspectSource}
          onOpenReopen={() => setReopenOpen(true)}
        />
      )}

      <ReopenPanel
        isOpen={reopenOpen}
        items={activeCard?.reopen ?? []}
        project={activeSession?.project}
        onClose={() => setReopenOpen(false)}
        onInspectSource={handleInspectSource}
      />

      <SourceDrawer
        source={inspectedSource}
        onClose={() => setInspectedSource(null)}
      />
    </div>
  );
}
