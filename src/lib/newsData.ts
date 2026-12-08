import { ClinicalDispatch, OutbreakMetric } from './types';

export const EPIDEMIC_WATCH_BANNER = {
  level: 'DEMO ADVISORY NOTICE',
  pathogen: 'Sample advisories for demonstration only — not live news.',
  advisory: 'Demo Mode',
  tag: 'SAMPLE DATA',
  pdfLink: '#',
};

export const CLINICAL_METRICS: OutbreakMetric[] = [
  {
    title: 'SAMPLE ADVISORIES',
    count: 1,
    badge: 'Demo only',
    badgeType: 'info',
    subtitle: 'Sample advisories for demonstration only — not live news.',
  },
];

export const CLINICAL_DISPATCHES: ClinicalDispatch[] = [
  {
    id: 'disp-demo',
    category: 'DEMO ADVISORY',
    source: 'MediSync Demo',
    timestampAgo: 'Sample',
    verificationBadge: 'Sample Data',
    title: 'Sample advisories for demonstration only — not live news.',
    summary:
      'Live clinical news and outbreak feeds are disabled in this free-only demo build. Connect a verified public health feed in a future release.',
    actionButtonText: 'Demo Notice',
    actionButtonType: 'outline',
  },
];

export const TRUST_MATRIX: { name: string; score: string }[] = [
  { name: 'Demo Mode', score: 'Sample data only' },
];

export const TRENDING_VECTORS: string[] = [];
