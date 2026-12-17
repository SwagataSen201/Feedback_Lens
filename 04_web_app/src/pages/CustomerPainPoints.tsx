import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { PageHeader, SectionCard, StatCard, DenominatorNote, EmptyState } from '../components/shared/PageParts';
import { ThemeDistributionChart } from '../components/charts/reviewCharts';
import { THEMES, THEME_LABELS } from '../constants';
import { useData } from '../store/appStore';
import { PlatformCode } from '../types';
import { formatNumber, formatPercent } from '../utils/format';

interface ThemeCounts {
  code: string;
  manualTotal: number;
  historicalTotal: number;
  unclassified: number;
  swiggy: number;
  zomato: number;
  sentiment: { positive: number; negative: number; neutral: number };
}

export default function CustomerPainPoints() {
  const { state } = useData();
  const [scope, setScope] = useState<'manual' | 'historical'>('manual');

  const counts = useMemo<ThemeCounts[]>(() => {
    return THEMES.map((t) => {
      const manual = state.reviews.filter((r) => r.manualThemeCode === t.code);
      const historical = state.reviews.filter((r) => r.historicalThemeCode === t.code);
      const source = scope === 'manual' ? manual : historical;
      return {
        code: t.code,
        manualTotal: manual.length,
        historicalTotal: historical.length,
        unclassified: state.reviews.filter(
          (r) => !r.manualThemeCode && !r.historicalThemeCode
        ).length,
        swiggy: source.filter((r) => r.platform === ('swiggy' as PlatformCode)).length,
        zomato: source.filter((r) => r.platform === ('zomato' as PlatformCode)).length,
        sentiment: {
          positive: source.filter((r) => r.sentimentLabel === 'positive').length,
          negative: source.filter((r) => r.sentimentLabel === 'negative').length,
          neutral: source.filter((r) => r.sentimentLabel === 'neutral').length,
        },
      };
    });
  }, [state.reviews, scope]);

  const classifiedTotal = counts.reduce((sum, c) => sum + (scope === 'manual' ? c.manualTotal : c.historicalTotal), 0);
  const topCategory = counts.reduce(
    (best, c) => ((scope === 'manual' ? c.manualTotal : c.historicalTotal) > (scope === 'manual' ? best.manualTotal : best.historicalTotal) ? c : best),
    counts[0]
  );
  const unclassified = state.reviews.filter((r) => !r.manualThemeCode && !r.historicalThemeCode).length;

  if (state.reviews.length === 0) {
    return (
      <div className="space-y-6">
        <PageHeader title="Customer Pain Points" />
        <EmptyState
          title="No complaint data yet"
          description="Pain-point analysis needs imported reviews with complaint themes. Upload a historical theme analysis or classify reviews manually after loading data."
          action={
            <Link to="/uploads" className="text-sm text-teal-600 hover:underline">
              Go to Upload Reviews
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Customer Pain Points"
        description="Recurring customer problems across both platforms, organised into six complaint themes. Understand where customers struggle before turning findings into product opportunities."
        actions={
          <Link
            to="/pain-points/classify"
            className="inline-flex h-9 items-center rounded-md bg-teal-700 px-4 text-sm font-medium text-white transition-colors hover:bg-teal-800"
          >
            Open classification queue
          </Link>
        }
      />

      {/* Source scope selector — never merge the two sources silently */}
      <SectionCard
        title="Data source for this page"
        description="Counts come either from new manual assignments made in this app, or from the imported historical theme analysis. The two sources are always kept separate."
      >
        <div className="flex gap-2">
          <button
            onClick={() => setScope('manual')}
            className={`rounded-md border px-3 py-1.5 text-sm transition-colors ${
              scope === 'manual' ? 'border-teal-600 bg-teal-50 font-medium text-teal-700' : 'hover:bg-accent'
            }`}
          >
            New manual assignments ({counts.reduce((s, c) => s + c.manualTotal, 0)})
          </button>
          <button
            onClick={() => setScope('historical')}
            className={`rounded-md border px-3 py-1.5 text-sm transition-colors ${
              scope === 'historical' ? 'border-teal-600 bg-teal-50 font-medium text-teal-700' : 'hover:bg-accent'
            }`}
          >
            Historical analysis ({counts.reduce((s, c) => s + c.historicalTotal, 0)})
          </button>
        </div>
        {scope === 'historical' && (
          <DenominatorNote>
            Historical figures here cover only the reviews imported into this app so far. The
            full historical project analysis (report-level totals of roughly 64k Swiggy and 78k
            Zomato theme assignments) lives in the Power BI dashboards and is not recomputed here.
          </DenominatorNote>
        )}
      </SectionCard>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label={scope === 'manual' ? 'Manually classified records' : 'Historically classified records (imported)'}
          value={formatNumber(classifiedTotal)}
          sub={`Out of ${formatNumber(state.reviews.length)} loaded reviews`}
        />
        <StatCard
          label="Most frequent category"
          value={THEME_LABELS[topCategory.code] ?? '—'}
          sub={
            scope === 'manual'
              ? `${formatNumber(topCategory.manualTotal)} records (${formatPercent(topCategory.manualTotal, state.reviews.length)} of all loaded reviews)`
              : `${formatNumber(topCategory.historicalTotal)} records (of imported historical rows)`
          }
        />
        <StatCard
          label="Unclassified reviews"
          value={formatNumber(unclassified)}
          sub="Reviews with no complaint theme yet"
          accent="info"
        />
        <StatCard
          label="Classification coverage"
          value={formatPercent(state.reviews.length - unclassified, state.reviews.length)}
          sub="Share of loaded reviews with any theme (manual or historical)"
        />
      </div>

      <SectionCard
        title="Category distribution"
        description={`Number of ${scope === 'manual' ? 'manually assigned' : 'historically assigned'} records per complaint theme. Denominator: all loaded reviews in this app (${formatNumber(state.reviews.length)}).`}
      >
        <ThemeDistributionChart
          reviews={
            scope === 'manual'
              ? state.reviews
              : state.reviews.map((r) => ({ ...r, manualThemeCode: r.historicalThemeCode }))
          }
          onSelect={(code) => (window.location.href = `/pain-points/theme/${code}`)}
        />
      </SectionCard>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {counts.map((c) => {
          const total = scope === 'manual' ? c.manualTotal : c.historicalTotal;
          const theme = THEMES.find((t) => t.code === c.code);
          return (
            <Link
              key={c.code}
              to={`/pain-points/theme/${c.code}`}
              className="group flex flex-col rounded-lg border bg-card p-4 transition-colors hover:border-teal-300 hover:bg-teal-50/30"
            >
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-sm font-semibold leading-snug">{theme?.label}</h3>
                <ArrowRight className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
              </div>
              <p className="mt-2 text-2xl font-semibold tabular-nums">{formatNumber(total)}</p>
              <p className="text-xs text-muted-foreground">
                {formatPercent(total, state.reviews.length)} of {formatNumber(state.reviews.length)} loaded reviews
              </p>
              <div className="mt-3 space-y-1 text-xs text-muted-foreground">
                <p>
                  Swiggy {formatNumber(c.swiggy)} · Zomato {formatNumber(c.zomato)}
                </p>
                <p>
                  {c.sentiment.positive} positive · {c.sentiment.negative} negative ·{' '}
                  {c.sentiment.neutral} neutral
                </p>
              </div>
              <p className="mt-3 line-clamp-2 text-xs text-muted-foreground/80">
                {theme?.description}
              </p>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
