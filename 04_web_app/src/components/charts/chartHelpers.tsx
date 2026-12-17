import type { TooltipProps } from 'recharts';

export const CHART_COLORS = {
  positive: '#16A34A',
  negative: '#DC2626',
  neutral: '#D97706',
  swiggy: '#F97316',
  zomato: '#E11D48',
  primary: '#0D9488',
  amber: '#D97706',
  slate: '#64748B',
  navy: '#10243A',
};

export const PIE_COLORS = [
  CHART_COLORS.positive,
  CHART_COLORS.negative,
  CHART_COLORS.neutral,
];

export function ChartTooltip({
  active,
  payload,
  label,
  valueFormatter,
}: TooltipProps<number, string> & {
  valueFormatter?: (v: number | string) => string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-md border bg-popover px-3 py-2 text-xs shadow-md">
      {label !== undefined && label !== '' && (
        <p className="mb-1 font-medium text-foreground">{label}</p>
      )}
      <ul className="space-y-0.5">
        {payload.map((entry, i) => (
          <li key={i} className="flex items-center gap-2">
            <span
              className="inline-block h-2 w-2 rounded-full"
              style={{ backgroundColor: entry.color ?? entry.payload?.fill }}
            />
            <span className="text-muted-foreground">{entry.name}:</span>
            <span className="font-medium tabular-nums">
              {valueFormatter
                ? valueFormatter(entry.value as number)
                : String(entry.value)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
