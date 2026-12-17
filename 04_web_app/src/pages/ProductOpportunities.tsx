import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { PageHeader, EmptyState, StatCard, SectionCard } from '../components/shared/PageParts';
import { OpportunityForm, EvidenceBadges } from '../components/opportunities/OpportunityForm';
import { useData, useAuth } from '../store/appStore';
import { THEMES, THEME_BY_CODE, PRIORITY_LABELS, STATUS_LABELS, canEditOpportunities } from '../constants';
import type { Opportunity, OpportunityStatus, Priority } from '../types';
import { formatDate } from '../utils/format';
import { Plus, Lightbulb } from 'lucide-react';

const BOARD_COLUMNS: OpportunityStatus[] = ['identified', 'under_review', 'in_progress', 'completed'];

export default function ProductOpportunities() {
  const { state, upsertOpportunity } = useData();
  const { user } = useAuth();
  const [params] = useSearchParams();
  const [view, setView] = useState<'board' | 'table'>('board');
  const [formOpen, setFormOpen] = useState(params.get('create') === '1');
  const [presetTheme, setPresetTheme] = useState<string | null>(params.get('theme'));
  const [editing, setEditing] = useState<Opportunity | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | OpportunityStatus>('all');

  const canEdit = canEditOpportunities(user?.role);
  const opportunities = useMemo(
    () =>
      state.opportunities
        .filter((o) => statusFilter === 'all' || o.status === statusFilter)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    [state.opportunities, statusFilter]
  );

  const count = (s: OpportunityStatus) => state.opportunities.filter((o) => o.status === s).length;

  function moveCard(opp: Opportunity, status: OpportunityStatus) {
    if (!canEdit || opp.status === status) return;
    upsertOpportunity(
      { ...opp, status },
      { id: user?.id ?? '', name: user?.name ?? 'Unknown' },
      { statusChanged: true }
    );
  }

  if (state.opportunities.length === 0) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Product Opportunities"
          actions={canEdit ? (
            <Button onClick={() => { setEditing(null); setPresetTheme(null); setFormOpen(true); }}>
              <Plus className="mr-2 h-4 w-4" /> New opportunity
            </Button>
          ) : null}
        />
        <EmptyState
          title="No opportunities yet"
          description="Create your first opportunity from a complaint category's supporting evidence, or start from an illustrative product hypothesis."
          action={canEdit ? (
            <Button onClick={() => { setEditing(null); setPresetTheme(null); setFormOpen(true); }}>
              <Lightbulb className="mr-2 h-4 w-4" /> Create opportunity
            </Button>
          ) : undefined}
        />
        {formOpen && (
          <OpportunityForm open={formOpen} onClose={() => setFormOpen(false)} presetTheme={presetTheme} />
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Product Opportunities"
        description="From complaint findings to prioritized, owned product improvements. Evidence-backed records link to real imported reviews; hypotheses are clearly labelled."
        actions={
          <>
            <Select value={view} onValueChange={(v) => setView(v as 'board' | 'table')}>
              <SelectTrigger className="w-28"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="board">Board view</SelectItem>
                <SelectItem value="table">Table view</SelectItem>
              </SelectContent>
            </Select>
            {canEdit && (
              <Button onClick={() => { setEditing(null); setPresetTheme(null); setFormOpen(true); }}>
                <Plus className="mr-2 h-4 w-4" /> New opportunity
              </Button>
            )}
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-5">
        <StatCard label="Total opportunities" value={state.opportunities.length} />
        <StatCard label="Open (identified)" value={count('identified')} />
        <StatCard label="In progress" value={count('in_progress')} accent="info" />
        <StatCard label="Completed" value={count('completed')} accent="positive" />
        <StatCard label="High priority" value={state.opportunities.filter((o) => o.priority === 'high').length} accent="negative" />
      </div>

      {canEdit && (
        <p className="text-xs text-muted-foreground">
          Tip: change a card's status from its menu in board view, or open a record for full
          editing. Status changes notify the team.
        </p>
      )}

      {view === 'board' ? (
        <div className="grid gap-4 overflow-x-auto md:grid-cols-2 xl:grid-cols-4">
          {BOARD_COLUMNS.map((col) => {
            const cards = opportunities.filter((o) => o.status === col);
            return (
              <div key={col} className="min-w-56 rounded-lg bg-muted/50 p-3">
                <p className="mb-3 text-sm font-semibold">
                  {STATUS_LABELS[col]}{' '}
                  <span className="ml-1 rounded-full bg-background px-2 text-xs text-muted-foreground">{cards.length}</span>
                </p>
                <div className="space-y-3">
                  {cards.map((o) => (
                    <div key={o.id} className="rounded-lg border bg-card p-3">
                      <div className="flex items-start justify-between gap-2">
                        <Link to={`/opportunities/${o.id}`} className="text-sm font-medium leading-snug hover:text-teal-700">
                          {o.title}
                        </Link>
                        <Badge variant="outline" className={o.priority === 'high' ? 'border-red-200 bg-red-50 text-red-700' : o.priority === 'medium' ? 'border-amber-200 bg-amber-50 text-amber-700' : 'border-slate-200 bg-slate-50 text-slate-600'}>
                          {PRIORITY_LABELS[o.priority]}
                        </Badge>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {o.referenceCode} · {THEME_BY_CODE[o.themeCode]?.shortLabel} · {o.platformScope === 'both' ? 'Both' : o.platformScope === 'swiggy' ? 'Swiggy' : 'Zomato'}
                      </p>
                      <div className="mt-2"><EvidenceBadges opp={o} /></div>
                      {canEdit && (
                        <Select
                          value={o.status}
                          onValueChange={(v) => moveCard(o, v as OpportunityStatus)}
                        >
                          <SelectTrigger className="mt-2 h-7 text-xs"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {BOARD_COLUMNS.map((s) => (
                              <SelectItem key={s} value={s}>{STATUS_LABELS[s]}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    </div>
                  ))}
                  {cards.length === 0 && (
                    <p className="rounded-md border border-dashed p-3 text-center text-xs text-muted-foreground">
                      Nothing here yet.
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <SectionCard title="All opportunities">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-xs text-muted-foreground">
                  <th className="py-2 pr-3 font-medium">Ref</th>
                  <th className="py-2 pr-3 font-medium">Title</th>
                  <th className="py-2 pr-3 font-medium">Category</th>
                  <th className="py-2 pr-3 font-medium">Priority</th>
                  <th className="py-2 pr-3 font-medium">Status</th>
                  <th className="py-2 pr-3 font-medium">Owner</th>
                  <th className="py-2 pr-3 font-medium">Updated</th>
                </tr>
              </thead>
              <tbody>
                {opportunities.map((o) => (
                  <tr key={o.id} className="border-b last:border-b-0 hover:bg-teal-50/40">
                    <td className="py-2 pr-3 font-mono text-xs">{o.referenceCode}</td>
                    <td className="py-2 pr-3">
                      <Link to={`/opportunities/${o.id}`} className="font-medium hover:text-teal-700">{o.title}</Link>
                    </td>
                    <td className="py-2 pr-3 text-xs">{THEME_BY_CODE[o.themeCode]?.shortLabel}</td>
                    <td className="py-2 pr-3 text-xs capitalize">{o.priority}</td>
                    <td className="py-2 pr-3 text-xs">{STATUS_LABELS[o.status]}</td>
                    <td className="py-2 pr-3 text-xs">{o.ownerName ?? '—'}</td>
                    <td className="py-2 pr-3 text-xs text-muted-foreground">{formatDate(o.updatedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SectionCard>
      )}

      <OpportunityForm
        key={editing?.id ?? 'new'}
        open={formOpen}
        onClose={() => setFormOpen(false)}
        existing={editing}
        presetTheme={presetTheme}
      />
    </div>
  );
}
