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
  PieChart,
  Pie,
  Cell,
  Legend,
  LineChart,
  Line,
} from 'recharts';
import type { PlatformCode, Review, SentimentLabel } from '../../types';
import { SENTIMENT_LABELS, PLATFORMS } from '../../constants';
import { ChartTooltip, CHART_COLORS, PIE_COLORS } from './chartHelpers';
import { formatPercent } from '../../utils/format';

export interface ReviewFilters {
  platform: PlatformCode | 'all';
  sentiment: SentimentLabel | 'all';
  rating: number | 'all';
  search: string;
  responseStatus: 'all' | 'responded' | 'unanswered';
  themeCode: string | 'all';
  dateFrom: string | null;
  dateTo: string | null;
}

export const DEFAULT_FILTERS: ReviewFilters = {
  platform: 'all',
  sentiment: 'all',
  rating: 'all',
  search: '',
  responseStatus: 'all',
  themeCode: 'all',
  dateFrom: null,
  dateTo: null,
};

export function applyFilters(reviews: Review[], f: ReviewFilters): Review[] {
  const q = f.search.trim().toLowerCase();
  return reviews.filter((r) => {
    if (f.platform !== 'all' && r.platform !== f.platform) return false;
    if (f.sentiment !== 'all' && r.sentimentLabel !== f.sentiment) return false;
    if (f.rating !== 'all' && r.rating !== f.rating) return false;
    if (f.themeCode !== 'all') {
      if (r.manualThemeCode !== f.themeCode && r.historicalThemeCode !== f.themeCode)
        return false;
    }
    if (f.responseStatus === 'responded' && !r.developerResponse) return false;
    if (f.responseStatus === 'unanswered' && r.developerResponse) return false;
    if (f.dateFrom && (!r.date || r.date < f.dateFrom)) return false;
    if (f.dateTo && (!r.date || r.date > f.dateTo)) return false;
    if (q && !r.text.toLowerCase().includes(q)) return false;
    return true;
  });
}

export interface ReviewStats {
  total: number;
  avgRating: number | null;
  sentimentCounts: { positive: number; negative: number; neutral: number };
  ratingCounts: number[];
  responseRate: number | null;
  respondedCount: number;
  withDates: boolean;
}

export function computeStats(reviews: Review[]): ReviewStats {
  const total = reviews.length;
  const sentimentCounts: { positive: number; negative: number; neutral: number } = {
    positive: 0,
    negative: 0,
    neutral: 0,
  };
  const ratingCounts = [0, 0, 0, 0, 0];
  let ratingSum = 0;
  let ratingN = 0;
  let responded = 0;
  let withDates = 0;

  for (const r of reviews) {
    if (r.sentimentLabel) sentimentCounts[r.sentimentLabel]++;
    if (r.rating !== null) {
      ratingCounts[r.rating - 1]++;
      ratingSum += r.rating;
      ratingN++;
    }
    if (r.developerResponse) responded++;
    if (r.date) withDates++;
  }

  return {
    total,
    avgRating: ratingN ? ratingSum / ratingN : null,
    sentimentCounts,
    ratingCounts,
    responseRate: total ? (responded / total) * 100 : null,
    respondedCount: responded,
    withDates: withDates > 0,
  };
}

export function SentimentPie({ reviews }: { reviews: Review[] }) {
  const stats = computeStats(reviews);
  const data = [
    { name: SENTIMENT_LABELS.positive, value: stats.sentimentCounts.positive },
    { name: SENTIMENT_LABELS.negative, value: stats.sentimentCounts.negative },
    { name: SENTIMENT_LABELS.neutral, value: stats.sentimentCounts.neutral },
  ].filter((d) => d.value > 0);

  if (!stats.total)
    return <p className="py-10 text-center text-sm text-muted-foreground">No sentiment data for this selection.</p>;

  return (
    <ResponsiveContainer width="100%" height={260}>
      <PieChart>
        <Pie
          data={data}
          dataKey="value"
          nameKey="name"
          innerRadius={60}
          outerRadius={90}
          paddingAngle={2}
        >
          {data.map((_, i) => (
            <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
          ))}
        </Pie>
        <ReTooltip content={<ChartTooltip />} />
        <Legend
          formatter={(value) => (
            <span className="text-xs text-muted-foreground">{value}</span>
          )}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}

export function RatingBar({ reviews }: { reviews: Review[] }) {
  const stats = computeStats(reviews);
  const data = [1, 2, 3, 4, 5].map((r) => ({
    rating: `${r}★`,
    count: stats.ratingCounts[r - 1],
  }));
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="rating" tickLine={false} fontSize={12} />
        <YAxis allowDecimals={false} tickLine={false} fontSize={12} width={30} />
        <ReTooltip content={<ChartTooltip />} />
        <Bar dataKey="count" name="Reviews" fill={CHART_COLORS.primary} radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function TrendLine({ reviews }: { reviews: Review[] }) {
  const hasDates = reviews.some((r) => r.date);
  const data = useMemo(() => {
    if (!hasDates) return [];
    const byMonth = new Map<string, { pos: number; neg: number; neu: number }>();
    for (const r of reviews) {
      if (!r.date) continue;
      const key = r.date.slice(0, 7);
      const entry = byMonth.get(key) ?? { pos: 0, neg: 0, neu: 0 };
      if (r.sentimentLabel === 'positive') entry.pos++;
      else if (r.sentimentLabel === 'negative') entry.neg++;
      else if (r.sentimentLabel === 'neutral') entry.neu++;
      byMonth.set(key, entry);
    }
    return Array.from(byMonth.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, v]) => ({ month, ...v }));
  }, [reviews, hasDates]);

  if (!hasDates)
    return (
      <p className="py-10 text-center text-sm text-muted-foreground">
        Trend chart unavailable: none of the selected reviews have valid review dates.
      </p>
    );

  return (
    <ResponsiveContainer width="100%" height={260}>
      <LineChart data={data}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="month" tickLine={false} fontSize={12} />
        <YAxis allowDecimals={false} tickLine={false} fontSize={12} width={30} />
        <ReTooltip content={<ChartTooltip />} />
        <Legend
          formatter={(value) => (
            <span className="text-xs text-muted-foreground">{value}</span>
          )}
        />
        <Line type="monotone" dataKey="pos" name="Positive" stroke={CHART_COLORS.positive} strokeWidth={2} />
        <Line type="monotone" dataKey="neg" name="Negative" stroke={CHART_COLORS.negative} strokeWidth={2} />
        <Line type="monotone" dataKey="neu" name="Neutral" stroke={CHART_COLORS.neutral} strokeWidth={2} />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function PlatformComparisonChart({ reviews }: { reviews: Review[] }) {
  const data = PLATFORMS.map((p) => {
    const platformReviews = reviews.filter((r) => r.platform === p.code);
    const stats = computeStats(platformReviews);
    return {
      platform: p.label,
      reviews: stats.total,
      positive: stats.sentimentCounts.positive,
      negative: stats.sentimentCounts.negative,
      neutral: stats.sentimentCounts.neutral,
      avgRating: stats.avgRating,
      responseRate: stats.responseRate,
    };
  });

  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={data} barCategoryGap="25%">
        <CartesianGrid strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="platform" tickLine={false} fontSize={12} />
        <YAxis allowDecimals={false} tickLine={false} fontSize={12} width={30} />
        <ReTooltip
          content={
            <ChartTooltip
              valueFormatter={(v) =>
                typeof v === 'number' && v > 0 && v < 1 ? v.toFixed(2) : String(v)
              }
            />
          }
        />
        <Legend
          formatter={(value) => (
            <span className="text-xs text-muted-foreground">{value}</span>
          )}
        />
        <Bar dataKey="positive" name="Positive" stackId="s" fill={CHART_COLORS.positive} />
        <Bar dataKey="negative" name="Negative" stackId="s" fill={CHART_COLORS.negative} />
        <Bar dataKey="neutral" name="Neutral" stackId="s" fill={CHART_COLORS.neutral} radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function ResponseDonut({ reviews }: { reviews: Review[] }) {
  const stats = computeStats(reviews);
  if (!stats.total)
    return <p className="py-10 text-center text-sm text-muted-foreground">No data.</p>;
  const data = [
    { name: 'Developer responded', value: stats.respondedCount },
    { name: 'No response', value: stats.total - stats.respondedCount },
  ];
  return (
    <ResponsiveContainer width="100%" height={240}>
      <PieChart>
        <Pie
          data={data}
          dataKey="value"
          nameKey="name"
          innerRadius={55}
          outerRadius={85}
          paddingAngle={2}
        >
          <Cell fill={CHART_COLORS.primary} />
          <Cell fill={CHART_COLORS.slate} />
        </Pie>
        <ReTooltip content={<ChartTooltip />} />
        <Legend
          formatter={(value, entry) => {
            const v = (entry?.payload as { value: number } | undefined)?.value ?? 0;
            return (
              <span className="text-xs text-muted-foreground">
                {value}: {v} ({formatPercent(v, stats.total)})
              </span>
            );
          }}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}

export function SentimentByRatingChart({ reviews }: { reviews: Review[] }) {
  const data = useMemo(() => {
    return [1, 2, 3, 4, 5].map((rating) => {
      const atRating = reviews.filter((r) => r.rating === rating);
      return {
        rating: `${rating}★`,
        positive: atRating.filter((r) => r.sentimentLabel === 'positive').length,
        negative: atRating.filter((r) => r.sentimentLabel === 'negative').length,
        neutral: atRating.filter((r) => r.sentimentLabel === 'neutral').length,
      };
    });
  }, [reviews]);

  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="rating" tickLine={false} fontSize={12} />
        <YAxis allowDecimals={false} tickLine={false} fontSize={12} width={30} />
        <ReTooltip content={<ChartTooltip />} />
        <Legend
          formatter={(value) => (
            <span className="text-xs text-muted-foreground">{value}</span>
          )}
        />
        <Bar dataKey="positive" name="Positive" stackId="s" fill={CHART_COLORS.positive} />
        <Bar dataKey="negative" name="Negative" stackId="s" fill={CHART_COLORS.negative} />
        <Bar dataKey="neutral" name="Neutral" stackId="s" fill={CHART_COLORS.neutral} radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function ThemeDistributionChart({
  reviews,
  onSelect,
}: {
  reviews: Review[];
  onSelect?: (themeCode: string) => void;
}) {
  const data = useMemo(() => {
    return THEMES_ORDER.map((t) => ({
      code: t.code,
      theme: t.shortLabel,
      manual: reviews.filter((r) => r.manualThemeCode === t.code).length,
    }));
  }, [reviews]);

  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart
        data={data}
        onClick={(e) => {
          const idx = typeof e?.activeTooltipIndex === 'number' ? e.activeTooltipIndex : null;
          if (onSelect && idx !== null && data[idx]) onSelect(data[idx].code);
        }}
        style={onSelect ? { cursor: 'pointer' } : undefined}
      >
        <CartesianGrid strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="theme" tickLine={false} fontSize={11} interval={0} angle={-18} textAnchor="end" height={60} />
        <YAxis allowDecimals={false} tickLine={false} fontSize={12} width={30} />
        <ReTooltip content={<ChartTooltip />} />
        <Bar
          dataKey="manual"
          name="Manual assignments"
          fill={CHART_COLORS.primary}
          radius={[4, 4, 0, 0]}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}

export const THEMES_ORDER = [
  { code: 'customer_support', shortLabel: 'Support', label: 'Customer Support' },
  { code: 'refunds_cancellations', shortLabel: 'Refunds', label: 'Refunds and Cancellations' },
  { code: 'delivery_issues', shortLabel: 'Delivery', label: 'Delivery Issues' },
  { code: 'food_quality_accuracy', shortLabel: 'Food Quality', label: 'Food Quality and Order Accuracy' },
  { code: 'pricing_charges', shortLabel: 'Pricing', label: 'Pricing and Charges' },
  { code: 'app_technical', shortLabel: 'App/Tech', label: 'App and Technical Issues' },
];

export function EmptyChart({ message }: { message: string }) {
  return <p className="py-10 text-center text-sm text-muted-foreground">{message}</p>;
}
