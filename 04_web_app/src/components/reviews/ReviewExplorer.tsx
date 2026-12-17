import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Badge } from '../ui/badge';
import { Download, Search, ArrowUpDown } from 'lucide-react';
import { Pagination, PaginationContent, PaginationItem } from '../ui/pagination';
import {
  applyFilters,
  DEFAULT_FILTERS,
  type ReviewFilters,
} from '../charts/reviewCharts';
import { PlatformBadge, RatingStars, SentimentBadge, ThemeBadge, RespondedBadge } from '../shared/badges';
import { EmptyState, PageHeader } from '../shared/PageParts';
import { useData } from '../../store/appStore';
import type { Review } from '../../types';
import { formatDate, formatNumber, truncate } from '../../utils/format';
import { downloadTextFile, toCsv } from '../../lib/csv';
import { useToast } from '../../hooks/use-toast';
import { FilterBar } from './FilterBar';

type SortKey = 'date' | 'rating' | 'platform' | 'sentiment';
const PAGE_SIZE = 10;

export default function ReviewExplorer({
  filters,
  onFiltersChange,
  compactPageSize,
}: {
  filters: ReviewFilters;
  onFiltersChange: (f: ReviewFilters) => void;
  compactPageSize?: number;
}) {
  const { state } = useData();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [params, setParams] = useSearchParams();
  const pageSize = compactPageSize ?? PAGE_SIZE;

  const [sortKey, setSortKey] = useState<SortKey>(
    (params.get('sort') as SortKey) || 'date'
  );
  const [sortAsc, setSortAsc] = useState(params.get('dir') !== 'desc');
  const [page, setPage] = useState(() => Number(params.get('page') || 0));

  useEffect(() => {
    setParams(
      (p) => {
        const next = new URLSearchParams(p);
        next.set('page', String(page));
        next.set('sort', sortKey);
        next.set('dir', sortAsc ? 'asc' : 'desc');
        return next;
      },
      { replace: true }
    );
  }, [page, sortKey, sortAsc, setParams]);

  const filtered = useMemo(
    () => applyFilters(state.reviews, filters),
    [state.reviews, filters]
  );

  const sorted = useMemo(() => {
    const arr = [...filtered];
    arr.sort((a, b) => {
      let cmp = 0;
      switch (sortKey) {
        case 'date':
          cmp = (a.date ?? '').localeCompare(b.date ?? '');
          break;
        case 'rating':
          cmp = (a.rating ?? 0) - (b.rating ?? 0);
          break;
        case 'platform':
          cmp = a.platform.localeCompare(b.platform);
          break;
        case 'sentiment':
          cmp = (a.sentimentLabel ?? '').localeCompare(b.sentimentLabel ?? '');
          break;
      }
      return sortAsc ? cmp : -cmp;
    });
    return arr;
  }, [filtered, sortKey, sortAsc]);

  const pageCount = Math.max(1, Math.ceil(sorted.length / pageSize));
  const current = Math.min(page, pageCount - 1);
  const pageReviews = sorted.slice(current * pageSize, current * pageSize + pageSize);

  function toggleSort(key: SortKey) {
    if (sortKey === key) setSortAsc(!sortAsc);
    else {
      setSortKey(key);
      setSortAsc(true);
    }
  }

  function exportCsv() {
    const rows = sorted.map((r) => ({
      review_id: r.sourceReviewId ?? '',
      platform: r.platform,
      rating: r.rating ?? '',
      review_date: r.date ?? '',
      sentiment_label: r.sentimentLabel ?? '',
      sentiment_score: r.sentimentScore ?? '',
      complaint_theme: r.manualThemeCode ?? r.historicalThemeCode ?? '',
      developer_response: r.developerResponse ?? '',
      review_text: r.text,
    }));
    downloadTextFile('feedbacklens_filtered_reviews.csv', toCsv(rows, [
      'review_id',
      'platform',
      'rating',
      'review_date',
      'sentiment_label',
      'sentiment_score',
      'complaint_theme',
      'developer_response',
      'review_text',
    ]));
    toast({
      title: 'Export ready',
      description: `${rows.length} filtered reviews exported to CSV.`,
    });
  }

  if (state.reviews.length === 0) {
    return (
      <EmptyState
        title="No reviews imported yet"
        description="Once a review dataset is imported (or demo data is loaded from Settings), you can search, filter and inspect every review here."
      />
    );
  }

  return (
    <div className="space-y-4">
      <FilterBar filters={filters} onChange={onFiltersChange} />

      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
        <p>
          {formatNumber(sorted.length)} of {formatNumber(state.reviews.length)} reviews match
        </p>
        <Button variant="outline" size="sm" onClick={exportCsv} disabled={sorted.length === 0}>
          <Download className="mr-2 h-3.5 w-3.5" /> Export CSV
        </Button>
      </div>

      {sorted.length === 0 ? (
        <EmptyState
          title="No matching reviews"
          description="No reviews match the current filters. Try widening your search or clearing filters."
          action={
            <Button
              variant="outline"
              onClick={() => onFiltersChange({ ...DEFAULT_FILTERS })}
            >
              Clear all filters
            </Button>
          }
        />
      ) : (
        <>
          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full text-sm">
              <thead className="bg-muted/60">
                <tr className="text-left text-xs text-muted-foreground">
                  <th className="px-3 py-2 font-medium">Review</th>
                  <th className="px-3 py-2 font-medium">
                    <button className="flex items-center gap-1" onClick={() => toggleSort('platform')}>
                      Platform <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-3 py-2 font-medium">
                    <button className="flex items-center gap-1" onClick={() => toggleSort('rating')}>
                      Rating <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-3 py-2 font-medium">
                    <button className="flex items-center gap-1" onClick={() => toggleSort('sentiment')}>
                      Sentiment <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-3 py-2 font-medium">
                    <button className="flex items-center gap-1" onClick={() => toggleSort('date')}>
                      Date <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-3 py-2 font-medium">Response</th>
                  <th className="px-3 py-2 font-medium">Complaint category</th>
                </tr>
              </thead>
              <tbody>
                {pageReviews.map((r: Review) => (
                  <tr
                    key={r.id}
                    className="cursor-pointer border-t transition-colors hover:bg-teal-50/50"
                    onClick={() => navigate(`/analysis/review/${r.id}`)}
                  >
                    <td className="max-w-md px-3 py-2.5">
                      {truncate(r.text, 110)}
                    </td>
                    <td className="px-3 py-2.5"><PlatformBadge platform={r.platform} /></td>
                    <td className="px-3 py-2.5"><RatingStars rating={r.rating} showValue={false} /></td>
                    <td className="px-3 py-2.5"><SentimentBadge label={r.sentimentLabel} /></td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-xs text-muted-foreground">
                      {r.date ? formatDate(r.date) : '—'}
                    </td>
                    <td className="px-3 py-2.5"><RespondedBadge responded={Boolean(r.developerResponse)} /></td>
                    <td className="px-3 py-2.5">
                      <ThemeBadge themeCode={r.manualThemeCode ?? r.historicalThemeCode} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Pagination>
            <PaginationContent className="justify-between">
              <PaginationItem>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={current === 0}
                  onClick={() => setPage(current - 1)}
                >
                  Previous
                </Button>
              </PaginationItem>
              <span className="text-sm text-muted-foreground">
                Page {current + 1} of {pageCount}
              </span>
              <PaginationItem>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={current >= pageCount - 1}
                  onClick={() => setPage(current + 1)}
                >
                  Next
                </Button>
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </>
      )}
    </div>
  );
}
