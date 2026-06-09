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
    } catch (err: any) {
      clearTimeout(timeoutId);
      if (err.name === 'AbortError') {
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
        <h1 className="text-2xl font-bold text-cyan-400">결제 관리</h1>
        <div className="bg-red-900/20 border border-red-700/30 rounded-xl p-8 text-center">
          <div className="w-14 h-14 rounded-full bg-red-500/10 mx-auto flex items-center justify-center mb-4">
            <svg className="w-7 h-7 text-red-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
            </svg>
          </div>
          <p className="text-red-400 font-semibold mb-2">데이터 로딩 실패</p>
          <p className="text-sm text-slate-400 mb-4">{loadError}</p>
          <button onClick={() => { setLoadError(null); loadSubscriptions(); }} className="px-4 py-2 bg-cyan-500 text-white rounded-lg text-sm font-bold hover:bg-cyan-600 transition">다시 시도</button>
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

  if (loading) return <div className="flex items-center justify-center h-64"><p className="text-slate-400">로딩 중...</p></div>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-cyan-400">결제 관리</h1>
      <Card>
        <h3 className="text-sm font-bold mb-4 text-slate-300">결제 내역 관리 ({subscriptions.length}건)</h3>
        <div className="flex gap-2 mb-4">
          <select className="bg-slate-800 border border-slate-600 rounded px-3 py-2 text-xs text-white"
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
          <table className="min-w-full text-xs text-left">
            <thead className="text-[10px] text-slate-400 uppercase bg-slate-800 border-b border-slate-700">
              <tr>
                <th className="px-3 py-2">사용자</th><th className="px-3 py-2">회사</th><th className="px-3 py-2">플랜</th>
                <th className="px-3 py-2">금액</th><th className="px-3 py-2">결제ID</th><th className="px-3 py-2">상태</th>
                <th className="px-3 py-2">신청일</th><th className="px-3 py-2">승인일</th><th className="px-3 py-2">만료일</th><th className="px-3 py-2">관리</th>
              </tr>
            </thead>
            <tbody>
              {subscriptions.filter(s => !paymentFilter || s.paymentStatus === paymentFilter).map((sub) => (
                <tr key={sub.id} className="border-b border-slate-700 hover:bg-slate-800/50">
                  <td className="px-3 py-2 font-medium text-white">{sub.user.name || sub.user.email}</td>
                  <td className="px-3 py-2 text-slate-400">{sub.user.company || '-'}</td>
                  <td className="px-3 py-2"><Badge variant={sub.plan === 'ENTERPRISE' ? 'high' : sub.plan === 'PRO' ? 'medium' : 'low'}>{sub.plan}</Badge></td>
                  <td className="px-3 py-2 text-white font-medium">{sub.amount ? `${sub.amount.toLocaleString()} ${sub.currency}` : '-'}</td>
                  <td className="px-3 py-2 font-mono text-[10px] text-cyan-400">
                    {sub.paymentId || '-'}
                    {sub.paymentId && (
                      <span className="ml-1 inline-flex items-center px-1.5 py-0.5 rounded text-xs bg-emerald-900/30 text-emerald-300 border border-emerald-500/30">
                        증빙
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-2">
                    <Badge variant={sub.paymentStatus === 'completed' ? 'low' : sub.paymentStatus === 'pending' ? (sub.paymentId ? 'medium' : 'low') : sub.paymentStatus === 'refunded' ? 'high' : 'critical'}>
                      {sub.paymentStatus === 'completed' ? '승인완료' : sub.paymentStatus === 'pending' ? (sub.paymentId ? '증빙 제출' : '대기') : sub.paymentStatus === 'rejected' ? '거절' : sub.paymentStatus === 'refunded' ? '환불' : sub.paymentStatus === 'cancelled' ? '취소' : sub.paymentStatus}
                    </Badge>
                  </td>
                  <td className="px-3 py-2 text-slate-400">{new Date(sub.createdAt).toLocaleDateString('ko-KR')}</td>
                  <td className="px-3 py-2 text-slate-400">{sub.approvedAt ? new Date(sub.approvedAt).toLocaleDateString('ko-KR') : '-'}</td>
                  <td className="px-3 py-2 text-slate-400">{sub.expiresAt ? new Date(sub.expiresAt).toLocaleDateString('ko-KR') : '-'}</td>
                  <td className="px-3 py-2">
                    <div className="flex gap-1">
                      {sub.paymentStatus === 'pending' && (
                        <>
                          <Button variant="outline" className="text-[10px] py-0.5 h-auto px-1 text-green-400 border-green-700"
                            onClick={async () => {
                              const res = await fetch('/api/admin', { method: 'PATCH', headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ action: 'approvePayment', subscriptionId: sub.id }) });
                              if (res.ok) loadSubscriptions();
                            }}>승인</Button>
                          <Button variant="outline" className="text-[10px] py-0.5 h-auto px-1 text-red-400 border-red-700"
                            onClick={async () => {
                              if (!confirm('정말 이 결제를 거절하시겠습니까?')) return;
                              const res = await fetch('/api/admin', { method: 'PATCH', headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ action: 'rejectPayment', subscriptionId: sub.id }) });
                              if (res.ok) loadSubscriptions();
                            }}>거절</Button>
                        </>
                      )}
                      {sub.paymentStatus === 'completed' && (
                        <Button variant="outline" className="text-[10px] py-0.5 h-auto px-1 text-amber-400 border-amber-700"
                          onClick={() => { setRefundSubId(sub.id); setRefundReason(''); setShowRefundModal(true); }}>환불</Button>
                      )}
                      <Button variant="outline" className="text-[10px] py-0.5 h-auto px-1 text-cyan-400 border-cyan-700"
                        onClick={() => handleEditClick(sub)}>수정</Button>
                      <Button variant="outline" className="text-[10px] py-0.5 h-auto px-1 text-red-400 border-red-700"
                        onClick={() => handleDeletePayment(sub.id)}>삭제</Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {subscriptions.length === 0 && <div className="text-center py-8 text-slate-500">결제 내역이 없습니다.</div>}
        </div>
      </Card>

      {/* Refund Modal */}
      {showRefundModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="bg-[#111827] border border-gray-800 rounded-xl w-full max-w-md mx-4 p-6">
            <h3 className="text-lg font-bold text-white mb-4">환불 처리</h3>
            <div className="space-y-3">
              <div>
                <label className="text-xs text-gray-400 block mb-1">환불 사유</label>
                <textarea value={refundReason} onChange={(e) => setRefundReason(e.target.value)}
                  className="w-full bg-[#080B11] border border-gray-700 rounded-lg px-3 py-2 text-sm text-white" rows={3} placeholder="환불 사유를 입력하세요" />
              </div>
              <div className="flex gap-2">
                <Button variant="danger" className="flex-1 text-xs py-2" onClick={async () => {
                  const res = await fetch('/api/admin', { method: 'PATCH', headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ action: 'refundPayment', subscriptionId: refundSubId, refundReason }) });
                  if (res.ok) { setShowRefundModal(false); loadSubscriptions(); }
                }}>환불 처리</Button>
                <Button variant="outline" className="flex-1 text-xs py-2" onClick={() => setShowRefundModal(false)}>취소</Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {showEditModal && editSub && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="bg-[#111827] border border-gray-800 rounded-xl w-full max-w-md mx-4 p-6">
            <h3 className="text-lg font-bold text-white mb-4">결제 수정</h3>
            <div className="space-y-3">
              <div>
                <label className="text-xs text-gray-400 block mb-1">사용자</label>
                <p className="text-sm text-white">{editSub.user.name || editSub.user.email}</p>
              </div>
              <div>
                <label className="text-xs text-gray-400 block mb-1">플랜</label>
                <select value={editPlan} onChange={(e) => setEditPlan(e.target.value)}
                  className="w-full bg-[#080B11] border border-gray-700 rounded-lg px-3 py-2 text-sm text-white">
                  <option value="FREE">FREE</option>
                  <option value="PRO">PRO</option>
                  <option value="ENTERPRISE">ENTERPRISE</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-gray-400 block mb-1">금액</label>
                <input type="number" value={editAmount} onChange={(e) => setEditAmount(e.target.value)}
                  className="w-full bg-[#080B11] border border-gray-700 rounded-lg px-3 py-2 text-sm text-white" placeholder="금액" />
              </div>
              <div>
                <label className="text-xs text-gray-400 block mb-1">상태</label>
                <select value={editStatus} onChange={(e) => setEditStatus(e.target.value)}
                  className="w-full bg-[#080B11] border border-gray-700 rounded-lg px-3 py-2 text-sm text-white">
                  <option value="pending">대기</option>
                  <option value="completed">승인완료</option>
                  <option value="rejected">거절</option>
                  <option value="refunded">환불</option>
                  <option value="cancelled">취소</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-gray-400 block mb-1">만료일시</label>
                <input type="datetime-local" value={editExpiresAt} onChange={(e) => setEditExpiresAt(e.target.value)}
                  className="w-full bg-[#080B11] border border-gray-700 rounded-lg px-3 py-2 text-sm text-white" />
              </div>
              <div className="flex gap-2">
                <Button variant="primary" className="flex-1 text-xs py-2" isLoading={savingEdit} onClick={handleSaveEdit}>저장</Button>
                <Button variant="outline" className="flex-1 text-xs py-2" onClick={() => setShowEditModal(false)}>취소</Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
