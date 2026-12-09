import type { PdfSource } from './openPdf';

// Every PDF shipped in the app. Metro needs literal require() paths, so each one is listed here.
export const bundledPdf = {
  upperMap: { bundled: require('../../assets/docs/2026-upper.pdf'), name: '2026 Upper Level Map.pdf' },
  lowerMap: { bundled: require('../../assets/docs/2026-lower.pdf'), name: '2026 Lower Level Map.pdf' },
  report2026: { bundled: require('../../assets/docs/2026-bor.pdf'), name: '2026 Book of Reports.pdf' },
  bhhmRecommendation: { bundled: require('../../assets/docs/2026-bhhm-recommendation.pdf'), name: 'BHHM-MBCH Recommendation.pdf' },
  report2025: { bundled: require('../../assets/docs/2025-bor.pdf'), name: '2025 Book of Reports.pdf' },
  taskForce2025: { bundled: require('../../assets/docs/2025-cc-task-force-report.pdf'), name: '2025 CC Task Force Report.pdf' },
  tuesdayMorning2025: { bundled: require('../../assets/docs/2025-tuesday-morning-bulletin.pdf'), name: '2025 Tuesday Morning Bulletin.pdf' },
  tuesdayAfternoon2025: { bundled: require('../../assets/docs/2025-tuesday-afternoon-bulletin.pdf'), name: '2025 Tuesday Afternoon Bulletin.pdf' },
} satisfies Record<string, PdfSource>;
