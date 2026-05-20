'use client';

import AdminLayout from './layout';
import { Card, Button } from '@secu-audit/ui';

export default function DashboardPage() {
  return (
    <AdminLayout>
      <div style={{ maxWidth: '1440px', margin: '0 auto' }}>
        {/* Header */}
        <header style={{ marginBottom: '32px' }}>
          <h1 style={{ fontSize: '28px', fontWeight: 700, marginBottom: '8px' }}>대시보드</h1>
          <p style={{ color: '#6B7280' }}>보안 현황을 한눈에 확인하세요</p>
        </header>

        {/* Security Score Widget */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '24px', marginBottom: '24px' }}>
          <Card title="보안 점수">
            <div style={{ fontSize: '48px', fontWeight: 700, color: '#EAB308' }}>62</div>
            <p style={{ color: '#6B7280', marginBottom: '16px' }}>업계 평균: 71점</p>
            <div style={{ width: '100%', height: '8px', background: '#E5E7EB', borderRadius: '4px', overflow: 'hidden' }}>
              <div style={{ width: '62%', height: '100%', background: '#EAB308', borderRadius: '4px' }} />
            </div>
          </Card>

          <Card title="위험 현황">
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
          </Card>

          <Card title="최근 활동">
            <ul style={{ listStyle: 'none' }}>
              <li style={{ padding: '12px 0', borderBottom: '1px solid #E5E7EB' }}>
                <p style={{ fontWeight: 500 }}>새 스캔 완료</p>
                <p style={{ fontSize: '14px', color: '#6B7280' }}>2 시간 전</p>
              </li>
            </ul>
          </Card>
        </div>

        {/* Quick Actions */}
        <Card title="빠른 액션">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '16px' }}>
            <Button>새 스캔 시작</Button>
            <Button variant="secondary">체크리스트 계속하기</Button>
            <Button variant="secondary">리포트 생성</Button>
          </div>
        </Card>
      </div>
    </AdminLayout>
  );
}
