import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as ReTooltip,
} from 'recharts';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { PageHeader, StatCard, SectionCard, EmptyState } from '../components/shared/PageParts';
import { PlatformBadge, SentimentBadge, RatingStars } from '../components/shared/badges';
import {
  applyFilters,
  computeStats,
  SentimentPie,
  RatingBar,
  TrendLine,
  PlatformComparisonChart,
  ResponseDonut,
  DEFAULT_FILTERS,
  type ReviewFilters,
} from '../components/charts/reviewCharts';
import { ChartTooltip, CHART_COLORS } from '../components/charts/chartHelpers';
import { useData, useAuth } from '../store/appStore';
import { PlatformCode } from '../types';
import { formatNumber, formatPercent, truncate, formatDate, formatDateTime } from '../utils/format';
import { canUpload } from '../constants';
import { Upload, ArrowRight, Database } from 'lucide-react';

export default function Overview() {
  const { state } = useData();
  const { user } = useAuth();
  const [filters, setFilters] = useState<ReviewFilters>(DEFAULT_FILTERS);

  const filtered = useMemo(() => applyFilters(state.reviews, filters), [state.reviews, filters]);
  const stats = useMemo(() => computeStats(filtered), [filtered]);

  const platformData = useMemo(
    () =>
      (['swiggy', 'zomato'] as PlatformCode[]).map((p) => {
        const subset = filtered.filter((r) => r.platform === p);
        const s = computeStats(subset);
        return {
          platform: p === 'swiggy' ? 'Swiggy' : 'Zomato',
          reviews: s.total,
          avgRating: s.avgRating ? Number(s.avgRating.toFixed(2)) : null,
          responseRate: s.responseRate ? Number(s.responseRate.toFixed(1)) : null,
          positive: s.sentimentCounts.positive,
          negative: s.sentimentCounts.negative,
          neutral: s.sentimentCounts.neutral,
        };
      }),
    [filtered]
  );

  const lastImport = useMemo(
    () =>
      [...state.batches].sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0] ?? null,
    [state.batches]
  );

  const recentReviews = useMemo(
    () =>
      [...filtered]
        .sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''))
        .slice(0, 5),
    [filtered]
  );

  function setFilter<K extends keyof ReviewFilters>(key: K, value: ReviewFilters[K]) {
    setFilters((f) => ({ ...f, [key]: value }));
  }

  const hasFilters =
    filters.platform !== 'all' ||
    filters.sentiment !== 'all' ||
    filters.rating !== 'all';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Overview Dashboard"
        description={`Welcome back, ${user?.name}. At-a-glance customer feedback intelligence across both platforms.`}
        actions={
          canUpload(user?.role) ? (
            <Button asChild>
              <Link to="/uploads">
                <Upload className="mr-2 h-4 w-4" /> Import data
              </Link>
            </Button>
          ) : null
        }
      />

      {/* Filters */}
      <Card>
        <CardContent className="flex flex-wrap items-center gap-3 py-4">
          <Select value={filters.platform} onValueChange={(v) => setFilter('platform', v as ReviewFilters['platform'])}>
            <SelectTrigger className="w-40"><SelectValue placeholder="Platform" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All platforms</SelectItem>
              <SelectItem value="swiggy">Swiggy</SelectItem>
              <SelectItem value="zomato">Zomato</SelectItem>
            </SelectContent>
          </Select>
          <Select value={String(filters.rating)} onValueChange={(v) => setFilter('rating', v === 'all' ? 'all' : Number(v))}>
            <SelectTrigger className="w-40"><SelectValue placeholder="Rating" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All ratings</SelectItem>
              {[1, 2, 3, 4, 5].map((r) => (
                <SelectItem key={r} value={String(r)}>{r} star{r > 1 ? 's' : ''}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={filters.sentiment} onValueChange={(v) => setFilter('sentiment', v as ReviewFilters['sentiment'])}>
            <SelectTrigger className="w-40"><SelectValue placeholder="Sentiment" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All sentiment</SelectItem>
              <SelectItem value="positive">Positive</SelectItem>
              <SelectItem value="negative">Negative</SelectItem>
              <SelectItem value="neutral">Neutral</SelectItem>
            </SelectContent>
          </Select>
          {hasFilters && (
            <Button variant="ghost" size="sm" onClick={() => setFilters(DEFAULT_FILTERS)}>
              Clear filters
            </Button>
          )}
        </CardContent>
      </Card>

      {state.reviews.length === 0 ? (
        <EmptyState
          title="No reviews imported yet"
          description="Upload a review dataset to populate the dashboard, or reset the demonstration data from Settings to explore the app with synthetic records."
          action={
            <Button asChild>
              <Link to="/uploads">Go to Upload Reviews</Link>
            </Button>
          }
        />
      ) : (
        <>
          {/* KPI cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            <StatCard label="Total Reviews" value={formatNumber(stats.total)} />
            <StatCard
              label="Average Rating"
              value={stats.avgRating ? stats.avgRating.toFixed(2) : '—'}
              sub={stats.avgRating ? 'Out of 5' : 'No rated reviews in selection'}
            />
            <StatCard
              label="Positive Reviews"
              value={formatNumber(stats.sentimentCounts.positive)}
              sub={formatPercent(stats.sentimentCounts.positive, stats.total)}
              accent="positive"
            />
            <StatCard
              label="Negative Reviews"
              value={formatNumber(stats.sentimentCounts.negative)}
              sub={formatPercent(stats.sentimentCounts.negative, stats.total)}
              accent="negative"
            />
            <StatCard
              label="Neutral Reviews"
              value={formatNumber(stats.sentimentCounts.neutral)}
              sub={formatPercent(stats.sentimentCounts.neutral, stats.total)}
              accent="neutral"
            />
            <StatCard
              label="Developer Response Rate"
              value={stats.responseRate !== null ? `${stats.responseRate.toFixed(1)}%` : '—'}
              sub={`${formatNumber(stats.respondedCount)} of ${formatNumber(stats.total)} reviews`}
              accent="info"
            />
          </div>

          {/* Charts */}
          <div className="grid gap-4 lg:grid-cols-2">
            <SectionCard
              title="Platform Comparison"
              description="Review volume and sentiment mix per platform (current filter selection)."
            >
              <PlatformComparisonChart reviews={filtered} />
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-left text-xs text-muted-foreground">
                      <th className="py-1.5 pr-3 font-medium">Platform</th>
                      <th className="py-1.5 pr-3 font-medium">Reviews</th>
                      <th className="py-1.5 pr-3 font-medium">Avg rating</th>
                      <th className="py-1.5 pr-3 font-medium">Response rate</th>
                    </tr>
                  </thead>
                  <tbody>
                    {platformData.map((p) => (
                      <tr key={p.platform} className="border-b last:border-b-0">
                        <td className="py-1.5 pr-3 font-medium">{p.platform}</td>
                        <td className="py-1.5 pr-3 tabular-nums">{formatNumber(p.reviews)}</td>
                        <td className="py-1.5 pr-3 tabular-nums">{p.avgRating ?? '—'}</td>
                        <td className="py-1.5 pr-3 tabular-nums">
                          {p.responseRate !== null ? `${p.responseRate}%` : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </SectionCard>

            <SectionCard
              title="Customer Sentiment Distribution"
              description="Share of positive, negative and neutral reviews in the current selection."
            >
              <SentimentPie reviews={filtered} />
            </SectionCard>

            <SectionCard title="Rating Distribution" description="Reviews per star rating (1–5).">
              <RatingBar reviews={filtered} />
            </SectionCard>

            <SectionCard
              title="Customer Feedback Trends"
              description="Monthly review volume by sentiment (only shown when review dates exist)."
            >
              <TrendLine reviews={filtered} />
            </SectionCard>

            <SectionCard
              title="Developer Response Overview"
              description="Proportion of reviews with a developer reply. Response presence is not issue resolution."
            >
              <ResponseDonut reviews={filtered} />
            </SectionCard>

            <SectionCard
              title="Dataset Information"
              description="What the current dashboard is built from."
            >
              <ul className="space-y-2 text-sm">
                <li className="flex items-start gap-2">
                  <Database className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                  <span>
                    <strong>{formatNumber(state.reviews.length)}</strong> reviews loaded
                    ({formatNumber(state.reviews.filter((r) => r.isSynthetic).length)} synthetic
                    demo records).{' '}
                    {lastImport
                      ? `Last import: ${lastImport.sourceFilename} (${formatDateTime(lastImport.createdAt)}).`
                      : 'No imports recorded yet.'}
                  </span>
                </li>
                <li className="text-xs text-muted-foreground">
                  Historical project figures (Swiggy ≈ 200,771 and Zomato ≈ 264,764 reviews)
                  are report-level context from the Power BI analysis and are not included in
                  these counts.
                </li>
              </ul>
              {lastImport && (
                <div className="mt-3 rounded-md border bg-muted/40 p-3 text-xs">
                  <p className="font-medium">Last import</p>
                  <p className="mt-1 text-muted-foreground">
                    {lastImport.sourceFilename} — {lastImport.importedRowCount} rows imported,
                    status “{lastImport.status}”.
                  </p>
                  <Link
                    to={`/uploads/batch/${lastImport.id}`}
                    className="mt-2 inline-flex items-center gap-1 text-teal-600 hover:underline"
                  >
                    View import detail <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              )}
            </SectionCard>
          </div>

          {/* Recent reviews */}
          <SectionCard
            title="Recent Reviews"
            description="Newest reviews in the current selection."
            actions={
              <Button variant="outline" size="sm" asChild>
                <Link to="/analysis">Open Feedback Analysis</Link>
              </Button>
            }
          >
            {recentReviews.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                No reviews match the current filters. Adjust or clear the filters above.
              </p>
            ) : (
              <ul className="divide-y">
                {recentReviews.map((r) => (
                  <li key={r.id} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <PlatformBadge platform={r.platform} />
                      <RatingStars rating={r.rating} showValue={false} />
                      <SentimentBadge label={r.sentimentLabel} />
                      {r.date && (
                        <span className="text-xs text-muted-foreground">
                          {formatDate(r.date)}
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 text-sm text-foreground">
                      {truncate(r.text, 160)}
                    </p>
                    <Link
                      to={`/analysis/review/${r.id}`}
                      className="mt-1 inline-block text-xs text-teal-600 hover:underline"
                    >
                      View review detail
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>

          {/* Quick links */}
          <div className="grid gap-4 sm:grid-cols-3">
            {[
              { to: '/pain-points', title: 'Customer Pain Points', desc: 'Investigate the six complaint themes and classify reviews.' },
              { to: '/opportunities', title: 'Product Opportunities', desc: 'Turn findings into prioritized product improvements.' },
              { to: '/analysis', title: 'Feedback Analysis', desc: 'Search, filter and inspect every imported review.' },
            ].map((l) => (
              <Link
                key={l.to}
                to={l.to}
                className="group rounded-lg border bg-card p-4 transition-colors hover:border-teal-300 hover:bg-teal-50/40"
              >
                <p className="text-sm font-semibold">{l.title}</p>
                <p className="mt-1 text-xs text-muted-foreground">{l.desc}</p>
                <span className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-teal-600">
                  Open <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
