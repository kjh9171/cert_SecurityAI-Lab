// API 서버 진입점: 보안 미들웨어 → 라우터 등록 → 정적 파일 순서로 구성한다
import { Hono } from 'hono'; // 웹 프레임워크
import { serveStatic } from '@hono/node-server/serve-static'; // 자체 호스팅용 정적 파일 서빙
import { readFile } from 'node:fs/promises'; // SPA index.html 읽기
import { authRateLimiter } from './lib/rate-limit.js'; // 인증 경로 요청 제한
import health from './routes/health.js'; // health 라우터
import auth from './routes/auth.js'; // auth 라우터
import users from './routes/users.js'; // users 라우터
import user from './routes/user.js'; // user 라우터
import dashboard from './routes/dashboard.js'; // dashboard 라우터
import notifications from './routes/notifications.js'; // notifications 라우터
import assets from './routes/assets.js'; // assets 라우터
import scan from './routes/scan.js'; // scan 라우터
import reports from './routes/reports.js'; // reports 라우터
import gap from './routes/gap.js'; // gap 라우터
import gapAnalysis from './routes/gap-analysis.js'; // gap-analysis 라우터
import manual from './routes/manual.js'; // manual 라우터
import manuals from './routes/manuals.js'; // manuals 라우터
import ismsManuals from './routes/isms-manuals.js'; // isms-manuals 라우터
import grcRisk from './routes/grc-risk.js'; // grc-risk 라우터
import grcScan from './routes/grc-scan.js'; // grc-scan 라우터
import grcPolicy from './routes/grc-policy.js'; // grc-policy 라우터
import grcEvidence from './routes/grc-evidence.js'; // grc-evidence 라우터
import grcCopilot from './routes/grc-copilot.js'; // grc-copilot 라우터
import training from './routes/training.js'; // training 라우터
import payments from './routes/payments.js'; // payments 라우터
import adminIsmsSpecs from './routes/admin-isms-specs.js'; // admin-isms-specs 라우터
import adminScripts from './routes/admin-scripts.js'; // admin-scripts 라우터
import adminTrainingVideos from './routes/admin-training-videos.js'; // admin-training-videos 라우터
import adminTrainingReviews from './routes/admin-training-reviews.js'; // admin-training-reviews 라우터
import admin from './routes/admin.js'; // admin 라우터
import notices from './routes/notices.js'; // notices 라우터
import contact from './routes/contact.js'; // contact 라우터
import inquiries from './routes/inquiries.js'; // inquiries 라우터
import compliance from './routes/compliance.js'; // compliance 라우터
import checklist from './routes/checklist.js'; // checklist 라우터
import isms from './routes/isms.js'; // isms 라우터
import ismsspec from './routes/ismsspec.js'; // ismsspec 라우터
import evaluations from './routes/evaluations.js'; // evaluations 라우터
import exchangeRate from './routes/exchange-rate.js'; // exchange-rate 라우터
import networkDiagram from './routes/network-diagram.js'; // network-diagram 라우터
import cve from './routes/cve.js'; // cve 라우터
import organizations from './routes/organizations.js'; // organizations 라우터
import org from './routes/org.js'; // org 라우터
import upload from './routes/upload.js'; // upload 라우터
import uploads from './routes/uploads.js'; // uploads 라우터
import diagnostics from './routes/diagnostics.js'; // diagnostics 라우터
import diagnose from './routes/diagnose.js'; // diagnose 라우터
import changePassword from './routes/change-password.js'; // change-password 라우터
import webhooks from './routes/webhooks.js'; // webhooks 라우터
import scripts from './routes/scripts.js'; // scripts 라우터
import unifiedView from './routes/unified-view.js'; // unified-view 라우터
import adminIsmsManuals from './routes/admin-isms-manuals.js'; // admin-isms-manuals 라우터
import ai from './routes/ai.js'; // ai 라우터
import vulnerabilities from './routes/vulnerabilities.js'; // vulnerabilities 라우터
import metrics from './routes/metrics.js'; // metrics 라우터
import securityWorkspace from './routes/security-workspace.js'; // security-workspace 라우터
import diagnosis from './routes/diagnosis.js'; // diagnosis 라우터
import bankTransfer from './routes/bank-transfer.js'; // bank-transfer 라우터
import agentKeys from './routes/agent-keys.js'; // agent-keys 라우터
import { adminLogs, adminHealth, adminAnomalies, adminAiUsage, adminStats } from './routes/admin-monitoring.js'; // admin-monitoring의 하위 라우터 묶음
import { adminNetworkTopology, adminFeatureFlags, adminPageAccess, adminLawWatch } from './routes/admin-operations.js'; // admin-operations의 하위 라우터 묶음
import { adminFinalize, adminBulkDeleteScans, adminYoutubeSearch } from './routes/admin-jobs.js'; // admin-jobs의 하위 라우터 묶음

const app = new Hono(); // 애플리케이션 인스턴스

app.onError((error, c) => { // 처리되지 않은 예외의 공통 응답
  console.error('[server] unhandled error:', error); // 원인은 서버 로그에만 남긴다
  return c.json({ error: '서버 오류가 발생했습니다.' }, 500); // 내부 정보 비노출
}); // 예외 처리 끝

app.notFound((c) => c.json({ error: '요청한 경로를 찾을 수 없습니다.' }, 404)); // 없는 경로 응답

const AUTH_LIMITED = ['/api/auth/login', '/api/auth/register', '/api/auth/reset-password', '/api/auth/resend-verification', '/api/auth/update-password']; // 대입·메일 남용 대상 경로
for (const path of AUTH_LIMITED) app.use(path, authRateLimiter); // IP·경로별 15분 10회(다중 인스턴스는 REDIS_URL 필요)

const ROUTES: Array<[string, Hono]> = [ // 경로와 라우터 표(등록 순서가 우선순위)
  ['/api/health', health], // /api/health 요청 처리
  ['/api/auth', auth], // /api/auth 요청 처리
  ['/api/users', users], // /api/users 요청 처리
  ['/api/user', user], // /api/user 요청 처리
  ['/api/dashboard', dashboard], // /api/dashboard 요청 처리
  ['/api/notifications', notifications], // /api/notifications 요청 처리
  ['/api/assets', assets], // /api/assets 요청 처리
  ['/api/scan', scan], // /api/scan 요청 처리
  ['/api/reports', reports], // /api/reports 요청 처리
  ['/api/gap', gap], // /api/gap 요청 처리
  ['/api/gap-analysis', gapAnalysis], // /api/gap-analysis 요청 처리
  ['/api/manual', manual], // /api/manual 요청 처리
  ['/api/manuals', manuals], // /api/manuals 요청 처리
  ['/api/isms-manuals', ismsManuals], // /api/isms-manuals 요청 처리
  ['/api/grc/risk', grcRisk], // /api/grc/risk 요청 처리
  ['/api/grc/scan', grcScan], // /api/grc/scan 요청 처리
  ['/api/grc/policy', grcPolicy], // /api/grc/policy 요청 처리
  ['/api/grc/evidence', grcEvidence], // /api/grc/evidence 요청 처리
  ['/api/grc-copilot', grcCopilot], // /api/grc-copilot 요청 처리
  ['/api/training', training], // /api/training 요청 처리
  ['/api/payments', payments], // /api/payments 요청 처리
  ['/api/admin/isms-specs', adminIsmsSpecs], // /api/admin/isms-specs 요청 처리
  ['/api/admin/scripts', adminScripts], // /api/admin/scripts 요청 처리
  ['/api/admin/training-videos', adminTrainingVideos], // /api/admin/training-videos 요청 처리
  ['/api/admin/training-reviews', adminTrainingReviews], // /api/admin/training-reviews 요청 처리
  ['/api/admin/logs', adminLogs], // /api/admin/logs 요청 처리
  ['/api/admin/health', adminHealth], // /api/admin/health 요청 처리
  ['/api/admin/anomalies', adminAnomalies], // /api/admin/anomalies 요청 처리
  ['/api/admin/ai-usage', adminAiUsage], // /api/admin/ai-usage 요청 처리
  ['/api/admin/stats', adminStats], // /api/admin/stats 요청 처리
  ['/api/admin/network-topology', adminNetworkTopology], // /api/admin/network-topology 요청 처리
  ['/api/admin/feature-flags', adminFeatureFlags], // /api/admin/feature-flags 요청 처리
  ['/api/admin/page-access', adminPageAccess], // /api/admin/page-access 요청 처리
  ['/api/admin/law-watch', adminLawWatch], // /api/admin/law-watch 요청 처리
  ['/api/admin/finalize', adminFinalize], // /api/admin/finalize 요청 처리
  ['/api/admin/bulk-delete-scans', adminBulkDeleteScans], // /api/admin/bulk-delete-scans 요청 처리
  ['/api/admin/youtube/search', adminYoutubeSearch], // /api/admin/youtube/search 요청 처리
  ['/api/notices', notices], // /api/notices 요청 처리
  ['/api/contact', contact], // /api/contact 요청 처리
  ['/api/inquiries', inquiries], // /api/inquiries 요청 처리
  ['/api/compliance', compliance], // /api/compliance 요청 처리
  ['/api/checklist', checklist], // /api/checklist 요청 처리
  ['/api/isms', isms], // /api/isms 요청 처리
  ['/api/ismsspec', ismsspec], // /api/ismsspec 요청 처리
  ['/api/evaluations', evaluations], // /api/evaluations 요청 처리
  ['/api/exchange-rate', exchangeRate], // /api/exchange-rate 요청 처리
  ['/api/network-diagram', networkDiagram], // /api/network-diagram 요청 처리
  ['/api/cve', cve], // /api/cve 요청 처리
  ['/api/organizations', organizations], // /api/organizations 요청 처리
  ['/api/org', org], // /api/org 요청 처리
  ['/api/upload', upload], // /api/upload 요청 처리
  ['/api/uploads', uploads], // /api/uploads 요청 처리
  ['/api/diagnostics', diagnostics], // /api/diagnostics 요청 처리
  ['/api/diagnose', diagnose], // /api/diagnose 요청 처리
  ['/api/change-password', changePassword], // /api/change-password 요청 처리
  ['/api/webhooks', webhooks], // /api/webhooks 요청 처리
  ['/api/scripts', scripts], // /api/scripts 요청 처리
  ['/api/unified-view', unifiedView], // /api/unified-view 요청 처리
  ['/api/admin/isms-manuals', adminIsmsManuals], // /api/admin/isms-manuals 요청 처리
  ['/api/ai', ai], // /api/ai 요청 처리
  ['/api/vulnerabilities', vulnerabilities], // /api/vulnerabilities 요청 처리
  ['/api/metrics', metrics], // /api/metrics 요청 처리
  ['/api/security-workspace', securityWorkspace], // /api/security-workspace 요청 처리
  ['/api/diagnosis', diagnosis], // /api/diagnosis 요청 처리
  ['/api/bank-transfer', bankTransfer], // /api/bank-transfer 요청 처리
  ['/api/agent-keys', agentKeys], // /api/agent-keys 요청 처리
  ['/api/admin', admin], // /api/admin 요청 처리 (하위 admin 라우터보다 뒤에 둔다)
]; // 표 끝
for (const [path, router] of ROUTES) app.route(path, router); // 일괄 등록

const staticRoot = process.env.SERVE_STATIC_DIR; // Docker 자체 호스팅일 때만 설정(Vercel은 web 서비스가 담당)
if (staticRoot) { // 정적 파일 서빙 활성화
  app.use('/*', serveStatic({ root: staticRoot })); // 빌드 산출물 제공
  app.get('*', async (c, next) => { // SPA 경로 폴백
    if (c.req.path.startsWith('/api/')) return next(); // API는 HTML로 응답하지 않는다
    try { // index.html 읽기 시도
      return c.html(await readFile(`${staticRoot}/index.html`, 'utf8')); // 클라이언트 라우터가 처리
    } catch { // 빌드 산출물이 없는 경우
      return next(); // 404 처리로 넘긴다
    } // 예외 처리 끝
  }); // 폴백 끝
} // 정적 서빙 끝

export default app; // 런타임에 앱 전달
