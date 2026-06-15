// src/components/landing/PricingModal.tsx
"use client";

import { useState, useEffect } from 'react';

export default function PricingModal() {
  const [open, setOpen] = useState(false);

  
  useEffect(() => {
    const handler = () => setOpen(true);
    window.addEventListener('openPricing', handler);
    return () => window.removeEventListener('openPricing', handler);
  }, []);

  return (
    <>
      <button onClick={() => setOpen(true)} className="fixed bottom-4 right-4 bg-cyan-500 text-white px-4 py-2 rounded-xl shadow-lg">
        요금제 보기
      </button>
      {open && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center">
          <div className="bg-[#0F1629] p-8 rounded-xl max-w-md w-full">
            <h2 className="text-xl font-bold text-white mb-4">요금제 안내</h2>
            <p className="text-slate-300 mb-4">여기에 요금제 상세 정보를 넣으세요.</p>
            <button onClick={() => setOpen(false)} className="mt-4 px-4 py-2 bg-cyan-600 text-white rounded">닫기</button>
          </div>
        </div>
      )}
    </>
  );
}
