'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { 
  CreditCard, 
  CheckCircle, 
  Clock, 
  XCircle, 
  ArrowUpCircle,
  Building2,
  Download,
  Loader2
} from 'lucide-react';

interface Payment {
  id: string;
  amount: number;
  planType: string;
  method: string;
  status: string;
  createdAt: string;
  transactionId?: string;
}

const plans = [
  {
    name: 'FREE',
    price: '무료',
    description: '서버 진단 월 1회, 샘플 보고서 열람',
    features: ['서버 진단 월 1회', '샘플 보고서 열람', '기본 대시보드'],
  },
  {
    name: 'STANDARD',
    price: '$69/월 (₩99,000/월)',
    description: '무제한 서버 진단, AI 분석, PDF 보고서',
    features: ['무제한 서버 진단', 'AI 분석 보고서', 'PDF 보고서 생성', '이메일 알림', 'ISMS-P 매핑'],
    recommended: true,
  },
  {
    name: 'PREMIUM',
    price: '$499/월 (₩690,000/월)',
    description: 'STANDARD 전체 + ISMS-P 문서 자동화',
    features: ['STANDARD 전체 기능', 'ISMS-P 문서 자동화', '갭 분석 보고서', '운영명세서', '전담 컨설턴트'],
  },
];

export default function BillingPage() {
  const { data: session } = useSession();
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingPayment, setProcessingPayment] = useState(false);
  const [transferModalOpen, setTransferModalOpen] = useState(false);

  const userPlan = (session?.user as any)?.plan || 'FREE';

  useEffect(() => {
    const fetchPayments = async () => {
      try {
        const res = await fetch('/api/payments');
        if (res.ok) {
          const data = await res.json();
          setPayments(data.payments || []);
        }
      } catch (err) {
        console.error('Failed to fetch payments:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchPayments();
  }, []);

  const handlePayPalPayment = async (planType: string) => {
    setProcessingPayment(true);
    try {
      const res = await fetch('/api/payments/paypal/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ planType }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data.approvalUrl) {
          window.location.href = data.approvalUrl;
        }
      }
    } catch (err) {
      console.error('Payment error:', err);
    } finally {
      setProcessingPayment(false);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'COMPLETED':
      case 'APPROVED':
        return <CheckCircle className="h-5 w-5 text-green-400" />;
      case 'PENDING':
        return <Clock className="h-5 w-5 text-yellow-400" />;
      case 'FAILED':
      case 'REJECTED':
        return <XCircle className="h-5 w-5 text-red-400" />;
      default:
        return <Clock className="h-5 w-5 text-slate-400" />;
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'COMPLETED':
      case 'APPROVED':
        return '완료';
      case 'PENDING':
        return '대기중';
      case 'FAILED':
      case 'REJECTED':
        return '실패';
      default:
        return status;
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 animate-pulse rounded bg-slate-800" />
        <div className="grid gap-6 md:grid-cols-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-64 animate-pulse rounded-xl bg-slate-800" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">빌링 & 플랜</h1>
        <p className="mt-1 text-slate-400">현재 플랜을 확인하고 업그레이드하세요</p>
      </div>

      {/* Current Plan */}
      <div className="rounded-xl border border-cyan-500/50 bg-cyan-950/20 p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-slate-400">현재 플랜</p>
            <p className="mt-1 text-2xl font-bold text-white">{userPlan}</p>
          </div>
          <div className="text-right">
            <p className="text-sm text-slate-400">다음 결제일</p>
            <p className="mt-1 text-lg font-medium text-white">-</p>
          </div>
        </div>
      </div>

      {/* Plans */}
      <div className="grid gap-6 md:grid-cols-3">
        {plans.map((plan) => {
          const isCurrent = userPlan === plan.name;
          const isStandard = plan.name === 'STANDARD';
          
          return (
            <div
              key={plan.name}
              className={`relative rounded-xl border p-6 ${
                isCurrent
                  ? 'border-cyan-500 bg-slate-800/50'
                  : plan.recommended
                  ? 'border-slate-700 bg-slate-900/50'
                  : 'border-slate-800 bg-slate-900/50'
              }`}
            >
              {plan.recommended && !isCurrent && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-cyan-500 px-3 py-1 text-xs font-medium text-white">
                  추천
                </div>
              )}
              
              {isCurrent && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-cyan-500 px-3 py-1 text-xs font-medium text-white">
                  현재 플랜
                </div>
              )}

              <div className="mb-4">
                <h3 className="text-lg font-semibold text-white">{plan.name}</h3>
                <div className="mt-2 text-2xl font-bold text-white">{plan.price}</div>
                <p className="mt-2 text-sm text-slate-400">{plan.description}</p>
              </div>

              <ul className="mb-6 space-y-2">
                {plan.features.map((feature, index) => (
                  <li key={index} className="flex items-center gap-2 text-sm text-slate-300">
                    <CheckCircle className="h-4 w-4 text-cyan-500" />
                    {feature}
                  </li>
                ))}
              </ul>

              {isCurrent ? (
                <button
                  disabled
                  className="w-full cursor-not-allowed rounded-lg bg-slate-700 py-3 text-center text-sm font-medium text-slate-400"
                >
                  현재 플랜
                </button>
              ) : plan.name === 'FREE' ? (
                <button
                  className="w-full rounded-lg border border-slate-700 py-3 text-center text-sm font-medium text-slate-300 hover:border-cyan-500 hover:text-white"
                >
                  현재 유지
                </button>
              ) : plan.name === 'PREMIUM' ? (
                <button
                  className="w-full rounded-lg border border-slate-700 py-3 text-center text-sm font-medium text-slate-300 hover:border-cyan-500 hover:text-white"
                >
                  문의하기
                </button>
              ) : (
                <div className="space-y-2">
                  <button
                    onClick={() => handlePayPalPayment(plan.name)}
                    disabled={processingPayment}
                    className="w-full flex items-center justify-center gap-2 bg-cyan-600 hover:bg-cyan-500 disabled:bg-cyan-800 text-white py-3 rounded-lg font-medium transition-colors"
                  >
                    {processingPayment ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        처리중...
                      </>
                    ) : (
                      <>
                        <CreditCard className="h-4 w-4" />
                        PayPal로 결제
                      </>
                    )}
                  </button>
                  <button
                    onClick={() => setTransferModalOpen(true)}
                    className="w-full flex items-center justify-center gap-2 border border-slate-700 py-3 rounded-lg text-sm font-medium text-slate-300 hover:border-cyan-500 hover:text-white transition-colors"
                  >
                    <Building2 className="h-4 w-4" />
                    계좌이체
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Payment History */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
        <h2 className="text-lg font-semibold text-white mb-4">결제 내역</h2>
        
        {payments.length === 0 ? (
          <div className="py-8 text-center text-slate-400">
            결제 내역이 없습니다.
          </div>
        ) : (
          <div className="space-y-3">
            {payments.map((payment) => (
              <div
                key={payment.id}
                className="flex items-center justify-between rounded-lg border border-slate-700 bg-slate-800/30 p-4"
              >
                <div className="flex items-center gap-4">
                  {getStatusIcon(payment.status)}
                  <div>
                    <p className="font-medium text-white">{payment.planType} 플랜</p>
                    <p className="text-xs text-slate-500">
                      {payment.method === 'PAYPAL' ? 'PayPal' : '계좌이체'} • {new Date(payment.createdAt).toLocaleDateString('ko-KR')}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <p className="font-medium text-white">₩{payment.amount.toLocaleString()}</p>
                  <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    payment.status === 'COMPLETED' || payment.status === 'APPROVED' ? 'bg-green-900/30 text-green-400' :
                    payment.status === 'PENDING' ? 'bg-yellow-900/30 text-yellow-400' :
                    'bg-red-900/30 text-red-400'
                  }`}>
                    {getStatusText(payment.status)}
                  </span>
                  {payment.status === 'COMPLETED' && (
                    <button className="rounded-lg p-2 text-slate-400 hover:bg-slate-800">
                      <Download className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Transfer Modal */}
      {transferModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-full max-w-md rounded-xl border border-slate-800 bg-slate-900 p-6">
            <h3 className="text-lg font-semibold text-white">계좌이체 결제</h3>
            <p className="mt-2 text-sm text-slate-400">
              아래 계좌로 입금 후 관리자가 확인하여 플랜을 업그레이드합니다.
            </p>
            
            <div className="mt-6 rounded-lg bg-slate-800 p-4">
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-400">은행</span>
                  <span className="text-white font-medium">카카오뱅크</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">계좌번호</span>
                  <span className="text-white font-medium">3333-01-0731396</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">예금주</span>
                  <span className="text-white font-medium">김종환</span>
                </div>
                <div className="flex justify-between border-t border-slate-700 pt-2 mt-2">
                  <span className="text-slate-400">금액</span>
                  <span className="text-cyan-400 font-bold">₩99,000</span>
                </div>
              </div>
            </div>

            <div className="mt-6 flex gap-3">
              <button
                onClick={() => setTransferModalOpen(false)}
                className="flex-1 rounded-lg border border-slate-700 py-3 text-center text-sm font-medium text-slate-300 hover:border-slate-600"
              >
                취소
              </button>
              <button
                onClick={async () => {
                  await fetch('/api/payments/transfer', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ planType: 'STANDARD', amount: 99000 }),
                  });
                  setTransferModalOpen(false);
                  alert('결제 신청이 완료되었습니다. 입금 확인 후 관리자가 승인합니다.');
                }}
                className="flex-1 bg-cyan-600 hover:bg-cyan-500 text-white py-3 rounded-lg text-sm font-medium"
              >
                결제 신청
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}