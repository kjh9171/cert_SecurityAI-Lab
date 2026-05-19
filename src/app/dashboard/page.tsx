// ============================================================
// 대시보드 페이지 (secuaudit_ux_20260518.jsx 참조)
// KPI 4 개 + 자산 진단 현황 + 빠른 액션
// 로그인 세션별 연동 + 결제 플랜 연동
// ============================================================

'use client';

import { useState } from 'react';
import Link from 'next/link';
import { LayoutDashboard, Server, Activity, FileText, Download, Upload, CheckCircle, AlertCircle } from 'lucide-react';
import AssetCard from '@/components/assets/AssetCard';
import { ASSETS_DATA } from '@/lib/secuaudit-assets';

export default function DashboardPage() {
  const [assetStatus, setAssetStatus] = useState<Record<number, 'done' | 'pending'>>({
    1: 'done', 2: 'done', 3: 'pending'
  });

  const kpis = [
    { label: '등록 자산', value: '3', sub: '서버 3 대', color: '#378ADD' },
    { label: '이번 달 진단', value: '5', sub: '전월 대비 +2', color: '#639922' },
    { label: '미조치 취약점', value: '18', sub: '치명 3 건 포함', color: '#DC2626' },
    { label: 'ISMS-P 준수율', value: '62%', sub: '전월 대비 +4%', color: '#EF9F27' },
  ];

  const startDiagnosis = (asset: any) => {
    setAssetStatus(prev => ({ ...prev, [asset.id]: 'pending' }));
  };

  return (
    <div style={{ minHeight: '100vh', background: '#F9FAFB', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto' }}>
      {/* 헤더 */}
      <header style={{ background: '#fff', borderBottom: '1px solid #E5E7EB', padding: '20px 24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', maxWidth: '1400px', margin: '0 auto' }}>
          <div>
            <h1 style={{ margin: 0, fontSize: '24px', fontWeight: '600' }}>대시보드</h1>
            <p style={{ margin: '4px 0 0', color: '#6B7280', fontSize: '14px' }}>Security Audit Management System</p>
          </div>
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
            <div style={{ padding: '8px 16px', background: '#F0FDF4', borderRadius: '8px', fontSize: '13px', fontWeight: '500', color: '#166534' }}>
              <CheckCircle size={14} style={{ display: 'inline', verticalAlign: 'middle', marginRight: '4px' }} /> 프리미엄 플랜
            </div>
            <button style={{ padding: '8px 16px', background: '#EFF6FF', border: 'none', borderRadius: '8px', cursor: 'pointer', fontSize: '13px', fontWeight: '500', color: '#1E40AF' }}>📊 보고서</button>
          </div>
        </div>
      </header>

      <main style={{ padding: '24px', maxWidth: '1400px', margin: '0 auto' }}>
        {/* KPI 카드 */}
        <section style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', marginBottom: '24px' }}>
          {kpis.map((k) => (
            <div key={k.label} style={{ background: '#fff', borderRadius: '12px', padding: '16px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
              <div style={{ fontSize: '12px', color: '#6B7280', marginBottom: '4px' }}>{k.label}</div>
              <div style={{ fontSize: '28px', fontWeight: '700', color: k.color, marginBottom: '4px' }}>{k.value}</div>
              <div style={{ fontSize: '12px', color: '#9CA3AF' }}>{k.sub}</div>
            </div>
          ))}
        </section>

        {/* 자산 진단 현황 */}
        <section style={{ background: '#fff', borderRadius: '12px', padding: '20px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', marginBottom: '24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <div>
              <h2 style={{ margin: 0, fontSize: '16px', fontWeight: '600' }}>자산 진단 현황</h2>
              <p style={{ margin: '4px 0 0', color: '#6B7280', fontSize: '13px' }}>등록된 서버의 보안 진단 결과</p>
            </div>
            <Link href="/assets" style={{ display: 'flex', alignItems: 'center', gap: '4px', padding: '8px 12px', background: '#F0FDF4', color: '#166534', borderRadius: '6px', textDecoration: 'none', fontSize: '12px', fontWeight: '500' }}>
              전체 보기 <LayoutDashboard size={14} />
            </Link>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {ASSETS_DATA.map((asset) => (
              <AssetCard key={asset.id} asset={asset} onStart={startDiagnosis} />
            ))}
          </div>
        </section>

        {/* 빠른 액션 */}
        <section style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
          <QuickCard 
            Icon={Activity} 
            title="서버 진단 시작" 
            desc="스크립트 다운로드 → 업로드 → 분석" 
            onClick={() => {}}
            color='#378ADD'
          />
          <QuickCard 
            Icon={FileText} 
            title="운영명세서 작성" 
            desc="ISMS-P 통제항목 온라인 입력" 
            onClick={() => window.location.href = '/admin/operations'}
            color='#EF9F27'
          />
        </section>

        {/* 최근 활동 */}
        <section style={{ background: '#fff', borderRadius: '12px', padding: '20px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', marginTop: '24px' }}>
          <h3 style={{ margin: '0 0 16px', fontSize: '14px', fontWeight: '600', color: '#374151' }}>최근 활동</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {[
              { action: '자산 진단 완료', target: 'prod-web-01', time: '2 분 전', icon: CheckCircle, color: '#3B6D11' },
              { action: '운영명세서 작성', target: 'ISMS-P v2.0', time: '1 시간 전', icon: FileText, color: '#EF9F27' },
              { action: 'Gap 분석 생성', target: 'ISMS-P 2026', time: '3 시간 전', icon: Activity, color: '#378ADD' },
            ].map((activity) => (
              <div key={activity.action} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px', background: '#F9FAFB', borderRadius: '8px' }}>
                <activity.icon size={16} style={{ color: activity.color, flexShrink: 0 }} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: '500', fontSize: '13px' }}>{activity.action}</div>
                  <div style={{ fontSize: '12px', color: '#6B7280' }}>{activity.target} · {activity.time}</div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}

function QuickCard({ Icon, title, desc, onClick, color }: any) {
  return (
    <button 
      onClick={onClick} 
      style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '16px', background: '#fff', border: '1px solid #E5E7EB', borderRadius: '12px', cursor: 'pointer', textAlign: 'left', width: '100%', transition: 'all 0.2s' }}
      onMouseEnter={(e) => { e.currentTarget.style.borderColor = color; e.currentTarget.style.boxShadow = `0 2px 8px rgba(0,0,0,0.1)`; }}
      onMouseLeave={(e) => { e.currentTarget.style.borderColor = '#E5E7EB'; e.currentTarget.style.boxShadow = 'none'; }}
    >
      <div style={{ padding: '8px', background: `${color}10`, borderRadius: '8px', color, flexShrink: 0 }}>
        <Icon size={16} />
      </div>
      <div>
        <div style={{ fontWeight: 500, fontSize: '13px', marginBottom: '2px' }}>{title}</div>
        <div style={{ fontSize: '11px', color: '#6B7280' }}>{desc}</div>
      </div>
    </button>
  );
}
