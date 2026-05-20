import React, { useState, useEffect, useRef } from 'react';
import { assets as assetsApi, audit as auditApi } from '../services/api';

export default function AuditPage() {
  const [assetList, setAssetList] = useState<any[]>([]);
  const [step, setStep] = useState(0);
  const [selectedAsset, setSelectedAsset] = useState<any>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [results, setResults] = useState<any>(null);
  const [vulns, setVulns] = useState<any[]>([]);
  const [aiError, setAiError] = useState('');
  const abortRef = useRef(false);

  useEffect(() => { assetsApi.list().then(setAssetList); }, []);

  const startAudit = async (asset: any) => {
    setSelectedAsset(asset);
    setStep(1);
  };

  const runAnalysis = async () => {
    setStep(3);
    setAnalyzing(true);
    setAiError('');
    abortRef.current = false;
    setProgress(0);
    try {
      await auditApi.start(selectedAsset.id);
      // Simulate progress while waiting for AI
      let p = 0;
      const timer = setInterval(() => {
        if (abortRef.current) { clearInterval(timer); return; }
        p += Math.random() * 5 + 1;
        if (p >= 95) {
          clearInterval(timer);
          p = 95;
        }
        setProgress(p);
      }, 200);

      const result = await auditApi.analyze({
        asset_name: selectedAsset.name,
        asset_type: selectedAsset.type,
        os: selectedAsset.os
      });

      if (abortRef.current) return;
      clearInterval(timer);
      setProgress(100);
      setResults(result);
      setVulns(result.vulnerabilities || []);
      setAnalyzing(false);
      setStep(4);
    } catch (err: any) {
      if (abortRef.current) return;
      setAnalyzing(false);
      setAiError(err.message || 'AI 분석 실패');
      setStep(4);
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
          <p className="text-xs text-gray-400">OpenRouter / Gemini AI로 실제 취약점 분석을 수행합니다.</p>
          <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
            <div className="bg-blue-600 h-2 rounded-full transition-all duration-100" style={{ width: `${progress}%` }}/>
          </div>
          <p className="text-[10px] text-gray-400">{Math.round(progress)}%</p>
        </div>
      )}

      {step === 4 && results && (
        <div className="space-y-4">
          <div className="bg-white border border-gray-200 rounded-xl p-6 text-center">
            <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-500 mx-auto flex items-center justify-center">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
            </div>
            <h3 className="text-base font-bold mt-3">AI 진단 완료</h3>
            <p className="text-xs text-gray-500 mt-1">종합 보안 점수: <strong className="text-lg">{results.score}</strong> / 100</p>
            <div className="grid grid-cols-4 gap-4 bg-slate-50 rounded-xl p-4 mt-4">
              <div><p className="text-lg font-bold text-red-500">{results.critical_count || 0}</p><p className="text-[10px] text-gray-400">치명</p></div>
              <div><p className="text-lg font-bold text-amber-500">{results.high_count || 0}</p><p className="text-[10px] text-gray-400">높음</p></div>
              <div><p className="text-lg font-bold text-blue-500">{results.medium_count || 0}</p><p className="text-[10px] text-gray-400">보통</p></div>
              <div><p className="text-lg font-bold text-emerald-600">{results.low_count || 0}</p><p className="text-[10px] text-gray-400">낮음</p></div>
            </div>
          </div>
          {vulns.length > 0 && (
            <div className="bg-white border border-gray-200 rounded-xl p-6">
              <h3 className="text-sm font-bold text-gray-900 mb-4">취약점 목록</h3>
              <div className="space-y-3">
                {vulns.map((v, i) => (
                  <div key={i} className="border border-gray-100 rounded-xl p-4 hover:bg-gray-50/50 transition">
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                        v.severity === 'critical' ? 'bg-red-100 text-red-700' :
                        v.severity === 'high' ? 'bg-amber-100 text-amber-700' :
                        v.severity === 'medium' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-600'
                      }`}>{v.severity}</span>
                      <span className="text-[10px] text-gray-400">{v.category || v.isms_control_id}</span>
                    </div>
                    <h4 className="text-sm font-semibold text-gray-900">{v.title}</h4>
                    <p className="text-xs text-gray-500 mt-1">{v.description}</p>
                    {v.remediation && (
                      <div className="mt-2 p-2 bg-emerald-50 border border-emerald-100 rounded-lg">
                        <p className="text-[10px] text-emerald-600 font-bold">조치 방법</p>
                        <p className="text-xs text-emerald-900 mt-0.5">{v.remediation}</p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {step === 4 && aiError && (
        <div className="bg-white border border-gray-200 rounded-xl p-8 text-center">
          <div className="w-12 h-12 rounded-full bg-red-50 text-red-500 mx-auto flex items-center justify-center">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
          </div>
          <h3 className="text-base font-bold mt-4">AI 분석 실패</h3>
          <p className="text-xs text-red-500 mt-2">{aiError}</p>
          <button onClick={() => { setStep(2); setAiError(''); }} className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg text-xs font-bold">다시 시도</button>
        </div>
      )}
    </div>
  );
}
