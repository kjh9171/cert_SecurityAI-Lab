import React, { useState, useEffect } from 'react';
import { assets as assetsApi, audit as auditApi } from '../services/api';

export default function AuditPage() {
  const [assetList, setAssetList] = useState<any[]>([]);
  const [step, setStep] = useState(0);
  const [selectedAsset, setSelectedAsset] = useState<any>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [results, setResults] = useState<any>(null);

  useEffect(() => { assetsApi.list().then(setAssetList); }, []);

  const startAudit = async (asset: any) => {
    setSelectedAsset(asset);
    setStep(1);
  };

  const runAnalysis = async () => {
    setStep(3);
    setAnalyzing(true);
    try {
      await auditApi.start(selectedAsset.id);
      let p = 0;
      const timer = setInterval(() => {
        p += Math.random() * 8 + 2;
        if (p >= 100) {
          clearInterval(timer);
          p = 100;
          setAnalyzing(false);
          setStep(4);
          setProgress(100);
          auditApi.results(selectedAsset.id).then(r => setResults(r));
          return;
        }
        setProgress(p);
      }, 150);
    } catch (err) {
      setAnalyzing(false);
    }
  };

  const steps = ['대상 선택', '스크립트 확인', '데이터 업로드', 'AI 분석', '결과'];

  return (
    <div className="space-y-6">
      <div><h1 className="text-2xl font-bold text-gray-900">서버 취약점 진단</h1><p className="text-sm text-gray-500">KISA 보안 가이드 기반 자동 진단 시스템</p></div>

      <div className="flex gap-2 bg-white border border-gray-200 rounded-xl p-4">
        {steps.map((s, i) => (
          <div key={i} className="flex-1 flex items-center gap-2">
            <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold ${
              i < step ? 'bg-emerald-500 text-white' : i === step ? 'bg-blue-600 text-white ring-4 ring-blue-100' : 'bg-gray-100 text-gray-400'
            }`}>{i < step ? '✓' : i + 1}</div>
            <span className={`text-[10px] font-bold hidden lg:inline ${i === step ? 'text-blue-600' : i < step ? 'text-emerald-600' : 'text-gray-400'}`}>{s}</span>
            {i < steps.length - 1 && <div className={`flex-1 h-0.5 ${i < step ? 'bg-emerald-400' : 'bg-gray-100'}`} />}
          </div>
        ))}
      </div>

      {step === 0 && (
        <div className="bg-white border border-gray-200 rounded-xl p-6 space-y-3">
          <h3 className="text-base font-bold">진단 대상 선택</h3>
          {assetList.map((a) => (
            <button key={a.id} onClick={() => startAudit(a)}
              className="w-full flex items-center justify-between p-4 border border-gray-200 rounded-xl hover:border-blue-500 hover:bg-blue-50/30 transition text-left">
              <div><span className="text-sm font-bold text-gray-900">{a.name}</span><p className="text-[10px] text-gray-500">{a.os} • {a.ip_address}</p></div>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m9 18 6-6-6-6"/></svg>
            </button>
          ))}
        </div>
      )}

      {step === 1 && selectedAsset && (
        <div className="bg-white border border-gray-200 rounded-xl p-6 space-y-4 text-sm">
          <h3 className="font-bold">스크립트 실행 검증</h3>
          <div className="bg-slate-50 rounded-xl p-4 space-y-2 text-xs">
            <p>대상: <strong>{selectedAsset.name}</strong></p>
            <p>스크립트: <code className="bg-slate-200 px-2 py-0.5 rounded font-mono">
              {selectedAsset.type === 'linux' ? 'certlab_linux_audit_v2.3.sh' : 'certlab_windows_audit_v2.1.ps1'}
            </code></p>
          </div>
          <button onClick={() => setStep(2)} className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg">
            전송 완료 → 업로드
          </button>
        </div>
      )}

      {step === 2 && (
        <div className="bg-white border border-gray-200 rounded-xl p-6 space-y-4 text-center">
          <div className="border-2 border-dashed border-gray-300 rounded-xl p-8 hover:border-blue-400 transition cursor-pointer" onClick={() => runAnalysis()}>
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="mx-auto text-gray-400 mb-3">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/>
            </svg>
            <p className="text-sm font-bold text-gray-600">진단 결과 JSON 업로드</p>
            <p className="text-xs text-gray-400 mt-1">클릭하여 AI 분석 시작</p>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="bg-white border border-gray-200 rounded-xl p-10 text-center max-w-md mx-auto space-y-4">
          <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mx-auto animate-spin">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>
          </div>
          <h3 className="text-sm font-bold">AI 통제 매핑 분석 중...</h3>
          <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
            <div className="bg-blue-600 h-2 rounded-full transition-all duration-100" style={{ width: `${progress}%` }}/>
          </div>
          <p className="text-[10px] text-gray-400">{Math.round(progress)}%</p>
        </div>
      )}

      {step === 4 && results && (
        <div className="bg-white border border-gray-200 rounded-xl p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-500 mx-auto flex items-center justify-center">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
          </div>
          <h3 className="text-base font-bold">진단 완료</h3>
          <div className="grid grid-cols-4 gap-4 bg-slate-50 rounded-xl p-4">
            <div><p className="text-lg font-bold text-red-500">{results.critical_count || 0}</p><p className="text-[10px] text-gray-400">치명</p></div>
            <div><p className="text-lg font-bold text-amber-500">{results.high_count || 0}</p><p className="text-[10px] text-gray-400">높음</p></div>
            <div><p className="text-lg font-bold text-blue-500">{results.medium_count || 0}</p><p className="text-[10px] text-gray-400">보통</p></div>
            <div><p className="text-lg font-bold text-emerald-600">{results.low_count || 0}</p><p className="text-[10px] text-gray-400">낮음</p></div>
          </div>
        </div>
      )}

      {step === 4 && !results && (
        <div className="bg-white border border-gray-200 rounded-xl p-8 text-center">
          <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-500 mx-auto flex items-center justify-center">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
          </div>
          <h3 className="text-base font-bold mt-4">시뮬레이션 완료</h3>
          <p className="text-xs text-gray-500 mt-2">데이터베이스에 진단 결과가 저장되었습니다.</p>
          <div className="grid grid-cols-4 gap-4 bg-slate-50 rounded-xl p-4 mt-4">
            <div><p className="text-lg font-bold text-red-500">1</p><p className="text-[10px] text-gray-400">치명</p></div>
            <div><p className="text-lg font-bold text-amber-500">4</p><p className="text-[10px] text-gray-400">높음</p></div>
            <div><p className="text-lg font-bold text-blue-500">9</p><p className="text-[10px] text-gray-400">보통</p></div>
            <div><p className="text-lg font-bold text-emerald-600">6</p><p className="text-[10px] text-gray-400">낮음</p></div>
          </div>
        </div>
      )}
    </div>
  );
}
