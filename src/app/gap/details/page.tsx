// ============================================================
// Gap 결과 상세 페이지
// 통제영역→통제항목→주요확인사항→항목별평가→현황및문제점→평가→개선방안→점수
// ISMS / ISMS-P / ISMS&ISMS-P 탭 분리
// ============================================================

'use client';

import { useState, useEffect } from 'react';
import { Shield, ChevronDown, ChevronRight, Download, RefreshCw } from 'lucide-react';

export default function GapDetailsPage() {
  const [activeTab, setActiveTab] = useState('ISMS-P');
  const [loading, setLoading] = useState(true);
  const [domainData, setDomainData] = useState<any>(null);

  useEffect(() => {
    loadGapData();
  }, [activeTab]);

  const loadGapData = () => {
    setLoading(true);
    setTimeout(() => {
      setDomainData({
        domain: '2. 보호대책 요구사항',
        items: [
          {
            id: '2.2.1',
            title: '주요 직무자 지정 및 관리',
            controlDomain: '2.2. 인적 보안',
            mainCheckItems: ['주요직무 기준문서화', '근거자 지정', '권한최소원칙 적용'],
            evaluation: '부분적 준수 (Partial)',
            currentStatus: '시스템 관리자, 개인정보취급자 등 주요 직무자는 지정되어 있으나, 권한 세부 분리가 미흡함. 일부 외부 계약자에 대한 접근권한 관리가 불완전함.',
            assessment: 'P',
            score: 65,
            improvementPlan: '1. 주요 직무 기준서 상세화 (각 직무별 역할·책임·권한 정의)\n2. 권한 세부 분리 계획 수립 및 이행\n3. 외부 계약자에 대한 접근권한 정기 점검 주기 설정 (분기 1 회)',
          },
          {
            id: '2.2.2',
            title: '직무 분리',
            controlDomain: '2.2. 인적 보안',
            mainCheckItems: ['직무분리기준수립', '권한오남용방지'],
            evaluation: '준수 (Yes)',
            currentStatus: '시스템 운영과 감사 기능을 분리하여 운영하고 있으며, 권한 승인 프로세스가 체계적으로 구축됨.',
            assessment: 'Y',
            score: 90,
            improvementPlan: '-',
          },
          {
            id: '2.3.1',
            title: '외부자 현황 관리',
            controlDomain: '2.3. 외부자 보안',
            mainCheckItems: ['위탁업무현황파악', '보관위험평가'],
            evaluation: '준수 (Yes)',
            currentStatus: '외부 위탁 업무는 모두 계약서에 보안요구사항 명시하고 있으며, 정기 점검을 통해 준수 여부 확인함.',
            assessment: 'Y',
            score: 85,
            improvementPlan: '-',
          },
        ]
      });
      setLoading(false);
    }, 500);
  };

  const tabs = [
    { id: 'ISMS', label: 'ISMS' },
    { id: 'ISMS-P', label: 'ISMS-P ★' },
    { id: 'ISMS&ISMS-P', label: 'ISMS&ISMS-P' },
  ];

  if (!domainData) return null;

  return (
    <div className="min-h-screen bg-slate-50 font-sans">
      {/* 헤더 */}
      <header className="bg-white border-b border-slate-200 px-6 py-5">
        <div className="flex justify-between items-center max-w-[1400px] mx-auto">
          <div>
            <h1 className="text-2xl font-semibold">Gap 분석 결과 상세</h1>
            <p className="mt-1 text-sm text-slate-500">{domainData.domain} 통제항목별 평가 결과</p>
          </div>
          <div className="flex gap-2.5">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${activeTab === tab.id ? 'bg-sky-50 text-blue-700' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="p-6 max-w-[1400px] mx-auto">
        {/* KPI 요약 */}
        <section className="grid grid-cols-[repeat(4,1fr)] gap-4 mb-6">
          <KPICard label='총 항목 수' value={domainData.items.length.toString()} color='#6B7280' />
          <KPICard label='준수 (Y)' value={domainData.items.filter((i: any) => i.assessment === 'Y').length.toString()} color='#3B6D11' />
          <KPICard label='부분적 준수 (P)' value={domainData.items.filter((i: any) => i.assessment === 'P').length.toString()} color='#EF9F27' />
          <KPICard label='평균 점수' value={`${Math.round(domainData.items.reduce((sum: number, item: any) => sum + item.score, 0) / domainData.items.length)}점`} color='#378ADD' />
        </section>

        {/* 항목별 상세 */}
        <div className="flex flex-col gap-4">
          {domainData.items.map((item: any) => (
            <ItemCard key={item.id} item={item} />
          ))}
        </div>

        {/* 전체 평가 요약 */}
        <section className="bg-white rounded-xl p-5 shadow-sm mt-6">
          <h3 className="text-sm font-semibold mb-4 text-slate-700">전체 평가 요약</h3>
          <div className="flex gap-5 flex-wrap">
            <EvalCard label='준수' count={domainData.items.filter((i: any) => i.assessment === 'Y').length} color='#378ADD' />
            <EvalCard label='부분적 준수' count={domainData.items.filter((i: any) => i.assessment === 'P').length} color='#EF9F27' />
            <EvalCard label='비준수' count={domainData.items.filter((i: any) => i.assessment === 'N' || !item.assessment).length} color='#E24B4A' />
          </div>
        </section>

        {/* 다운로드 버튼 */}
        <div className="flex justify-end mt-6 gap-3">
          <button onClick={loadGapData} className="flex items-center gap-2 px-5 py-2.5 bg-sky-50 rounded-lg text-blue-700 font-medium text-sm hover:bg-sky-100 transition-colors">
            <RefreshCw size={16} /> 새로고침
          </button>
          <button className="flex items-center gap-2 px-5 py-2.5 bg-green-50 rounded-lg text-green-700 font-medium text-sm hover:bg-green-100 transition-colors">
            <Download size={16} /> Excel 내보내기
          </button>
        </div>
      </main>
    </div>
  );
}

function KPICard({ label, value, color }: any) {
  return (
    <div className="bg-white rounded-xl p-4 shadow-sm">
      <div className="text-xs text-slate-500 mb-1">{label}</div>
      <div className={`text-3xl font-bold ${color === '#6B7280' ? 'text-slate-700' : color === '#3B6D11' ? 'text-green-700' : color === '#EF9F27' ? 'text-yellow-600' : color === '#E24B4A' ? 'text-red-600' : 'text-blue-500'}`}>{value}</div>
    </div>
  );
}

function EvalCard({ label, count, color }: any) {
  return (
    <div className={`py-4 px-5 rounded-lg text-center border-2 ${color === '#378ADD' ? 'bg-blue-50 border-blue-200' : color === '#EF9F27' ? 'bg-yellow-50 border-yellow-200' : 'bg-red-50 border-red-200'}`}>
      <div className="text-xs font-medium text-slate-600 mb-1">{label}</div>
      <div className={`text-4xl font-bold ${color === '#378ADD' ? 'text-blue-600' : color === '#EF9F27' ? 'text-yellow-700' : 'text-red-600'}`}>{count}</div>
    </div>
  );
}

function ItemCard({ item }: { item: any }) {
  const getScoreColor = (score: number) => {
    if (score >= 80) return '#3B6D11';
    if (score >= 60) return '#EF9F27';
    return '#E24B4A';
  };

  const getAssessmentBadge = (assessment: string, score: number) => {
    if (assessment === 'Y') return { label: '준수', color: '#3B6D11', bg: '#F0FDF4' };
    if (assessment === 'P') return { label: '부분적 준수', color: '#92400E', bg: '#FEF3C7' };
    if (assessment === 'N') return { label: '비준수', color: '#B91C1C', bg: '#FEF2F2' };
    return { label: '적용 불가', color: '#6B7280', bg: '#F3F4F6' };
  };

  const badge = getAssessmentBadge(item.assessment, item.score);

  return (
    <div className="bg-white rounded-xl p-5 shadow-sm">
      {/* 항목 헤더 */}
      <div className="flex justify-between items-start mb-4">
        <div>
          <div className="text-xs text-slate-500 font-medium mb-1">{item.controlDomain}</div>
          <h3 className="text-base font-semibold">{item.title}</h3>
        </div>
        <div className={`px-4 py-2 rounded-lg text-center ${badge.bg}`}>
          <div className={`text-3xl font-bold ${badge.color}`}>{item.score}점</div>
          <div className="text-[10px] text-slate-500">{badge.label}</div>
        </div>
      </div>

      {/* 주요 확인사항 */}
      <div className="mb-4">
        <div className="text-[11px] font-semibold text-slate-600 mb-2 flex items-center gap-1">📋 주요 확인사항</div>
        <ul className="m-0 pl-5 text-sm text-slate-600 leading-relaxed list-disc">
          {item.mainCheckItems.map((check: string, index: number) => (
            <li key={index} className="mb-1">{check}</li>
          ))}
        </ul>
      </div>

      {/* 항목별 평가 */}
      <div className={`mb-4 p-3 rounded-lg border-l-4 ${badge.bg} border-${badge.color.replace('#', '')}`}>
        <div className="flex justify-between items-center">
          <span className="text-sm font-medium text-slate-700">{item.evaluation}</span>
          <span className={`text-xs font-semibold ${badge.color}`}>{badge.label}</span>
        </div>
      </div>

      {/* 현황 및 문제점 */}
      <div className="mb-4">
        <div className="flex items-center gap-2 mb-2 text-[11px] font-semibold text-slate-600">
          <span>📝</span> 현황 및 문제점
        </div>
        <p className="text-sm text-slate-600 leading-relaxed">{item.currentStatus}</p>
      </div>

      {/* 평가 */}
      <div className={`mb-4 p-3 rounded-lg border ${item.assessment === 'Y' ? 'bg-green-50 border-green-200 text-green-800' : item.assessment === 'P' ? 'bg-yellow-50 border-yellow-200 text-yellow-800' : 'bg-red-50 border-red-200 text-red-700'}`}>
        <strong className="block text-sm mb-1">평가:</strong>
        <span className="text-sm leading-relaxed">{item.assessment === 'Y' ? '준수된 것으로 평가됨.' : item.assessment === 'P' ? '일부 항목에서 개선이 필요한 사항이 존재함.' : '전반적으로 준수되지 않음 또는 해당 사항 없음.'}</span>
      </div>

      {/* 개선 방안 */}
      {item.improvementPlan && (
        <div className="p-3 bg-purple-50 rounded-lg border-l-4 border-purple-400">
          <div className="flex items-center gap-2 mb-2 text-[11px] font-semibold text-slate-600">
            <span>💡</span> 개선 방안
          </div>
          <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">{item.improvementPlan}</p>
        </div>
      )}
    </div>
  );
}
