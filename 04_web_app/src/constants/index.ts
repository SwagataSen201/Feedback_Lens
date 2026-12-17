import type {
  BatchStatus,
  BatchType,
  OpportunityStatus,
  PlatformCode,
  Priority,
} from '../types';

export const PLATFORMS: { code: PlatformCode; label: string }[] = [
  { code: 'swiggy', label: 'Swiggy' },
  { code: 'zomato', label: 'Zomato' },
];

export interface ThemeDef {
  code: string;
  label: string;
  shortLabel: string;
  description: string;
}

export const THEMES: ThemeDef[] = [
  {
    code: 'customer_support',
    label: 'Customer Support',
    shortLabel: 'Support',
    description:
      'Long waits, unhelpful or rude support agents, unresolved tickets and poor escalation of customer complaints.',
  },
  {
    code: 'refunds_cancellations',
    label: 'Refunds and Cancellations',
    shortLabel: 'Refunds',
    description:
      'Missing, delayed or partial refunds, cancelled orders, refund-status confusion and cancellation flow problems.',
  },
  {
    code: 'delivery_issues',
    label: 'Delivery Issues',
    shortLabel: 'Delivery',
    description:
      'Late deliveries, wrong delivery-time estimates, missing delay notifications and premature "delivered" statuses.',
  },
  {
    code: 'food_quality_accuracy',
    label: 'Food Quality and Order Accuracy',
    shortLabel: 'Food Quality',
    description:
      'Wrong or missing items, spilled packaging, stale or poor-quality food and restaurant hygiene concerns.',
  },
  {
    code: 'pricing_charges',
    label: 'Pricing and Charges',
    shortLabel: 'Pricing',
    description:
      'Hidden fees, high delivery or platform charges, menu-versus-cart price differences and charge disputes.',
  },
  {
    code: 'app_technical',
    label: 'App and Technical Issues',
    shortLabel: 'App/Technical',
    description:
      'App crashes, payment failures, login problems, confusing navigation and ordering or tracking glitches.',
  },
];

export const THEME_BY_CODE: Record<string, ThemeDef> = Object.fromEntries(
  THEMES.map((t) => [t.code, t])
);

export const THEME_LABELS: Record<string, string> = Object.fromEntries(
  THEMES.map((t) => [t.code, t.label])
);

export const PRIORITIES: Priority[] = ['high', 'medium', 'low'];

export const PRIORITY_LABELS: Record<Priority, string> = {
  high: 'High',
  medium: 'Medium',
  low: 'Low',
};

export const OPPORTUNITY_STATUSES: OpportunityStatus[] = [
  'identified',
  'under_review',
  'in_progress',
  'completed',
  'archived',
];

export const STATUS_LABELS: Record<OpportunityStatus, string> = {
  identified: 'Identified',
  under_review: 'Under Review',
  in_progress: 'In Progress',
  completed: 'Completed',
  archived: 'Archived',
};

export const BATCH_TYPE_LABELS: Record<BatchType, string> = {
  review: 'Review dataset',
  sentiment: 'VADER sentiment results',
  historical_theme: 'Historical complaint-theme analysis',
};

export const BATCH_STATUS_LABELS: Record<BatchStatus, string> = {
  uploaded: 'Uploaded',
  validating: 'Validating',
  needs_review: 'Needs Review',
  importing: 'Importing',
  completed: 'Completed',
  failed: 'Failed',
};

export const SENTIMENT_LABELS: Record<string, string> = {
  positive: 'Positive',
  negative: 'Negative',
  neutral: 'Neutral',
};

export const OPP_TEMPLATES: Record<string, string[]> = {
  customer_support: [
    'Improve complaint escalation',
    'Improve visibility into issue resolution',
    'Make customer support easier to access',
  ],
  refunds_cancellations: [
    'Improve refund tracking',
    'Communicate cancellation decisions more clearly',
    'Improve refund-status notifications',
  ],
  delivery_issues: [
    'Improve delivery-time estimates',
    'Improve delay notifications',
    'Improve delivery tracking transparency',
  ],
  food_quality_accuracy: [
    'Improve order accuracy feedback',
    'Improve complaint reporting',
    'Improve restaurant quality monitoring',
  ],
  pricing_charges: [
    'Improve fee transparency',
    'Explain additional charges',
    'Improve pricing communication',
  ],
  app_technical: [
    'Improve application reliability',
    'Simplify navigation',
    'Investigate payment and ordering friction',
  ],
};

// Historical report figures from the established Power BI analysis.
// These are context figures only — they are never shown as metrics over
// imported review rows.
export const HISTORICAL_THEME_COUNTS: Record<
  PlatformCode,
  Record<string, number>
> = {
  swiggy: {
    customer_support: 21918,
    refunds_cancellations: 17281,
    delivery_issues: 14733,
    food_quality_accuracy: 4668,
    pricing_charges: 4192,
    app_technical: 1548,
  },
  zomato: {
    customer_support: 28446,
    refunds_cancellations: 21113,
    delivery_issues: 13979,
    food_quality_accuracy: 6289,
    pricing_charges: 6033,
    app_technical: 2132,
  },
};

export const HISTORICAL_SENTIMENT_COUNTS: Record<
  PlatformCode,
  Record<string, number>
> = {
  swiggy: { positive: 93975, negative: 84114, neutral: 22682 },
  zomato: { positive: 141894, negative: 98815, neutral: 24055 },
};

export const HISTORICAL_DATASET_SIZES: Record<PlatformCode, number> = {
  swiggy: 200771,
  zomato: 264764,
};

export const DEMO_BANNER_TEXT =
  'DEMO DATA — Synthetic records, not actual customer feedback.';

export function canUpload(role: string | null | undefined): boolean {
  return role === 'admin' || role === 'analyst';
}

export function canClassify(role: string | null | undefined): boolean {
  return role === 'admin' || role === 'analyst';
}

export function canManageUsers(role: string | null | undefined): boolean {
  return role === 'admin';
}

export function canEditOpportunities(role: string | null | undefined): boolean {
  return role === 'admin' || role === 'analyst';
}
