import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Textarea } from '../components/ui/textarea';
import { PageHeader, Breadcrumbs, SectionCard, EmptyState, DenominatorNote } from '../components/shared/PageParts';
import { OpportunityForm, EvidenceBadges } from '../components/opportunities/OpportunityForm';
import { useData, useAuth } from '../store/appStore';
import { THEME_BY_CODE, STATUS_LABELS, PRIORITY_LABELS, canEditOpportunities } from '../constants';
import { formatDateTime } from '../utils/format';
import { ArrowLeft, Pencil, Archive } from 'lucide-react';
import { useToast } from '../hooks/use-toast';

export default function OpportunityDetail() {
  const { opportunityId } = useParams();
  const { state, addOpportunityNote, upsertOpportunity } = useData();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [editOpen, setEditOpen] = useState(false);
  const [note, setNote] = useState('');

  const opp = state.opportunities.find((o) => o.id === opportunityId);
  if (!opp) {
    return (
      <EmptyState
        title="Opportunity not found"
        description="This opportunity does not exist or was removed."
        action={<Button variant="outline" asChild><Link to="/opportunities">Back to opportunities</Link></Button>}
      />
    );
  }

  const canEdit = canEditOpportunities(user?.role);
  const notes = state.opportunityNotes
    .filter((n) => n.opportunityId === opp.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const evidence = state.reviews.filter((r) => opp.evidenceReviewIds.includes(r.id));

  function archive() {
    if (!opp) return;
    upsertOpportunity(
      { ...opp, status: 'archived' },
      { id: user?.id ?? '', name: user?.name ?? 'Unknown' },
      { statusChanged: true }
    );
    toast({ title: 'Opportunity archived' });
  }

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: 'Product Opportunities', to: '/opportunities' }, { label: opp.referenceCode }]} />
      <PageHeader
        title={`${opp.referenceCode} — ${opp.title}`}
        actions={
          <>
            <Button variant="outline" onClick={() => navigate('/opportunities')}>
              <ArrowLeft className="mr-2 h-4 w-4" /> Board
            </Button>
            {canEdit && (
              <>
                <Button onClick={() => setEditOpen(true)}><Pencil className="mr-2 h-4 w-4" /> Edit</Button>
                {opp.status !== 'archived' && (
                  <Button variant="outline" onClick={archive}><Archive className="mr-2 h-4 w-4" /> Archive</Button>
                )}
              </>
            )}
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <SectionCard title="Problem">
            <p className="text-sm leading-relaxed">{opp.problemDescription}</p>
            {opp.proposedImprovement && (
              <>
                <p className="mt-4 text-sm font-medium">Proposed improvement</p>
                <p className="mt-1 text-sm text-muted-foreground">{opp.proposedImprovement}</p>
              </>
            )}
            {opp.businessImpact && (
              <>
                <p className="mt-4 text-sm font-medium">Business impact</p>
                <p className="mt-1 text-sm text-muted-foreground">{opp.businessImpact}</p>
              </>
            )}
          </SectionCard>

          <SectionCard title="Supporting evidence" description="Evidence-backed recommendations must reference real imported reviews or documented analytical results.">
            <div className="flex flex-wrap items-center gap-2">
              <EvidenceBadges opp={opp} />
              <Badge variant="outline">{THEME_BY_CODE[opp.themeCode]?.label}</Badge>
              <Badge variant="outline" className="capitalize">{opp.platformScope === 'both' ? 'Both platforms' : opp.platformScope}</Badge>
            </div>
            {opp.evidenceNote && <p className="mt-2 text-sm text-muted-foreground">{opp.evidenceNote}</p>}
            {evidence.length > 0 && (
              <ul className="mt-3 space-y-2">
                {evidence.map((r) => (
                  <li key={r.id} className="rounded-md border p-3 text-sm">
                    {r.text}
                    <Link to={`/analysis/review/${r.id}`} className="ml-2 text-xs text-teal-600 hover:underline">
                      View review
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <DenominatorNote>
              Sentiment context: {opp.sentimentContext || 'not specified'}.
            </DenominatorNote>
          </SectionCard>

          <SectionCard title="Internal notes">
            <div className="flex gap-2">
              <Textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add an internal note…" disabled={!canEdit} />
              <Button
                disabled={!canEdit || !note.trim()}
                onClick={() => {
                  if (!opp) return;
                  addOpportunityNote(opp.id, note.trim(), user?.name ?? 'Unknown');
                  setNote('');
                  toast({ title: 'Note added' });
                }}
              >
                Add
              </Button>
            </div>
            {notes.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">No internal notes yet.</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {notes.map((n) => (
                  <li key={n.id} className="rounded-md border bg-muted/40 p-3 text-sm">
                    <p>{n.note}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{n.authorName} · {formatDateTime(n.createdAt)}</p>
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>
        </div>

        <SectionCard title="Details">
          <dl className="space-y-3 text-sm">
            {[
              ['Status', STATUS_LABELS[opp.status]],
              ['Priority', PRIORITY_LABELS[opp.priority]],
              ['Owner', opp.ownerName ?? 'Unassigned'],
              ['Created by', opp.createdByName],
              ['Created', formatDateTime(opp.createdAt)],
              ['Updated', formatDateTime(opp.updatedAt)],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-3">
                <dt className="text-muted-foreground">{k}</dt>
                <dd className="text-right font-medium">{v}</dd>
              </div>
            ))}
          </dl>
        </SectionCard>
      </div>

      <OpportunityForm key={`edit-${opp.id}`} open={editOpen} onClose={() => setEditOpen(false)} existing={opp} />
    </div>
  );
}
