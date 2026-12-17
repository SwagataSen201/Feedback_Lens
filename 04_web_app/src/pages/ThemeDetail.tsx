import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { PageHeader, Breadcrumbs, SectionCard, EmptyState, DenominatorNote, StatCard } from '../components/shared/PageParts';
import { PlatformBadge, RatingStars, SentimentBadge } from '../components/shared/badges';
import { useData, useAuth } from '../store/appStore';
import { THEMES, THEME_BY_CODE, canClassify } from '../constants';
import { PlatformCode, Review } from '../types';
import { formatNumber, formatPercent, truncate, formatDate } from '../utils/format';
import { ArrowLeft, ArrowRight, Lightbulb, Tag } from 'lucide-react';
import { ThemeClassifyDialog } from '../components/painPoints/ThemeClassifyDialog';

export default function ThemeDetail() {
  const { themeCode } = useParams();
  const { state } = useData();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [platformFilter, setPlatformFilter] = useState<PlatformCode | 'all'>('all');
  const [classifyReview, setClassifyReview] = useState<Review | null>(null);

  const theme = THEME_BY_CODE[themeCode ?? ''];
  if (!theme) {
    return (
      <EmptyState
        title="Theme not found"
        description="The complaint category you are looking for does not exist."
        action={
          <Button variant="outline" asChild>
            <Link to="/pain-points">Back to Customer Pain Points</Link>
          </Button>
        }
      />
    );
  }

  const allManual = state.reviews.filter((r) => r.manualThemeCode === theme.code);
  const allHistorical = state.reviews.filter((r) => r.historicalThemeCode === theme.code);
  const reviews = [...allManual, ...allHistorical].filter(
    (r, i, arr) => arr.findIndex((x) => x.id === r.id) === i
  );
  const filtered = reviews.filter((r) => platformFilter === 'all' || r.platform === platformFilter);

  const swiggyN = reviews.filter((r) => r.platform === 'swiggy').length;
  const zomatoN = reviews.filter((r) => r.platform === 'zomato').length;
  const negative = reviews.filter((r) => r.sentimentLabel === 'negative');
  const positive = reviews.filter((r) => r.sentimentLabel === 'positive');
  const avgRating =
    reviews.filter((r) => r.rating !== null).length > 0
      ? reviews.reduce((s, r) => s + (r.rating ?? 0), 0) /
        reviews.filter((r) => r.rating !== null).length
      : null;

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[
          { label: 'Customer Pain Points', to: '/pain-points' },
          { label: theme.label },
        ]}
      />

      <PageHeader
        title={theme.label}
        description={theme.description}
        actions={
          <Button variant="outline" onClick={() => navigate('/pain-points')}>
            <ArrowLeft className="mr-2 h-4 w-4" /> All themes
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Records in this category" value={formatNumber(reviews.length)} sub={`${formatPercent(reviews.length, state.reviews.length)} of ${formatNumber(state.reviews.length)} loaded reviews`} />
        <StatCard label="Swiggy / Zomato" value={`${formatNumber(swiggyN)} / ${formatNumber(zomatoN)}`} sub={formatPercent(swiggyN, reviews.length) + ' Swiggy'} />
        <StatCard label="Negative reviews" value={formatNumber(negative.length)} sub={formatPercent(negative.length, reviews.length)} accent="negative" />
        <StatCard label="Average rating" value={avgRating ? avgRating.toFixed(2) : '—'} sub="Across rated reviews in category" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <SectionCard title="Negative feedback patterns" description="What customers complain about in this category.">
          {negative.length === 0 ? (
            <p className="text-sm text-muted-foreground">No negative reviews in this category yet.</p>
          ) : (
            <ul className="space-y-2">
              {negative.slice(0, 3).map((r) => (
                <li key={r.id} className="rounded-md border p-3 text-sm">
                  <p>{truncate(r.text, 180)}</p>
                  <Link to={`/analysis/review/${r.id}`} className="mt-1 inline-block text-xs text-teal-600 hover:underline">
                    View review
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>

        <SectionCard title="Positive feedback patterns" description="What customers praise — useful as a benchmark for the problem area.">
          {positive.length === 0 ? (
            <p className="text-sm text-muted-foreground">No positive reviews mention this theme yet.</p>
          ) : (
            <ul className="space-y-2">
              {positive.slice(0, 3).map((r) => (
                <li key={r.id} className="rounded-md border p-3 text-sm">
                  <p>{truncate(r.text, 180)}</p>
                  <Link to={`/analysis/review/${r.id}`} className="mt-1 inline-block text-xs text-teal-600 hover:underline">
                    View review
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      </div>

      <SectionCard
        title="Review evidence"
        description={`All reviews associated with “${theme.label}” (manual and historical assignments).`}
        actions={
          <div className="flex items-center gap-2">
            {(['all', 'swiggy', 'zomato'] as const).map((p) => (
              <button
                key={p}
                onClick={() => setPlatformFilter(p)}
                className={`rounded-md border px-2.5 py-1 text-xs capitalize transition-colors ${
                  platformFilter === p ? 'border-teal-600 bg-teal-50 font-medium text-teal-700' : 'hover:bg-accent'
                }`}
              >
                {p === 'all' ? 'All platforms' : p}
              </button>
            ))}
          </div>
        }
      >
        {filtered.length === 0 ? (
          <p className="py-4 text-center text-sm text-muted-foreground">
            No reviews in this category for the selected platform.
          </p>
        ) : (
          <ul className="divide-y">
            {filtered.slice(0, 12).map((r) => (
              <li key={r.id} className="flex flex-wrap items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <PlatformBadge platform={r.platform} />
                    <RatingStars rating={r.rating} showValue={false} />
                    <SentimentBadge label={r.sentimentLabel} />
                    {r.manualThemeCode ? (
                      <Badge variant="secondary" className="text-[10px]">Manual</Badge>
                    ) : (
                      <Badge variant="outline" className="text-[10px]">Historical</Badge>
                    )}
                    {r.date && <span className="text-xs text-muted-foreground">{formatDate(r.date)}</span>}
                  </div>
                  <p className="mt-1.5 text-sm">{truncate(r.text, 150)}</p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <Button variant="ghost" size="sm" asChild>
                    <Link to={`/analysis/review/${r.id}`}>Open</Link>
                  </Button>
                  {canClassify(user?.role) && (
                    <Button variant="ghost" size="sm" onClick={() => setClassifyReview(r)}>
                      <Tag className="mr-1 h-3.5 w-3.5" /> Classify
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
        <DenominatorNote>
          Percentages on this page use all loaded reviews ({formatNumber(state.reviews.length)}) as
          the denominator unless stated otherwise.
        </DenominatorNote>
      </SectionCard>

      <SectionCard title="Turn this finding into action" description="Create a product opportunity backed by this category's evidence.">
        <div className="flex flex-wrap items-center gap-3">
          <Button asChild>
            <Link to="/opportunities?create=1&theme={theme.code}">
              <Lightbulb className="mr-2 h-4 w-4" /> Create opportunity from this category
            </Link>
          </Button>
          <p className="text-xs text-muted-foreground">
            Opportunity categories mirror the six complaint themes.
          </p>
        </div>
      </SectionCard>

      {classifyReview && (
        <ThemeClassifyDialog
          review={classifyReview}
          open={Boolean(classifyReview)}
          onClose={() => setClassifyReview(null)}
        />
      )}
    </div>
  );
}
