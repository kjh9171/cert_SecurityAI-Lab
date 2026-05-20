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

  const startAudit = (asset: any) => {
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
      
      let p = 0;
      const timer = setInterval(() => {
        if (abortRef.current) { clearInterval(timer); return; }
        p += Math.random() * 5 + 1;
        if (p >= 95) { clearInterval(timer); p = 95; }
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

  const getScoreColor = (score: number) => {
    if (score < 60) return { bg: 'bg-red-100', text: 'text-red-600', border: 'border-red-200', label: '위험' };
    if (score < 80) return { bg: 'bg-amber-100', text: 'text-amber-600', border: 'border-amber-200', label: '주의' };
    return { bg: 'bg-emerald-100', text: 'text-emerald-600', border: 'border-emerald-200', label: '양호' };
  };

  const severityConfig: Record<string, { bg: string; text: string; label: string }> = {
    critical: { bg: 'bg-red-100', text: 'text-red-700', label: '치명' },
    high: { bg: 'bg-orange-100', text: 'text-orange-700', label: '높음' },
    medium: { bg: 'bg-amber-100', text: 'text-amber-700', label: '보통' },
    low: { bg: 'bg-blue-100', text: 'text-blue-700', label: '낮음' },
  };

  const steps = [
    { label: '대상 선택', icon: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2' },
    { label: '스크립트 확인', icon: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z' },
    { label: '결과 업로드', icon: 'M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12' },
    { label: 'AI 분석', icon: 'M13 10V3L4 14h7v7l9-11h-7z' },
    { label: '결과 확인', icon: 'M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">서버 취약점 진단</h1>
        <p className="text-sm text-gray-500">KISA 보안 가이드 기반 AI 자동 진단 시스템</p>
      </div>

      {/* 진행 단계 표시 */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
        <div className="flex items-center justify-between">
          {steps.map((s, i) => (
            <React.Fragment key={i}>
              <div className="flex flex-col items-center">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                  i < step ? 'bg-emerald-500 text-white' : i === step ? 'bg-blue-600 text-white ring-4 ring-blue-100' : 'bg-gray-100 text-gray-400'
                }`}>
                  {i < step ? (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 13l4 4L19 7"/></svg>
                  ) : (
                    <span className="text-sm font-bold">{i + 1}</span>
                  )}
                </div>
                <span className={`text-xs mt-2 font-medium ${i === step ? 'text-blue-600' : i < step ? 'text-emerald-600' : 'text-gray-400'}`}>{s.label}</span>
              </div>
              {i < steps.length - 1 && (
                <div className={`flex-1 h-1 mx-2 rounded ${i < step ? 'bg-emerald-400' : 'bg-gray-200'}`} />
              )}
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* Step 0: 자산 선택 */}
      {step === 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <h3 className="text-base font-bold text-gray-900 mb-4 flex items-center gap-2">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-blue-600">
              <rect width="20" height="8" x="2" y="2" rx="2"/><rect width="20" height="8" x="2" y="14" rx="2"/><line x1="6" x2="6.01" y1="6" y2="6"/><line x1="6" x2="6.01" y1="18" y2="18"/>
            </svg>
            진단할 자산을 선택하세요
          </h3>
          {assetList.length === 0 ? (
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth="2">
                  <path d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/>
                </svg>
              </div>
              <p className="text-gray-500 font-medium">등록된 자산이 없습니다</p>
              <p className="text-sm text-gray-400 mt-1">자산을 먼저 등록해주세요</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {assetList.map((a) => (
                <button key={a.id} onClick={() => startAudit(a)}
                  className="p-5 border-2 border-gray-100 rounded-xl hover:border-blue-500 hover:bg-blue-50/30 transition text-left group">
                  <div className="flex items-start justify-between mb-3">
                    <div className={`p-2 rounded-lg ${a.type === 'linux' ? 'bg-emerald-100' : a.type === 'windows' ? 'bg-blue-100' : 'bg-amber-100'}`}>
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={a.type === 'linux' ? '#059669' : a.type === 'windows' ? '#2563EB' : '#D97706'} strokeWidth="2">
                        <rect width="20" height="8" x="2" y="2" rx="2"/><rect width="20" height="8" x="2" y="14" rx="2"/><line x1="6" x2="6.01" y1="6" y2="6"/><line x1="6" x2="6.01" y1="18" y2="18"/>
                      </svg>
                    </div>
                    <span className={`text-xs px-2 py-1 rounded-full font-medium ${a.status === 'done' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                      {a.status === 'done' ? '진단 완료' : '미진단'}
                    </span>
                  </div>
                  <h4 className="font-bold text-gray-900 text-sm">{a.name}</h4>
                  <p className="text-xs text-gray-500 mt-1">{a.os} • {a.ip_address}</p>
                  {a.score !== null && (
                    <div className="mt-3 flex items-center gap-2">
                      <div className="flex-1 bg-gray-100 rounded-full h-2">
                        <div className={`h-2 rounded-full ${a.score < 60 ? 'bg-red-500' : a.score < 80 ? 'bg-amber-500' : 'bg-emerald-500'}`} style={{ width: `${a.score}%` }} />
                      </div>
                      <span className={`text-xs font-bold ${a.score < 60 ? 'text-red-500' : a.score < 80 ? 'text-amber-500' : 'text-emerald-500'}`}>{a.score}</span>
                    </div>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Step 1: 스크립트 확인 */}
      {step === 1 && selectedAsset && (
        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2563EB" strokeWidth="2">
                <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
              </svg>
            </div>
            <div>
              <h3 className="text-base font-bold text-gray-900">스크립트 실행 검증</h3>
              <p className="text-sm text-gray-500">진단 스크립트 확인 후 진행하세요</p>
            </div>
          </div>
          
          <div className="bg-slate-50 rounded-xl p-4 mb-6">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-gray-500">대상 서버</span>
                <p className="font-semibold text-gray-900">{selectedAsset.name}</p>
              </div>
              <div>
                <span className="text-gray-500">IP 주소</span>
                <p className="font-semibold text-gray-900">{selectedAsset.ip_address}</p>
              </div>
              <div>
                <span className="text-gray-500">운영체제</span>
                <p className="font-semibold text-gray-900">{selectedAsset.os}</p>
              </div>
              <div>
                <span className="text-gray-500">유형</span>
                <p className="font-semibold text-gray-900 uppercase">{selectedAsset.type}</p>
              </div>
            </div>
          </div>

          <div className="bg-slate-900 rounded-xl p-4 mb-6">
            <p className="text-xs text-slate-400 mb-2">실행 스크립트</p>
            <code className="text-sm text-emerald-400 font-mono">
              {selectedAsset.type === 'linux' ? 'certlab_linux_audit_v2.3.sh' : 'certlab_windows_audit_v2.1.ps1'}
            </code>
          </div>

          <div className="flex gap-3">
            <button onClick={() => setStep(0)} className="flex-1 py-3 border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50 transition">
              뒤로
            </button>
            <button onClick={() => setStep(2)} className="flex-1 py-3 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition">
              스크립트 전송 완료
            </button>
          </div>
        </div>
      )}

      {/* Step 2: 결과 업로드 */}
      {step === 2 && (
        <div className="bg-white border border-gray-200 rounded-xl p-8 shadow-sm text-center">
          <div 
            className="border-2 border-dashed border-gray-300 rounded-2xl p-12 hover:border-blue-400 hover:bg-blue-50/20 transition cursor-pointer"
            onClick={runAnalysis}
          >
            <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#2563EB" strokeWidth="2">
                <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/>
              </svg>
            </div>
            <h3 className="text-base font-bold text-gray-900 mb-2">진단 결과 파일 업로드</h3>
            <p className="text-sm text-gray-500 mb-4">JSON 결과를 업로드하면 AI 분석이 시작됩니다</p>
            <span className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
              AI 분석 시작하기
            </span>
          </div>
          <button onClick={() => setStep(1)} className="mt-4 text-sm text-gray-500 hover:text-gray-700">
            ← 뒤로
          </button>
        </div>
      )}

      {/* Step 3: 분석 중 */}
      {step === 3 && (
        <div className="bg-white border border-gray-200 rounded-xl p-12 shadow-sm text-center">
          <div className="w-20 h-20 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-6 animate-pulse">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#2563EB" strokeWidth="2" className="animate-spin">
              <path d="M21 12a9 9 0 11-6.219-8.56"/>
            </svg>
          </div>
          <h3 className="text-xl font-bold text-gray-900 mb-2">AI 취약점 분석 중...</h3>
          <p className="text-gray-500 mb-6">OpenRouter AI가 보안 취약점을 분석하고 있습니다</p>
          <div className="max-w-md mx-auto">
            <div className="bg-gray-100 rounded-full h-3 overflow-hidden mb-2">
              <div className="bg-blue-600 h-full rounded-full transition-all duration-300" style={{ width: `${progress}%` }} />
            </div>
            <p className="text-sm text-gray-500">{Math.round(progress)}% 완료</p>
          </div>
        </div>
      )}

      {/* Step 4: 결과 */}
      {step === 4 && results && (
        <div className="space-y-6">
          {/* 점수 카드 */}
          <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className={`w-24 h-24 rounded-2xl flex flex-col items-center justify-center ${getScoreColor(results.score).bg} ${getScoreColor(results.score).border} border-2`}>
                  <span className="text-3xl font-bold" style={{ color: results.score < 60 ? '#DC2626' : results.score < 80 ? '#D97706' : '#059669' }}>{results.score}</span>
                  <span className={`text-xs font-medium ${getScoreColor(results.score).text}`}>점</span>
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900">{selectedAsset.name} 보안 점수</h3>
                  <p className={`text-sm font-medium ${getScoreColor(results.score).text}`}>{getScoreColor(results.score).label}</p>
                </div>
              </div>
              <button onClick={() => { setStep(0); setResults(null); }} className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium hover:bg-gray-50">
                새로운 진단
              </button>
            </div>
          </div>

          {/* 취약점 통계 */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white rounded-xl border border-red-200 p-5 shadow-sm text-center">
              <p className="text-3xl font-bold text-red-600">{results.critical_count || 0}</p>
              <p className="text-sm text-red-600 font-medium">치명(Critical)</p>
            </div>
            <div className="bg-white rounded-xl border border-orange-200 p-5 shadow-sm text-center">
              <p className="text-3xl font-bold text-orange-600">{results.high_count || 0}</p>
              <p className="text-sm text-orange-600 font-medium">높음(High)</p>
            </div>
            <div className="bg-white rounded-xl border border-amber-200 p-5 shadow-sm text-center">
              <p className="text-3xl font-bold text-amber-600">{results.medium_count || 0}</p>
              <p className="text-sm text-amber-600 font-medium">보통(Medium)</p>
            </div>
            <div className="bg-white rounded-xl border border-blue-200 p-5 shadow-sm text-center">
              <p className="text-3xl font-bold text-blue-600">{results.low_count || 0}</p>
              <p className="text-sm text-blue-600 font-medium">낮음(Low)</p>
            </div>
          </div>

          {/* 취약점 목록 */}
          {vulns.length > 0 && (
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
              <div className="px-6 py-4 border-b border-gray-100">
                <h3 className="font-bold text-gray-900">취약점 상세 목록</h3>
              </div>
              <div className="divide-y divide-gray-100">
                {vulns.map((v, i) => {
                  const sev = severityConfig[v.severity] || severityConfig.low;
                  return (
                    <div key={i} className="p-5 hover:bg-gray-50/50 transition">
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <span className={`text-xs px-2 py-1 rounded-full font-medium ${sev.bg} ${sev.text}`}>{sev.label}</span>
                          <span className="text-xs text-gray-400">{v.category || v.isms_control_id}</span>
                        </div>
                      </div>
                      <h4 className="font-bold text-gray-900 mb-1">{v.title}</h4>
                      <p className="text-sm text-gray-600 mb-3">{v.description}</p>
                      {v.remediation && (
                        <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-lg">
                          <p className="text-xs font-semibold text-emerald-700 mb-1">📋 조치 방법</p>
                          <p className="text-sm text-emerald-800">{v.remediation}</p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 에러 상태 */}
      {step === 4 && aiError && (
        <div className="bg-white border border-red-200 rounded-xl p-8 shadow-sm text-center">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#DC2626" strokeWidth="2">
              <circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/>
            </svg>
          </div>
          <h3 className="text-lg font-bold text-gray-900 mb-2">AI 분석 실패</h3>
          <p className="text-red-600 mb-4">{aiError}</p>
          <button onClick={() => { setStep(2); setAiError(''); }} className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg">
            다시 시도
          </button>
        </div>
      )}
    </div>
  );
}