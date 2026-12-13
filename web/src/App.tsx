import React, { Suspense, lazy } from 'react';
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { useSession } from '@/lib/auth-client';
import { AppLayout } from '@/components/layout/AppLayout';
import AdminLayout from '@/components/admin/AdminLayout';

// ── Public pages ─────────────────────────────────────────────
const HomePage = lazy(() => import('@/app/page'));
const LoginPage = lazy(() => import('@/app/auth/login/page'));
const RegisterPage = lazy(() => import('@/app/auth/register/page'));
const ResetPasswordPage = lazy(() => import('@/app/auth/reset-password/page'));
const VerifyEmailPage = lazy(() => import('@/app/auth/verify-email/page'));
const UpdatePasswordPage = lazy(() => import('@/app/auth/update-password/page'));
const ChangePasswordPage = lazy(() => import('@/app/auth/change-password/page'));
const NewPasswordPage = lazy(() => import('@/app/auth/new-password/page'));
const NoticesPage = lazy(() => import('@/app/notices/page'));
const PricingComparisonPage = lazy(() => import('@/app/pricing-comparison/page'));
const PrivacyPage = lazy(() => import('@/app/privacy/page'));
const TermsPage = lazy(() => import('@/app/terms/page'));
const ContactPage = lazy(() => import('@/app/contact/page'));

// ── Authenticated app pages ─────────────────────────────────
const DashboardPage = lazy(() => import('@/app/(app)/dashboard/page'));
const DashboardNoticesPage = lazy(() => import('@/app/(app)/dashboard/notices/page'));
const IsmsSpecPage = lazy(() => import('@/app/(app)/dashboard/ismsspec/page'));
const IsmsSpecDetailPage = lazy(() => import('@/app/(app)/dashboard/ismsspec/[controlId]/page'));
const AssetsPage = lazy(() => import('@/app/(app)/assets/page'));
const NetworkDiagramPage = lazy(() => import('@/app/(app)/assets/network-diagram/page'));
const ScanResultsPage = lazy(() => import('@/app/(app)/scan/results/page'));
const ReportsPage = lazy(() => import('@/app/(app)/reports/page'));
const GapPage = lazy(() => import('@/app/(app)/gap/page'));
const GapManualsPage = lazy(() => import('@/app/(app)/gap/isms-manuals/page'));
const ManualPage = lazy(() => import('@/app/(app)/manual/page'));
const ManualReviewPage = lazy(() => import('@/app/(app)/manual/review/page'));
const ManualReviewDetailPage = lazy(() => import('@/app/(app)/manual/review/[id]/page'));
const RiskAssessmentPage = lazy(() => import('@/app/(app)/risk-assessment/page'));
const ChecklistPage = lazy(() => import('@/app/(app)/checklist/page'));
const DiagnosticsPage = lazy(() => import('@/app/(app)/diagnostics/[id]/page'));
const GrcPage = lazy(() => import('@/app/(app)/grc/page'));
const SettingsPage = lazy(() => import('@/app/(app)/settings/page'));
const MyPage = lazy(() => import('@/app/(app)/my-page/page'));
const OnboardingPage = lazy(() => import('@/app/(app)/onboarding/page'));
const UnifiedReportPage = lazy(() => import('@/app/(app)/unified-report/page'));
const AppPricingPage = lazy(() => import('@/app/(app)/pricing/page'));
const DiagnosisPage = lazy(() => import('@/app/(app)/diagnosis/page')); // 통합 진단 화면(지연 로딩)
const BillingPage = lazy(() => import('@/app/(app)/billing/page')); // 계좌이체 결제 화면
const AdminBankTransfersPage = lazy(() => import('@/app/admin/bank-transfers/page')); // 관리자 입금 확인 화면
const TrainingPage = lazy(() => import('@/app/(app)/training/page'));
const InquiryPage = lazy(() => import('@/app/(app)/inquiry/page'));
const ContactMinePage = lazy(() => import('@/app/(app)/contact/mine/page'));

// ── Admin pages ─────────────────────────────────────────────
const AdminHomePage = lazy(() => import('@/app/admin/page'));
const AdminAssetsPage = lazy(() => import('@/app/admin/assets/page'));
const AdminCompliancePage = lazy(() => import('@/app/admin/compliance/page'));
const AdminCvePage = lazy(() => import('@/app/admin/cve/page'));
const AdminInquiriesPage = lazy(() => import('@/app/admin/inquiries/page'));
const AdminIsmsManualsPage = lazy(() => import('@/app/admin/isms-manuals/page'));
const AdminIsmsReviewPage = lazy(() => import('@/app/admin/isms-review/page'));
const AdminIsmsSpecsPage = lazy(() => import('@/app/admin/isms-specs/page'));
const AdminIsmsSpecReviewPage = lazy(() => import('@/app/admin/isms-specs/[id]/review/page'));
const AdminManualsPage = lazy(() => import('@/app/admin/manuals/page'));
const AdminNetworkTopologyPage = lazy(() => import('@/app/admin/network-topology/page'));
const AdminNoticesPage = lazy(() => import('@/app/admin/notices/page'));
const AdminPaymentsPage = lazy(() => import('@/app/admin/payments/page'));
const AdminScansPage = lazy(() => import('@/app/admin/scans/page'));
const AdminScriptsPage = lazy(() => import('@/app/admin/scripts/page'));
const AdminTrainingVideosPage = lazy(() => import('@/app/admin/training-videos/page'));
const AdminUsersPage = lazy(() => import('@/app/admin/users/page'));

function LoadingScreen() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-[#09090B] px-8">
      <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#7B7B7D]">CERT SecurityAI Lab</p>
      <div className="h-6 w-6 animate-spin rounded-full border border-white/20 border-t-white" />
      <p className="text-sm text-[#A1A1AA]">로딩 중...</p>
    </div>
  );
}

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { data, status } = useSession();
  const location = useLocation();

  if (status === 'loading') return <LoadingScreen />;
  if (!data) return <Navigate to="/auth/login" replace state={{ from: location.pathname }} />;
  return <>{children}</>;
}

function AppLayoutRoute() {
  return (
    <AppLayout>
      <Outlet />
    </AppLayout>
  );
}

function AdminLayoutRoute() {
  return (
    <AdminLayout>
      <Outlet />
    </AdminLayout>
  );
}

function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#09090B] px-8 text-center">
      <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#7B7B7D]">404</p>
      <h1 className="text-2xl font-medium text-[#EDEDEF]">페이지를 찾을 수 없습니다.</h1>
      <a href={import.meta.env.BASE_URL} className="text-sm text-[#A1A1AA] underline underline-offset-4 hover:text-[#EDEDEF]">
        홈으로 돌아가기
      </a>
    </div>
  );
}

export default function App() {
  return (
    <Suspense fallback={<LoadingScreen />}>
      <Routes>
        {/* Public */}
        <Route path="/" element={<HomePage />} />
        <Route path="/auth/login" element={<LoginPage />} />
        <Route path="/auth/register" element={<RegisterPage />} />
        <Route path="/auth/reset-password" element={<ResetPasswordPage />} />
        <Route path="/auth/verify-email" element={<VerifyEmailPage />} />
        <Route path="/auth/update-password" element={<UpdatePasswordPage />} />
        <Route path="/auth/change-password" element={<ChangePasswordPage />} />
        <Route path="/auth/new-password" element={<NewPasswordPage />} />
        <Route path="/notices" element={<NoticesPage />} />
        <Route path="/pricing-comparison" element={<PricingComparisonPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/terms" element={<TermsPage />} />
        <Route path="/contact" element={<ContactPage />} />

        {/* Authenticated app shell */}
        <Route
          element={
            <RequireAuth>
              <AppLayoutRoute />
            </RequireAuth>
          }
        >
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/dashboard/notices" element={<DashboardNoticesPage />} />
          <Route path="/dashboard/ismsspec" element={<IsmsSpecPage />} />
          <Route path="/dashboard/ismsspec/:controlId" element={<IsmsSpecDetailPage />} />
          {/* 기존 메뉴 경로를 유지하면서 문서에 정의된 대시보드 하위 URL도 수용한다. */}
          <Route path="/dashboard/profile" element={<Navigate to="/my-page" replace />} />
          <Route path="/dashboard/assets" element={<Navigate to="/assets" replace />} />
          <Route path="/dashboard/scan" element={<Navigate to="/scan" replace />} />
          <Route path="/dashboard/reports" element={<Navigate to="/reports" replace />} />
          <Route path="/dashboard/ai-console" element={<Navigate to="/grc" replace />} />
          <Route path="/dashboard/soa" element={<Navigate to="/gap" replace />} />
          <Route path="/dashboard/risk" element={<Navigate to="/risk-assessment" replace />} />
          <Route path="/dashboard/integrated-report" element={<Navigate to="/unified-report" replace />} />
          <Route path="/dashboard/checklist" element={<Navigate to="/checklist" replace />} />
          <Route path="/assets" element={<AssetsPage />} />
          <Route path="/diagnosis" element={<DiagnosisPage />} />{/* 전체 자산 진단 */}
          <Route path="/billing" element={<BillingPage />} />{/* 계좌이체 결제 */}
          <Route path="/assets/network-diagram" element={<NetworkDiagramPage />} />
          <Route path="/scan" element={<Navigate to="/diagnosis" replace />} />{/* 브라우저에만 저장하던 업로드 경로를 서버 저장 화면으로 통합 */}
          <Route path="/scan/results" element={<ScanResultsPage />} />
          <Route path="/reports" element={<ReportsPage />} />
          <Route path="/gap" element={<GapPage />} />
          <Route path="/gap/isms-manuals" element={<GapManualsPage />} />
          <Route path="/manual" element={<ManualPage />} />
          <Route path="/manual/review" element={<ManualReviewPage />} />
          <Route path="/manual/review/:id" element={<ManualReviewDetailPage />} />
          <Route path="/risk-assessment" element={<RiskAssessmentPage />} />
          <Route path="/checklist" element={<ChecklistPage />} />
          <Route path="/diagnostics/:id" element={<DiagnosticsPage />} />
          <Route path="/grc" element={<GrcPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/my-page" element={<MyPage />} />
          <Route path="/onboarding" element={<OnboardingPage />} />
          <Route path="/unified-report" element={<UnifiedReportPage />} />
          <Route path="/pricing" element={<AppPricingPage />} />
          <Route path="/training" element={<TrainingPage />} />
          <Route path="/inquiry" element={<InquiryPage />} />
          <Route path="/contact/mine" element={<ContactMinePage />} />
        </Route>

        {/* Admin */}
        <Route
          element={
            <RequireAuth>
              <AdminLayoutRoute />
            </RequireAuth>
          }
        >
          <Route path="/admin" element={<AdminHomePage />} />
          <Route path="/admin/bank-transfers" element={<AdminBankTransfersPage />} />{/* 입금 확인 */}
          <Route path="/admin/assets" element={<AdminAssetsPage />} />
          <Route path="/admin/compliance" element={<AdminCompliancePage />} />
          <Route path="/admin/cve" element={<AdminCvePage />} />
          <Route path="/admin/inquiries" element={<AdminInquiriesPage />} />
          <Route path="/admin/isms-manuals" element={<AdminIsmsManualsPage />} />
          <Route path="/admin/isms-review" element={<AdminIsmsReviewPage />} />
          <Route path="/admin/isms-specs" element={<AdminIsmsSpecsPage />} />
          <Route path="/admin/isms-specs/:id/review" element={<AdminIsmsSpecReviewPage />} />
          <Route path="/admin/manuals" element={<AdminManualsPage />} />
          <Route path="/admin/network-topology" element={<AdminNetworkTopologyPage />} />
          <Route path="/admin/notices" element={<AdminNoticesPage />} />
          <Route path="/admin/payments" element={<AdminPaymentsPage />} />
          <Route path="/admin/scans" element={<AdminScansPage />} />
          <Route path="/admin/scripts" element={<AdminScriptsPage />} />
          <Route path="/admin/training-videos" element={<AdminTrainingVideosPage />} />
          <Route path="/admin/users" element={<AdminUsersPage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}
