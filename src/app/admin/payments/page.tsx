'use client';
import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

interface SubscriptionRecord {
  id: string;
  userId: string;
  plan: string;
  paymentId: string | null;
  paymentStatus: string;
  amount: number | null;
  currency: string;
  startedAt: string | null;
  expiresAt: string | null;
  cancelledAt: string | null;
  refundedAt: string | null;
  refundReason: string | null;
  approvedAt: string | null;
  approvedBy: string | null;
  createdAt: string;
  user: { id: string; name: string | null; email: string | null; company: string | null };
}

const FIELD_CLASS = 'w-full border border-[#e2e8f0] bg-transparent px-3 py-2 text-[12px] text-[#1a1a1a] placeholder:text-[#9c9c9c] focus:border-[#10b981] focus:outline-none';

export default function AdminPaymentsPage() {
  const [subscriptions, setSubscriptions] = useState<SubscriptionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [paymentFilter, setPaymentFilter] = useState('');
  const [showRefundModal, setShowRefundModal] = useState(false);
  const [refundSubId, setRefundSubId] = useState('');
  const [refundReason, setRefundReason] = useState('');

  // Edit modal state
  const [showEditModal, setShowEditModal] = useState(false);
  const [editSub, setEditSub] = useState<SubscriptionRecord | null>(null);
  const [editPlan, setEditPlan] = useState('');
  const [editAmount, setEditAmount] = useState('');
  const [editStatus, setEditStatus] = useState('');
  const [editExpiresAt, setEditExpiresAt] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  useEffect(() => { loadSubscriptions(); }, []);

  const loadSubscriptions = async () => {
    setLoading(true);
    setLoadError(null);
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);
    try {
      const res = await fetch('/api/admin?tab=payments', { signal: controller.signal });
      clearTimeout(timeoutId);
      if (res.ok) {
        const data = await res.json();
        setSubscriptions(data.subscriptions || []);
      } else {
        setLoadError(`API 오류 (${res.status}): 데이터를 불러올 수 없습니다.`);
      }
    } catch (err) {
      clearTimeout(timeoutId);
      if (err instanceof Error && err.name === 'AbortError') {
        setLoadError('요청 시간이 초과되었습니다. 서버 상태를 확인해주세요.');
      } else {
        setLoadError('서버 연결에 실패했습니다.');
        console.error('Failed to load payments:', err);
      }
    } finally {
      setLoading(false);
    }
  };

  if (loadError) {
    return (
      <div className="space-y-6">
        <div>
          <p className="font-mono text-[12px] uppercase tracking-[0.14em] text-[#888888]">Admin / Payments</p>
          <h1 className="mt-2 text-[1.6rem] font-semibold leading-tight tracking-[-0.03em] text-[#1a1a1a]">결제 관리</h1>
        </div>
        <div className="border border-[#dc2626]/30 bg-[#dc2626]/[0.04] p-8 text-center">
          <svg className="mx-auto mb-4 h-6 w-6 text-[#dc2626]/80" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
          </svg>
          <p className="mb-2 font-mono text-[12px] uppercase tracking-[0.14em] text-[#dc2626]">데이터 로딩 실패</p>
          <p className="mb-4 break-keep text-[12px] text-[#737373]">{loadError}</p>
          <button onClick={() => { setLoadError(null); loadSubscriptions(); }} className="border border-[#d1d5db] bg-transparent px-4 py-2 text-[12px] font-medium text-[#3a3a3a] transition-colors hover:border-[#10b981] hover:text-[#10b981]">다시 시도</button>
        </div>
      </div>
    );
  }

  const handleEditClick = (sub: SubscriptionRecord) => {
    setEditSub(sub);
    setEditPlan(sub.plan);
    setEditAmount(sub.amount?.toString() || '');
    setEditStatus(sub.paymentStatus);
    setEditExpiresAt(sub.expiresAt ? new Date(sub.expiresAt).toISOString().slice(0, 16) : '');
    setShowEditModal(true);
  };

  const handleSaveEdit = async () => {
    if (!editSub) return;
    setSavingEdit(true);
    try {
      const res = await fetch('/api/admin', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'updatePayment',
          subscriptionId: editSub.id,
          plan: editPlan,
          amount: editAmount ? parseFloat(editAmount) : undefined,
          paymentStatus: editStatus,
          expiresAt: editExpiresAt || null,
        }),
      });
      if (res.ok) {
        setShowEditModal(false);
        loadSubscriptions();
      }
    } catch (error) { console.error("[SilentError]", error); }
    setSavingEdit(false);
  };

  const handleDeletePayment = async (subId: string) => {
    if (!confirm('정말 이 결제 기록을 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다.')) return;
    try {
      const res = await fetch('/api/admin', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'deletePayment', subscriptionId: subId }),
      });
      if (res.ok) loadSubscriptions();
    } catch (error) { console.error("[SilentError]", error); }
  };

  if (loading) return <div className="flex h-64 items-center justify-center"><p className="font-mono text-[12px] uppercase tracking-[0.14em] text-[#888888]">로딩 중...</p></div>;

  return (
    <div className="space-y-6">
      <div>
        <p className="font-mono text-[12px] uppercase tracking-[0.14em] text-[#888888]">Admin / Payments</p>
        <h1 className="mt-2 text-[1.6rem] font-semibold leading-tight tracking-[-0.03em] text-[#1a1a1a]">결제 관리</h1>
      </div>
      <Card>
        <h3 className="mb-4 font-mono text-[12px] uppercase tracking-[0.14em] text-[#737373]">결제 내역 관리 ({subscriptions.length}건)</h3>
        <div className="mb-4 flex gap-2">
          <select className={`${FIELD_CLASS} w-auto [&>option]:bg-white [&>option]:text-[#1a1a1a]`}
            value={paymentFilter} onChange={(e) => setPaymentFilter(e.target.value)}>
            <option value="">전체 상태</option>
            <option value="pending">대기</option>
            <option value="completed">승인완료</option>
            <option value="rejected">거절</option>
            <option value="refunded">환불</option>
            <option value="cancelled">취소</option>
          </select>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-[12px]">
            <thead className="border-b border-[#e2e8f0] font-mono text-[12px] uppercase tracking-[0.14em] text-[#7d7d7d]">
              <tr>
                <th className="px-3 py-2.5 font-normal">사용자</th><th className="px-3 py-2.5 font-normal">회사</th><th className="px-3 py-2.5 font-normal">플랜</th>
                <th className="px-3 py-2.5 font-normal">금액</th><th className="px-3 py-2.5 font-normal">결제ID</th><th className="px-3 py-2.5 font-normal">상태</th>
                <th className="px-3 py-2.5 font-normal">신청일</th><th className="px-3 py-2.5 font-normal">승인일</th><th className="px-3 py-2.5 font-normal">만료일</th><th className="px-3 py-2.5 font-normal">관리</th>
              </tr>
            </thead>
            <tbody>
              {subscriptions.filter(s => !paymentFilter || s.paymentStatus === paymentFilter).map((sub) => (
                <tr key={sub.id} className="border-b border-[#e2e8f0] transition-colors hover:bg-[#fafafa]">
                  <td className="px-3 py-2.5 font-medium text-[#1a1a1a]">{sub.user.name || sub.user.email}</td>
                  <td className="px-3 py-2.5 text-[#737373]">{sub.user.company || '-'}</td>
                  <td className="px-3 py-2.5"><Badge variant={sub.plan === 'ENTERPRISE' ? 'high' : sub.plan === 'PRO' ? 'medium' : 'low'}>{sub.plan}</Badge></td>
                  <td className="px-3 py-2.5 font-medium text-[#4a4a4a]">{sub.amount ? `${sub.amount.toLocaleString()} ${sub.currency}` : '-'}</td>
                  <td className="px-3 py-2.5 font-mono text-[12px] text-[#666666]">
                    {sub.paymentId || '-'}
                    {sub.paymentId && (
                      <span className="ml-1 inline-flex items-center border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[12px] uppercase tracking-[0.08em] text-emerald-600">
                        증빙
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-2.5">
                    <Badge variant={sub.paymentStatus === 'completed' ? 'low' : sub.paymentStatus === 'pending' ? (sub.paymentId ? 'medium' : 'low') : sub.paymentStatus === 'refunded' ? 'high' : 'critical'}>
                      {sub.paymentStatus === 'completed' ? '승인완료' : sub.paymentStatus === 'pending' ? (sub.paymentId ? '증빙 제출' : '대기') : sub.paymentStatus === 'rejected' ? '거절' : sub.paymentStatus === 'refunded' ? '환불' : sub.paymentStatus === 'cancelled' ? '취소' : sub.paymentStatus}
                    </Badge>
                  </td>
                  <td className="px-3 py-2.5 text-[#737373]">{new Date(sub.createdAt).toLocaleDateString('ko-KR')}</td>
                  <td className="px-3 py-2.5 text-[#737373]">{sub.approvedAt ? new Date(sub.approvedAt).toLocaleDateString('ko-KR') : '-'}</td>
                  <td className="px-3 py-2.5 text-[#737373]">{sub.expiresAt ? new Date(sub.expiresAt).toLocaleDateString('ko-KR') : '-'}</td>
                  <td className="px-3 py-2.5">
                    <div className="flex flex-wrap gap-1">
                      {sub.paymentStatus === 'pending' && (
                        <>
                          <Button variant="primary" size="sm" className="h-7 px-2 text-[12px]"
                            onClick={async () => {
                              const res = await fetch('/api/admin', { method: 'PATCH', headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ action: 'approvePayment', subscriptionId: sub.id }) });
                              if (res.ok) loadSubscriptions();
                            }}>승인</Button>
                          <Button variant="outline" size="sm" className="h-7 px-2 text-[12px]"
                            onClick={async () => {
                              if (!confirm('정말 이 결제를 거절하시겠습니까?')) return;
                              const res = await fetch('/api/admin', { method: 'PATCH', headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ action: 'rejectPayment', subscriptionId: sub.id }) });
                              if (res.ok) loadSubscriptions();
                            }}>거절</Button>
                        </>
                      )}
                      {sub.paymentStatus === 'completed' && (
                        <Button variant="outline" size="sm" className="h-7 px-2 text-[12px]"
                          onClick={() => { setRefundSubId(sub.id); setRefundReason(''); setShowRefundModal(true); }}>환불</Button>
                      )}
                      <Button variant="outline" size="sm" className="h-7 px-2 text-[12px]"
                        onClick={() => handleEditClick(sub)}>수정</Button>
                      <Button variant="danger" size="sm" className="h-7 px-2 text-[12px]"
                        onClick={() => handleDeletePayment(sub.id)}>삭제</Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {subscriptions.length === 0 && <div className="py-8 text-center text-[12px] text-[#888888]">결제 내역이 없습니다.</div>}
        </div>
      </Card>

      {/* Refund Modal */}
      {showRefundModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70">
          <div className="mx-4 w-full max-w-md border border-[#d1d5db] bg-white p-6">
            <h3 className="mb-4 text-[15px] font-semibold tracking-[-0.02em] text-[#1a1a1a]">환불 처리</h3>
            <div className="space-y-3">
              <div>
                <label className="mb-1 block font-mono text-[12px] uppercase tracking-[0.14em] text-[#888888]">환불 사유</label>
                <textarea value={refundReason} onChange={(e) => setRefundReason(e.target.value)}
                  className={FIELD_CLASS} rows={3} placeholder="환불 사유를 입력하세요" />
              </div>
              <div className="flex gap-2">
                <Button variant="danger" className="flex-1" onClick={async () => {
                  const res = await fetch('/api/admin', { method: 'PATCH', headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ action: 'refundPayment', subscriptionId: refundSubId, refundReason }) });
                  if (res.ok) { setShowRefundModal(false); loadSubscriptions(); }
                }}>환불 처리</Button>
                <Button variant="outline" className="flex-1" onClick={() => setShowRefundModal(false)}>취소</Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {showEditModal && editSub && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70">
          <div className="mx-4 w-full max-w-md border border-[#d1d5db] bg-white p-6">
            <h3 className="mb-4 text-[15px] font-semibold tracking-[-0.02em] text-[#1a1a1a]">결제 수정</h3>
            <div className="space-y-3">
              <div>
                <label className="mb-1 block font-mono text-[12px] uppercase tracking-[0.14em] text-[#888888]">사용자</label>
                <p className="text-[12px] text-[#4a4a4a]">{editSub.user.name || editSub.user.email}</p>
              </div>
              <div>
                <label className="mb-1 block font-mono text-[12px] uppercase tracking-[0.14em] text-[#888888]">플랜</label>
                <select value={editPlan} onChange={(e) => setEditPlan(e.target.value)}
                  className={`${FIELD_CLASS} [&>option]:bg-white [&>option]:text-[#1a1a1a]`}>
                  <option value="FREE">FREE</option>
                  <option value="PRO">PRO</option>
                  <option value="ENTERPRISE">ENTERPRISE</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block font-mono text-[12px] uppercase tracking-[0.14em] text-[#888888]">금액</label>
                <input type="number" value={editAmount} onChange={(e) => setEditAmount(e.target.value)}
                  className={FIELD_CLASS} placeholder="금액" />
              </div>
              <div>
                <label className="mb-1 block font-mono text-[12px] uppercase tracking-[0.14em] text-[#888888]">상태</label>
                <select value={editStatus} onChange={(e) => setEditStatus(e.target.value)}
                  className={`${FIELD_CLASS} [&>option]:bg-white [&>option]:text-[#1a1a1a]`}>
                  <option value="pending">대기</option>
                  <option value="completed">승인완료</option>
                  <option value="rejected">거절</option>
                  <option value="refunded">환불</option>
                  <option value="cancelled">취소</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block font-mono text-[12px] uppercase tracking-[0.14em] text-[#888888]">만료일시</label>
                <input type="datetime-local" value={editExpiresAt} onChange={(e) => setEditExpiresAt(e.target.value)}
                  className={`${FIELD_CLASS} [color-scheme:dark]`} />
              </div>
              <div className="flex gap-2">
                <Button variant="primary" className="flex-1" isLoading={savingEdit} onClick={handleSaveEdit}>저장</Button>
                <Button variant="outline" className="flex-1" onClick={() => setShowEditModal(false)}>취소</Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
