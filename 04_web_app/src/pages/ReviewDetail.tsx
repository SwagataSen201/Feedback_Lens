import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Textarea } from '../components/ui/textarea';
import { Label } from '../components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../components/ui/alert-dialog';
import { PageHeader, Breadcrumbs, SectionCard, EmptyState } from '../components/shared/PageParts';
import { PlatformBadge, RatingStars, SentimentBadge } from '../components/shared/badges';
import { useAuth, useData } from '../store/appStore';
import { THEMES, THEME_BY_CODE, canClassify } from '../constants';
import { formatDate, formatDateTime } from '../utils/format';
import { ArrowLeft, ArrowRight, History, Pencil, Trash2, Tag } from 'lucide-react';
import { useToast } from '../hooks/use-toast';

export default function ReviewDetail() {
  const { reviewId } = useParams();
  const { user } = useAuth();
  const { state, assignTheme, removeThemeAssignment } = useData();
  const navigate = useNavigate();
  const { toast } = useToast();

  const review = state.reviews.find((r) => r.id === reviewId);

  const [classifyOpen, setClassifyOpen] = useState(false);
  const [selectedTheme, setSelectedTheme] = useState<string>('');
  const [notes, setNotes] = useState('');
  const [removeOpen, setRemoveOpen] = useState(false);

  if (!review) {
    return (
      <EmptyState
        title="Review not found"
        description="This review does not exist in the loaded dataset. It may have been removed when demonstration data was reset."
        action={
          <Button variant="outline" asChild>
            <Link to="/analysis">Back to Feedback Analysis</Link>
          </Button>
        }
      />
    );
  }

  const historical = review.historicalThemeCode ? THEME_BY_CODE[review.historicalThemeCode] : null;
  const manual = review.manualThemeCode ? THEME_BY_CODE[review.manualThemeCode] : null;
  const editable = canClassify(user?.role);

  function openClassify() {
    setSelectedTheme(review?.manualThemeCode ?? '');
    setNotes(review?.manualNotes ?? '');
    setClassifyOpen(true);
  }

  function saveAssignment() {
    if (!review || !selectedTheme) return;
    assignTheme(review.id, selectedTheme, notes, {
      id: user?.id ?? '',
      name: user?.name ?? 'Unknown',
    });
    setClassifyOpen(false);
    toast({
      title: manual ? 'Assignment updated' : 'Theme assigned',
      description: `“${THEME_BY_CODE[selectedTheme].label}” saved for this review.`,
    });
  }

  function removeAssignment() {
    if (!review) return;
    removeThemeAssignment(review.id, { id: user?.id ?? '', name: user?.name ?? 'Unknown' });
    setRemoveOpen(false);
    toast({ title: 'Assignment removed', description: 'The manual theme was removed from this review.' });
  }

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[
          { label: 'Feedback Analysis', to: '/analysis' },
          { label: 'Review detail' },
        ]}
      />

      <PageHeader
        title="Review Detail"
        description={`Full record, imported analysis results and current manual classification.`}
        actions={
          <Button variant="outline" onClick={() => navigate(-1)}>
            <ArrowLeft className="mr-2 h-4 w-4" /> Back
          </Button>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <SectionCard title="Original review" className="lg:col-span-2">
          <div className="flex flex-wrap items-center gap-2">
            <PlatformBadge platform={review.platform} />
            <RatingStars rating={review.rating} />
            <SentimentBadge label={review.sentimentLabel} />
            {review.isSynthetic && (
              <Badge variant="outline" className="border-amber-200 bg-amber-50 text-amber-700">
                Synthetic demo record
              </Badge>
            )}
          </div>
          <blockquote className="mt-3 rounded-md border-l-4 border-teal-200 bg-teal-50/50 p-4 text-sm leading-relaxed">
            “{review.text}”
          </blockquote>
          <dl className="mt-4 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-muted-foreground">Review date</dt>
              <dd>{review.date ? formatDate(review.date) : 'Not available'}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Source review ID</dt>
              <dd className="font-mono text-xs">{review.sourceReviewId ?? 'Not available'}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">App version</dt>
              <dd>{review.appVersion ?? 'Not available'}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Import batch</dt>
              <dd>
                {review.batchId ? (
                  <Link to={`/uploads/batch/${review.batchId}`} className="text-teal-600 hover:underline">
                    View import batch
                  </Link>
                ) : (
                  'Demonstration dataset'
                )}
              </dd>
            </div>
          </dl>
          <div className="mt-4">
            <p className="text-xs font-medium text-muted-foreground">Developer response</p>
            {review.developerResponse ? (
              <p className="mt-1 rounded-md border bg-muted/40 p-3 text-sm">
                {review.developerResponse}
              </p>
            ) : (
              <p className="mt-1 text-sm text-muted-foreground">
                No developer response on this review.
              </p>
            )}
          </div>
        </SectionCard>

        <div className="space-y-4">
          <SectionCard title="Imported sentiment result">
            {review.sentimentLabel ? (
              <dl className="space-y-2 text-sm">
                <div className="flex items-center justify-between">
                  <dt className="text-muted-foreground">Label</dt>
                  <dd><SentimentBadge label={review.sentimentLabel} /></dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-muted-foreground">Score</dt>
                  <dd className="tabular-nums">
                    {review.sentimentScore !== null ? review.sentimentScore : 'Not available'}
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-muted-foreground">Method / version</dt>
                  <dd className="text-right text-xs">
                    {review.sentimentMethod ?? '—'} / {review.sentimentVersion ?? '—'}
                  </dd>
                </div>
                <p className="text-xs text-muted-foreground">
                  Imported from the analytical pipeline. Never recalculated by this app.
                </p>
              </dl>
            ) : (
              <p className="text-sm text-muted-foreground">
                No sentiment result has been imported for this review yet. Import a VADER
                results file from Upload Reviews to attach one.
              </p>
            )}
          </SectionCard>

          <SectionCard title="Historical complaint analysis">
            {historical ? (
              <div className="space-y-1 text-sm">
                <Badge variant="secondary">{historical.label}</Badge>
                <p className="text-xs text-muted-foreground">
                  From the historical manual theme analysis. Kept separate from new manual
                  assignments and never modified by this app.
                </p>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                No historical theme analysis matched this review.
              </p>
            )}
          </SectionCard>

          <SectionCard title="Current manual classification">
            {manual ? (
              <div className="space-y-2 text-sm">
                <Badge variant="secondary">{manual.label}</Badge>
                {review.manualNotes && (
                  <p className="text-xs text-muted-foreground">Notes: {review.manualNotes}</p>
                )}
                <p className="text-xs text-muted-foreground">
                  {review.manualAssignedBy ? `Assigned by ${review.manualAssignedBy}` : ''}{' '}
                  {review.manualAssignedAt ? `· ${formatDateTime(review.manualAssignedAt)}` : ''}
                </p>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                Not manually classified yet. Each review can hold at most one active manual theme.
              </p>
            )}
            {editable ? (
              <div className="mt-3 flex flex-wrap gap-2">
                <Button size="sm" onClick={openClassify}>
                  <Tag className="mr-1.5 h-3.5 w-3.5" />
                  {manual ? 'Edit assignment' : 'Assign theme'}
                </Button>
                {manual && (
                  <Button size="sm" variant="outline" onClick={() => setRemoveOpen(true)}>
                    <Trash2 className="mr-1.5 h-3.5 w-3.5" /> Remove
                  </Button>
                )}
              </div>
            ) : (
              <p className="mt-3 text-xs text-muted-foreground">
                Your viewer role cannot change classifications. Analysts and admins can assign themes.
              </p>
            )}
          </SectionCard>

          {manual && (
            <Button variant="outline" className="w-full" asChild>
              <Link to={`/pain-points/theme/${manual.code}`}>
                Open “{manual.label}” in Pain Points <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          )}
        </div>
      </div>

      {/* Classify dialog */}
      <Dialog open={classifyOpen} onOpenChange={setClassifyOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{manual ? 'Edit' : 'Assign'} complaint theme</DialogTitle>
            <DialogDescription>
              Choose one of the six complaint themes. This manual assignment is kept separate
              from the historical analysis and replaces any current manual assignment.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>Complaint theme</Label>
              <Select value={selectedTheme} onValueChange={setSelectedTheme}>
                <SelectTrigger><SelectValue placeholder="Select a theme" /></SelectTrigger>
                <SelectContent>
                  {THEMES.map((t) => (
                    <SelectItem key={t.code} value={t.code}>{t.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {selectedTheme && (
                <p className="text-xs text-muted-foreground">
                  {THEME_BY_CODE[selectedTheme].description}
                </p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="notes">Notes (optional)</Label>
              <Textarea
                id="notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Why does this review belong to this theme?"
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setClassifyOpen(false)}>Cancel</Button>
            <Button onClick={saveAssignment} disabled={!selectedTheme}>
              {manual ? 'Save changes' : 'Save assignment'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Remove confirmation */}
      <AlertDialog open={removeOpen} onOpenChange={setRemoveOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove manual assignment?</AlertDialogTitle>
            <AlertDialogDescription>
              The manual theme will be removed from this review. The historical analysis (if any)
              stays untouched. The removal is recorded in the audit log.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={removeAssignment}>Remove assignment</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
