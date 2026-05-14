'use client';

import { useEffect, useState } from 'react';
import { Search, Check, X, Clock, CreditCard, Building2, DollarSign, Filter, RefreshCw, AlertTriangle, Shield } from 'lucide-react';

interface Payment {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  plan: 'STANDARD' | 'PREMIUM';
  amount: number;
  method: 'PAYPAL' | 'TRANSFER';
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'COMPLETED' | 'FAILED' | 'REFUNDED' | 'PARTIALLY_REFUNDED' | 'CANCELLED';
  createdAt: string;
  approvedAt: string | null;
  transactionId: string | null;
}

export default function PaymentsPage() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [methodFilter, setMethodFilter] = useState<string>('all');
  const [stats, setStats] = useState<any>(null);

  useEffect(() => {
    fetchPayments();
    fetchStats();
  }, []);

  const fetchPayments = async () => {
    try {
      const res = await fetch('/api/admin/payments');
      if (res.ok) {
        const data = await res.json();
        setPayments(data);
      } else {
        setPayments(mockPayments);
      }
    } catch (err) {
      console.error('Failed to fetch payments:', err);
      setPayments(mockPayments);
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const res = await fetch('/api/payments/stats?period=month');
      if (res.ok) {
        const data = await res.json();
        setStats(data);
      }
    } catch (err) {
      console.error('Failed to fetch payment stats:', err);
    }
  };

  const filteredPayments = payments.filter(payment => {
    const matchesSearch = payment.userName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      payment.userEmail.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || payment.status === statusFilter;
    const matchesMethod = methodFilter === 'all' || payment.method === methodFilter;
    return matchesSearch && matchesStatus && matchesMethod;
  });

  const handleApprove = async (paymentId: string) => {
    try {
      const res = await fetch(`/api/admin/payments/${paymentId}/approve`, {
        method: 'POST',
      });
      if (res.ok) {
        setPayments(payments.map(p =>
          p.id === paymentId
            ? { ...p, status: 'COMPLETED' as const, approvedAt: new Date().toISOString() }
            : p
        ));
        fetchStats();
      }
    } catch (err) {
      console.error('Failed to approve payment:', err);
    }
  };

  const handleReject = async (paymentId: string) => {
    try {
      const res = await fetch(`/api/admin/payments/${paymentId}/reject`, {
        method: 'POST',
      });
      if (res.ok) {
        setPayments(payments.map(p =>
          p.id === paymentId
            ? { ...p, status: 'REJECTED' as const }
            : p
        ));
        fetchStats();
      }
    } catch (err) {
      console.error('Failed to reject payment:', err);
    }
  };

  const handleRefund = async (paymentId: string) => {
    if (!confirm('이 결제를 환불하시겠습니까?')) return;
    try {
      const res = await fetch(`/api/payments/${paymentId}/refund`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: '관리자 직접 환불' }),
      });
      if (res.ok) {
        setPayments(payments.map(p =>
          p.id === paymentId
            ? { ...p, status: 'REFUNDED' as const }
            : p
        ));
        fetchStats();
      }
    } catch (err) {
      console.error('Failed to refund payment:', err);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'COMPLETED':
      case 'APPROVED': return 'bg-green-900/30 text-green-400';
      case 'PENDING': return 'bg-yellow-900/30 text-yellow-400';
      case 'REJECTED':
      case 'FAILED': return 'bg-red-900/30 text-red-400';
      case 'REFUNDED':
      case 'PARTIALLY_REFUNDED':
      case 'CANCELLED': return 'bg-purple-900/30 text-purple-400';
      default: return 'bg-slate-700 text-slate-300';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'COMPLETED':
      case 'APPROVED': return '승인됨';
      case 'PENDING': return '대기중';
      case 'REJECTED': return '거절됨';
      case 'FAILED': return '실패';
      case 'REFUNDED': return '환불됨';
      case 'CANCELLED': return '취소됨';
      default: return status;
    }
  };

  const getMethodIcon = (method: string) => {
    return method === 'PAYPAL' ? CreditCard : Building2;
  };

  const pendingCount = payments.filter(p => p.status === 'PENDING').length;
  const totalRevenue = payments
    .filter(p => p.status === 'COMPLETED' || p.status === 'APPROVED')
    .reduce((sum, p) => sum + p.amount, 0);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 animate-pulse rounded bg-slate-800" />
        <div className="grid gap-6 md:grid-cols-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-24 animate-pulse rounded-xl bg-slate-800" />
          ))}
        </div>
        <div className="h-96 animate-pulse rounded-xl bg-slate-800" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">결제 관리</h1>
          <p className="mt-1 text-slate-400">결제 요청, 승인, 환불/취소 관리</p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-6 md:grid-cols-4">
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-yellow-900/30">
              <Clock className="h-6 w-6 text-yellow-400" />
            </div>
            <div>
              <p className="text-sm text-slate-400">대기중 결제</p>
              <p className="text-2xl font-bold text-white">{pendingCount}</p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-green-900/30 bg-green-900/10 p-6">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-green-900/30">
              <Check className="h-6 w-6 text-green-400" />
            </div>
            <div>
              <p className="text-sm text-slate-400">승인 완료</p>
              <p className="text-2xl font-bold text-white">
                {payments.filter(p => p.status === 'APPROVED' || p.status === 'COMPLETED').length}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-cyan-900/30 bg-cyan-900/10 p-6">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-cyan-900/30">
              <DollarSign className="h-6 w-6 text-cyan-400" />
            </div>
            <div>
              <p className="text-sm text-slate-400">총 수익</p>
              <p className="text-2xl font-bold text-white">₩{totalRevenue.toLocaleString()}</p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-purple-900/30 bg-purple-900/10 p-6">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-purple-900/30">
              <RefreshCw className="h-6 w-6 text-purple-400" />
            </div>
            <div>
              <p className="text-sm text-slate-400">환불/취소</p>
              <p className="text-2xl font-bold text-white">
                {payments.filter(p => ['REFUNDED', 'PARTIALLY_REFUNDED', 'CANCELLED'].includes(p.status)).length}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 결제 통계 상세 */}
      {stats && (
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
          <h3 className="text-sm font-semibold text-white mb-4">📊 결제 통계 (최근 기간)</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="rounded-lg bg-slate-800/50 p-3 text-center">
              <p className="text-xs text-slate-400">총 건수</p>
              <p className="text-lg font-bold text-white">{stats.totalCount}건</p>
            </div>
            <div className="rounded-lg bg-slate-800/50 p-3 text-center">
              <p className="text-xs text-slate-400">PayPal</p>
              <p className="text-lg font-bold text-cyan-400">{stats.byMethod.PAYPAL}건</p>
            </div>
            <div className="rounded-lg bg-slate-800/50 p-3 text-center">
              <p className="text-xs text-slate-400">계좌이체</p>
              <p className="text-lg font-bold text-yellow-400">{stats.byMethod.TRANSFER}건</p>
            </div>
            <div className="rounded-lg bg-slate-800/50 p-3 text-center">
              <p className="text-xs text-slate-400">총 수익</p>
              <p className="text-lg font-bold text-green-400">₩{stats.totalRevenue.toLocaleString()}</p>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-3">
            <div className="rounded-lg bg-slate-800/30 p-2 text-center">
              <p className="text-xs text-slate-500">FREE</p>
              <p className="text-sm font-medium text-white">{stats.byPlan.FREE}건</p>
            </div>
            <div className="rounded-lg bg-slate-800/30 p-2 text-center">
              <p className="text-xs text-slate-500">STANDARD</p>
              <p className="text-sm font-medium text-cyan-400">{stats.byPlan.STANDARD}건</p>
            </div>
            <div className="rounded-lg bg-slate-800/30 p-2 text-center">
              <p className="text-xs text-slate-500">PREMIUM</p>
              <p className="text-sm font-medium text-yellow-400">{stats.byPlan.PREMIUM}건</p>
            </div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap gap-4 rounded-xl border border-slate-800 bg-slate-900/50 p-4">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            placeholder="사용자 이름 또는 이메일 검색..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-800 py-2 pl-10 pr-4 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none"
        >
          <option value="all">전체 상태</option>
          <option value="PENDING">대기중</option>
          <option value="COMPLETED">승인됨</option>
          <option value="REJECTED">거절됨</option>
          <option value="FAILED">실패</option>
          <option value="REFUNDED">환불됨</option>
          <option value="CANCELLED">취소됨</option>
        </select>
        <select
          value={methodFilter}
          onChange={(e) => setMethodFilter(e.target.value)}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none"
        >
          <option value="all">전체 방법</option>
          <option value="PAYPAL">PayPal</option>
          <option value="TRANSFER">계좌이체</option>
        </select>
      </div>

      {/* Payments Table */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/50 overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-slate-800 bg-slate-800/50">
              <th className="px-4 py-3 text-left text-xs font-medium text-slate-400 uppercase">사용자</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-slate-400 uppercase">플랜</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-slate-400 uppercase">금액</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-slate-400 uppercase">결제 방법</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-slate-400 uppercase">상태</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-slate-400 uppercase">요청일</th>
              <th className="px-4 py-3 text-right text-xs font-medium text-slate-400 uppercase">작업</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {filteredPayments.map((payment) => {
              const MethodIcon = getMethodIcon(payment.method);
              return (
                <tr key={payment.id} className="hover:bg-slate-800/30">
                  <td className="px-4 py-4">
                    <div>
                      <p className="font-medium text-white">{payment.userName}</p>
                      <p className="text-sm text-slate-500">{payment.userEmail}</p>
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      payment.plan === 'PREMIUM' ? 'bg-yellow-900/30 text-yellow-400' :
                      'bg-cyan-900/30 text-cyan-400'
                    }`}>
                      {payment.plan}
                    </span>
                  </td>
                  <td className="px-4 py-4">
                    <span className="font-medium text-white">₩{payment.amount.toLocaleString()}</span>
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-2 text-slate-300">
                      <MethodIcon className="h-4 w-4" />
                      {payment.method === 'PAYPAL' ? 'PayPal' : '계좌이체'}
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${getStatusColor(payment.status)}`}>
                      {getStatusText(payment.status)}
                    </span>
                  </td>
                  <td className="px-4 py-4 text-sm text-slate-500">
                    {new Date(payment.createdAt).toLocaleDateString('ko-KR')}
                  </td>
                  <td className="px-4 py-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      {/* 상태별 액션 버튼 */}
                      {payment.status === 'PENDING' && (
                        <>
                          <button
                            onClick={() => handleApprove(payment.id)}
                            className="rounded-lg bg-green-900/30 px-3 py-1.5 text-sm text-green-400 hover:bg-green-900/50"
                          >
                            승인
                          </button>
                          <button
                            onClick={() => handleReject(payment.id)}
                            className="rounded-lg bg-red-900/30 px-3 py-1.5 text-sm text-red-400 hover:bg-red-900/50"
                          >
                            거절
                          </button>
                        </>
                      )}
                      {/* 완료된 결제 → 환불 가능 */}
                      {(payment.status === 'COMPLETED' || payment.status === 'APPROVED') && (
                        <button
                          onClick={() => handleRefund(payment.id)}
                          className="rounded-lg bg-purple-900/30 px-3 py-1.5 text-sm text-purple-400 hover:bg-purple-900/50"
                          title="환불 처리"
                        >
                          환불
                        </button>
                      )}
                      {/* 승인 완료 날짜 표시 */}
                      {payment.status === 'COMPLETED' && payment.approvedAt && (
                        <span className="text-xs text-slate-500 ml-2">
                          {new Date(payment.approvedAt).toLocaleDateString('ko-KR')}
                        </span>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {filteredPayments.length === 0 && (
          <div className="py-12 text-center text-slate-500">
            검색 결과가 없습니다
          </div>
        )}
      </div>
    </div>
  );
}

const mockPayments: Payment[] = [
  {
    id: '1',
    userId: '1',
    userName: '김대표',
    userEmail: 'ceo@example.com',
    plan: 'PREMIUM',
    amount: 99000,
    method: 'PAYPAL',
    status: 'COMPLETED',
    createdAt: '2026-05-10',
    approvedAt: '2026-05-11',
    transactionId: 'PAY-123456',
  },
  {
    id: '2',
    userId: '2',
    userName: '이관리',
    userEmail: 'admin@example.com',
    plan: 'STANDARD',
    amount: 99000,
    method: 'TRANSFER',
    status: 'PENDING',
    createdAt: '2026-05-12',
    approvedAt: null,
    transactionId: '3333-01-0731396',
  },
  {
    id: '3',
    userId: '3',
    userName: '박사용',
    userEmail: 'user@example.com',
    plan: 'STANDARD',
    amount: 99000,
    method: 'PAYPAL',
    status: 'PENDING',
    createdAt: '2026-05-13',
    approvedAt: null,
    transactionId: null,
  },
  {
    id: '4',
    userId: '4',
    userName: '최고객',
    userEmail: 'customer@example.com',
    plan: 'PREMIUM',
    amount: 99000,
    method: 'TRANSFER',
    status: 'REJECTED',
    createdAt: '2026-05-08',
    approvedAt: null,
    transactionId: '3333-01-0731397',
  },
  {
    id: '5',
    userId: '1',
    userName: '김대표',
    userEmail: 'ceo@example.com',
    plan: 'STANDARD',
    amount: 99000,
    method: 'PAYPAL',
    status: 'REFUNDED',
    createdAt: '2026-05-05',
    approvedAt: '2026-05-06',
    transactionId: 'PAY-123457',
  },
];