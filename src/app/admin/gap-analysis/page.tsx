// ============================================================
// Gap 분석 관리 페이지 (관리자용)
// 진단 결과 연동, 자동 Gap 분석 생성, 결과 수정 기능
// ============================================================

'use client';

import { useState } from 'react';
import { Activity, Plus, Play, FileCheck, CheckCircle, AlertCircle } from 'lucide-react';

export default function GapAnalysisAdminPage() {
  const [activeTab, setActiveTab] = useState('list');
  
  // Gap 분석 목록 (Mock 데이터)
  const gapAnalyses = [
    { id: '1', userId: 'user@example.com', assetId: 'prod-web-01', domain: 'ISMS-P', status: 'COMPLETED', progress: 100, score: 72, createdAt: '2026-05-15 14:30' },
    { id: '2', userId: 'user@example.com', assetId: 'prod-db-01', domain: 'ISMS-P', status: 'COMPLETED', progress: 100, score: 85, createdAt: '2026-05-14 09:00' },
    { id: '3', userId: 'user@example.com', assetId: null, domain: 'ISMS-P', status: 'IN_PROGRESS', progress: 65, score: null, createdAt: '2026-05-13 16:45' },
    { id: '4', userId: 'admin@example.com', assetId: 'win-ad-01', domain: 'ISMS&ISMS-P', status: 'PENDING', progress: 0, score: null, createdAt: '2026-05-12 11:20' },
  ];

  // 진행 중인 작업 (Mock)
  const runningTasks = [
    { id: 'task-1', domain: 'ISMS-P', progress: 45, status: '진행 중', message: '통제항목 평가 자동 분석 중...' },
    { id: 'task-2', domain: 'ISMS&ISMS-P', progress: 80, status: '진행 중', message: '개선 방안 제안 생성 중...' },
  ];

  return (
    <div style={{ minHeight: '100vh', background: '#F9FAFB', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto' }}>
      {/* 헤더 */}
      <header style={{ background: '#fff', borderBottom: '1px solid #E5E7EB', padding: '20px 24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', maxWidth: '1400px', margin: '0 auto' }}>
          <div>
            <h1 style={{ margin: 0, fontSize: '24px', fontWeight: '600' }}>Gap 분석 관리</h1>
            <p style={{ margin: '4px 0 0', color: '#6B7280', fontSize: '14px' }}>ISMS Gap 분석 작업 생성 및 결과 관리</p>
          </div>
          <button style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 20px', background: '#EFF6FF', border: 'none', borderRadius: '8px', color: '#1E40AF', fontSize: '13px', fontWeight: '500', cursor: 'pointer' }}>
            <Plus size={16} /> Gap 분석 생성
          </button>
        </div>
      </header>

      <main style={{ padding: '24px', maxWidth: '1400px', margin: '0 auto' }}>
        {/* 진행 중인 작업 */}
        {runningTasks.length > 0 && (
          <section style={{ background: '#fff', borderRadius: '12px', padding: '20px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', marginBottom: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ margin: 0, fontSize: '14px', fontWeight: '600', color: '#374151' }}>진행 중인 작업</h3>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button onClick={() => {}} style={{ padding: '6px 12px', background: '#EFF6FF', border: 'none', borderRadius: '6px', color: '#1E40AF', fontSize: '12px', cursor: 'pointer' }}>전체 보기</button>
              </div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {runningTasks.map((task) => (
                <div key={task.id} style={{ padding: '16px', background: '#F8FAFC', borderRadius: '8px', fontSize: '13px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                    <span style={{ fontWeight: '500' }}>{task.domain}</span>
                    <span style={{ color: '#6B7280' }}>{task.progress}%</span>
                  </div>
                  <div style={{ height: '6px', background: '#E5E7EB', borderRadius: '3px', overflow: 'hidden', marginBottom: '6px' }}>
                    <div style={{ height: '100%', width: `${task.progress}%`, background: task.progress > 80 ? '#3B6D11' : '#EF9F27', borderRadius: '3px' }} />
                  </div>
                  <div style={{ fontSize: '12px', color: '#6B7280' }}>{task.message}</div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Gap 분석 목록 */}
        <section style={{ background: '#fff', borderRadius: '12px', padding: '20px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 style={{ margin: 0, fontSize: '14px', fontWeight: '600', color: '#374151' }}>Gap 분석 목록</h3>
            <div style={{ display: 'flex', gap: '8px' }}>
              <select style={{ padding: '6px 12px', border: '1px solid #E5E7EB', borderRadius: '6px', fontSize: '13px', background: '#fff' }}>
                <option>전체</option>
                <option>ISMS-P</option>
                <option>ISMS</option>
              </select>
              <input type="date" style={{ padding: '6px 12px', border: '1px solid #E5E7EB', borderRadius: '6px', fontSize: '13px' }} />
            </div>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
              <thead>
                <tr style={{ background: '#F9FAFB', borderBottom: '2px solid #E5E7EB' }}>
                  <th style={{ padding: '12px 8px', textAlign: 'left', color: '#6B7280', fontWeight: '500' }}>사용자</th>
                  <th style={{ padding: '12px 8px', textAlign: 'left', color: '#6B7280', fontWeight: '500' }}>자산</th>
                  <th style={{ padding: '12px 8px', textAlign: 'left', color: '#6B7280', fontWeight: '500', width: '120px' }}>도메인</th>
                  <th style={{ padding: '12px 8px', textAlign: 'center', color: '#6B7280', fontWeight: '500', width: '100px' }}>상태</th>
                  <th style={{ padding: '12px 8px', textAlign: 'center', color: '#6B7280', fontWeight: '500', width: '80px' }}>진행도</th>
                  <th style={{ padding: '12px 8px', textAlign: 'right', color: '#6B7280', fontWeight: '500', width: '80px' }}>점수</th>
                  <th style={{ padding: '12px 8px', textAlign: 'right', color: '#6B7280', fontWeight: '500', width: '140px' }}>생성일시</th>
                  <th style={{ padding: '12px 8px', textAlign: 'center', color: '#6B7280', fontWeight: '500', width: '100px' }}>작업</th>
                </tr>
              </thead>
              <tbody>
                {gapAnalyses.map((item) => (
                  <tr key={item.id} style={{ borderBottom: '1px solid #F3F4F6' }}>
                    <td style={{ padding: '12px 8px' }}>{item.userId}</td>
                    <td style={{ padding: '12px 8px' }}>{item.assetId || '-'}</td>
                    <td style={{ padding: '12px 8px' }}>{item.domain}</td>
                    <td style={{ padding: '12px 8px', textAlign: 'center' }}>
                      {item.status === 'COMPLETED' ? (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', background: '#F0FDF4', color: '#166534', padding: '4px 8px', borderRadius: '4px', fontSize: '12px', fontWeight: '500' }}>
                          <CheckCircle size={12} /> 완료
                        </span>
                      ) : item.status === 'IN_PROGRESS' ? (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', background: '#FEF3C7', color: '#92400E', padding: '4px 8px', borderRadius: '4px', fontSize: '12px', fontWeight: '500' }}>
                          <Activity size={12} /> 진행 중
                        </span>
                      ) : (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', background: '#F3F4F6', color: '#6B7280', padding: '4px 8px', borderRadius: '4px', fontSize: '12px' }}>
                          대기
                        </span>
                      )}
                    </td>
                    <td style={{ padding: '12px 8px', textAlign: 'center' }}>{item.progress}%</td>
                    <td style={{ padding: '12px 8px', textAlign: 'right', fontWeight: '500', color: item.score >= 80 ? '#3B6D11' : item.score >= 60 ? '#EF9F27' : '#E24B4A' }}>
                      {item.score !== null ? `${item.score}점` : '-'}
                    </td>
                    <td style={{ padding: '12px 8px', textAlign: 'right', fontSize: '12px', color: '#6B7280' }}>{item.createdAt}</td>
                    <td style={{ padding: '12px 8px', textAlign: 'center' }}>
                      {item.status === 'PENDING' && (
                        <button style={{ padding: '4px 10px', background: '#EFF6FF', border: 'none', borderRadius: '4px', color: '#1E40AF', fontSize: '12px', fontWeight: '500', cursor: 'pointer' }}>
                          실행
                        </button>
                      )}
                      {item.status === 'IN_PROGRESS' && (
                        <button style={{ padding: '4px 10px', background: '#F0FDF4', border: 'none', borderRadius: '4px', color: '#166534', fontSize: '12px', cursor: 'pointer' }}>
                          정지
                        </button>
                      )}
                      {item.status === 'COMPLETED' && (
                        <div style={{ display: 'flex', gap: '4px', justifyContent: 'center' }}>
                          <a href={`/gap/summary?domain=ISMS-P`} style={{ fontSize: '12px', color: '#378ADD', textDecoration: 'none' }}>요약</a>
                          <a href={`/gap/details`} style={{ fontSize: '12px', color: '#378ADD', textDecoration: 'none' }}>상세</a>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* KPI 요약 */}
        <section style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', marginTop: '24px' }}>
          <KPICard label='총 Gap 분석' value={gapAnalyses.length.toString()} color='#378ADD' />
          <KPICard label='완료됨' value={(gapAnalyses.filter((i) => i.status === 'COMPLETED').length).toString()} color='#639922' />
          <KPICard label='진행 중' value={(gapAnalyses.filter((i) => i.status === 'IN_PROGRESS').length).toString()} color='#EF9F27' />
          <KPICard label='평균 점수' value={`${Math.round(gapAnalyses.filter((i) => i.score !== null).reduce((sum, i) => sum + i.score, 0) / gapAnalyses.filter((i) => i.score !== null).length)}점`} color='#378ADD' />
        </section>
      </main>
    </div>
  );
}

function KPICard({ label, value, color }: any) {
  return (
    <div style={{ background: '#fff', borderRadius: '12px', padding: '16px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
      <div style={{ fontSize: '12px', color: '#6B7280', marginBottom: '4px' }}>{label}</div>
      <div style={{ fontSize: '28px', fontWeight: '700', color: color, marginBottom: '4px' }}>{value}</div>
    </div>
  );
}
