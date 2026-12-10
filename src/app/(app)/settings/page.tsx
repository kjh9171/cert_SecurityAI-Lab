'use client';
import { useState, useEffect } from 'react';
import { useSession } from '@/lib/auth-client';
import { Card } from '@/app/(app)/ui/Card';
import { Button } from '@/app/(app)/ui/Button';
import { Badge } from '@/app/(app)/ui/Badge';
import { PageHeader } from '@/components/ui/PageHeader';
import { PRICING, formatPlanPrice, type PlanType } from '@/lib/pricing';
import toast from 'react-hot-toast';

interface UserData {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
  plan: string;
  company: string | null;
  phone: string | null;
  createdAt: string;
}

interface SubscriptionData {
  id: string;
  plan: string;
  paymentStatus: string;
  amount: number | null;
  currency: string;
  startedAt: string | null;
  expiresAt: string | null;
  createdAt: string;
}

const PLAN_BADGE_LEVEL: Record<string, 'critical' | 'high' | 'medium' | 'low' | 'neutral'> = {
  FREE: 'low',
  PRO: 'medium',
  ENTERPRISE: 'high',
};

export default function SettingsPage() {
  const { update } = useSession();
  const [user, setUser] = useState<UserData | null>(null);
  const [subscriptions, setSubscriptions] = useState<SubscriptionData[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeSection, setActiveSection] = useState<'profile' | 'password' | 'subscription' | 'delete-account'>('profile');

  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [phone, setPhone] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');

  const [deletePassword, setDeletePassword] = useState('');
  const [confirmDeletion, setConfirmDeletion] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [deleteSuccess, setDeleteSuccess] = useState('');
  const [deleting, setDeleting] = useState(false);

  const [upgradeLoading, setUpgradeLoading] = useState<PlanType | null>(null);
  const [receiptId, setReceiptId] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [confirmMessage, setConfirmMessage] = useState('');
  const [confirmError, setConfirmError] = useState('');
  const [pollingAfterUpgrade, setPollingAfterUpgrade] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [userRes, subRes] = await Promise.all([
        fetch('/api/users/me'),
        fetch('/api/payments/subscriptions'),
      ]);
      if (userRes.ok) {
        const data = await userRes.json();
        setUser(data.user);
        setName(data.user.name || '');
        setCompany(data.user.company || '');
        setPhone(data.user.phone || '');
      }
      if (subRes.ok) {
        const data = await subRes.json();
        setSubscriptions(data.subscriptions || []);
      }
    } catch (error) {
      console.error('[Settings load error]', error);
    }
    setLoading(false);
  };

  const handleUpdateProfile = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/users/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, company, phone }),
      });
      if (res.ok) {
        await update();
        loadData();
        alert('프로필이 수정되었습니다.');
      } else {
        const data = await res.json();
        alert(data.message || '수정에 실패했습니다.');
      }
    } catch {
      alert('오류가 발생했습니다.');
    }
    setSaving(false);
  };

  const handleChangePassword = async () => {
    setPasswordError('');
    setPasswordSuccess('');
    if (newPassword.length < 8) {
      setPasswordError('비밀번호는 최소 8자 이상이어야 합니다.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('새 비밀번호가 일치하지 않습니다.');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      if (res.ok) {
        setPasswordSuccess('비밀번호가 변경되었습니다.');
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      } else {
        const data = await res.json();
        setPasswordError(data.message || '비밀번호 변경에 실패했습니다.');
      }
    } catch {
      setPasswordError('오류가 발생했습니다.');
    }
    setSaving(false);
  };

  const handleDeleteAccount = async () => {
    if (!confirmDeletion) {
      setDeleteError('계정 삭제 확인을 체크해주세요.');
      return;
    }
    if (!deletePassword) {
      setDeleteError('비밀번호를 입력해주세요.');
      return;
    }
    setDeleting(true);
    setDeleteError('');
    setDeleteSuccess('');
    try {
      const res = await fetch('/api/auth/delete-account', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: deletePassword, confirmDeletion: true }),
      });
      const data = await res.json();
      if (res.ok) {
        setDeleteSuccess(data.message);
        setTimeout(() => {
          window.location.href = '/auth/login';
        }, 2000);
      } else {
        setDeleteError(data.message || '계정 삭제에 실패했습니다.');
      }
    } catch {
      setDeleteError('오류가 발생했습니다.');
    }
    setDeleting(false);
  };

  const handleUpgrade = async (plan: PlanType) => {
    setUpgradeLoading(plan);
    setConfirmMessage('');
    setConfirmError('');
    try {
      const res = await fetch('/api/payments/subscriptions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.message || '업그레이드 신청에 실패했습니다.');
        return;
      }
      if (data.paypalUrl && typeof data.paypalUrl === 'string') {
        if (data.paypalUrl.startsWith('http')) {
          window.open(data.paypalUrl, '_blank', 'noopener,noreferrer');
        } else {
          window.location.href = data.paypalUrl;
        }
        // 결제 완료 후 자동 활성화를 기다리며 폴링
        setPollingAfterUpgrade(true);
        setConfirmMessage(
          data.paymentMode === 'order'
            ? 'PayPal 결제를 완료해주세요. 결제 완료 후 자동으로 플랜이 활성화됩니다 (보통 1분 이내).'
            : '결제를 완료한 뒤 아래에 거래ID를 입력해 즉시 활성화할 수 있습니다.',
        );
      } else {
        toast.success(data.message || '업그레이드 요청이 접수되었습니다.');
      }
      await loadData();
    } catch {
      toast.error('업그레이드 처리 중 오류가 발생했습니다.');
    } finally {
      setUpgradeLoading(null);
    }
  };

  const handleConfirmPayment = async () => {
    if (!latestSub) return;
    setConfirming(true);
    setConfirmError('');
    setConfirmMessage('');
    try {
      const res = await fetch('/api/payments/subscriptions/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subscriptionId: latestSub.id, paymentId: receiptId.trim() || undefined }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setConfirmMessage(data.message || '결제가 확인되어 플랜이 활성화되었습니다.');
        toast.success(data.message || '결제 확인 완료!');
        setReceiptId('');
        await update();
        await loadData();
      } else {
        setConfirmError(data.message || '결제 확인에 실패했습니다.');
        toast.error(data.message || '결제 확인에 실패했습니다.');
      }
    } catch {
      setConfirmError('서버 오류가 발생했습니다.');
    } finally {
      setConfirming(false);
    }
  };

  // 업그레이드 후 구독 상태 자동 폴링 (60초)
  useEffect(() => {
    if (!pollingAfterUpgrade) return;
    let cancelled = false;
    const interval = setInterval(async () => {
      if (cancelled) return;
      try {
        const res = await fetch('/api/payments/subscriptions');
        if (!res.ok) return;
        const data = await res.json().catch(() => ({}));
        const subs = (data.subscriptions || []) as SubscriptionData[];
        const stillPending = subs.some((s) => s.paymentStatus === 'pending');
        if (!stillPending) {
          await update();
          await loadData();
          setPollingAfterUpgrade(false);
          setConfirmMessage('결제가 확인되어 플랜이 활성화되었습니다.');
        }
      } catch { /* ignore */ }
    }, 5000);
    const timeout = setTimeout(() => setPollingAfterUpgrade(false), 60_000);
    return () => { cancelled = true; clearInterval(interval); clearTimeout(timeout); };
  }, [pollingAfterUpgrade, update]);

  if (loading) {
    return <div className="flex items-center justify-center h-64"><p className="text-[#6b6b6b]">로딩 중...</p></div>;
  }

  const currentPlan = ((user?.plan || 'FREE').toUpperCase() as PlanType);
  const normalizedPlan: PlanType = currentPlan === 'PRO' || currentPlan === 'ENTERPRISE' ? currentPlan : 'FREE';
  const planTier = PRICING[normalizedPlan];
  const latestSub = subscriptions[0];
  const upgradeTargets: PlanType[] = normalizedPlan === 'FREE' ? ['PRO', 'ENTERPRISE'] : normalizedPlan === 'PRO' ? ['ENTERPRISE'] : [];

  return (
    <div className="max-w-3xl space-y-6 break-keep">
      <PageHeader
        eyebrow="SETTINGS"
        title="설정"
        description="계정 정보, 보안, 구독 상태를 관리합니다."
        items={[{ label: '설정' }]}
      />

      <div className="flex flex-wrap gap-x-6 gap-y-1 border-b border-[#e2e8f0]">
        {[
          { id: 'profile' as const, label: '개인정보' },
          { id: 'password' as const, label: '비밀번호 변경' },
          { id: 'subscription' as const, label: '구독 관리' },
          { id: 'delete-account' as const, label: '계정 탈퇴' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveSection(tab.id)}
            className={`-mb-px border-b px-0.5 py-2.5 text-[13px] transition-colors ${
              activeSection === tab.id
                ? tab.id === 'delete-account'
                  ? 'border-[#dc2626] text-[#dc2626]'
                  : 'border-[#e2e8f0] text-[#1a1a1a]'
                : 'border-transparent text-[#737373] hover:text-[#10b981]/70'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeSection === 'profile' && (
        <Card className="space-y-4">
          <h3 className="text-sm font-semibold text-[#1a1a1a]">개인정보 수정</h3>
          <div>
            <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.12em] text-[#7d7d7d]">이름</label>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} className="h-10 w-full border border-[#e2e8f0] bg-transparent px-3 text-sm text-[#1a1a1a] placeholder:text-[#9c9c9c] transition-colors focus:border-[#10b981] focus:outline-none" placeholder="이름을 입력하세요" />
          </div>
          <div>
            <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.12em] text-[#7d7d7d]">이메일</label>
            <input type="email" value={user?.email || ''} disabled className="h-10 w-full cursor-not-allowed border border-[#e2e8f0] bg-[#fafafa] px-3 text-sm text-[#888888]" />
              <p className="mt-1 text-[10px] text-[#929292]">이메일은 변경할 수 없습니다.</p>
          </div>
          <div>
            <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.12em] text-[#7d7d7d]">회사명</label>
            <input type="text" value={company} onChange={(e) => setCompany(e.target.value)} className="h-10 w-full border border-[#e2e8f0] bg-transparent px-3 text-sm text-[#1a1a1a] placeholder:text-[#9c9c9c] transition-colors focus:border-[#10b981] focus:outline-none" placeholder="회사명을 입력하세요" />
          </div>
          <div>
            <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.12em] text-[#7d7d7d]">연락처</label>
            <input type="text" value={phone} onChange={(e) => setPhone(e.target.value)} className="h-10 w-full border border-[#e2e8f0] bg-transparent px-3 text-sm text-[#1a1a1a] placeholder:text-[#9c9c9c] transition-colors focus:border-[#10b981] focus:outline-none" placeholder="연락처를 입력하세요" />
          </div>
          <div className="flex items-center gap-3 pt-2 flex-wrap">
            <span className="text-xs text-[#888888]">권한:</span>
            <Badge variant={user?.role === 'ADMIN' ? 'critical' : user?.role === 'MANAGER' ? 'high' : 'neutral'}>{user?.role}</Badge>
            <span className="text-xs text-[#888888]">플랜:</span>
            <Badge variant={PLAN_BADGE_LEVEL[normalizedPlan] || 'low'}>{planTier.name} {normalizedPlan !== 'FREE' ? `(${formatPlanPrice(normalizedPlan)})` : ''}</Badge>
          </div>
          <div className="pt-2">
            <Button variant="primary" onClick={handleUpdateProfile} isLoading={saving}>저장</Button>
          </div>
        </Card>
      )}

      {activeSection === 'password' && (
        <Card className="space-y-4">
          <h3 className="text-sm font-semibold text-[#1a1a1a]">비밀번호 변경</h3>
          {passwordError && <div className="border border-[#dc2626]/30 bg-[#dc2626]/[0.06] px-4 py-2 text-sm text-[#dc2626]">{passwordError}</div>}
          {passwordSuccess && <div className="border border-emerald-500/25 bg-emerald-500/[0.06] px-4 py-2 text-sm text-emerald-600">{passwordSuccess}</div>}
          <div>
            <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.12em] text-[#7d7d7d]">현재 비밀번호</label>
            <input type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} className="h-10 w-full border border-[#e2e8f0] bg-transparent px-3 text-sm text-[#1a1a1a] placeholder:text-[#9c9c9c] transition-colors focus:border-[#10b981] focus:outline-none" />
          </div>
          <div>
            <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.12em] text-[#7d7d7d]">새 비밀번호 (최소 8자)</label>
            <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="h-10 w-full border border-[#e2e8f0] bg-transparent px-3 text-sm text-[#1a1a1a] placeholder:text-[#9c9c9c] transition-colors focus:border-[#10b981] focus:outline-none" />
          </div>
          <div>
            <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.12em] text-[#7d7d7d]">새 비밀번호 확인</label>
            <input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="h-10 w-full border border-[#e2e8f0] bg-transparent px-3 text-sm text-[#1a1a1a] placeholder:text-[#9c9c9c] transition-colors focus:border-[#10b981] focus:outline-none" />
          </div>
          <div className="pt-2">
            <Button variant="primary" onClick={handleChangePassword} isLoading={saving}>비밀번호 변경</Button>
          </div>
        </Card>
      )}

      {activeSection === 'subscription' && (
        <Card className="space-y-4">
          <h3 className="text-sm font-semibold text-[#1a1a1a]">구독 관리</h3>

          <div className="border border-[#e2e8f0] bg-[#fafafa] p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-[#6b6b6b]">현재 플랜</span>
              <Badge variant={PLAN_BADGE_LEVEL[normalizedPlan] || 'low'}>{planTier.name}</Badge>
            </div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-[#6b6b6b]">요금</span>
              <span className="text-sm text-[#1a1a1a]">{formatPlanPrice(normalizedPlan)}</span>
            </div>
            {latestSub && (
              <>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-[#6b6b6b]">최근 결제 상태</span>
                  <Badge variant={latestSub.paymentStatus === 'completed' ? 'medium' : 'low'}>{latestSub.paymentStatus}</Badge>
                </div>
                {latestSub.amount != null && (
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-[#6b6b6b]">최근 금액</span>
                    <span className="text-sm text-[#1a1a1a]">{latestSub.currency} {latestSub.amount.toLocaleString()}</span>
                  </div>
                )}
                {latestSub.expiresAt && (
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-[#6b6b6b]">만료일</span>
                    <span className="text-sm text-[#1a1a1a]">{new Date(latestSub.expiresAt).toLocaleDateString('ko-KR')}</span>
                  </div>
                )}
              </>
            )}
          </div>

          <div className="space-y-4">
            {upgradeTargets.length === 0 ? (
              <div className="border border-emerald-500/25 bg-emerald-500/[0.06] p-4 text-center">
                <p className="text-sm font-semibold text-emerald-600">최상위 플랜 이용 중</p>
                <p className="text-xs text-[#888888] mt-1">추가 업그레이드가 필요하면 영업팀에 문의해주세요.</p>
              </div>
            ) : (
              <div>
                <h4 className="mb-3 font-mono text-[10px] uppercase tracking-[0.14em] text-[#737373]">플랜 업그레이드</h4>
                <div className="grid grid-cols-1 gap-3">
                  {upgradeTargets.map((plan) => {
                    const tier = PRICING[plan];
                    return (
                      <div key={plan} className="border border-[#e2e8f0] bg-[#fafafa] p-4 transition-colors hover:border-[#10b981]/60">
                        <div className="flex items-start justify-between mb-3">
                          <div>
                            <h5 className="text-base font-semibold text-[#1a1a1a]">{tier.name}</h5>
                            <p className="text-sm text-[#6b6b6b] mt-1">{formatPlanPrice(plan)} · {tier.description}</p>
                          </div>
                          <Badge variant={plan === 'ENTERPRISE' ? 'high' : 'medium'}>{plan === 'ENTERPRISE' ? '맞춤' : '추천'}</Badge>
                        </div>
                        <ul className="space-y-1 text-xs text-[#6b6b6b] mb-4">
                          {tier.features.slice(0, 6).map((f) => (
                            <li key={f}>• {f}</li>
                          ))}
                        </ul>
                        <Button
                          variant="primary"
                          className="w-full justify-between"
                          onClick={() => handleUpgrade(plan)}
                          isLoading={upgradeLoading === plan}
                        >
                          <span>{tier.name} 업그레이드 신청</span>
                          <span>{tier.paymentUrl ? '결제/문의 진행 →' : '문의 접수 →'}</span>
                        </Button>
                        {!tier.paymentUrl && (
                          <p className="text-[11px] text-amber-600/80 mt-2">결제 링크가 설정되지 않은 경우 문의/관리자 안내를 통해 진행됩니다.</p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {(confirmMessage || confirmError) && (
              <div className={`border px-4 py-2 text-sm ${confirmError ? 'border-[#dc2626]/30 bg-[#dc2626]/[0.06] text-[#dc2626]' : 'border-emerald-500/25 bg-emerald-500/[0.06] text-emerald-600'}`}>
                {confirmError || confirmMessage}
              </div>
            )}

            {latestSub && latestSub.paymentStatus === 'pending' && (
              <div className="space-y-3 border border-[#e2e8f0] bg-[#fafafa] p-4">
                <h4 className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#555555]">결제 완료 처리</h4>
                <p className="text-xs text-[#6b6b6b]">
                  PayPal 결제를 완료했다면 자동으로 활성화됩니다 (보통 1분 이내).
                  자동 활성화가 안 되면 PayPal 거래ID를 입력해 즉시 검증·활성화할 수 있습니다.
                </p>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={receiptId}
                    onChange={(e) => setReceiptId(e.target.value)}
                    placeholder="PayPal 거래ID (Transaction ID)"
                    className="h-10 flex-1 border border-[#e2e8f0] bg-transparent px-3 text-sm text-[#1a1a1a] placeholder:text-[#9c9c9c] transition-colors focus:border-[#10b981] focus:outline-none"
                  />
                  <Button variant="primary" onClick={handleConfirmPayment} isLoading={confirming} disabled={!receiptId.trim()}>
                    거래ID로 활성화
                  </Button>
                </div>
              </div>
            )}

            {subscriptions.length > 0 && (
              <div>
                <h4 className="mb-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[#737373]">결제/구독 이력</h4>
                <div className="space-y-2">
                  {subscriptions.map((sub) => (
                    <div key={sub.id} className="flex items-center justify-between border border-[#e2e8f0] px-3 py-2">
                      <div className="flex items-center gap-2">
                        <Badge variant={sub.plan === 'ENTERPRISE' ? 'high' : sub.plan === 'PRO' ? 'medium' : 'low'}>{sub.plan}</Badge>
                        <span className="text-xs text-[#888888]">{new Date(sub.createdAt).toLocaleDateString('ko-KR')}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        {sub.amount != null && <span className="text-xs text-[#6b6b6b]">{sub.currency} {sub.amount.toLocaleString()}</span>}
                        <Badge variant={sub.paymentStatus === 'completed' ? 'medium' : sub.paymentStatus === 'pending' ? 'low' : 'critical'}>{sub.paymentStatus}</Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </Card>
      )}

      {activeSection === 'delete-account' && (
        <Card className="space-y-4 border-[#dc2626]/30">
          <div className="-m-4 mb-0 border-b border-[#dc2626]/25 bg-[#dc2626]/[0.06] p-4">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-[#dc2626]">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" /></svg>
              계정 탈퇴
            </h3>
            <p className="text-xs text-[#6b6b6b] mt-1">
              계정을 탈퇴하면 모든 개인정보와 진단 데이터가 영구적으로 삭제됩니다.
              <strong className="text-[#dc2626]"> 결제 내역은 전자상거래법 등 관련 법령에 따라 별도 보관됩니다.</strong>
            </p>
          </div>
          <div className="space-y-4 pt-2">
            {deleteSuccess && <div className="border border-emerald-500/25 bg-emerald-500/[0.06] px-4 py-2 text-sm text-emerald-600">{deleteSuccess}</div>}
            {deleteError && <div className="border border-[#dc2626]/30 bg-[#dc2626]/[0.06] px-4 py-2 text-sm text-[#dc2626]">{deleteError}</div>}
            <div>
              <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.12em] text-[#7d7d7d]">비밀번호 확인</label>
              <input type="password" value={deletePassword} onChange={(e) => setDeletePassword(e.target.value)} className="h-10 w-full border border-[#e2e8f0] bg-transparent px-3 text-sm text-[#1a1a1a] placeholder:text-[#9c9c9c] transition-colors focus:border-[#10b981] focus:outline-none" placeholder="현재 비밀번호를 입력하세요" disabled={deleting} />
            </div>
            <label className="flex items-start gap-2 cursor-pointer">
              <input type="checkbox" checked={confirmDeletion} onChange={(e) => setConfirmDeletion(e.target.checked)} className="mt-1 h-4 w-4 accent-[#dc2626]" disabled={deleting} />
              <span className="text-sm text-[#555555]">계정 탈퇴에 동의하며, 모든 데이터가 영구 삭제됨을 이해했습니다.</span>
            </label>
            <div className="pt-2">
              <Button variant="danger" onClick={handleDeleteAccount} isLoading={deleting} className="w-full">계정 영구 삭제</Button>
            </div>
            <p className="text-[10px] text-[#888888] text-center">탈퇴 후 복구는 불가능합니다. 신중하게 결정해주세요.</p>
          </div>
        </Card>
      )}
    </div>
  );
}
