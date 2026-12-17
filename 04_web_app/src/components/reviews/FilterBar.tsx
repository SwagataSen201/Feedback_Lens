import { Search, FilterX } from 'lucide-react';
import { Input } from '../ui/input';
import { Button } from '../ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import {
  DEFAULT_FILTERS,
  type ReviewFilters,
} from '../../components/charts/reviewCharts';
import { THEMES, PLATFORMS } from '../../constants';

export function FilterBar({
  filters,
  onChange,
  showSearch = true,
  showTheme = true,
  showResponse = true,
}: {
  filters: ReviewFilters;
  onChange: (next: ReviewFilters) => void;
  showSearch?: boolean;
  showTheme?: boolean;
  showResponse?: boolean;
}) {
  function set<K extends keyof ReviewFilters>(key: K, value: ReviewFilters[K]) {
    onChange({ ...filters, [key]: value });
  }

  const hasFilters =
    filters.platform !== 'all' ||
    filters.sentiment !== 'all' ||
    filters.rating !== 'all' ||
    filters.themeCode !== 'all' ||
    filters.responseStatus !== 'all' ||
    filters.search !== '' ||
    filters.dateFrom !== null ||
    filters.dateTo !== null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {showSearch && (
        <div className="relative min-w-52 flex-1 sm:max-w-xs">
          <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={filters.search}
            onChange={(e) => set('search', e.target.value)}
            placeholder="Search review text…"
            className="h-9 pl-8"
            aria-label="Search review text"
          />
        </div>
      )}
      <Select value={filters.platform} onValueChange={(v) => set('platform', v as ReviewFilters['platform'])}>
        <SelectTrigger className="h-9 w-36"><SelectValue placeholder="Platform" /></SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All platforms</SelectItem>
          {PLATFORMS.map((p) => (
            <SelectItem key={p.code} value={p.code}>{p.label}</SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select value={filters.sentiment} onValueChange={(v) => set('sentiment', v as ReviewFilters['sentiment'])}>
        <SelectTrigger className="h-9 w-36"><SelectValue placeholder="Sentiment" /></SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All sentiment</SelectItem>
          <SelectItem value="positive">Positive</SelectItem>
          <SelectItem value="negative">Negative</SelectItem>
          <SelectItem value="neutral">Neutral</SelectItem>
        </SelectContent>
      </Select>
      <Select value={String(filters.rating)} onValueChange={(v) => set('rating', v === 'all' ? 'all' : Number(v))}>
        <SelectTrigger className="h-9 w-36"><SelectValue placeholder="Rating" /></SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All ratings</SelectItem>
          {[1, 2, 3, 4, 5].map((r) => (
            <SelectItem key={r} value={String(r)}>{r} star{r > 1 ? 's' : ''}</SelectItem>
          ))}
        </SelectContent>
      </Select>
      {showTheme && (
        <Select value={filters.themeCode} onValueChange={(v) => set('themeCode', v)}>
          <SelectTrigger className="h-9 w-44"><SelectValue placeholder="Complaint theme" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All complaint themes</SelectItem>
            {THEMES.map((t) => (
              <SelectItem key={t.code} value={t.code}>{t.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
      {showResponse && (
        <Select
          value={filters.responseStatus}
          onValueChange={(v) => set('responseStatus', v as ReviewFilters['responseStatus'])}
        >
          <SelectTrigger className="h-9 w-40"><SelectValue placeholder="Response" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All responses</SelectItem>
            <SelectItem value="responded">Developer responded</SelectItem>
            <SelectItem value="unanswered">No response</SelectItem>
          </SelectContent>
        </Select>
      )}
      {hasFilters && (
        <Button variant="ghost" size="sm" onClick={() => onChange({ ...DEFAULT_FILTERS, search: '' })}>
          <FilterX className="mr-1.5 h-4 w-4" /> Clear
        </Button>
      )}
    </div>
  );
}
