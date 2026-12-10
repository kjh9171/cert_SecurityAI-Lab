import { Hono } from 'hono';
import { serveStatic } from '@hono/node-server/serve-static';
import { readFile } from 'node:fs/promises';
import health from './routes/health.js';
import auth from './routes/auth.js';
import users from './routes/users.js';
import user from './routes/user.js';
import dashboard from './routes/dashboard.js';
import notifications from './routes/notifications.js';
import assets from './routes/assets.js';
import scan from './routes/scan.js';
import reports from './routes/reports.js';
import gap from './routes/gap.js';
import gapAnalysis from './routes/gap-analysis.js';
import manual from './routes/manual.js';
import manuals from './routes/manuals.js';
import ismsManuals from './routes/isms-manuals.js';
import grcRisk from './routes/grc-risk.js';
import grcScan from './routes/grc-scan.js';
import grcPolicy from './routes/grc-policy.js';
import grcEvidence from './routes/grc-evidence.js';
import grcCopilot from './routes/grc-copilot.js';
import training from './routes/training.js';
import payments from './routes/payments.js';
import adminIsmsSpecs from './routes/admin-isms-specs.js';
import adminScripts from './routes/admin-scripts.js';
import adminTrainingVideos from './routes/admin-training-videos.js';
import adminTrainingReviews from './routes/admin-training-reviews.js';
import {
  adminLogs,
  adminHealth,
  adminAnomalies,
  adminAiUsage,
  adminStats,
} from './routes/admin-monitoring.js';
import {
  adminNetworkTopology,
  adminFeatureFlags,
  adminPageAccess,
  adminLawWatch,
} from './routes/admin-operations.js';
import { adminFinalize, adminBulkDeleteScans, adminYoutubeSearch } from './routes/admin-jobs.js';
import admin from './routes/admin.js';
import notices from './routes/notices.js';
import contact from './routes/contact.js';
import inquiries from './routes/inquiries.js';
import compliance from './routes/compliance.js';
import checklist from './routes/checklist.js';
import isms from './routes/isms.js';
import ismsspec from './routes/ismsspec.js';
import evaluations from './routes/evaluations.js';
import exchangeRate from './routes/exchange-rate.js';
import networkDiagram from './routes/network-diagram.js';
import cve from './routes/cve.js';
import organizations from './routes/organizations.js';
import org from './routes/org.js';
import upload from './routes/upload.js';
import uploads from './routes/uploads.js';
import diagnostics from './routes/diagnostics.js';
import diagnose from './routes/diagnose.js';
import changePassword from './routes/change-password.js';
import webhooks from './routes/webhooks.js';
import scripts from './routes/scripts.js';
import unifiedView from './routes/unified-view.js';
import adminIsmsManuals from './routes/admin-isms-manuals.js';
import ai from './routes/ai.js';
import vulnerabilities from './routes/vulnerabilities.js';
import metrics from './routes/metrics.js';
import securityWorkspace from './routes/security-workspace.js';

const app = new Hono();

app.onError((error, c) => {
  console.error('[server] unhandled error:', error);
  return c.json({ error: '서버 오류가 발생했습니다.' }, 500);
});

app.notFound((c) => c.json({ error: '요청한 경로를 찾을 수 없습니다.' }, 404));

app.route('/api/health', health);
app.route('/api/auth', auth);
app.route('/api/users', users);
app.route('/api/user', user);
app.route('/api/dashboard', dashboard);
app.route('/api/notifications', notifications);
app.route('/api/assets', assets);
app.route('/api/scan', scan);
app.route('/api/reports', reports);
app.route('/api/gap', gap);
app.route('/api/gap-analysis', gapAnalysis);
app.route('/api/manual', manual);
app.route('/api/manuals', manuals);
app.route('/api/isms-manuals', ismsManuals);
app.route('/api/grc/risk', grcRisk);
app.route('/api/grc/scan', grcScan);
app.route('/api/grc/policy', grcPolicy);
app.route('/api/grc/evidence', grcEvidence);
app.route('/api/grc-copilot', grcCopilot);
app.route('/api/training', training);
app.route('/api/payments', payments);
app.route('/api/admin/isms-specs', adminIsmsSpecs);
app.route('/api/admin/scripts', adminScripts);
app.route('/api/admin/training-videos', adminTrainingVideos);
app.route('/api/admin/training-reviews', adminTrainingReviews);
app.route('/api/admin/logs', adminLogs);
app.route('/api/admin/health', adminHealth);
app.route('/api/admin/anomalies', adminAnomalies);
app.route('/api/admin/ai-usage', adminAiUsage);
app.route('/api/admin/stats', adminStats);
app.route('/api/admin/network-topology', adminNetworkTopology);
app.route('/api/admin/feature-flags', adminFeatureFlags);
app.route('/api/admin/page-access', adminPageAccess);
app.route('/api/admin/law-watch', adminLawWatch);
app.route('/api/admin/finalize', adminFinalize);
app.route('/api/admin/bulk-delete-scans', adminBulkDeleteScans);
app.route('/api/admin/youtube/search', adminYoutubeSearch);
// 정확한 /api/admin 경로만 담당 (하위 prefix 라우터보다 마지막에 등록)
app.route('/api/admin', admin);
app.route('/api/notices', notices);
app.route('/api/contact', contact);
app.route('/api/inquiries', inquiries);
app.route('/api/compliance', compliance);
app.route('/api/checklist', checklist);
app.route('/api/isms', isms);
app.route('/api/ismsspec', ismsspec);
app.route('/api/evaluations', evaluations);
app.route('/api/exchange-rate', exchangeRate);
app.route('/api/network-diagram', networkDiagram);
app.route('/api/cve', cve);
app.route('/api/organizations', organizations);
app.route('/api/org', org);
app.route('/api/upload', upload);
app.route('/api/uploads', uploads);
app.route('/api/diagnostics', diagnostics);
app.route('/api/diagnose', diagnose);
app.route('/api/change-password', changePassword);
app.route('/api/webhooks', webhooks);
app.route('/api/scripts', scripts);
app.route('/api/unified-view', unifiedView);
app.route('/api/admin/isms-manuals', adminIsmsManuals);
app.route('/api/ai', ai);
app.route('/api/vulnerabilities', vulnerabilities);
app.route('/api/metrics', metrics);
app.route('/api/security-workspace', securityWorkspace);

// Docker/자체 호스팅: Vite 빌드 산출물(web/dist)을 같은 서버에서 서빙한다.
// (Vercel 배포에서는 web 서비스가 정적 파일을 담당하므로 이 블록은 비활성)
const staticRoot = process.env.SERVE_STATIC_DIR;
if (staticRoot) {
  app.use('/*', serveStatic({ root: staticRoot }));
  app.get('*', async (c, next) => {
    if (c.req.path.startsWith('/api/')) return next();
    try {
      const html = await readFile(`${staticRoot}/index.html`, 'utf8');
      return c.html(html);
    } catch {
      return next();
    }
  });
}

export default app;
