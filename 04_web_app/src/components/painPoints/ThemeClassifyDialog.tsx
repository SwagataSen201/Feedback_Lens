import { useState } from 'react';
import { Button } from '../ui/button';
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
import { useAuth, useData } from '../../store/appStore';
import { THEMES, THEME_BY_CODE, canClassify } from '../../constants';
import { useToast } from '../../hooks/use-toast';
import { PlatformBadge, RatingStars } from '../shared/badges';
import { AlertTriangle } from 'lucide-react';

export function ThemeClassifyDialog({
  review,
  open,
  onClose,
}: {
  review: import('../../types').Review;
  open: boolean;
  onClose: () => void;
}) {
  const { user } = useAuth();
  const { assignTheme, removeThemeAssignment } = useData();
  const { toast } = useToast();
  const [theme, setTheme] = useState(review.manualThemeCode ?? '');
  const [notes, setNotes] = useState(review.manualNotes ?? '');
  const [error, setError] = useState<string | null>(null);
  const [confirmRemove, setConfirmRemove] = useState(false);

  const current = review.manualThemeCode ? THEME_BY_CODE[review.manualThemeCode] : null;
  const allowed = canClassify(user?.role);

  function save() {
    if (!theme) {
      setError('Select one of the six complaint themes.');
      return;
    }
    assignTheme(review.id, theme, notes, { id: user?.id ?? '', name: user?.name ?? 'Unknown' });
    toast({
      title: current ? 'Assignment updated' : 'Theme assigned',
      description: `“${THEME_BY_CODE[theme].label}” saved.`,
    });
    onClose();
  }

  function remove() {
    removeThemeAssignment(review.id, { id: user?.id ?? '', name: user?.name ?? 'Unknown' });
    toast({ title: 'Assignment removed' });
    setConfirmRemove(false);
    onClose();
  }

  if (!allowed) {
    return (
      <Dialog open={open} onOpenChange={onClose}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Classification requires analyst access</DialogTitle>
            <DialogDescription>
              Your current role can view classifications but not change them. Sign in as an
              analyst or admin demo role to assign themes.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={onClose}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <>
      <Dialog open={open} onOpenChange={onClose}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{current ? 'Edit' : 'Assign'} complaint theme</DialogTitle>
            <DialogDescription>
              One active manual assignment per review. Historical analysis stays untouched.
            </DialogDescription>
          </DialogHeader>

          <div className="rounded-md border bg-muted/40 p-3">
            <div className="flex flex-wrap items-center gap-2">
              <PlatformBadge platform={review.platform} />
              <RatingStars rating={review.rating} />
            </div>
            <p className="mt-2 line-clamp-3 text-sm">{review.text}</p>
          </div>

          {current && (
            <p className="flex items-center gap-1.5 text-xs text-amber-700">
              <AlertTriangle className="h-3.5 w-3.5" />
              Currently assigned: <Badge variant="secondary">{current.label}</Badge> — choosing a
              new theme replaces it and the change is audited.
            </p>
          )}

          <div className="space-y-1.5">
            <Label>Complaint theme</Label>
            <Select value={theme} onValueChange={(v) => { setTheme(v); setError(null); }}>
              <SelectTrigger><SelectValue placeholder="Select a theme" /></SelectTrigger>
              <SelectContent>
                {THEMES.map((t) => (
                  <SelectItem key={t.code} value={t.code}>{t.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {theme && (
              <p className="text-xs text-muted-foreground">{THEME_BY_CODE[theme].description}</p>
            )}
            {error && <p className="text-xs text-red-600">{error}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="theme-notes">Notes (optional)</Label>
            <Textarea
              id="theme-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Why does this review belong to this theme?"
            />
          </div>

          <DialogFooter className="flex items-center justify-between">
            <div>
              {current && (
                <Button variant="ghost" size="sm" className="text-red-600 hover:text-red-700" onClick={() => setConfirmRemove(true)}>
                  Remove assignment
                </Button>
              )}
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={onClose}>Cancel</Button>
              <Button onClick={save}>{current ? 'Save changes' : 'Save assignment'}</Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={confirmRemove} onOpenChange={setConfirmRemove}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Remove manual assignment?</DialogTitle>
            <DialogDescription>
              The theme will be removed from this review and the removal recorded in the audit
              log. Historical analysis is not affected.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmRemove(false)}>Cancel</Button>
            <Button variant="destructive" onClick={remove}>Remove</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
