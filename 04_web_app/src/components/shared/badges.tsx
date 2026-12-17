import type { ReactNode } from 'react';
import { Badge } from '../ui/badge';
import { Star, StarHalf } from 'lucide-react';
import type { SentimentLabel } from '../../types';
import { THEME_BY_CODE, SENTIMENT_LABELS } from '../../constants';

export function SentimentBadge({ label }: { label: SentimentLabel | null }) {
  if (!label) return <span className="text-sm text-muted-foreground">—</span>;
  const map: Record<SentimentLabel, string> = {
    positive: 'bg-green-50 text-green-700 border-green-200',
    negative: 'bg-red-50 text-red-700 border-red-200',
    neutral: 'bg-amber-50 text-amber-700 border-amber-200',
  };
  return (
    <Badge variant="outline" className={`${map[label]} border`}>
      {SENTIMENT_LABELS[label]}
    </Badge>
  );
}

export function RatingStars({
  rating,
  showValue = true,
}: {
  rating: number | null;
  showValue?: boolean;
}) {
  if (rating === null)
    return <span className="text-sm text-muted-foreground">No rating</span>;
  return (
    <span className="inline-flex items-center gap-1" title={`${rating} out of 5`}>
      <span className="flex">
        {[1, 2, 3, 4, 5].map((i) => (
          <Star
            key={i}
            className={`h-3.5 w-3.5 ${
              i <= rating
                ? 'fill-amber-400 text-amber-400'
                : 'fill-slate-200 text-slate-200'
            }`}
          />
        ))}
      </span>
      {showValue && <span className="text-sm text-muted-foreground">{rating}/5</span>}
    </span>
  );
}

export function PlatformBadge({ platform }: { platform: string }) {
  const isSwiggy = platform === 'swiggy';
  return (
    <Badge
      variant="outline"
      className={
        isSwiggy
          ? 'border-orange-200 bg-orange-50 text-orange-700'
          : 'border-red-200 bg-red-50 text-red-700'
      }
    >
      {isSwiggy ? 'Swiggy' : 'Zomato'}
    </Badge>
  );
}

export function ThemeBadge({ themeCode }: { themeCode: string | null }) {
  if (!themeCode) return <span className="text-sm text-muted-foreground">Unclassified</span>;
  const theme = THEME_BY_CODE[themeCode];
  if (!theme) return <span className="text-sm text-muted-foreground">{themeCode}</span>;
  return (
    <Badge variant="secondary" className="max-w-56 truncate">
      {theme.label}
    </Badge>
  );
}

export function RespondedBadge({ responded }: { responded: boolean }) {
  return responded ? (
    <Badge variant="outline" className="border-teal-200 bg-teal-50 text-teal-700">
      Responded
    </Badge>
  ) : (
    <Badge variant="outline" className="border-slate-200 bg-slate-50 text-slate-500">
      Unanswered
    </Badge>
  );
}

export function StarHalfIcon() {
  return <StarHalf className="h-4 w-4" />;
}
