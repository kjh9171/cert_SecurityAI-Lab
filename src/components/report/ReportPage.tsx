'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Shield, List, BarChart2, Map as MapIcon, Download, FileText } from 'lucide-react';
import TabSummary from './TabSummary';
import TabDetail from './TabDetail';
import TabMatrix from './TabMatrix';
import TabISMS from './TabISMS';
import { ASSETS_DATA, CAT_DATA, SEV_DATA, ISMS_DATA } from '@/data/mock-data';
import { useMockDataVisible } from '@/lib/mock-data-context';

interface ReportPageProps {
  assetId: string;
  reportId?: string;
}

export default function ReportPage({ assetId, reportId = 'report_001' }: ReportPageProps) {
  const [tab, setTab] = useState<'summary' | 'detail' | 'matrix' | 'isms'>('summary');
  const { visible } = useMockDataVisible();
  
  const asset = visible ? ASSETS_DATA.find(a => a.id === assetId) : undefined;

  return (
    <div className="space-y-6">
      {/* 보고서 메타 헤더 */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500 mb-1" style={{ color: '#64748b' }}>
              CERT Security Lab · 기술적 취약점 분석 보고서
            </p>
            <h2 className="text-lg font-semibold text-white mb-1">
              {asset?.name || 'prod-web-01'} 취약점 진단 결과
            </h2>
            <p className="text-xs text-slate-500">
              진단일：2026-05-15 · OS: {asset?.os} · IP: {asset?.ip} · KISA 취약점 가이드 v5.0
            </p>
          </div>

          {/* PDF 다운로드 버튼 */}
          <button 
            onClick={() => alert('PDF 다운로드 시작')}
            className="flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 text-white text-xs transition-colors"
          >
            <Download className="h-3 w-3" /> PDF
          </button>
        </div>
      </div>

      {/* 탭 네비게이션 */}
      <div className="flex gap-1.5 bg-slate-800/50 p-1.5 rounded-xl inline-flex">
        <TabButton 
          active={tab === 'summary'} 
          onClick={() => setTab('summary')}
          icon={<Shield className="h-3 w-3" />}
          label="총평"
        />
        <TabButton 
          active={tab === 'detail'} 
          onClick={() => setTab('detail')}
          icon={<List className="h-3 w-3" />}
          label="상세 분석"
        />
        <TabButton 
          active={tab === 'matrix'} 
          onClick={() => setTab('matrix')}
          icon={<BarChart2 className="h-3 w-3" />}
          label="매트릭스·차트"
        />
        <TabButton 
          active={tab === 'isms'} 
          onClick={() => setTab('isms')}
          icon={<MapIcon className="h-3 w-3" />}
          label="ISMS-P 매핑"
        />
      </div>

      {/* 탭 콘텐츠 */}
      {tab === 'summary' && (
        <TabSummary 
          score={asset?.score || 58}
          criticalCount={asset?.critical || 3}
          highCount={asset?.high || 5}
          mediumCount={asset?.medium || 8}
          lowCount={asset?.low || 4}
          aiSummary="본 시스템은 계정 관리 및 네트워크 접근 통제 영역에서 치명적 수준의 취약점이 다수 확인되었습니다."
          criticalItems={[
            { id: 'vuln_001', title: 'root 계정 비밀번호 복잡성 미흡', fix: 'minlen=8, ucredit=-1 설정', isms: '2.2.1' },
            { id: 'vuln_002', title: 'SSH root 로그인 허용', fix: 'PermitRootLogin no 설정', isms: '2.4.2' },
            { id: 'vuln_003', title: '패스워드 최대 사용기간 미설정', fix: 'PASS_MAX_DAYS 90 설정', isms: '2.2.1' },
          ]}
        />
      )}

      {tab === 'detail' && (
        <TabDetail assetId={assetId} />
      )}

      {tab === 'matrix' && (
        <TabMatrix 
          categoryData={CAT_DATA}
          severityData={SEV_DATA}
        />
      )}

      {tab === 'isms' && (
        <TabISMS ismpData={ISMS_DATA} />
      )}
    </div>
  );
}

function TabButton({ active, onClick, icon, label }: { 
  active: boolean; 
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
        active ? 'bg-slate-900 text-white' : 'text-slate-400 hover:text-white'
      }`}
      style={{ 
        backgroundColor: active ? '#0f172a' : 'transparent',
        color: active ? '#fff' : '#94a3b8'
      }}
    >
      {icon}{label}
    </button>
  );
}
