'use client';

import { Button } from '@secu-audit/ui';

export default function AdminPage() {
  return (
    <div style={{ maxWidth: '1440px', margin: '0 auto', padding: '24px' }}>
      <header style={{ marginBottom: '32px' }}>
        <h1 style={{ fontSize: '28px', fontWeight: 700, marginBottom: '8px' }}>Admin Panel</h1>
        <p style={{ color: '#6B7280' }}>보안 현황을 관리하세요</p>
      </header>

      {/* Security Score Widget */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '24px', marginBottom: '24px' }}>
        <div className="card">
          <h3 style={{ marginBottom: '16px', color: '#1E3A5F' }}>보안 점수</h3>
          <div style={{ fontSize: '48px', fontWeight: 700, color: '#EAB308' }}>62</div>
          <p style={{ color: '#6B7280', marginBottom: '16px' }}>업계 평균: 71점</p>
        </div>

        <div className="card">
          <h3 style={{ marginBottom: '16px', color: '#1E3A5F' }}>위험 현황</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px' }}>
            <div style={{ textAlign: 'center' }}>
              <span style={{ fontSize: '32px', fontWeight: 700, color: '#DC2626' }}>0</span>
              <p style={{ fontSize: '14px', color: '#6B7280' }}>Critical</p>
            </div>
            <div style={{ textAlign: 'center' }}>
              <span style={{ fontSize: '32px', fontWeight: 700, color: '#F97316' }}>0</span>
              <p style={{ fontSize: '14px', color: '#6B7280' }}>High</p>
            </div>
            <div style={{ textAlign: 'center' }}>
              <span style={{ fontSize: '32px', fontWeight: 700, color: '#EAB308' }}>0</span>
              <p style={{ fontSize: '14px', color: '#6B7280' }}>Medium</p>
            </div>
            <div style={{ textAlign: 'center' }}>
              <span style={{ fontSize: '32px', fontWeight: 700, color: '#22C55E' }}>0</span>
              <p style={{ fontSize: '14px', color: '#6B7280' }}>Low</p>
            </div>
          </div>
        </div>

        <div className="card">
          <h3 style={{ marginBottom: '16px', color: '#1E3A5F' }}>최근 활동</h3>
          <ul style={{ listStyle: 'none' }}>
            <li style={{ padding: '12px 0', borderBottom: '1px solid #E5E7EB' }}>
              <p style={{ fontWeight: 500 }}>새 스캔 완료</p>
              <p style={{ fontSize: '14px', color: '#6B7280' }}>2 시간 전</p>
            </li>
          </ul>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="card">
        <h3 style={{ marginBottom: '16px', color: '#1E3A5F' }}>빠른 액션</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '16px' }}>
          <Button>새 스캔 시작</Button>
          <button className="btn btn-secondary">체크리스트 계속하기</button>
          <button className="btn btn-secondary">리포트 생성</button>
        </div>
      </div>

      {/* Upgrade Card */}
      <div className="card" style={{ marginTop: '24px', background: '#F9FAFB' }}>
        <h3 style={{ marginBottom: '16px', color: '#1E3A5F' }}>현재 플랜</h3>
        <p style={{ color: '#6B7280', marginBottom: '24px' }}>Free - 7 일 무료 체험 중</p>
        <Button>Pro 로 업그레이드</Button>
      </div>
    </div>
  );
}
