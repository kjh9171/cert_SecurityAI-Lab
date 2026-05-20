import React, { useState } from 'react';
import { payments as paymentsApi } from '../services/api';

const PLANS = [
  {
    id: 'pro',
    name: 'Pro',
    price: 69,
    currency: 'USD',
    period: '/월',
    features: ['월 5회 취약점 진단', 'AI 기반 분석 (OpenRouter)', 'ISMS-P 갭 분석', '운영명세서 관리', '보고서 생성', '기본 지원'],
    paypalLink: 'https://www.paypal.com/ncp/payment/VN5XKUZJDP9NN',
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    price: 499,
    currency: 'USD',
    period: '/년',
    features: ['무제한 취약점 진단', 'AI 기반 분석 (OpenRouter + Gemini)', 'ISMS-P 갭 분석', '운영명세서 관리', '맞춤 보고서', '우선 지원', '전담 매니저', '맞춤 통제항목 설정'],
    paypalLink: 'https://www.paypal.com/ncp/payment/9CGWDTGUBXUT2',
    popular: true,
  },
];

export default function SubscriptionPage() {
  const [loading, setLoading] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [userId, setUserId] = useState('');

  const handlePayPalCheckout = async (plan: typeof PLANS[0]) => {
    setLoading(plan.id);
    setMessage('');
    try {
      const order = await paymentsApi.createOrder(plan.id);
      const popup = window.open('', 'PayPal', 'width=600,height=700');
      if (!popup) {
        setMessage('팝업이 차단되었습니다. 팝업을 허용해주세요.');
        setLoading(null);
        return;
      }
      popup.document.write(`
        <html><body style="margin:0;display:flex;justify-content:center;align-items:center;min-height:100vh;background:#f5f5f5;font-family:sans-serif;">
        <div style="background:#fff;padding:40px;border-radius:16px;text-align:center;max-width:400px;box-shadow:0 4px 20px rgba(0,0,0,0.1);">
          <h2 style="margin:0 0 8px;color:#1a1a1a;">${plan.name} Plan</h2>
          <p style="font-size:28px;font-weight:bold;color:#2563eb;margin:0 0 24px;">$${plan.price}${plan.period}</p>
          <div id="paypal-button-container" style="margin-bottom:16px;"></div>
          <p style="font-size:12px;color:#666;">결제 진행 중... 팝업을 닫지 마세요.</p>
        </div>
        <script src="https://www.paypal.com/sdk/js?client-id=${import.meta.env.VITE_PAYPAL_CLIENT_ID || 'AcBklTtUmoWL3NA2URc6agKpfcV3SK6CJxNTCfVaYA4-ejNP_pVpz3EXhlIyyKbDbcy6PkRBakygHY6_'}&currency=USD"></script>
        <script>
          paypal.Buttons({
            createOrder: function() { return '${order.id}'; },
            onApprove: function(data) {
              window.opener.postMessage({ type: 'PAYPAL_APPROVED', orderID: data.orderID, plan: '${plan.id}' }, '*');
              window.close();
            },
            onCancel: function() { window.close(); },
            onError: function(err) {
              window.opener.postMessage({ type: 'PAYPAL_ERROR', error: err.toString(), plan: '${plan.id}' }, '*');
              window.close();
            }
          }).render('#paypal-button-container');
        </script>
        </body></html>
      `);
    } catch (err: any) {
      setMessage(err.message || '결제 초기화 실패');
      setLoading(null);
    }
  };

  React.useEffect(() => {
    const handler = async (e: MessageEvent) => {
      if (e.data?.type === 'PAYPAL_APPROVED') {
        setLoading(e.data.plan);
        try {
          await paymentsApi.captureOrder(e.data.orderID, e.data.plan);
          setMessage('✅ 결제가 완료되었습니다! 감사합니다.');
        } catch (err: any) {
          setMessage('❌ 결제 확인 실패: ' + (err.message || ''));
        }
        setLoading(null);
      }
      if (e.data?.type === 'PAYPAL_ERROR') {
        setMessage('❌ ' + (e.data.error || '결제 실패'));
        setLoading(null);
      }
    };
    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">요금제</h1>
        <p className="text-sm text-gray-500">필요한 기능에 맞는 요금제를 선택하세요</p>
      </div>

      {message && (
        <div className={`p-4 rounded-xl text-sm font-bold ${message.includes('✅') ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : message.includes('❌') ? 'bg-red-50 text-red-700 border border-red-200' : 'bg-blue-50 text-blue-700 border border-blue-200'}`}>
          {message}
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-6 max-w-3xl mx-auto">
        {PLANS.map(plan => (
          <div key={plan.id} className={`relative bg-white border-2 rounded-2xl p-6 transition-shadow hover:shadow-lg ${plan.popular ? 'border-blue-500 shadow-blue-100' : 'border-gray-200'}`}>
            {plan.popular && (
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-blue-600 text-white text-[10px] font-bold px-4 py-1 rounded-full">
                추천
              </div>
            )}
            <div className="text-center mb-6">
              <h2 className="text-lg font-bold text-gray-900">{plan.name}</h2>
              <div className="mt-2">
                <span className="text-3xl font-bold text-gray-900">${plan.price}</span>
                <span className="text-sm text-gray-500">{plan.period}</span>
              </div>
            </div>
            <ul className="space-y-2 mb-6">
              {plan.features.map((f, i) => (
                <li key={i} className="flex items-center gap-2 text-xs text-gray-600">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#10B981" strokeWidth="2"><polyline points="20 6 9 17 4 12"/></svg>
                  {f}
                </li>
              ))}
            </ul>
            <button
              onClick={() => handlePayPalCheckout(plan)}
              disabled={loading !== null}
              className={`w-full py-3 rounded-xl text-sm font-bold text-white transition-all ${
                plan.popular ? 'bg-blue-600 hover:bg-blue-700' : 'bg-gray-800 hover:bg-gray-900'
              } disabled:opacity-50 disabled:cursor-not-allowed`}
            >
              {loading === plan.id ? '처리 중...' : `PayPal로 결제하기`}
            </button>
            {plan.paypalLink && (
              <a href={plan.paypalLink} target="_blank" rel="noopener noreferrer"
                className="block mt-2 text-center text-[10px] text-gray-400 hover:text-blue-500 underline">
                PayPal 결제 페이지로 이동 (새 창)
              </a>
            )}
          </div>
        ))}
      </div>
      <div className="text-center text-[10px] text-gray-400 mt-4">
        <p>결제는 PayPal을 통해 안전하게 처리됩니다.</p>
        <p>결제 관련 문의는 고객센터를 이용해주세요.</p>
      </div>
    </div>
  );
}
