import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import type { Role } from '../types';
import { generateDemoState } from '../data/demoData';
import type {
  AppNotification,
  DemoState,
  ImportBatch,
  ImportRow,
  Opportunity,
  OpportunityNote,
  Review,
  SentimentLabel,
} from '../types';
import { normalizeTextKey } from '../lib/csv';

export interface DataStore {
  state: DemoState;
  addNotification: (n: Omit<AppNotification, 'id' | 'isRead' | 'createdAt'>) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  assignTheme: (
    reviewId: string,
    themeCode: string,
    notes: string,
    actor: { id: string; name: string }
  ) => void;
  removeThemeAssignment: (reviewId: string, actor: { id: string; name: string }) => void;
  upsertOpportunity: (
    opp: Opportunity,
    actor: { id: string; name: string },
    options?: { notifyStatusChange?: boolean; statusChanged?: boolean }
  ) => void;
  addOpportunityNote: (opportunityId: string, note: string, authorName: string) => void;
  commitImport: (payload: {
    batch: ImportBatch;
    rows: ImportRow[];
    newReviews?: Review[];
    sentimentUpdates?: {
      text: string;
      label: SentimentLabel;
      score: number | null;
      method: string | null;
      version: string | null;
    }[];
    themeUpdates?: { text: string; themeCode: string; method: string | null }[];
  }) => void;
  resetDemoData: () => void;
  clearAllData: () => void;
}

const STORAGE_KEY = 'feedbacklens-demo-state-v1';

function loadState(): DemoState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DemoState;
      if (parsed && Array.isArray(parsed.reviews)) return parsed;
    }
  } catch {
    // corrupted storage — fall through to regeneration
  }
  return generateDemoState();
}

function persist(state: DemoState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // storage full/unavailable — in-memory state still works for the session
  }
}

const DataContext = createContext<DataStore | null>(null);

export function DataProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<DemoState>(loadState);

  useEffect(() => {
    persist(state);
  }, [state]);

  const addNotification = useCallback(
    (n: Omit<AppNotification, 'id' | 'isRead' | 'createdAt'>) => {
      setState((s) => ({
        ...s,
        notifications: [
          {
            ...n,
            id: `notif-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
            isRead: false,
            createdAt: new Date().toISOString(),
          },
          ...s.notifications,
        ],
      }));
    },
    []
  );

  const markNotificationRead = useCallback((id: string) => {
    setState((s) => ({
      ...s,
      notifications: s.notifications.map((n) =>
        n.id === id ? { ...n, isRead: true } : n
      ),
    }));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setState((s) => ({
      ...s,
      notifications: s.notifications.map((n) => ({ ...n, isRead: true })),
    }));
  }, []);

  const pushAudit = (
    s: DemoState,
    entry: Omit<DemoState['auditLogs'][number], 'id' | 'createdAt'>
  ): DemoState['auditLogs'] => [
    {
      ...entry,
      id: `audit-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
      createdAt: new Date().toISOString(),
    },
    ...s.auditLogs,
  ];

  const assignTheme = useCallback<DataStore['assignTheme']>(
    (reviewId, themeCode, notes, actor) => {
      setState((s) => {
        const review = s.reviews.find((r) => r.id === reviewId);
        if (!review) return s;
        const now = new Date().toISOString();
        const updatedReviews = s.reviews.map((r) =>
          r.id === reviewId
            ? {
                ...r,
                manualThemeCode: themeCode,
                manualNotes: notes || null,
                manualAssignedBy: actor.name,
                manualAssignedAt: now,
              }
            : r
        );
        return {
          ...s,
          reviews: updatedReviews,
          auditLogs: pushAudit(s, {
            actorName: actor.name,
            action: review.manualThemeCode
              ? 'theme.manual_reassignment'
              : 'theme.manual_assignment',
            entityType: 'manual_theme_assignment',
            entityId: reviewId,
            summary: review.manualThemeCode
              ? `Changed manual theme of a review from ${review.manualThemeCode} to ${themeCode}.`
              : `Assigned manual theme ${themeCode} to a review.`,
          }),
        };
      });
    },
    []
  );

  const removeThemeAssignment = useCallback<DataStore['removeThemeAssignment']>(
    (reviewId, actor) => {
      setState((s) => {
        const review = s.reviews.find((r) => r.id === reviewId);
        if (!review) return s;
        return {
          ...s,
          reviews: s.reviews.map((r) =>
            r.id === reviewId
              ? {
                  ...r,
                  manualThemeCode: null,
                  manualNotes: null,
                  manualAssignedBy: null,
                  manualAssignedAt: null,
                }
              : r
          ),
          auditLogs: pushAudit(s, {
            actorName: actor.name,
            action: 'theme.manual_assignment_removed',
            entityType: 'manual_theme_assignment',
            entityId: reviewId,
            summary: 'Removed the manual theme assignment from a review.',
          }),
        };
      });
    },
    []
  );

  const upsertOpportunity = useCallback<DataStore['upsertOpportunity']>(
    (opp, actor, options) => {
      setState((s) => {
        const existing = s.opportunities.find((o) => o.id === opp.id);
        const now = new Date().toISOString();
        const saved: Opportunity = { ...opp, updatedAt: now };

        let notifications = s.notifications;
        if (options?.statusChanged && existing) {
          notifications = [
            {
              id: `notif-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
              title: 'Opportunity status changed',
              body: `${opp.referenceCode} "${opp.title}" moved to ${opp.status.replace('_', ' ')}.`,
              kind: 'info',
              linkPath: '/opportunities',
              isRead: false,
              createdAt: now,
            },
            ...notifications,
          ];
        }

        return {
          ...s,
          opportunities: existing
            ? s.opportunities.map((o) => (o.id === opp.id ? saved : o))
            : [saved, ...s.opportunities],
          notifications,
          auditLogs: pushAudit(s, {
            actorName: actor.name,
            action: existing ? 'opportunity.updated' : 'opportunity.created',
            entityType: 'product_opportunity',
            entityId: opp.id,
            summary: existing
              ? `Updated opportunity ${opp.referenceCode}.`
              : `Created opportunity ${opp.referenceCode}.`,
          }),
        };
      });
    },
    []
  );

  const addOpportunityNote = useCallback<DataStore['addOpportunityNote']>(
    (opportunityId, note, authorName) => {
      setState((s) => ({
        ...s,
        opportunityNotes: [
          ...s.opportunityNotes,
          {
            id: `oppnote-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
            opportunityId,
            authorName,
            note,
            createdAt: new Date().toISOString(),
          },
        ],
      }));
    },
    []
  );

  const commitImport = useCallback<DataStore['commitImport']>(
    ({ batch, rows, newReviews, sentimentUpdates, themeUpdates }) => {
      setState((s) => {
        const now = new Date().toISOString();
        const next: DemoState = {
          ...s,
          batches: [batch, ...s.batches],
          batchRows: [...s.batchRows, ...rows.map((r) => ({ ...r, batchId: batch.id }))],
          batchEvents: [
            ...s.batchEvents,
            {
              id: `ev-${batch.id}-1`,
              batchId: batch.id,
              actorName: batch.uploadedByName,
              eventType: 'created',
              fromStatus: null,
              toStatus: 'uploaded',
              details: `File ${batch.sourceFilename} uploaded (${batch.sourceRowCount} source rows, sha256 ${batch.fileSha256.slice(0, 12)}…).`,
              createdAt: batch.createdAt,
            },
            {
              id: `ev-${batch.id}-2`,
              batchId: batch.id,
              actorName: batch.uploadedByName,
              eventType: 'status_change',
              fromStatus: 'uploaded',
              toStatus: batch.status,
              details:
                batch.status === 'completed'
                  ? `${batch.importedRowCount} rows imported; ${batch.rejectedRowCount} rejected; ${batch.duplicateRowCount} duplicate candidate(s) held for review.`
                  : 'Import finished with problems.',
              createdAt: now,
            },
          ],
          auditLogs: [
            {
              id: `audit-${Date.now()}-import`,
              actorName: batch.uploadedByName,
              action: 'import.completed',
              entityType: 'import_batch',
              entityId: batch.id,
              summary: `Imported ${batch.importedRowCount} rows from ${batch.sourceFilename}.`,
              createdAt: now,
            },
            ...s.auditLogs,
          ],
          notifications: [
            {
              id: `notif-${Date.now()}-import`,
              title:
                batch.status === 'completed'
                  ? 'Import completed'
                  : 'Import needs attention',
              body:
                batch.status === 'completed'
                  ? `${batch.sourceFilename}: ${batch.importedRowCount} records imported (${batch.rejectedRowCount} rejected, ${batch.duplicateRowCount} duplicate candidates).`
                  : `${batch.sourceFilename}: validation problems need review before import.`,
              kind: batch.status === 'completed' ? 'success' : 'warning',
              linkPath: `/uploads/batch/${batch.id}`,
              isRead: false,
              createdAt: now,
            },
            ...s.notifications,
          ],
        };

        if (newReviews?.length) {
          next.reviews = [...newReviews, ...s.reviews];
        }

        if (sentimentUpdates?.length) {
          const byKey = new Map(
            sentimentUpdates.map((u) => [normalizeTextKey(u.text), u])
          );
          next.reviews = next.reviews.map((r) => {
            const u = byKey.get(normalizeTextKey(r.text));
            if (!u) return r;
            return {
              ...r,
              sentimentLabel: u.label,
              sentimentScore: u.score,
              sentimentMethod: u.method ?? 'vader',
              sentimentVersion: u.version ?? 'unspecified (imported)',
            };
          });
        }

        if (themeUpdates?.length) {
          const byKey = new Map(themeUpdates.map((u) => [normalizeTextKey(u.text), u]));
          next.reviews = next.reviews.map((r) => {
            const u = byKey.get(normalizeTextKey(r.text));
            if (!u || r.manualThemeCode) return r;
            return {
              ...r,
              historicalThemeCode: u.themeCode,
              manualNotes: r.manualNotes ?? null,
            };
          });
        }

        return next;
      });
    },
    []
  );

  const resetDemoData = useCallback(() => {
    const fresh = generateDemoState();
    setState(fresh);
    persist(fresh);
  }, []);

  const clearAllData = useCallback(() => {
    setState({
      reviews: [],
      batches: [],
      batchRows: [],
      batchEvents: [],
      opportunities: [],
      opportunityNotes: [],
      notifications: [],
      auditLogs: [],
    });
  }, []);

  const value = useMemo<DataStore>(
    () => ({
      state,
      addNotification,
      markNotificationRead,
      markAllNotificationsRead,
      assignTheme,
      removeThemeAssignment,
      upsertOpportunity,
      addOpportunityNote,
      commitImport,
      resetDemoData,
      clearAllData,
    }),
    [
      state,
      addNotification,
      markNotificationRead,
      markAllNotificationsRead,
      assignTheme,
      removeThemeAssignment,
      upsertOpportunity,
      addOpportunityNote,
      commitImport,
      resetDemoData,
      clearAllData,
    ]
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData(): DataStore {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used inside DataProvider');
  return ctx;
}

// ---- Auth ----
export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: Role;
}

interface AuthContextValue {
  user: AuthUser | null;
  signIn: (user: AuthUser) => void;
  signOut: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const AUTH_KEY = 'feedbacklens-auth-v1';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => {
    try {
      const raw = localStorage.getItem(AUTH_KEY);
      return raw ? (JSON.parse(raw) as AuthUser) : null;
    } catch {
      return null;
    }
  });

  const signIn = useCallback((u: AuthUser) => {
    localStorage.setItem(AUTH_KEY, JSON.stringify(u));
    setUser(u);
  }, []);

  const signOut = useCallback(() => {
    localStorage.removeItem(AUTH_KEY);
    setUser(null);
  }, []);

  const value = useMemo(() => ({ user, signIn, signOut }), [user, signIn, signOut]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
