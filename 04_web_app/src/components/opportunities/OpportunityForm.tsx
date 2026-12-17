import { useState } from 'react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Textarea } from '../ui/textarea';
import { Label } from '../ui/label';
import { Badge } from '../ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
import { useToast } from '../../hooks/use-toast';
import { useData, useAuth } from '../../store/appStore';
import { THEMES, PRIORITY_LABELS, STATUS_LABELS } from '../../constants';
import type { Opportunity, PlatformCode } from '../../types';
import { AlertTriangle, CheckCircle2, FlaskConical } from 'lucide-react';

const EMPTY: Omit<Opportunity, 'id' | 'referenceCode' | 'createdAt' | 'updatedAt' | 'createdByName'> = {
  title: '',
  themeCode: 'customer_support',
  platformScope: 'both',
  problemDescription: '',
  proposedImprovement: '',
  evidenceKind: 'illustrative_hypothesis',
  evidenceReviewIds: [],
  evidenceNote: '',
  supportingReviewCount: 0,
  sentimentContext: '',
  businessImpact: '',
  priority: 'medium',
  status: 'identified',
  ownerName: null,
};

export function OpportunityForm({
  open,
  onClose,
  existing,
  presetTheme,
}: {
  open: boolean;
  onClose: () => void;
  existing?: Opportunity | null;
  presetTheme?: string | null;
}) {
  const { upsertOpportunity, state, addOpportunityNote } = useData();
  const { user } = useAuth();
  const { toast } = useToast();
  const [form, setForm] = useState(() =>
    existing ? { ...existing } : { ...EMPTY, themeCode: presetTheme ?? EMPTY.themeCode }
  );
  const [errors, setErrors] = useState<Record<string, string>>({});

  function set<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: '' }));
  }

  function submit() {
    const errs: Record<string, string> = {};
    if (!form.title.trim()) errs.title = 'Title is required.';
    if (!form.problemDescription.trim()) errs.problemDescription = 'Problem description is required.';
    if (form.evidenceKind === 'imported_reviews' && form.evidenceReviewIds.length === 0 && !form.evidenceNote?.trim()) {
      errs.evidenceNote = 'Attach at least one imported review or describe the analytical evidence.';
    }
    setErrors(errs);
    if (Object.keys(errs).some((k) => errs[k])) return;

    const now = new Date().toISOString();
    const saved: Opportunity = {
      ...(existing ?? {
        ...form,
        id: `opp-${Date.now()}`,
        referenceCode: `OPP-${String(state.opportunities.length + 1).padStart(3, '0')}`,
        createdByName: user?.name ?? 'Unknown',
        createdAt: now,
      }),
      ...form,
      updatedAt: now,
    };

    const statusChanged = Boolean(existing) && existing?.status !== form.status;
    upsertOpportunity(saved, { id: user?.id ?? '', name: user?.name ?? 'Unknown' }, { statusChanged });
    toast({
      title: existing ? 'Opportunity updated' : 'Opportunity created',
      description: `${saved.referenceCode} — ${saved.title}`,
    });
    onClose();
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{existing ? 'Edit' : 'New'} opportunity</DialogTitle>
          <DialogDescription>
            Every opportunity is either backed by imported evidence or explicitly marked as an
            illustrative hypothesis. Hypotheses are labelled everywhere they appear.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1 sm:col-span-2">
            <Label htmlFor="opp-title">Title *</Label>
            <Input id="opp-title" value={form.title} onChange={(e) => set('title', e.target.value)} placeholder="Short, action-oriented title" />
            {errors.title && <p className="text-xs text-red-600">{errors.title}</p>}
          </div>

          <div className="space-y-1">
            <Label>Category (complaint theme)</Label>
            <Select value={form.themeCode} onValueChange={(v) => set('themeCode', v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {THEMES.map((t) => (
                  <SelectItem key={t.code} value={t.code}>{t.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1">
            <Label>Platform scope</Label>
            <Select value={form.platformScope} onValueChange={(v) => set('platformScope', v as PlatformCode | 'both')}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="both">Both platforms</SelectItem>
                <SelectItem value="swiggy">Swiggy only</SelectItem>
                <SelectItem value="zomato">Zomato only</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1 sm:col-span-2">
            <Label htmlFor="opp-problem">Problem description *</Label>
            <Textarea id="opp-problem" rows={3} value={form.problemDescription} onChange={(e) => set('problemDescription', e.target.value)} placeholder="What are customers struggling with, based on the feedback?" />
            {errors.problemDescription && <p className="text-xs text-red-600">{errors.problemDescription}</p>}
          </div>

          <div className="space-y-1 sm:col-span-2">
            <Label htmlFor="opp-improvement">Proposed improvement</Label>
            <Textarea id="opp-improvement" rows={2} value={form.proposedImprovement} onChange={(e) => set('proposedImprovement', e.target.value)} placeholder="What should the product team do about it?" />
          </div>

          <div className="space-y-1">
            <Label>Evidence source</Label>
            <Select value={form.evidenceKind} onValueChange={(v) => set('evidenceKind', v as typeof form.evidenceKind)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="imported_reviews">Imported review evidence</SelectItem>
                <SelectItem value="analytical_result">Documented analytical result</SelectItem>
                <SelectItem value="illustrative_hypothesis">Illustrative hypothesis (no data yet)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1">
            <Label>Priority</Label>
            <Select value={form.priority} onValueChange={(v) => set('priority', v as typeof form.priority)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.entries(PRIORITY_LABELS).map(([k, v]) => (
                  <SelectItem key={k} value={k}>{v}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {form.evidenceKind === 'imported_reviews' && (
            <div className="space-y-1 sm:col-span-2">
              <Label>Attach supporting reviews</Label>
              <ReviewPicker
                selected={form.evidenceReviewIds}
                onChange={(ids) => set('evidenceReviewIds', ids)}
                themeCode={form.themeCode}
              />
              {errors.evidenceNote && <p className="text-xs text-red-600">{errors.evidenceNote}</p>}
            </div>
          )}

          <div className="space-y-1 sm:col-span-2">
            <Label htmlFor="opp-evidence-note">Evidence note</Label>
            <Textarea id="opp-evidence-note" rows={2} value={form.evidenceNote ?? ''} onChange={(e) => set('evidenceNote', e.target.value)} placeholder="Where does the evidence come from? What does it show?" />
          </div>

          <div className="space-y-1">
            <Label>Sentiment context</Label>
            <Input value={form.sentimentContext ?? ''} onChange={(e) => set('sentimentContext', e.target.value)} placeholder="e.g. Negative reviews, 1–2 stars" />
          </div>

          <div className="space-y-1">
            <Label>Status</Label>
            <Select value={form.status} onValueChange={(v) => set('status', v as typeof form.status)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {Object.entries(STATUS_LABELS).map(([k, v]) => (
                  <SelectItem key={k} value={k}>{v}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1 sm:col-span-2">
            <Label htmlFor="opp-impact">Business impact</Label>
            <Textarea id="opp-impact" rows={2} value={form.businessImpact ?? ''} onChange={(e) => set('businessImpact', e.target.value)} placeholder="Why does this matter for the business?" />
          </div>

          <div className="space-y-1">
            <Label>Owner</Label>
            <Input value={form.ownerName ?? ''} onChange={(e) => set('ownerName', e.target.value || null)} placeholder="Person responsible" />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={submit}>{existing ? 'Save changes' : 'Create opportunity'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ReviewPicker({
  selected,
  onChange,
  themeCode,
}: {
  selected: string[];
  onChange: (ids: string[]) => void;
  themeCode: string;
}) {
  const { state } = useData();
  const candidates = state.reviews.filter((r) => r.manualThemeCode === themeCode || r.historicalThemeCode === themeCode);

  if (candidates.length === 0) {
    return (
      <p className="rounded-md border border-amber-200 bg-amber-50 p-2 text-xs text-amber-900">
        No imported reviews are classified under this theme yet. Switch the evidence source to
        “Illustrative hypothesis” or classify reviews first.
      </p>
    );
  }

  return (
    <div className="max-h-40 space-y-1 overflow-y-auto rounded-md border p-2">
      {candidates.slice(0, 20).map((r) => (
        <label key={r.id} className="flex items-start gap-2 rounded p-1 text-xs hover:bg-accent">
          <input
            type="checkbox"
            className="mt-0.5"
            checked={selected.includes(r.id)}
            onChange={(e) =>
              onChange(
                e.target.checked
                  ? [...selected, r.id]
                  : selected.filter((id) => id !== r.id)
              )
            }
          />
          <span className="line-clamp-1">{r.text}</span>
        </label>
      ))}
    </div>
  );
}

export function EvidenceBadges({ opp }: { opp: Opportunity }) {
  if (opp.evidenceKind === 'imported_reviews') {
    return (
      <Badge variant="outline" className="border-green-200 bg-green-50 text-green-700">
        <CheckCircle2 className="mr-1 h-3 w-3" /> Review evidence: {opp.supportingReviewCount || opp.evidenceReviewIds.length} review(s)
      </Badge>
    );
  }
  if (opp.evidenceKind === 'analytical_result') {
    return (
      <Badge variant="outline" className="border-teal-200 bg-teal-50 text-teal-700">
        <FlaskConical className="mr-1 h-3 w-3" /> Analytical result
      </Badge>
    );
  }
  return (
    <Badge variant="outline" className="border-amber-200 bg-amber-50 text-amber-700">
      <AlertTriangle className="mr-1 h-3 w-3" /> Illustrative hypothesis
    </Badge>
  );
}
