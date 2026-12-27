interface DaysAwayBadgeProps {
  days: number;
}

export function DaysAwayBadge({ days }: DaysAwayBadgeProps) {
  const rounded = Math.max(0, Math.round(days));
  const label = rounded === 1 ? '1 day away' : `${rounded} days away`;

  return (
    <span className="inline-flex items-center shrink-0 whitespace-nowrap rounded-md border border-[#FED7AA] bg-[#FFF7ED] px-2.5 py-0.5 text-xs font-medium text-[#C2410C] tabular-nums">
      {label}
    </span>
  );
}
