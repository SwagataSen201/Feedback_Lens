import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { formatDateTime, truncate } from '../../utils/format';
import { DEMO_BANNER_TEXT } from '../../constants';
import { AlertTriangle, Bell, Check, Search } from 'lucide-react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '../ui/popover';
import { useData, useAuth } from '../../store/appStore';
import type { Review } from '../../types';

function GlobalSearch() {
  const { state } = useData();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return null;
    const reviewMatches = state.reviews
      .filter((r) => r.text.toLowerCase().includes(q))
      .slice(0, 5)
      .map((r: Review) => ({
        kind: 'Review',
        label: truncate(r.text, 70),
        to: `/analysis/review/${r.id}`,
      }));
    const oppMatches = state.opportunities
      .filter(
        (o) =>
          o.title.toLowerCase().includes(q) ||
          o.problemDescription.toLowerCase().includes(q)
      )
      .slice(0, 4)
      .map((o) => ({
        kind: 'Opportunity',
        label: `${o.referenceCode} — ${o.title}`,
        to: '/opportunities',
      }));
    const batchMatches = state.batches
      .filter((b) => b.sourceFilename.toLowerCase().includes(q))
      .slice(0, 3)
      .map((b) => ({
        kind: 'Import batch',
        label: b.sourceFilename,
        to: `/uploads/batch/${b.id}`,
      }));
    return [...reviewMatches, ...oppMatches, ...batchMatches];
  }, [query, state]);

  return (
    <div ref={containerRef} className="relative w-full max-w-sm">
      <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        placeholder="Search reviews, opportunities, imports…"
        className="h-9 pl-8"
        aria-label="Global search"
      />
      {open && results !== null && (
        <div className="absolute z-50 mt-2 w-full overflow-hidden rounded-md border bg-popover shadow-md">
          {results.length === 0 ? (
            <p className="px-3 py-3 text-sm text-muted-foreground">
              No matches found for “{query}”.
            </p>
          ) : (
            <ul className="max-h-80 overflow-auto py-1">
              {results.map((r, i) => (
                <li key={`${r.kind}-${i}`}>
                  <button
                    className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm hover:bg-accent"
                    onClick={() => {
                      setOpen(false);
                      setQuery('');
                      navigate(r.to);
                    }}
                  >
                    <span className="truncate">{r.label}</span>
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {r.kind}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

function NotificationsMenu() {
  const { state, markNotificationRead, markAllNotificationsRead } = useData();
  const unread = state.notifications.filter((n) => !n.isRead).length;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" aria-label="Notifications">
          <Bell className="h-4.5 w-4.5" />
          {unread > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-semibold text-white">
              {unread}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-96 p-0">
        <div className="flex items-center justify-between border-b px-3 py-2">
          <p className="text-sm font-semibold">Notifications</p>
          {unread > 0 && (
            <Button variant="ghost" size="sm" onClick={markAllNotificationsRead}>
              <Check className="mr-1 h-3.5 w-3.5" /> Mark all read
            </Button>
          )}
        </div>
        {state.notifications.length === 0 ? (
          <p className="px-3 py-6 text-center text-sm text-muted-foreground">
            No notifications yet. Import and activity alerts will appear here.
          </p>
        ) : (
          <ul className="max-h-96 overflow-auto">
            {state.notifications.map((n) => (
              <li key={n.id} className={`border-b px-3 py-2.5 last:border-b-0 ${n.isRead ? 'opacity-60' : ''}`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{n.title}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">{n.body}</p>
                    <p className="mt-1 text-[11px] text-muted-foreground/70">
                      {formatDateTime(n.createdAt)}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    {n.linkPath && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => markNotificationRead(n.id)}
                        asChild
                      >
                        <Link to={n.linkPath as string}>Open</Link>
                      </Button>
                    )}
                    {!n.isRead && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        aria-label="Mark as read"
                        onClick={() => markNotificationRead(n.id)}
                      >
                        <Check className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </PopoverContent>
    </Popover>
  );
}

export function DemoBanner() {
  return (
    <div className="flex items-center justify-center gap-2 bg-amber-100 px-4 py-1.5 text-center text-xs font-medium text-amber-900">
      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
      {DEMO_BANNER_TEXT}
    </div>
  );
}

export { GlobalSearch, NotificationsMenu };
