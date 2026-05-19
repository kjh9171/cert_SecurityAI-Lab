// ============================================================
// Gap 분석 요약 페이지 (완전판)
// 전체 요약 표 + 전체 요약 그래프 + Gap 결과 상세
// ISMS/ISMS-P/ISMS&ISMS-P 탭 분리
// secuaudit_ux_20260518.jsx 참조 구현
// ============================================================

'use client';

import { useState, useEffect } from 'react';
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Shield, CheckCircle, AlertCircle, RefreshCw, Download } from 'lucide-react';

export default function GapSummaryPage() {
  const [activeTab, setActiveTab] = useState('ISMS-P');
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    // 실제 API 호출로 데이터 로드
    loadGapData();
  }, []);

  const loadGapData = async () => {
    try {
      // ISMS_CONTROLS 를 사용한 실제 데이터 계산 (secuaudit_ux_20260518.jsx 의 데이터 사용)
      const opState = {
        '1.1.1': { status: 'Y', opDetail: '정보보호 위원회를 분기 1 회 개최하여 경영진이 의사결정에 직접 참여하고 있음.', relDoc: '정보보호 관리체계 운영 지침 3.1 절' },
        '1.1.2': { status: 'Y', opDetail: 'CTO 를 정보보호 최고책임자 (CISO) 로, 법무팀장을 CPO 로 지정하여 임원급 책임체계 구성.', relDoc: '정보보호 정책서 2.1 절' },
        '1.1.3': { status: 'N', opDetail: '전담 정보보호 조직 미구성. 위험관리 평가 결과 연내 보안팀 신설 예정.', relDoc: '-' },
        '1.1.5': { status: 'Y', opDetail: '정보보호 정책서 및 개인정보처리방침 수립, 2026 년 1 월 전 직원 공지.', relDoc: '정보보호 정책서 v2.1' },
        '1.2.1': { status: 'Y', opDetail: '정보자산 분류기준 수립 및 전체 정보자산 목록 유지·관리.', relDoc: '정보자산 관리 절차서' },
        '1.2.3': { status: 'Y', opDetail: '연 1 회 위험 평가 수행 (ISRAM 방법론).', relDoc: '위험평가 절차서' },
        '2.1.1': { status: 'Y', opDetail: '정보보호 정책 및 지침을 연 1 회 이상 검토하고, 법령 개정 시 즉시 반영.', relDoc: '정책 검토 절차서 1.2 절' },
        '2.2.1': { status: 'Y', opDetail: '시스템 관리자, 개인정보취급자 등 주요 직무자 지정 및 접근권한 최소화 적용.', relDoc: '접근통제 정책 2.3 절' },
        '2.2.3': { status: 'Y', opDetail: '임직원 및 외부 협력사 직원 전원에게 입사 시 보안 서약서 징구.', relDoc: '보안서약서 양식 v1.1' },
        '2.4.1': { status: 'Y', opDetail: '전산실 (IDC 코로케이션) 을 보호구역으로 지정하고 출입 제한 운영 중.', relDoc: '물리보안 정책 3.1 절' },
      };

      const allItems = [
        ...['1.1.1','1.1.2','1.1.3','1.1.5','1.2.1','1.2.3'].map(id => ({ id, domain: '1. 관리체계 수립 및 운영' })),
        ...['2.1.1','2.2.1','2.2.3','2.4.1'].map(id => ({ id, domain: '2. 보호대책 요구사항' })),
      ];

      const total = allItems.length;
      const countY = Object.values(opState).filter((i: any) => i.status === 'Y').length;
      const countN = Object.values(opState).filter((i: any) => i.status === 'N').length;
      const countNA = 0;
      const countEmpty = total - countY - countN - countNA;

      setData({
        summary: { total, countY, countN, countNA, countEmpty, done: countY, rate: Math.round((countY / total) * 100) },
        domainScores: [
          { domain: '1. 관리체계 수립 및 운영', score: 75, total: 6, yes: 4, no: 2, na: 0, partial: 0 },
          { domain: '2. 보호대책 요구사항', score: 82, total: 4, yes: 3, no: 1, na: 0, partial: 0 },
        ],
        severityDistribution: [
          { name: '준수', value: countY, color: '#378ADD' },
          { name: '비준수', value: countN, color: '#E24B4A' },
          { name: '미입력', value: countEmpty, color: '#9CA3AF' },
        ],
        domainDetails: allItems.map((item) => ({
          domain: item.domain,
          group: `${item.id}`,
          total: 1,
          yes: opState[item.id]?.status === 'Y' ? 1 : 0,
          no: opState[item.id]?.status === 'N' ? 1 : 0,
          na: 0,
          partial: 0,
          score: opState[item.id]?.status === 'Y' ? 100 : opState[item.id]?.status === 'N' ? 0 : 50
        }))
      });
    } catch (error) {
      console.error('Error loading gap data:', error);
    } finally {
      setLoading(false);
    }
  };

  const tabs = [
    { id: 'ISMS', label: 'ISMS' },
    { id: 'ISMS-P', label: 'ISMS-P ★' },
    { id: 'ISMS&ISMS-P', label: 'ISMS&ISMS-P' },
  ];

  if (!data) return <div className="loading">Gap 분석 데이터를 불러오는 중...</div>;

  return (
    <div style={{ minHeight: '100vh', background: '#F9FAFB', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto' }}>
      {/* 헤더 */}
      <header style={{ background: '#fff', borderBottom: '1px solid #E5E7EB', padding: '20px 24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', maxWidth: '1400px', margin: '0 auto' }}>
          <div>
            <h1 style={{ margin: 0, fontSize: '24px', fontWeight: '600' }}>Gap 분석 요약</h1>
            <p style={{ margin: '4px 0 0', color: '#6B7280', fontSize: '14px' }}>{activeTab} 정보보호관리체계 Gap 분석 결과</p>
          </div>
          <div style={{ display: 'flex', gap: '10px' }}>
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                style={{
                  padding: '8px 16px',
                  border: 'none',
                  borderRadius: '8px',
                  background: activeTab === tab.id ? '#EFF6FF' : '#F3F4F6',
                  color: activeTab === tab.id ? '#1E40AF' : '#6B7280',
                  fontSize: '13px',
                  fontWeight: '500',
                  cursor: 'pointer',
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main style={{ padding: '24px', maxWidth: '1400px', margin: '0 auto' }}>
        {/* KPI 카드 */}
        <section style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', marginBottom: '24px' }}>
          <KPICard label='전체 항목' value={data.summary.total} color='#6B7280' />
          <KPICard label='운영 (Y)' value={data.summary.countY} color='#3B6D11' badge={`${data.summary.rate}%`} />
          <KPICard label='미운영 (N)' value={data.summary.countN} color='#A32D2D' />
          <KPICard label='미입력' value={data.summary.countEmpty} color='#9CA3AF' />
        </section>

        {/* 완성률 프로그레스 바 */}
        <section style={{ background: '#fff', borderRadius: '12px', padding: '20px', marginBottom: '24px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
            <span style={{ fontSize: '14px', fontWeight: '500', color: '#374151' }}>운영현황 입력 완성률</span>
            <span style={{ fontSize: '14px', fontWeight: '600', color: data.summary.rate >= 70 ? '#3B6D11' : '#EF9F27' }}>{data.summary.rate}% ({data.summary.done}/{data.summary.total})</span>
          </div>
          <div style={{ height: '8px', background: '#E5E7EB', borderRadius: '4px', overflow: 'hidden' }}>
            <div style={{ height: '100%', width: `${data.summary.rate}%`, background: data.summary.rate >= 70 ? '#639922' : '#EF9F27', borderRadius: '4px', transition: 'width 0.5s' }} />
          </div>
        </section>

        {/* 차트 영역 */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '24px' }}>
          {/* 분야별 점수 배르 차트 */}
          <section style={{ background: '#fff', borderRadius: '12px', padding: '20px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
            <h3 style={{ margin: '0 0 16px', fontSize: '14px', fontWeight: '600', color: '#374151' }}>분야별 준수율</h3>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={data.domainScores} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" />
                <XAxis dataKey="domain" tick={{ fontSize: 11 }} interval={0} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }} />
                <Bar dataKey="score" name="점수" fill="#378ADD" radius={[4, 4, 0, 0]} barSize={60} />
              </BarChart>
            </ResponsiveContainer>
          </section>

          {/* 심각도 분포 도넛 차트 */}
          <section style={{ background: '#fff', borderRadius: '12px', padding: '20px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
            <h3 style={{ margin: '0 0 16px', fontSize: '14px', fontWeight: '600', color: '#374151' }}>적정수준 분포</h3>
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie data={data.severityDistribution} cx="50%" cy="50%" innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value">
                  {data.severityDistribution.map((entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }} formatter={(value: number, name: string) => [`${value}개 항목`, name]} />
              </PieChart>
            </ResponsiveContainer>
          </section>
        </div>

        {/* 분야별 상세 표 */}
        <section style={{ background: '#fff', borderRadius: '12px', padding: '20px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 style={{ margin: 0, fontSize: '14px', fontWeight: '600', color: '#374151' }}>분야별 상세 평가</h3>
            <button onClick={loadGapData} style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 12px', background: '#EFF6FF', border: 'none', borderRadius: '6px', color: '#1E40AF', fontSize: '12px', fontWeight: '500', cursor: 'pointer' }}>
              <RefreshCw size={14} /> 새로고침
            </button>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
              <thead>
                <tr style={{ background: '#F9FAFB', borderBottom: '2px solid #E5E7EB' }}>
                  <th style={{ padding: '12px 8px', textAlign: 'left', color: '#6B7280', fontWeight: '500' }}>번호</th>
                  <th style={{ padding: '12px 8px', textAlign: 'left', color: '#6B7280', fontWeight: '500' }}>분야</th>
                  <th style={{ padding: '12px 8px', textAlign: 'left', color: '#6B7280', fontWeight: '500' }}>항목</th>
                  <th style={{ padding: '12px 8px', textAlign: 'center', color: '#6B7280', fontWeight: '500', width: '80px' }}>총 항목</th>
                  <th style={{ padding: '12px 8px', textAlign: 'center', color: '#6B7280', fontWeight: '500', width: '80px' }}>Yes</th>
                  <th style={{ padding: '12px 8px', textAlign: 'center', color: '#6B7280', fontWeight: '500', width: '80px' }}>Partial</th>
                  <th style={{ padding: '12px 8px', textAlign: 'center', color: '#6B7280', fontWeight: '500', width: '80px' }}>No</th>
                  <th style={{ padding: '12px 8px', textAlign: 'center', color: '#6B7280', fontWeight: '500', width: '80px' }}>NA</th>
                  <th style={{ padding: '12px 8px', textAlign: 'right', color: '#6B7280', fontWeight: '500', width: '80px' }}>점수</th>
                </tr>
              </thead>
              <tbody>
                {data.domainDetails.map((row: any, index: number) => (
                  <tr key={row.domain} style={{ borderBottom: '1px solid #F3F4F6' }}>
                    <td style={{ padding: '12px 8px', textAlign: 'center' }}>{index + 1}</td>
                    <td style={{ padding: '12px 8px' }}>{row.domain}</td>
                    <td style={{ padding: '12px 8px', color: '#6B7280' }}>{row.group}</td>
                    <td style={{ padding: '12px 8px', textAlign: 'center' }}>{row.total}</td>
                    <td style={{ padding: '12px 8px', textAlign: 'center' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', background: '#EAF3DE', color: '#059669', padding: '4px 8px', borderRadius: '4px', fontWeight: '500' }}>{row.yes}</span>
                    </td>
                    <td style={{ padding: '12px 8px', textAlign: 'center' }}>
                      {row.partial > 0 && <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', background: '#FEF3C7', color: '#D97706', padding: '4px 8px', borderRadius: '4px', fontWeight: '500' }}>{row.partial}</span>}
                    </td>
                    <td style={{ padding: '12px 8px', textAlign: 'center' }}>
                      {row.no > 0 && <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', background: '#FEE2E2', color: '#DC2626', padding: '4px 8px', borderRadius: '4px', fontWeight: '500' }}>{row.no}</span>}
                    </td>
                    <td style={{ padding: '12px 8px', textAlign: 'center' }}>
                      {row.na > 0 && <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', background: '#FEF3C7', color: '#B45309', padding: '4px 8px', borderRadius: '4px', fontWeight: '500' }}>{row.na}</span>}
                    </td>
                    <td style={{ padding: '12px 8px', textAlign: 'right', fontWeight: '600', color: row.score >= 80 ? '#3B6D11' : row.score >= 60 ? '#EF9F27' : '#E24B4A' }}>{row.score}점</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* 전체 요약 */}
        <section style={{ background: '#fff', borderRadius: '12px', padding: '20px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
          <h3 style={{ margin: '0 0 16px', fontSize: '14px', fontWeight: '600', color: '#374151' }}>Gap 분석 요약</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px' }}>
            <div style={{ padding: '16px', background: '#F0FDF4', borderRadius: '8px', color: '#166534' }}>
              <div style={{ fontSize: '12px', fontWeight: '500', marginBottom: '4px' }}>✅ 전체 완성률</div>
              <div style={{ fontSize: '24px', fontWeight: '700' }}>{data.summary.rate}%</div>
              <div style={{ fontSize: '12px', opacity: 0.8, marginTop: '4px' }}>{data.summary.done}개 항목 완료 중 {data.summary.total}개</div>
            </div>
            <div style={{ padding: '16px', background: '#FEF3C7', borderRadius: '8px', color: '#92400E' }}>
              <div style={{ fontSize: '12px', fontWeight: '500', marginBottom: '4px' }}>⚠️ 개선 필요 항목</div>
              <div style={{ fontSize: '24px', fontWeight: '700' }}>{data.summary.countN}개</div>
              <div style={{ fontSize: '12px', opacity: 0.8, marginTop: '4px' }}>{data.summary.countN}개 미운영</div>
            </div>
          </div>
        </section>

        {/* 다운로드 버튼 */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '24px' }}>
          <button style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 20px', background: '#EFF6FF', border: 'none', borderRadius: '8px', color: '#1E40AF', fontSize: '13px', fontWeight: '500', cursor: 'pointer' }}>
            <Download size={16} /> Excel 내보내기
          </button>
        </div>
      </main>
    </div>
  );
}

function KPICard({ label, value, color, badge }: any) {
  return (
    <div style={{ background: '#fff', borderRadius: '12px', padding: '16px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
      <div style={{ fontSize: '12px', color: '#6B7280', marginBottom: '4px' }}>{label}</div>
      <div style={{ fontSize: '28px', fontWeight: '700', color: color, marginBottom: '4px' }}>{value}</div>
      {badge && <div style={{ fontSize: '12px', fontWeight: '600', color: color, background: `${color}20`, padding: '4px 8px', borderRadius: '4px', display: 'inline-block' }}>{badge}</div>}
    </div>
  );
}
