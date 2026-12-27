import { RawProjectData } from '../types/wapsi';
import { formatSourceLabel } from '../utils/sourceResolver';

interface SourceLinkProps {
  sourceId: string;
  project?: RawProjectData;
  onInspect: (sourceId: string) => void;
  tone?: 'default' | 'critical';
}

export function SourceLink({ sourceId, project, onInspect, tone = 'default' }: SourceLinkProps) {
  const label = formatSourceLabel(sourceId, project);
  const colorClasses =
    tone === 'critical'
      ? 'text-[#991B1B]/80 hover:text-[#7F1D1D] decoration-[#FCA5A5]'
      : 'text-[#71717A] hover:text-[#18181B] decoration-[#D4D4D8]';

  return (
    <button
      type="button"
      onClick={() => onInspect(sourceId)}
      className={`mt-1.5 inline-flex items-center text-left text-xs underline underline-offset-4 transition-colors duration-150 tabular-nums ${colorClasses}`}
    >
      {label}
    </button>
  );
}
