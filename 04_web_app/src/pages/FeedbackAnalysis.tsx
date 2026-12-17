import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { PageHeader, SectionCard, StatCard, DenominatorNote } from '../components/shared/PageParts';
import ReviewExplorer from '../components/reviews/ReviewExplorer';
import {
  applyFilters,
  computeStats,
  SentimentPie,
  RatingBar,
  SentimentByRatingChart,
  PlatformComparisonChart,
  ResponseDonut,
  DEFAULT_FILTERS,
  type ReviewFilters,
} from '../components/charts/reviewCharts';
import { PlatformBadge, RatingStars } from '../components/shared/badges';
import { useData } from '../store/appStore';
import { PlatformCode } from '../types';
import { AlertTriangle } from 'lucide-react';
import { formatNumber, formatPercent } from '../utils/format';

export default function FeedbackAnalysis() {
  const { state } = useData();
  const [filters, setFilters] = useState<ReviewFilters>(DEFAULT_FILTERS);
  const filtered = useMemo(() => applyFilters(state.reviews, filters), [state.reviews, filters]);
  const stats = useMemo(() => computeStats(filtered), [filtered]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Feedback Analysis"
        description="Investigate customer feedback in depth: imported sentiment results, rating patterns, the full review explorer, disagreement cases and developer response coverage."
      />

      <Tabs defaultValue="sentiment">
        <TabsList className="flex flex-wrap h-auto">
          <TabsTrigger value="sentiment">Sentiment Overview</TabsTrigger>
          <TabsTrigger value="ratings">Rating Analysis</TabsTrigger>
          <TabsTrigger value="explorer">Review Explorer</TabsTrigger>
          <TabsTrigger value="disagreement">Sentiment/Rating Disagreement</TabsTrigger>
          <TabsTrigger value="responses">Developer Response Analysis</TabsTrigger>
        </TabsList>

        <TabsContent value="sentiment" className="space-y-4">
          <div className="grid gap-4 lg:grid-cols-3">
            <SectionCard title="Sentiment distribution" description="Imported sentiment labels in the current selection.">
              <SentimentPie reviews={filtered} />
            </SectionCard>
            <SectionCard title="Platform sentiment comparison" description="Sentiment mix per platform.">
              <PlatformComparisonChart reviews={filtered} />
            </SectionCard>
            <SectionCard title="Sentiment by star rating" description="How imported sentiment labels spread across ratings.">
              <SentimentByRatingChart reviews={filtered} />
            </SectionCard>
          </div>
          <div className="grid gap-4 sm:grid-cols-4">
            <StatCard label="Positive" value={formatNumber(stats.sentimentCounts.positive)} sub={formatPercent(stats.sentimentCounts.positive, stats.total)} accent="positive" />
            <StatCard label="Negative" value={formatNumber(stats.sentimentCounts.negative)} sub={formatPercent(stats.sentimentCounts.negative, stats.total)} accent="negative" />
            <StatCard label="Neutral" value={formatNumber(stats.sentimentCounts.neutral)} sub={formatPercent(stats.sentimentCounts.neutral, stats.total)} accent="neutral" />
            <StatCard
              label="No sentiment result"
              value={formatNumber(filtered.filter((r) => !r.sentimentLabel).length)}
              sub="Reviews without an imported sentiment result"
            />
          </div>
          <SentimentSourceNote />
        </TabsContent>

        <TabsContent value="ratings" className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard
              label="Average rating"
              value={stats.avgRating ? stats.avgRating.toFixed(2) : '—'}
              sub={stats.avgRating ? 'Across rated reviews in selection' : 'No rated reviews'}
            />
            <StatCard
              label="Rated reviews"
              value={formatNumber(filtered.filter((r) => r.rating !== null).length)}
              sub={formatPercent(filtered.filter((r) => r.rating !== null).length, filtered.length) + ' of selection'}
            />
            <StatCard
              label="Unrated reviews"
              value={formatNumber(filtered.filter((r) => r.rating === null).length)}
              sub="Ratings are optional; nulls are excluded from averages"
            />
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <SectionCard title="Rating distribution" description="Reviews per star rating.">
              <RatingBar reviews={filtered} />
            </SectionCard>
            <SectionCard title="Rating by platform" description="Average rating per platform (percentage-based comparison; dataset sizes differ).">
              <RatingByPlatform reviews={filtered} />
            </SectionCard>
          </div>
          <SectionCard title="Sentiment by rating" description="Where imported sentiment and star ratings agree or diverge.">
            <SentimentByRatingChart reviews={filtered} />
          </SectionCard>
        </TabsContent>

        <TabsContent value="explorer">
          <ReviewExplorer filters={filters} onFiltersChange={setFilters} />
        </TabsContent>

        <TabsContent value="disagreement" className="space-y-4">
          <DisagreementList reviews={filtered} />
        </TabsContent>

        <TabsContent value="responses" className="space-y-4">
          <ResponseAnalysis reviews={filtered} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function SentimentSourceNote() {
  const { state } = useData();
  const withMethod = state.reviews.filter((r) => r.sentimentMethod).length;
  return (
    <SectionCard title="Data provenance">
      <p className="text-sm text-muted-foreground">
        {withMethod > 0
          ? `Sentiment labels and scores shown here come from imported results (${withMethod} reviews carry a sentiment result with method provenance, e.g. VADER from the Python pipeline). This app never recalculates or re-thresholds those results.`
          : 'No imported sentiment results are present. Sentiment values shown come from the demonstration dataset and are clearly labelled as synthetic.'}
      </p>
    </SectionCard>
  );
}

function RatingByPlatform({ reviews }: { reviews: ReturnType<typeof useData>['state']['reviews'] }) {
  const platforms: PlatformCode[] = ['swiggy', 'zomato'];
  const data = platforms.map((p) => {
    const subset = reviews.filter((r) => r.platform === p);
    const s = computeStats(subset);
    return { platform: p === 'swiggy' ? 'Swiggy' : 'Zomato', avgRating: s.avgRating, n: s.total };
  });
  return (
    <div className="space-y-3">
      {data.map((d) => (
        <div key={d.platform} className="flex items-center justify-between rounded-md border p-3">
          <div>
            <p className="text-sm font-medium">{d.platform}</p>
            <p className="text-xs text-muted-foreground">
              {formatNumber(d.n)} reviews in selection
            </p>
          </div>
          <p className="text-xl font-semibold tabular-nums">
            {d.avgRating ? d.avgRating.toFixed(2) : '—'}<span className="text-sm text-muted-foreground">/5</span>
          </p>
        </div>
      ))}
      <DenominatorNote>
        Averages use only reviews that have a rating. Percentages are recommended when
        comparing platforms because dataset sizes differ.
      </DenominatorNote>
    </div>
  );
}

// Explicit, documented rating-direction rule: ratings of 1–2 are expected to be
// negative; ratings of 4–5 are expected to be positive; rating 3 has no strong
// expected direction. Disagreement is a review case for inspection, not a
// confirmed model error.
function expectedForRating(rating: number | null): 'negative' | 'positive' | null {
  if (rating === null) return null;
  if (rating <= 2) return 'negative';
  if (rating >= 4) return 'positive';
  return null;
}

function DisagreementList({ reviews }: { reviews: import('../types').Review[] }) {
  const cases = useMemo(
    () =>
      reviews.filter((r) => {
        const expected = expectedForRating(r.rating);
        return expected !== null && r.sentimentLabel !== null && r.sentimentLabel !== expected;
      }),
    [reviews]
  );

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
        <p>
          These reviews have an imported sentiment label that differs from the expected
          rating direction (1–2★ → negative expected, 4–5★ → positive expected, 3★ → no
          expectation). They are <strong>cases for inspection</strong>, not confirmed model
          errors — sarcasm, mixed feedback and labelling differences are all possible causes.
        </p>
      </div>
      {cases.length === 0 ? (
        <SectionCard>
          <p className="py-4 text-center text-sm text-muted-foreground">
            No disagreement cases in the current selection.
          </p>
        </SectionCard>
      ) : (
        <div className="space-y-3">
          {cases.slice(0, 20).map((r) => (
            <Link
              key={r.id}
              to={`/analysis/review/${r.id}`}
              className="block rounded-lg border bg-card p-4 transition-colors hover:border-teal-300"
            >
              <div className="flex flex-wrap items-center gap-2">
                <PlatformBadge platform={r.platform} />
                <RatingStars rating={r.rating} />
                <span className="text-xs text-muted-foreground">
                  expected <strong>{expectedForRating(r.rating)}</strong>, imported{' '}
                  <strong>{r.sentimentLabel}</strong>
                  {r.sentimentScore !== null && ` (score ${r.sentimentScore})`}
                </span>
              </div>
              <p className="mt-2 text-sm">{r.text}</p>
            </Link>
          ))}
          {cases.length > 20 && (
            <p className="text-xs text-muted-foreground">
              Showing the first 20 of {cases.length} disagreement cases. Narrow the filters to
              see more specific cases.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

function ResponseAnalysis({ reviews }: { reviews: import('../types').Review[] }) {
  const stats = computeStats(reviews);
  const platforms: PlatformCode[] = ['swiggy', 'zomato'];

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Responded reviews" value={formatNumber(stats.respondedCount)} sub={formatPercent(stats.respondedCount, stats.total)} accent="info" />
        <StatCard label="Unanswered reviews" value={formatNumber(stats.total - stats.respondedCount)} sub={formatPercent(stats.total - stats.respondedCount, stats.total)} />
        <StatCard label="Response rate" value={stats.responseRate !== null ? `${stats.responseRate.toFixed(1)}%` : '—'} sub="Share of reviews with any developer reply text" accent="info" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <SectionCard title="Response coverage by platform">
          <div className="space-y-3">
            {platforms.map((p) => {
              const subset = reviews.filter((r) => r.platform === p);
              const s = computeStats(subset);
              return (
                <div key={p} className="flex items-center justify-between rounded-md border p-3">
                  <div className="flex items-center gap-2">
                    <PlatformBadge platform={p} />
                    <span className="text-xs text-muted-foreground">
                      {formatNumber(s.respondedCount)} of {formatNumber(s.total)} responded
                    </span>
                  </div>
                  <p className="font-semibold tabular-nums">
                    {s.responseRate !== null ? `${s.responseRate.toFixed(1)}%` : '—'}
                  </p>
                </div>
              );
            })}
          </div>
        </SectionCard>

        <SectionCard title="Response rate by rating">
          <div className="space-y-2">
            {[1, 2, 3, 4, 5].map((rating) => {
              const atRating = reviews.filter((r) => r.rating === rating);
              const responded = atRating.filter((r) => r.developerResponse).length;
              return (
                <div key={rating} className="flex items-center gap-3">
                  <RatingStars rating={rating} showValue={false} />
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-teal-500"
                      style={{ width: atRating.length ? `${(responded / atRating.length) * 100}%` : '0%' }}
                    />
                  </div>
                  <span className="w-28 text-right text-xs tabular-nums text-muted-foreground">
                    {atRating.length ? formatPercent(responded, atRating.length) : '—'} ({responded}/{atRating.length})
                  </span>
                </div>
              );
            })}
          </div>
        </SectionCard>
      </div>

      <SectionCard title="Response overview">
        <ResponseDonut reviews={reviews} />
        <DenominatorNote>
          Response presence means the app developer left any reply text on the review. It does
          not measure whether the underlying issue was resolved — resolution quality is not
          captured in review data.
        </DenominatorNote>
      </SectionCard>
    </div>
  );
}
