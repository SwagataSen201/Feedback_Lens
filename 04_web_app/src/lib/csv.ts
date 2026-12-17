import Papa from 'papaparse';

export interface ParsedCsv {
  headers: string[];
  rows: Record<string, string>[];
  parseErrors: string[];
}

export function parseCsv(text: string): ParsedCsv {
  const result = Papa.parse<Record<string, string>>(text, {
    header: true,
    skipEmptyLines: 'greedy',
    transformHeader: (h) => h.trim(),
  });

  const rows = (result.data || []).filter(
    (r) => r && typeof r === 'object' && Object.keys(r).length > 0
  );

  return {
    headers: result.meta?.fields ?? [],
    rows,
    parseErrors: (result.errors || []).map(
      (e) => `Row ${String((e.row ?? '?'))}: ${e.message}`
    ),
  };
}

export function toCsv(rows: Record<string, unknown>[], headers: string[]): string {
  return Papa.unparse({
    fields: headers,
    data: rows.map((r) => headers.map((h) => String(r[h] ?? ''))),
  });
}

export function sha256Sync(text: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const ch = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  return `h${(h1 >>> 0).toString(16)}${(h2 >>> 0).toString(16)}`;
}

export async function sha256Hex(text: string): Promise<string> {
  if (globalThis.crypto?.subtle) {
    const data = new TextEncoder().encode(text);
    const digest = await globalThis.crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Deterministic fallback for non-secure contexts.
  return sha256Sync(text);
}

export function chunked<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

export function downloadTextFile(
  filename: string,
  content: string,
  mime = 'text/csv'
): void {
  const blob = new Blob([content], { type: `${mime};charset=utf-8;` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function normalizeTextKey(text: string): string {
  return text.toLowerCase().replace(/\s+/g, ' ').trim();
}
