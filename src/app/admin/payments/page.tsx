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
  const [paymentFilter, setPaymentFilter] = useState('');
  const [showRefundModal, setShowRefundModal] = useState(false);
  const [refundSubId, setRefundSubId] = useState('');
  const [refundReason, setRefundReason] = useState('');

  useEffect(() => { loadSubscriptions(); }, []);

  const loadSubscriptions = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin?tab=payments');
      if (res.ok) {
        const data = await res.json();
        setSubscriptions(data.subscriptions || []);
      }
    } catch {}
    setLoading(false);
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
                <th className="px-3 py-2">신청일</th><th className="px-3 py-2">승인일</th><th className="px-3 py-2">관리</th>
              </tr>
            </thead>
            <tbody>
              {subscriptions.filter(s => !paymentFilter || s.paymentStatus === paymentFilter).map((sub) => (
                <tr key={sub.id} className="border-b border-slate-700 hover:bg-slate-800/50">
                  <td className="px-3 py-2 font-medium text-white">{sub.user.name || sub.user.email}</td>
                  <td className="px-3 py-2 text-slate-400">{sub.user.company || '-'}</td>
                  <td className="px-3 py-2"><Badge level={sub.plan === 'ENTERPRISE' ? 'high' : sub.plan === 'PRO' ? 'medium' : 'low'}>{sub.plan}</Badge></td>
                  <td className="px-3 py-2 text-white font-medium">{sub.amount ? `${sub.amount.toLocaleString()} ${sub.currency}` : '-'}</td>
                  <td className="px-3 py-2 font-mono text-[10px] text-cyan-400">{sub.paymentId || '-'}</td>
                  <td className="px-3 py-2">
                    <Badge level={sub.paymentStatus === 'completed' ? 'low' : sub.paymentStatus === 'pending' ? 'medium' : sub.paymentStatus === 'refunded' ? 'high' : 'critical'}>
                      {sub.paymentStatus === 'completed' ? '승인완료' : sub.paymentStatus === 'pending' ? '대기' : sub.paymentStatus === 'rejected' ? '거절' : sub.paymentStatus === 'refunded' ? '환불' : sub.paymentStatus === 'cancelled' ? '취소' : sub.paymentStatus}
                    </Badge>
                  </td>
                  <td className="px-3 py-2 text-slate-400">{new Date(sub.createdAt).toLocaleDateString('ko-KR')}</td>
                  <td className="px-3 py-2 text-slate-400">{sub.approvedAt ? new Date(sub.approvedAt).toLocaleDateString('ko-KR') : '-'}</td>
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
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {subscriptions.length === 0 && <div className="text-center py-8 text-slate-500">결제 내역이 없습니다.</div>}
        </div>
      </Card>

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
    </div>
  );
}
