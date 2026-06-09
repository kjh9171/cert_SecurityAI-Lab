'use client';
import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { Card } from '@/app/(app)/ui/Card';
import { Button } from '@/app/(app)/ui/Button';
import { Badge } from '@/app/(app)/ui/Badge';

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

const PLAN_BADGES: Record<string, { level: 'critical' | 'high' | 'medium' | 'low' | 'neutral'; label: string }> = {
  FREE: { level: 'low', label: 'Free' },
  PRO: { level: 'medium', label: 'Pro ($69/월)' },
  ENTERPRISE: { level: 'high', label: 'Enterprise ($499/월)' },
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

  // Account deletion state
  const [deletePassword, setDeletePassword] = useState('');
  const [confirmDeletion, setConfirmDeletion] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [deleteSuccess, setDeleteSuccess] = useState('');
  const [deleting, setDeleting] = useState(false);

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
    } catch (error) { console.error("[SilentError]", error); }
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

  if (loading) {
    return <div className="flex items-center justify-center h-64"><p className="text-slate-400">로딩 중...</p></div>;
  }

  const planInfo = PLAN_BADGES[user?.plan || 'FREE'];
  const latestSub = subscriptions[0];

  return (
    <div className="space-y-6 max-w-3xl">
      <h1 className="text-2xl font-bold text-cyan-400">설정</h1>

      {/* 섹션 탭 */}
      <div className="flex gap-2 border-b border-slate-700 pb-2">
        {[
          { id: 'profile' as const, label: '개인정보' },
          { id: 'password' as const, label: '비밀번호 변경' },
          { id: 'subscription' as const, label: '구독 관리' },
          { id: 'delete-account' as const, label: '계정 탈퇴' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveSection(tab.id)}
            className={`px-4 py-2 rounded-lg text-sm font-bold transition ${
              activeSection === tab.id
                ? 'bg-cyan-500 text-white'
                : activeSection === 'delete-account'
                  ? 'bg-red-500 text-white'
                  : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 개인정보 수정 */}
      {activeSection === 'profile' && (
        <Card className="space-y-4">
          <h3 className="text-sm font-bold text-slate-300">개인정보 수정</h3>
          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1">이름</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full h-10 bg-slate-800 border border-slate-600 rounded-lg px-3 text-sm text-white focus:border-cyan-500 outline-none"
              placeholder="이름을 입력하세요"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1">이메일</label>
            <input
              type="email"
              value={user?.email || ''}
              disabled
              className="w-full h-10 bg-slate-900 border border-slate-700 rounded-lg px-3 text-sm text-slate-500 cursor-not-allowed"
            />
            <p className="text-[10px] text-slate-600 mt-1">이메일은 변경할 수 없습니다.</p>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1">회사명</label>
            <input
              type="text"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              className="w-full h-10 bg-slate-800 border border-slate-600 rounded-lg px-3 text-sm text-white focus:border-cyan-500 outline-none"
              placeholder="회사명을 입력하세요"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1">연락처</label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full h-10 bg-slate-800 border border-slate-600 rounded-lg px-3 text-sm text-white focus:border-cyan-500 outline-none"
              placeholder="연락처를 입력하세요"
            />
          </div>
          <div className="flex items-center gap-3 pt-2">
            <span className="text-xs text-slate-500">권한:</span>
            <Badge variant={user?.role === 'ADMIN' ? 'critical' : user?.role === 'MANAGER' ? 'high' : 'neutral'}>{user?.role}</Badge>
            <span className="text-xs text-slate-500">플랜:</span>
            <Badge variant={planInfo?.level || 'low'}>{planInfo?.label || 'Free'}</Badge>
          </div>
          <div className="pt-2">
            <Button variant="primary" onClick={handleUpdateProfile} isLoading={saving}>
              저장
            </Button>
          </div>
        </Card>
      )}

      {/* 비밀번호 변경 */}
      {activeSection === 'password' && (
        <Card className="space-y-4">
          <h3 className="text-sm font-bold text-slate-300">비밀번호 변경</h3>
          {passwordError && (
            <div className="bg-red-500/10 border border-red-500/20 rounded-lg px-4 py-2 text-sm text-red-400">
              {passwordError}
            </div>
          )}
          {passwordSuccess && (
            <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-lg px-4 py-2 text-sm text-emerald-400">
              {passwordSuccess}
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1">현재 비밀번호</label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full h-10 bg-slate-800 border border-slate-600 rounded-lg px-3 text-sm text-white focus:border-cyan-500 outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1">새 비밀번호 (최소 8자)</label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full h-10 bg-slate-800 border border-slate-600 rounded-lg px-3 text-sm text-white focus:border-cyan-500 outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1">새 비밀번호 확인</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full h-10 bg-slate-800 border border-slate-600 rounded-lg px-3 text-sm text-white focus:border-cyan-500 outline-none"
            />
          </div>
          <div className="pt-2">
            <Button variant="primary" onClick={handleChangePassword} isLoading={saving}>
              비밀번호 변경
            </Button>
          </div>
        </Card>
      )}

       {/* 구독 관리 */}
       {activeSection === 'subscription' && (
         <Card className="space-y-4">
           <h3 className="text-sm font-bold text-slate-300">구독 관리</h3>

           <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-4">
             <div className="flex items-center justify-between mb-2">
               <span className="text-sm text-slate-400">현재 플랜</span>
               <Badge variant={planInfo?.level || 'low'}>{planInfo?.label || 'Free'}</Badge>
             </div>
             {latestSub && (
               <>
                 <div className="flex items-center justify-between mb-2">
                   <span className="text-sm text-slate-400">결제 상태</span>
                   <Badge variant={latestSub.paymentStatus === 'completed' ? 'medium' : 'low'}>
                     {latestSub.paymentStatus}
                   </Badge>
                 </div>
                 {latestSub.amount && (
                   <div className="flex items-center justify-between mb-2">
                     <span className="text-sm text-slate-400">금액</span>
                     <span className="text-sm text-white">{latestSub.currency} {latestSub.amount.toLocaleString()}</span>
                   </div>
                 )}
                 {latestSub.expiresAt && (
                   <div className="flex items-center justify-between">
                     <span className="text-sm text-slate-400">만료일</span>
                     <span className="text-sm text-white">
                       {new Date(latestSub.expiresAt).toLocaleDateString('ko-KR')}
                     </span>
                   </div>
                 )}
               </>
             )}
           </div>

           <div className="space-y-4">
             {user?.plan === 'ENTERPRISE' ? (
               <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-lg p-4 text-center">
                 <p className="text-sm font-bold text-emerald-400">최고 플랜 이용 중</p>
                 <p className="text-xs text-slate-500 mt-1">더 이상 업그레이드가 불가능합니다.</p>
               </div>
             ) : (
               <div>
                 <h4 className="text-xs font-bold text-slate-400 mb-3">플랜 업그레이드</h4>

                 {/* FREE users: show both PRO and Enterprise upgrade options */}
                  {user?.plan === 'FREE' ? (
                    <div className="grid grid-cols-1 gap-3">
                      <div className="bg-slate-800/50 border border-cyan-500/30 rounded-lg p-4 hover:border-cyan-400/50 transition-colors">
                        <div className="flex items-start justify-between mb-3">
                         <div>
                           <h5 className="text-base font-bold text-white">PRO</h5>
                           <p className="text-sm text-slate-400 mt-1">$69/월 - 기업용 보안 진단</p>
                         </div>
                         <Badge variant="medium">신규</Badge>
                       </div>

                       {/* 기능 목록 */}
                       <ul className="space-y-1 text-xs text-slate-400 mb-4">
                         <li>✅ ISMS-P 기반 AI 진단</li>
                         <li>✅ 취약점 자동 스캔</li>
                         <li>✅ 체크리스트 저장 및 관리</li>
                         <li>✅ 관리자 역할 부여</li>
                       </ul>

                       <a href="https://www.paypal.com/ncp/payment/VN5XKUZJDP9NN" target="_blank" rel="noopener noreferrer">
                         <Button variant="primary" className="w-full justify-between group">
                           <span>PRO 업그레이드</span>
                           <span className="text-cyan-400 group-hover:text-white transition-colors">$69/월 →</span>
                         </Button>
                       </a>
                     </div>

                     <div className="bg-slate-800/50 border border-purple-500/30 rounded-lg p-4 hover:border-purple-400/50 transition-colors">
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <h5 className="text-base font-bold text-white">Enterprise</h5>
                          <p className="text-sm text-slate-400 mt-1">$499/월 - 프리미엄 보안 솔루션</p>
                        </div>
                        <Badge variant="high" className="bg-gradient-to-r from-purple-500 to-pink-500">
                          프리미엄
                        </Badge>
                      </div>

                       {/* 기능 목록 */}
                       <ul className="space-y-1 text-xs text-slate-400 mb-4">
                         <li>✅ PRO 모든 기능</li>
                         <li>✅ 우선 지원 및 커스텀 리포트</li>
                         <li>✅ API 접근 권한</li>
                         <li>✅ 전용 관리자 컨설팅</li>
                       </ul>

                       <a href="https://www.paypal.com/ncp/payment/9CGWDTGUBXUT2" target="_blank" rel="noopener noreferrer">
                         <Button variant="primary" className="w-full justify-between group bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500">
                           <span>Enterprise 업그레이드</span>
                           <span className="text-white font-bold">$499/월 →</span>
                         </Button>
                       </a>
                     </div>
                   </div>
                  ) : (
                    <div className="bg-slate-800/50 border border-cyan-500/30 rounded-lg p-4 hover:border-cyan-400/50 transition-colors">
                     <div className="flex items-start justify-between mb-3">
                       <div>
                         <h5 className="text-base font-bold text-white">Enterprise</h5>
                         <p className="text-sm text-slate-400 mt-1">$499/월 - 프리미엄 보안 솔루션</p>
                       </div>
                         <Badge variant="high" className="bg-gradient-to-r from-purple-500 to-pink-500">
                           프리미엄
                         </Badge>
                     </div>

                       <ul className="space-y-1 text-xs text-slate-400 mb-4">
                       <li>✅ PRO 모든 기능</li>
                       <li>✅ 우선 지원 및 커스텀 리포트</li>
                       <li>✅ API 접근 권한</li>
                       <li>✅ 전용 관리자 컨설팅</li>
                     </ul>

                     <a href="https://www.paypal.com/ncp/payment/9CGWDTGUBXUT2" target="_blank" rel="noopener noreferrer">
                       <Button variant="primary" className="w-full justify-between group bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500">
                         <span>Enterprise 업그레이드</span>
                         <span className="text-white font-bold">$499/월 →</span>
                       </Button>
                     </a>
                   </div>
                 )}
               </div>
             )}

             {subscriptions.length > 0 && (
               <div>
                 <h4 className="text-xs font-bold text-slate-400 mb-2">결제 이력</h4>
                 <div className="space-y-2">
                   {subscriptions.map((sub) => (
                     <div key={sub.id} className="flex items-center justify-between bg-slate-800/30 border border-slate-700/50 rounded-lg px-3 py-2">
                       <div className="flex items-center gap-2">
                         <Badge variant={sub.plan === 'ENTERPRISE' ? 'high' : sub.plan === 'PRO' ? 'medium' : 'low'}>
                           {sub.plan}
                         </Badge>
                         <span className="text-xs text-slate-500">
                           {new Date(sub.createdAt).toLocaleDateString('ko-KR')}
                         </span>
                       </div>
                       <Badge variant={sub.paymentStatus === 'completed' ? 'medium' : sub.paymentStatus === 'pending' ? 'low' : 'critical'}>
                         {sub.paymentStatus}
                       </Badge>
                     </div>
                   ))}
                 </div>
               </div>
             )}
            </div>
          </Card>
        )}

        {/* 계정 탈퇴 */}
        {activeSection === 'delete-account' && (
          <Card className="space-y-4 border-red-500/30">
            <div className="p-4 bg-red-500/10 border-b border-red-500/20 rounded-t-lg">
              <h3 className="text-sm font-bold text-red-400 flex items-center gap-2">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
                </svg>
                계정 탈퇴
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                계정을 탈퇴하면 모든 개인정보와 진단 데이터가 영구적으로 삭제됩니다.
                <strong className="text-red-400"> 결제 내역은 전자상거래법 등 관련 법령에 따라 별도 보관됩니다.</strong>
              </p>
            </div>

            <div className="p-4 space-y-4">
              {deleteSuccess && (
                <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-lg px-4 py-2 text-sm text-emerald-400">
                  {deleteSuccess}
                </div>
              )}

              {deleteError && (
                <div className="bg-red-500/10 border border-red-500/20 rounded-lg px-4 py-2 text-sm text-red-400">
                  {deleteError}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">비밀번호 확인</label>
                <input
                  type="password"
                  value={deletePassword}
                  onChange={(e) => setDeletePassword(e.target.value)}
                  className="w-full h-10 bg-slate-800 border border-slate-600 rounded-lg px-3 text-sm text-white focus:border-cyan-500 outline-none"
                  placeholder="현재 비밀번호를 입력하세요"
                  disabled={deleting}
                />
              </div>

              <label className="flex items-start gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={confirmDeletion}
                  onChange={(e) => setConfirmDeletion(e.target.checked)}
                  className="mt-1 accent-red-500 w-4 h-4 rounded border-slate-600 bg-slate-800"
                  disabled={deleting}
                />
                <span className="text-sm text-slate-300">
                  계정 탈퇴에 동의하며, 모든 데이터가 영구 삭제됨을 이해했습니다.
                </span>
              </label>

              <div className="pt-2">
                <Button 
                  variant="danger" 
                  onClick={handleDeleteAccount} 
                  isLoading={deleting}
                  className="w-full bg-red-600 hover:bg-red-700"
                >
                  계정 영구 삭제
                </Button>
              </div>

              <p className="text-[10px] text-slate-500 text-center">
                탈퇴 후 복구는 불가능합니다. 신중하게 결정해주세요.
              </p>
            </div>
          </Card>
        )}
    </div>
  );
}
