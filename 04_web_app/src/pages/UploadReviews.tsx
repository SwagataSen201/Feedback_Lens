import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Badge } from '../components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import { PageHeader, EmptyState, SectionCard } from '../components/shared/PageParts';
import { UploadWizard } from '../components/imports/UploadWizard';
import { useAuth, useData } from '../store/appStore';
import type { ImportBatch } from '../types';
import { BATCH_STATUS_LABELS, BATCH_TYPE_LABELS, PLATFORMS, canUpload } from '../constants';
import { formatDateTime, formatNumber } from '../utils/format';
import { Upload, Search } from 'lucide-react';

const STATUS_BADGE: Record<string, string> = {
  completed: 'border-green-200 bg-green-50 text-green-700',
  needs_review: 'border-amber-200 bg-amber-50 text-amber-700',
  failed: 'border-red-200 bg-red-50 text-red-700',
  uploaded: 'border-slate-200 bg-slate-50 text-slate-600',
  validating: 'border-teal-200 bg-teal-50 text-teal-700',
  importing: 'border-teal-200 bg-teal-50 text-teal-700',
};

export default function UploadReviews() {
  const { user } = useAuth();
  const { state } = useData();
  const [showWizard, setShowWizard] = useState(false);
  const [search, setSearch] = useState('');
  const [platformFilter, setPlatformFilter] = useState<string>('all');

  const allowed = canUpload(user?.role);

  const filteredBatches = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.batches
      .filter((b) => platformFilter === 'all' || b.platform === platformFilter)
      .filter((b) => !q || b.sourceFilename.toLowerCase().includes(q))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [state.batches, search, platformFilter]);

  if (!allowed) {
    return (
      <div className="space-y-6">
        <PageHeader title="Upload Reviews" />
        <EmptyState
          title="Uploads are restricted"
          description={`Your current role (${user?.role}) cannot upload files. Viewers can explore imported data in Feedback Analysis. Contact an administrator for upload access.`}
          action={
            <Button variant="outline" asChild>
              <Link to="/analysis">Open Feedback Analysis</Link>
            </Button>
          }
        />
        <SectionCard title="Import history" description="Read-only view of past imports.">
          <ImportHistoryTable batches={filteredBatches} readOnly />
        </SectionCard>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Upload Reviews"
        description="Import review datasets, VADER sentiment exports and historical complaint-theme analyses. Every import preserves source rows, validates data and keeps a full reconciliation trail."
        actions={
          <Button onClick={() => setShowWizard((v) => !v)}>
            <Upload className="mr-2 h-4 w-4" />
            {showWizard ? 'Close import wizard' : 'New import'}
          </Button>
        }
      />

      {showWizard ? (
        <SectionCard title="New import" description="Upload, map, validate and import a CSV file.">
          <UploadWizard onDone={() => setShowWizard(false)} />
        </SectionCard>
      ) : (
        <EmptyState
          title="No import in progress"
          description="Start a new import to upload a CSV. Review datasets support column mapping and row-level validation; sentiment and theme imports are matched to already-imported reviews."
          action={
            <Button onClick={() => setShowWizard(true)}>
              <Upload className="mr-2 h-4 w-4" /> Start import
            </Button>
          }
        />
      )}

      <SectionCard
        title="Import history"
        description="Every import batch with its reconciliation counts. Click a row for row-level detail."
        actions={
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search filename…"
                className="h-8 w-48 pl-7 text-xs"
              />
            </div>
            <Select value={platformFilter} onValueChange={setPlatformFilter}>
              <SelectTrigger className="h-8 w-36 text-xs">
                <SelectValue placeholder="Platform" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All platforms</SelectItem>
                {PLATFORMS.map((p) => (
                  <SelectItem key={p.code} value={p.code}>{p.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        }
      >
        {state.batches.length === 0 ? (
          <EmptyState
            title="No import history"
            description="Import batches will appear here after your first upload, with validation and reconciliation counts."
          />
        ) : (
          <ImportHistoryTable batches={filteredBatches} />
        )}
      </SectionCard>
    </div>
  );
}

export function ImportHistoryTable({
  batches,
  readOnly = false,
}: {
  batches: ImportBatch[];
  readOnly?: boolean;
}) {
  const { state } = useData();
  if (batches.length === 0) {
    return (
      <p className="py-4 text-center text-sm text-muted-foreground">
        No batches match the current search or platform filter.
      </p>
    );
  }
  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Filename</TableHead>
            <TableHead>Platform</TableHead>
            <TableHead>Import type</TableHead>
            <TableHead>Uploaded</TableHead>
            <TableHead>By</TableHead>
            <TableHead className="text-right">Records</TableHead>
            <TableHead className="text-right">Imported</TableHead>
            <TableHead>Status</TableHead>
            <TableHead />
          </TableRow>
        </TableHeader>
        <TableBody>
          {batches.map((b) => (
            <TableRow key={b.id}>
              <TableCell className="max-w-52 truncate font-medium">{b.sourceFilename}</TableCell>
              <TableCell className="capitalize">{b.platform}</TableCell>
              <TableCell>{BATCH_TYPE_LABELS[b.batchType]}</TableCell>
              <TableCell className="whitespace-nowrap text-muted-foreground">
                {formatDateTime(b.createdAt)}
              </TableCell>
              <TableCell>{b.uploadedByName}</TableCell>
              <TableCell className="text-right tabular-nums">
                {formatNumber(b.sourceRowCount)}
              </TableCell>
              <TableCell className="text-right tabular-nums">
                {formatNumber(b.importedRowCount)}
              </TableCell>
              <TableCell>
                <Badge variant="outline" className={STATUS_BADGE[b.status]}>
                  {BATCH_STATUS_LABELS[b.status]}
                </Badge>
              </TableCell>
              <TableCell>
                {!readOnly && (
                  <Button variant="ghost" size="sm" asChild>
                    <Link to={`/uploads/batch/${b.id}`}>Detail</Link>
                  </Button>
                )}
                {readOnly && state.batchRows.length === 0 && (
                  <span className="text-xs text-muted-foreground">—</span>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
