import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Badge } from '../components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { PageHeader, EmptyState, SectionCard } from '../components/shared/PageParts';
import { PlatformBadge, RatingStars, SentimentBadge, ThemeBadge } from '../components/shared/badges';
import { ThemeClassifyDialog } from '../components/painPoints/ThemeClassifyDialog';
import { useData, useAuth } from '../store/appStore';
import { canClassify } from '../constants';
import { PlatformCode, Review } from '../types';
import { formatNumber, formatDate, truncate } from '../utils/format';
import { Search } from 'lucide-react';

const PAGE_SIZE = 8;

export default function ClassifyQueue() {
  const { state } = useData();
  const { user } = useAuth();
  const [search, setSearch] = useState('');
  const [platform, setPlatform] = useState<PlatformCode | 'all'>('all');
  const [rating, setRating] = useState<number | 'all'>('all');
  const [sentiment, setSentiment] = useState<string>('all');
  const [assignment, setAssignment] = useState<'unclassified' | 'classified'>('unclassified');
  const [page, setPage] = useState(0);
  const [activeReview, setActiveReview] = useState<Review | null>(null);

  const queue = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.reviews
      .filter((r) => {
        const hasAny = Boolean(r.manualThemeCode || r.historicalThemeCode);
        if (assignment === 'unclassified' && hasAny) return false;
        if (assignment === 'classified' && !hasAny) return false;
        if (platform !== 'all' && r.platform !== platform) return false;
        if (rating !== 'all' && r.rating !== rating) return false;
        if (sentiment !== 'all' && r.sentimentLabel !== sentiment) return false;
        if (q && !r.text.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => (a.manualThemeCode ? 1 : 0) - (b.manualThemeCode ? 1 : 0));
  }, [state.reviews, search, platform, rating, sentiment, assignment]);

  const pageCount = Math.max(1, Math.ceil(queue.length / PAGE_SIZE));
  const current = Math.min(page, pageCount - 1);
  const pageReviews = queue.slice(current * PAGE_SIZE, current * PAGE_SIZE + PAGE_SIZE);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Classification Queue"
        description="Work through reviews that still need a complaint theme. Each review can hold exactly one active manual assignment; historical analysis is never modified."
        actions={
          <Button variant="outline" asChild>
            <Link to="/pain-points">Back to overview</Link>
          </Button>
        }
      />

      {!canClassify(user?.role) && (
        <p className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          Your viewer role can browse the queue but not assign themes.
        </p>
      )}

      <SectionCard title="Filters">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-48 flex-1 sm:max-w-xs">
            <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(0); }}
              placeholder="Search review text…"
              className="h-9 pl-8"
            />
          </div>
          <Select value={assignment} onValueChange={(v) => { setAssignment(v as 'unclassified' | 'classified'); setPage(0); }}>
            <SelectTrigger className="h-9 w-44"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="unclassified">Unclassified only</SelectItem>
              <SelectItem value="classified">Classified only</SelectItem>
            </SelectContent>
          </Select>
          <Select value={platform} onValueChange={(v) => { setPlatform(v as PlatformCode | 'all'); setPage(0); }}>
            <SelectTrigger className="h-9 w-36"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All platforms</SelectItem>
              <SelectItem value="swiggy">Swiggy</SelectItem>
              <SelectItem value="zomato">Zomato</SelectItem>
            </SelectContent>
          </Select>
          <Select value={String(rating)} onValueChange={(v) => { setRating(v === 'all' ? 'all' : Number(v)); setPage(0); }}>
            <SelectTrigger className="h-9 w-32"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All ratings</SelectItem>
              {[1, 2, 3, 4, 5].map((r) => (
                <SelectItem key={r} value={String(r)}>{r} star{r > 1 ? 's' : ''}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={sentiment} onValueChange={(v) => { setSentiment(v); setPage(0); }}>
            <SelectTrigger className="h-9 w-36"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All sentiment</SelectItem>
              <SelectItem value="positive">Positive</SelectItem>
              <SelectItem value="negative">Negative</SelectItem>
              <SelectItem value="neutral">Neutral</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </SectionCard>

      {queue.length === 0 ? (
        <EmptyState
          title={assignment === 'unclassified' ? 'Queue is clear' : 'No classified reviews match'}
          description={
            assignment === 'unclassified'
              ? 'Every loaded review has a complaint theme. Load more data or switch the filter to "Classified only" to review existing assignments.'
              : 'No classified reviews match the current filters. Adjust the filters to see more.'
          }
        />
      ) : (
        <>
          <div className="space-y-3">
            {pageReviews.map((r) => (
              <div key={r.id} className="rounded-lg border bg-card p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <PlatformBadge platform={r.platform} />
                  <RatingStars rating={r.rating} />
                  <SentimentBadge label={r.sentimentLabel} />
                  {r.date && <span className="text-xs text-muted-foreground">{formatDate(r.date)}</span>}
                  <span className="ml-auto">
                    <Badge variant={r.manualThemeCode ? 'secondary' : 'outline'}>
                      {r.manualThemeCode ? 'Manually classified' : r.historicalThemeCode ? 'Historical only' : 'Unclassified'}
                    </Badge>
                  </span>
                </div>
                <p className="mt-2 text-sm">{truncate(r.text, 200)}</p>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span>Current:</span>
                    <ThemeBadge themeCode={r.manualThemeCode ?? r.historicalThemeCode} />
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" asChild>
                      <Link to={`/analysis/review/${r.id}`}>Open detail</Link>
                    </Button>
                    <Button size="sm" onClick={() => setActiveReview(r)}>
                      Classify
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between text-sm">
            <p className="text-xs text-muted-foreground">
              {formatNumber(queue.length)} reviews in queue · page {current + 1} of {pageCount}
            </p>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled={current === 0} onClick={() => setPage(current - 1)}>
                Previous
              </Button>
              <Button variant="outline" size="sm" disabled={current >= pageCount - 1} onClick={() => setPage(current + 1)}>
                Next
              </Button>
            </div>
          </div>
        </>
      )}

      {activeReview && (
        <ThemeClassifyDialog
          key={activeReview.id}
          review={activeReview}
          open={Boolean(activeReview)}
          onClose={() => setActiveReview(null)}
        />
      )}
    </div>
  );
}
