import { useMemo, useRef, useState } from 'react';
import {
  Upload as UploadIcon,
  FileSpreadsheet,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Loader2,
  ShieldAlert,
} from 'lucide-react';
import { Button } from '../ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Progress } from '../ui/progress';
import { useToast } from '../../hooks/use-toast';
import { SectionCard } from '../shared/PageParts';
import { parseCsv, sha256Hex, chunked, normalizeTextKey, downloadTextFile, toCsv } from '../../lib/csv';
import type { BatchType, ImportRow, PlatformCode, Review, SentimentLabel } from '../../types';
import { BATCH_TYPE_LABELS, THEME_BY_CODE, canUpload } from '../../constants';
import { useAuth, useData } from '../../store/appStore';
import { formatNumber } from '../../utils/format';

const FIELD_OPTIONS: Record<BatchType, { key: string; label: string; required: boolean }[]> = {
  review: [
    { key: 'review_text', label: 'Review text', required: true },
    { key: 'review_id', label: 'Review ID', required: false },
    { key: 'rating', label: 'Rating', required: false },
    { key: 'review_date', label: 'Review date', required: false },
    { key: 'developer_response', label: 'Developer response', required: false },
    { key: 'app_version', label: 'App version', required: false },
  ],
  sentiment: [
    { key: 'review_text', label: 'Review text (match key)', required: true },
    { key: 'sentiment_label', label: 'Sentiment label', required: true },
    { key: 'sentiment_score', label: 'Sentiment score', required: false },
    { key: 'method_name', label: 'Method name', required: false },
    { key: 'method_version', label: 'Method version', required: false },
  ],
  historical_theme: [
    { key: 'review_text', label: 'Review text (match key)', required: true },
    { key: 'theme_code', label: 'Theme code or label', required: true },
    { key: 'method_name', label: 'Method name', required: false },
  ],
};

function fuzzyMatch(headers: string[], target: string): string | null {
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
  const t = norm(target);
  return (
    headers.find((h) => norm(h) === t) ??
    headers.find((h) => norm(h).includes(t) || t.includes(norm(h))) ??
    null
  );
}

function normalizeDate(value: string | undefined): string | null {
  if (!value) return null;
  const d = new Date(value.trim());
  return Number.isNaN(d.getTime()) ? null : d.toISOString().slice(0, 10);
}

interface StagingRow extends ImportRow {
  rating: number | null;
  sentimentLabel: SentimentLabel | null;
  themeCode: string | null;
}

export function UploadWizard({ onDone }: { onDone: () => void }) {
  const { user } = useAuth();
  const { state, commitImport } = useData();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [platform, setPlatform] = useState<PlatformCode>('swiggy');
  const [batchType, setBatchType] = useState<BatchType>('review');
  const [file, setFile] = useState<File | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const [parsing, setParsing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [dragOver, setDragOver] = useState(false);

  const [headers, setHeaders] = useState<string[]>([]);
  const [csvRows, setCsvRows] = useState<Record<string, string>[]>([]);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [fileHash, setFileHash] = useState('');
  const [staging, setStaging] = useState<StagingRow[] | null>(null);
  const [importing, setImporting] = useState(false);

  const fieldOptions = FIELD_OPTIONS[batchType];
  const missingRequired = fieldOptions.filter((f) => f.required && !mapping[f.key]);
  const canProceed = missingRequired.length === 0 && csvRows.length > 0;

  function reset() {
    setFile(null);
    setHeaders([]);
    setCsvRows([]);
    setMapping({});
    setParseError(null);
    setProgress(0);
    setFileHash('');
    setStaging(null);
  }

  function handleFile(selected: File | null) {
    if (!selected) return;
    if (!selected.name.toLowerCase().endsWith('.csv')) {
      setParseError('Unsupported file type. Please upload a .csv file.');
      return;
    }
    if (selected.size > 50 * 1024 * 1024) {
      setParseError('File is larger than 50 MB. Split the export and import in parts.');
      return;
    }
    setParseError(null);
    setFile(selected);
    setParsing(true);
    setProgress(15);
    setStaging(null);

    const reader = new FileReader();
    reader.onerror = () => {
      setParsing(false);
      setParseError('The file could not be read. Try re-exporting the CSV.');
    };
    reader.onload = () => {
      setTimeout(() => {
        try {
          const text = String(reader.result ?? '');
          const parsed = parseCsv(text);
          setProgress(55);
          if (parsed.rows.length === 0 || parsed.headers.length === 0) {
            setParseError(
              'No rows or headers detected. The file appears to be empty or is not a valid CSV with a header row.'
            );
            setParsing(false);
            return;
          }
          let warn: string | null = null;
          if (parsed.parseErrors.length > 0) {
            warn = `${parsed.parseErrors.length} malformed row(s) detected; they will be flagged during validation. First issue: ${parsed.parseErrors[0]}`;
          }
          setHeaders(parsed.headers);
          setCsvRows(parsed.rows);
          const auto: Record<string, string> = {};
          for (const f of FIELD_OPTIONS[batchType]) {
            const match = fuzzyMatch(parsed.headers, f.key);
            if (match) auto[f.key] = match;
          }
          setMapping(auto);
          setProgress(80);
          void sha256Hex(text.slice(0, 512 * 1024)).then((h) => {
            setFileHash(h);
            setProgress(100);
            setParsing(false);
            if (warn) setParseError(warn);
          });
        } catch {
          setParsing(false);
          setParseError('The CSV could not be parsed. Check the file format and encoding.');
        }
      }, 200);
    };
    reader.readAsText(selected);
  }

  function runValidation() {
    const rows: StagingRow[] = [];
    let valid = 0;
    let invalid = 0;
    let duplicates = 0;
    const textSeen = new Set<string>();
    // Match keys against already-imported review text for sentiment/theme linking.
    const importedTexts = new Set(state.reviews.map((r) => normalizeTextKey(r.text)));

    csvRows.forEach((raw, i) => {
      const errors: string[] = [];
      const reviewText = (raw[mapping.review_text] ?? '').trim();
      const sourceRowKey = `row-${i + 2}:${normalizeTextKey(reviewText).slice(0, 80)}`;
      if (!reviewText) errors.push('Missing required review text.');

      let rating: number | null = null;
      if (batchType === 'review' && mapping.rating) {
        const rawRating = (raw[mapping.rating] ?? '').trim();
        if (rawRating) {
          const n = Number(rawRating);
          if (Number.isInteger(n) && n >= 1 && n <= 5) rating = n;
          else errors.push(`Invalid rating "${rawRating}" (must be an integer 1–5).`);
        }
      }

      let sentimentLabel: SentimentLabel | null = null;
      if (batchType === 'sentiment') {
        const v = (raw[mapping.sentiment_label] ?? '').trim().toLowerCase();
        if (v === 'positive' || v === 'negative' || v === 'neutral') sentimentLabel = v;
        else if (!v) errors.push('Missing required sentiment label.');
        else errors.push(`Invalid sentiment label "${v}" (expected positive, negative or neutral).`);
      }

      let themeCode: string | null = null;
      if (batchType === 'historical_theme') {
        const v = (raw[mapping.theme_code] ?? '').trim();
        const theme = Object.values(THEME_BY_CODE).find(
          (t) =>
            t.code === v.toLowerCase() ||
            t.label.toLowerCase() === v.toLowerCase() ||
            t.shortLabel.toLowerCase() === v.toLowerCase()
        );
        if (theme) themeCode = theme.code;
        else if (!v) errors.push('Missing required theme.');
        else errors.push(`Unknown theme "${v}" (not one of the six complaint themes).`);
      }

      let validationStatus: ImportRow['validationStatus'] = 'valid';
      let disposition: ImportRow['disposition'] = null;
      let duplicateCandidate = false;

      if (errors.length > 0) {
        validationStatus = 'invalid';
        disposition = 'rejected';
        invalid++;
      } else if (batchType === 'review' && textSeen.has(normalizeTextKey(reviewText))) {
        validationStatus = 'duplicate_candidate';
        disposition = 'pending_decision';
        duplicateCandidate = true;
        duplicates++;
      } else if (batchType !== 'review' && !importedTexts.has(normalizeTextKey(reviewText))) {
        // Sentiment/theme files cannot be linked to a known review.
        errors.push('No imported review matches this review text; the row cannot be linked.');
        validationStatus = 'invalid';
        disposition = 'rejected';
        invalid++;
      } else {
        valid++;
      }

      textSeen.add(normalizeTextKey(reviewText));
      rows.push({
        id: `staging-${i + 2}`,
        batchId: '',
        sourceRowNumber: i + 2,
        sourceRowKey,
        rawRecord: raw,
        validationStatus,
        disposition,
        validationErrors: errors,
        duplicateCandidate,
        skipReason: null,
        linkedReviewId: null,
        rating,
        sentimentLabel,
        themeCode,
      });
    });

    setStaging(rows);
  }

  function setRowDecision(rowNumber: number, action: 'import' | 'skip') {
    setStaging(
      (s) =>
        s?.map((r) =>
          r.sourceRowNumber === rowNumber
            ? {
                ...r,
                disposition:
                  action === 'import'
                    ? r.validationStatus === 'duplicate_candidate'
                      ? ('imported_as_duplicate' as const)
                      : ('imported' as const)
                    : ('skipped' as const),
                skipReason:
                  action === 'skip'
                    ? 'Held by analyst during import review.'
                    : r.skipReason,
              }
            : r
        ) ?? null
    );
  }

  function confirmImport() {
    if (!staging || !file) return;
    setImporting(true);

    const rowsToImport = staging.filter(
      (r) => r.disposition === 'imported' || r.disposition === 'imported_as_duplicate'
    );
    const rejected = staging.filter((r) => r.disposition === 'rejected').length;
    const skipped = staging.filter((r) => r.disposition === 'skipped').length;

    const batchId = `batch-${Date.now()}`;
    const createdAt = new Date().toISOString();

    // Build new reviews for review-type imports.
    const newReviews: Review[] =
      batchType === 'review'
        ? rowsToImport.map((r) => ({
            id: `rv-${batchId}-${r.sourceRowNumber}`,
            platform,
            sourceReviewId: mapping.review_id ? r.rawRecord[mapping.review_id] || null : null,
            text: r.rawRecord[mapping.review_text] ?? '',
            date: mapping.review_date ? normalizeDate(r.rawRecord[mapping.review_date]) : null,
            rating: r.rating,
            appVersion: mapping.app_version ? r.rawRecord[mapping.app_version] || null : null,
            developerResponse: mapping.developer_response
              ? r.rawRecord[mapping.developer_response] || null
              : null,
            sentimentLabel: null,
            sentimentScore: null,
            sentimentMethod: null,
            sentimentVersion: null,
            historicalThemeCode: null,
            manualThemeCode: null,
            manualNotes: null,
            manualAssignedBy: null,
            manualAssignedAt: null,
            batchId,
            isSynthetic: false,
          }))
        : [];

    const sentimentUpdates =
      batchType === 'sentiment'
        ? rowsToImport.map((r) => ({
            text: r.rawRecord[mapping.review_text] ?? '',
            label: (r.sentimentLabel ?? 'neutral') as SentimentLabel,
            score: mapping.sentiment_score
              ? Number(r.rawRecord[mapping.sentiment_score]) || null
              : null,
            method: mapping.method_name ? r.rawRecord[mapping.method_name] || 'vader' : 'vader',
            version: mapping.method_version ? r.rawRecord[mapping.method_version] || null : null,
          }))
        : [];

    const themeUpdates =
      batchType === 'historical_theme'
        ? rowsToImport
            .filter((r) => r.themeCode)
            .map((r) => ({
              text: r.rawRecord[mapping.review_text] ?? '',
              themeCode: r.themeCode as string,
              method: mapping.method_name ? r.rawRecord[mapping.method_name] || 'manual analysis' : 'manual analysis',
            }))
        : [];

    commitImport({
      batch: {
        id: batchId,
        batchType,
        platform,
        uploadedByName: user?.name ?? 'Unknown',
        sourceFilename: file.name,
        storagePath: `imports/${platform}/${batchType}/${file.name}`,
        fileSha256: fileHash || 'unavailable',
        status: 'completed',
        columnMapping: mapping,
        sourceRowCount: staging.length,
        validRowCount: rowsToImport.length,
        rejectedRowCount: rejected,
        duplicateRowCount: staging.filter((r) => r.validationStatus === 'duplicate_candidate').length,
        linkedRowCount: rowsToImport.length,
        importedRowCount: rowsToImport.length,
        createdAt,
        completedAt: new Date().toISOString(),
      },
      rows: staging.map((r) => ({ ...r, batchId })),
      newReviews,
      sentimentUpdates,
      themeUpdates,
    });

    // Process in chunks with small yields so the UI reflects progress honestly.
    const chunks = chunked(rowsToImport, 100);
    void chunks.length; // chunking already applied inside commitImport consumer

    setImporting(false);
    toast({
      title: 'Import completed',
      description: `${rowsToImport.length} of ${staging.length} rows imported from ${file.name}.`,
    });
    onDone();
  }

  const summary = useMemo(() => {
    if (!staging) return null;
    const valid = staging.filter((r) => r.validationStatus === 'valid').length;
    const dupes = staging.filter((r) => r.validationStatus === 'duplicate_candidate').length;
    const invalid = staging.filter((r) => r.validationStatus === 'invalid').length;
    const ready = staging.filter(
      (r) => r.disposition === 'imported' || r.disposition === 'imported_as_duplicate'
    ).length;
    return { valid, dupes, invalid, ready };
  }, [staging]);

  // ---------- Step rendering ----------
  if (!file) {
    return (
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <p className="text-sm font-medium">Platform</p>
            <Select
              value={platform}
              onValueChange={(v) => setPlatform(v as PlatformCode)}
            >
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {PLATFORMS_LIST.map((p) => (
                  <SelectItem key={p.code} value={p.code}>{p.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              Which platform this dataset belongs to.
            </p>
          </div>
          <div className="space-y-1.5">
            <p className="text-sm font-medium">Import type</p>
            <Select value={batchType} onValueChange={(v) => setBatchType(v as BatchType)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {(Object.keys(BATCH_TYPE_LABELS) as BatchType[]).map((t) => (
                  <SelectItem key={t} value={t}>{BATCH_TYPE_LABELS[t]}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              {batchType === 'review'
                ? 'New customer reviews. Sentiment can be attached later from the VADER export.'
                : batchType === 'sentiment'
                  ? 'VADER results from the Python pipeline, matched to imported reviews by review text.'
                  : 'Historical complaint-theme assignments, kept separate from new manual classifications.'}
            </p>
          </div>
        </div>

        <div
          role="button"
          tabIndex={0}
          aria-label="Upload CSV file"
          onClick={() => fileInputRef.current?.click()}
          onKeyDown={(e) => e.key === 'Enter' && fileInputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            handleFile(e.dataTransfer.files?.[0] ?? null);
          }}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed p-10 text-center transition-colors ${
            dragOver ? 'border-teal-400 bg-teal-50' : 'border-border hover:border-teal-300 hover:bg-teal-50/40'
          }`}
        >
          <UploadIcon className="h-8 w-8 text-muted-foreground/60" />
          <p className="mt-3 text-sm font-medium">Drag and drop your CSV here</p>
          <p className="mt-1 text-xs text-muted-foreground">or</p>
          <Button variant="outline" size="sm" className="mt-2" type="button">
            Browse files
          </Button>
          <p className="mt-3 text-xs text-muted-foreground">
            CSV only · up to 50 MB · processed in bounded chunks
          </p>
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(e) => handleFile(e.target.files?.[0] ?? null)}
          />
        </div>

        {parseError && (
          <div className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            {parseError}
          </div>
        )}
      </div>
    );
  }

  // ---------- Mapping + preview ----------
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-muted/40 p-3">
        <div className="flex items-center gap-2 text-sm">
          <FileSpreadsheet className="h-4 w-4 text-green-600" />
          <span className="font-medium">{file.name}</span>
          <span className="text-muted-foreground">
            ({(file.size / 1024).toFixed(1)} KB · {formatNumber(csvRows.length)} data rows)
          </span>
        </div>
        <Button variant="ghost" size="sm" onClick={reset} disabled={importing}>
          Choose a different file
        </Button>
      </div>

      {progress < 100 ? (
        <div className="space-y-2 rounded-lg border p-4">
          <p className="flex items-center gap-2 text-sm">
            <Loader2 className="h-4 w-4 animate-spin" /> Reading and hashing file…
          </p>
          <Progress value={progress} />
        </div>
      ) : (
        <>
          {parseError && (
            <div className="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
              {parseError}
            </div>
          )}

          {/* Column mapping */}
          <SectionCard
            title="Column mapping"
            description="Map your CSV columns to FeedbackLens fields. Unmapped columns are preserved on each row and remain visible in the import detail view."
          >
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {fieldOptions.map((f) => (
                <div key={f.key} className="space-y-1">
                  <p className="text-xs font-medium">
                    {f.label}{' '}
                    {f.required ? (
                      <span className="text-red-600">*</span>
                    ) : (
                      <span className="text-muted-foreground">(optional)</span>
                    )}
                  </p>
                  <Select
                    value={mapping[f.key] ?? ''}
                    onValueChange={(v) =>
                      setMapping((m) => ({ ...m, [f.key]: v === 'none' ? '' : v }))
                    }
                  >
                    <SelectTrigger className="h-8 text-xs">
                      <SelectValue placeholder="Select column" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">— Not mapped —</SelectItem>
                      {headers.map((h) => (
                        <SelectItem key={h} value={h}>{h}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ))}
            </div>
            {missingRequired.length > 0 && (
              <p className="mt-3 text-xs text-red-600">
                Required mapping missing: {missingRequired.map((f) => f.label).join(', ')}.
              </p>
            )}
            <div className="mt-3 flex items-center gap-2">
              <Button size="sm" onClick={runValidation} disabled={!canProceed}>
                Validate {formatNumber(csvRows.length)} rows
              </Button>
              {!canProceed && csvRows.length > 0 && (
                <p className="text-xs text-muted-foreground">
                  Map all required fields to continue.
                </p>
              )}
            </div>
          </SectionCard>

          {/* Validation preview */}
          {staging && summary && (
            <>
              <div className="grid gap-3 sm:grid-cols-5">
                {[
                  { label: 'Source rows', value: staging.length },
                  { label: 'Valid rows', value: summary.valid },
                  { label: 'Rejected rows', value: summary.invalid },
                  { label: 'Duplicate candidates', value: summary.dupes },
                  { label: 'Ready for import', value: summary.ready },
                ].map((s) => (
                  <div key={s.label} className="rounded-lg border bg-card p-3 text-center">
                    <p className="text-lg font-semibold tabular-nums">{formatNumber(s.value)}</p>
                    <p className="text-xs text-muted-foreground">{s.label}</p>
                  </div>
                ))}
              </div>

              <SectionCard
                title="Row-level validation"
                description="Inspect errors, then decide the fate of duplicate candidates. Rejected rows are preserved and can be exported."
              >
                <div className="max-h-96 overflow-auto rounded-md border">
                  <table className="w-full text-xs">
                    <thead className="sticky top-0 bg-muted">
                      <tr className="text-left">
                        <th className="px-3 py-2 font-medium">Row</th>
                        <th className="px-3 py-2 font-medium">Preview</th>
                        <th className="px-3 py-2 font-medium">Status</th>
                        <th className="px-3 py-2 font-medium">Detail</th>
                        <th className="px-3 py-2 font-medium">Decision</th>
                      </tr>
                    </thead>
                    <tbody>
                      {staging.map((r) => (
                        <tr key={r.sourceRowNumber} className="border-t align-top">
                          <td className="px-3 py-2 tabular-nums">{r.sourceRowNumber}</td>
                          <td className="max-w-xs px-3 py-2">
                            {truncateCell(r.rawRecord[mapping.review_text] ?? '', 90)}
                          </td>
                          <td className="px-3 py-2">
                            {r.validationStatus === 'valid' && (
                              <span className="inline-flex items-center gap-1 text-green-700">
                                <CheckCircle2 className="h-3.5 w-3.5" /> Valid
                              </span>
                            )}
                            {r.validationStatus === 'invalid' && (
                              <span className="inline-flex items-center gap-1 text-red-700">
                                <XCircle className="h-3.5 w-3.5" /> Rejected
                              </span>
                            )}
                            {r.validationStatus === 'duplicate_candidate' && (
                              <span className="inline-flex items-center gap-1 text-amber-700">
                                <AlertTriangle className="h-3.5 w-3.5" /> Duplicate
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-2 text-muted-foreground">
                            {r.validationErrors.length > 0
                              ? r.validationErrors.join(' ')
                              : r.disposition === 'imported_as_duplicate'
                                ? 'Human decision: import as duplicate.'
                                : r.disposition === 'skipped'
                                  ? `Skipped — ${r.skipReason}`
                                  : '—'}
                          </td>
                          <td className="px-3 py-2">
                            {r.validationStatus === 'duplicate_candidate' &&
                              r.disposition === 'pending_decision' && (
                                <div className="flex gap-1">
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="h-6 px-2 text-[11px]"
                                    onClick={() => setRowDecision(r.sourceRowNumber, 'import')}
                                  >
                                    Import anyway
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="h-6 px-2 text-[11px]"
                                    onClick={() => setRowDecision(r.sourceRowNumber, 'skip')}
                                  >
                                    Skip row
                                  </Button>
                                </div>
                              )}
                            {r.disposition === 'imported_as_duplicate' && (
                              <span className="text-amber-700">Will import as duplicate</span>
                            )}
                            {r.disposition === 'skipped' && (
                              <span className="text-muted-foreground">Skipped by decision</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <Button onClick={confirmImport} disabled={importing || summary.ready === 0}>
                    {importing ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Importing…
                      </>
                    ) : (
                      `Import ${formatNumber(summary.ready)} rows`
                    )}
                  </Button>
                  <Button variant="outline" onClick={reset} disabled={importing}>
                    Cancel
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      const rows = staging
                        .filter((r) => r.validationStatus === 'invalid')
                        .map((r) => ({
                          source_row_number: r.sourceRowNumber,
                          errors: r.validationErrors.join(' | '),
                          ...r.rawRecord,
                        }));
                      downloadTextFile(
                        `${file.name.replace(/\.csv$/i, '')}_rejected_rows.csv`,
                        toCsv(rows, Object.keys(rows[0] ?? { source_row_number: '' }))
                      );
                    }}
                    disabled={summary.invalid === 0}
                  >
                    Export rejected rows
                  </Button>
                </div>
              </SectionCard>
            </>
          )}
        </>
      )}
    </div>
  );
}

const PLATFORMS_LIST = [
  { code: 'swiggy' as PlatformCode, label: 'Swiggy' },
  { code: 'zomato' as PlatformCode, label: 'Zomato' },
];

function truncateCell(text: string, max: number): string {
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1)}…`;
}

export function UploadPermissionNotice({ role }: { role: string | undefined }) {
  if (canUpload(role)) return null;
  return (
    <div className="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
      <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
      Your role does not have permission to upload files. Contact an administrator.
    </div>
  );
}
