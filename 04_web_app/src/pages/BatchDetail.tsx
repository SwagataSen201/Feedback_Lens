import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Input } from '../components/ui/input';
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
import { PageHeader, StatCard, Breadcrumbs, EmptyState, SectionCard } from '../components/shared/PageParts';
import { useData } from '../store/appStore';
import { BATCH_STATUS_LABELS, BATCH_TYPE_LABELS } from '../constants';
import { formatDateTime, formatNumber, truncate } from '../utils/format';
import { ArrowLeft, Search } from 'lucide-react';

const PAGE_SIZE = 25;

export default function BatchDetail() {
  const { batchId } = useParams();
  const { state } = useData();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(0);

  const batch = state.batches.find((b) => b.id === batchId);
  const rows = useMemo(
    () => state.batchRows.filter((r) => r.batchId === batchId),
    [state.batchRows, batchId]
  );
  const events = useMemo(
    () =>
      state.batchEvents
        .filter((e) => e.batchId === batchId)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    [state.batchEvents, batchId]
  );

  if (!batch) {
    return (
      <EmptyState
        title="Import batch not found"
        description="The batch you are looking for does not exist or was removed."
        action={
          <Button variant="outline" asChild>
            <Link to="/uploads">Back to Upload Reviews</Link>
          </Button>
        }
      />
    );
  }

  const q = search.trim().toLowerCase();
  const filtered = rows
    .filter((r) => statusFilter === 'all' || r.validationStatus === statusFilter)
    .filter(
      (r) =>
        !q ||
        JSON.stringify(r.rawRecord).toLowerCase().includes(q) ||
        r.sourceRowKey.toLowerCase().includes(q)
    );
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageRows = filtered.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE);

  const statusCounts = {
    valid: rows.filter((r) => r.validationStatus === 'valid').length,
    invalid: rows.filter((r) => r.validationStatus === 'invalid').length,
    duplicate: rows.filter((r) => r.validationStatus === 'duplicate_candidate').length,
    skipped: rows.filter((r) => r.disposition === 'skipped').length,
  };

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[
          { label: 'Upload Reviews', to: '/uploads' },
          { label: batch.sourceFilename },
        ]}
      />

      <PageHeader
        title={batch.sourceFilename}
        description={`${BATCH_TYPE_LABELS[batch.batchType]} · ${batch.platform === 'swiggy' ? 'Swiggy' : 'Zomato'} · uploaded by ${batch.uploadedByName} on ${formatDateTime(batch.createdAt)}`}
        actions={
          <Button variant="outline" asChild>
            <Link to="/uploads">
              <ArrowLeft className="mr-2 h-4 w-4" /> All imports
            </Link>
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Status" value={BATCH_STATUS_LABELS[batch.status]} />
        <StatCard
          label="Source / imported rows"
          value={`${formatNumber(batch.sourceRowCount)} / ${formatNumber(batch.importedRowCount)}`}
        />
        <StatCard label="Rejected rows" value={formatNumber(batch.rejectedRowCount)} accent="negative" />
        <StatCard
          label="Duplicate candidates"
          value={formatNumber(batch.duplicateRowCount)}
          accent="neutral"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <SectionCard title="Batch metadata" className="lg:col-span-2">
          <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-muted-foreground">Batch ID</dt>
              <dd className="font-mono text-xs">{batch.id}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">File hash (sha256, first 512 KB)</dt>
              <dd className="break-all font-mono text-xs">{batch.fileSha256}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Storage path</dt>
              <dd className="font-mono text-xs">{batch.storagePath}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Completed</dt>
              <dd>{batch.completedAt ? formatDateTime(batch.completedAt) : '—'}</dd>
            </div>
          </dl>
          {batch.columnMapping && (
            <div className="mt-3">
              <p className="text-xs text-muted-foreground">Column mapping</p>
              <div className="mt-1 flex flex-wrap gap-1.5">
                {Object.entries(batch.columnMapping).map(([k, v]) => (
                  <Badge key={k} variant="outline" className="text-[11px]">
                    {k} ← {v}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </SectionCard>

        <SectionCard title="Timeline">
          <ol className="space-y-3">
            {events.map((e) => (
              <li key={e.id} className="flex gap-3 text-sm">
                <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-teal-500" />
                <div>
                  <p className="font-medium">
                    {e.fromStatus ? `${BATCH_STATUS_LABELS[e.fromStatus as keyof typeof BATCH_STATUS_LABELS] ?? e.fromStatus} → ` : ''}
                    {BATCH_STATUS_LABELS[e.toStatus as keyof typeof BATCH_STATUS_LABELS] ?? e.toStatus}
                  </p>
                  <p className="text-xs text-muted-foreground">{e.details}</p>
                  <p className="text-[11px] text-muted-foreground/70">
                    {formatDateTime(e.createdAt)}
                  </p>
                </div>
              </li>
            ))}
            {events.length === 0 && (
              <li className="text-sm text-muted-foreground">No events recorded.</li>
            )}
          </ol>
        </SectionCard>
      </div>

      <SectionCard
        title="Row-level reconciliation"
        description={`${formatNumber(rows.length)} preserved source rows — ${statusCounts.valid} valid, ${statusCounts.invalid} rejected, ${statusCounts.duplicate} duplicate candidates, ${statusCounts.skipped} skipped. Original records are never modified.`}
        actions={
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(0);
                }}
                placeholder="Search rows…"
                className="h-8 w-44 pl-7 text-xs"
              />
            </div>
            <Select
              value={statusFilter}
              onValueChange={(v) => {
                setStatusFilter(v);
                setPage(0);
              }}
            >
              <SelectTrigger className="h-8 w-40 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="valid">Valid</SelectItem>
                <SelectItem value="invalid">Rejected</SelectItem>
                <SelectItem value="duplicate_candidate">Duplicate candidates</SelectItem>
              </SelectContent>
            </Select>
          </div>
        }
      >
        {rows.length === 0 ? (
          <p className="py-4 text-center text-sm text-muted-foreground">
            No row-level detail is stored for this batch (sample batches keep full rows only
            where available).
          </p>
        ) : filtered.length === 0 ? (
          <p className="py-4 text-center text-sm text-muted-foreground">
            No rows match the current search or status filter.
          </p>
        ) : (
          <>
            <div className="overflow-x-auto rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-16">Row #</TableHead>
                    <TableHead>Source record</TableHead>
                    <TableHead className="w-28">Status</TableHead>
                    <TableHead>Validation detail</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pageRows.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell className="tabular-nums">{r.sourceRowNumber}</TableCell>
                      <TableCell className="max-w-md">
                        <p className="truncate text-xs" title={JSON.stringify(r.rawRecord)}>
                          {truncate(Object.values(r.rawRecord).join(' · '), 120)}
                        </p>
                        <p className="font-mono text-[10px] text-muted-foreground">
                          key: {r.sourceRowKey}
                        </p>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={
                            r.validationStatus === 'valid'
                              ? 'border-green-200 bg-green-50 text-green-700'
                              : r.validationStatus === 'invalid'
                                ? 'border-red-200 bg-red-50 text-red-700'
                                : 'border-amber-200 bg-amber-50 text-amber-700'
                          }
                        >
                          {r.validationStatus === 'valid'
                            ? 'Valid'
                            : r.validationStatus === 'invalid'
                              ? 'Rejected'
                              : 'Duplicate'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {r.validationErrors.length > 0
                          ? r.validationErrors.join(' ')
                          : r.skipReason
                            ? `Skipped: ${r.skipReason}`
                            : r.disposition === 'imported'
                              ? 'Imported.'
                              : r.disposition === 'imported_as_duplicate'
                                ? 'Imported as confirmed duplicate (human decision).'
                                : '—'}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <div className="mt-3 flex items-center justify-between text-sm">
              <p className="text-xs text-muted-foreground">
                Showing {page * PAGE_SIZE + 1}–{Math.min(filtered.length, (page + 1) * PAGE_SIZE)}{' '}
                of {formatNumber(filtered.length)} rows
              </p>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage(page - 1)}>
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= pageCount - 1}
                  onClick={() => setPage(page + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          </>
        )}
      </SectionCard>
    </div>
  );
}
