'use client';

import Link from 'next/link';
import { Button, Card } from '@secu-audit/ui';

export default function LandingPage() {
  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #E8F4FD 0%, #FFFFFF 100%)' }}>
      {/* Hero Section */}
      <section style={{ padding: '120px 24px', textAlign: 'center' }}>
        <h1 style={{ fontSize: '48px', fontWeight: 800, color: '#1E3A5F', marginBottom: '24px' }}>
          CERT SecuAudit 2.0
        </h1>
        <p style={{ fontSize: '20px', color: '#6B7280', marginBottom: '48px' }}>
          전문 보안 인력이 없는 중소기업과 스타트업에게<br/>
          AI 기반 자동 취약점 진단과 ISMS-P 갭 분석을 제공합니다.
        </p>
        <div style={{ display: 'flex', gap: '16px', justifyContent: 'center' }}>
          <Link href="/onboarding" passHref>
            <button {padding: 16px 20px, borderRadius: 8px, fontWeight: 600, cursor: pointer, transition: "all 0.2s", border: "none", outline: "none", minHeight: "44px", background: "#1E3A5F", color: "white"}>무료로 진단 시작</button>
          </Link>
          <Link href="/demo" passHref>
            <button className="btn btn-secondary">데모 보기</button>
          </Link>
        </div>
        
        {/* Trust Badges */}
        <div style={{ marginTop: '64px', display: 'flex', gap: '32px', justifyContent: 'center', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '14px', color: '#6B7280' }}>🔒 ISMS-P 인증 지원</span>
          <span style={{ fontSize: '14px', color: '#6B7280' }}>🤖 AI 자동 진단</span>
          <span style={{ fontSize: '14px', color: '#6B7280' }}>⚡ 5 분 내 시작</span>
        </div>
      </section>

      {/* Pain Points */}
      <section style={{ padding: '80px 24px', maxWidth: '1200px', margin: '0 auto' }}>
        <h2 style={{ fontSize: '32px', fontWeight: 700, marginBottom: '48px', textAlign: 'center' }}>
          보안 고민 해결해드립니다
        </h2>
        
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '24px' }}>
          <div className="card">
            <h3 style={{ marginBottom: '16px', color: '#1E3A5F' }}>💰 비용 절감</h3>
            <p style={{ color: '#6B7280' }}>
              전통 보안 감사 대비 80% 비용 절감<br/>
              월 구독 SaaS 모델로 부담 없이 사용
            </p>
          </div>
          
          <div className="card">
            <h3 style={{ marginBottom: '16px', color: '#1E3A5F' }}>⚡ 진입 장벽 제거</h3>
            <p style={{ color: '#6B7280' }}>
              회원가입 후 5 분 내 첫 진단 시작<br/>
              Zero Setup 로 즉시 활용 가능
            </p>
          </div>
          
          <div className="card">
            <h3 style={{ marginBottom: '16px', color: '#1E3A5F' }}>🤖 AI 자동화</h3>
            <p style={{ color: '#6B7280' }}>
              KISA 가이드 기반 AI 엔진이 취약점 자동 분류<br/>
              조치 우선순위 제안
            </p>
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section style={{ padding: '80px 24px', background: '#F9FAFB', maxWidth: '1200px', margin: '0 auto' }}>
        <h2 style={{ fontSize: '32px', fontWeight: 700, marginBottom: '48px', textAlign: 'center' }}>
          유연한 가격 정책
        </h2>
        
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '24px' }}>
          {/* Free Plan */}
          <div className="card" style={{ textAlign: 'center' }}>
            <h3 style={{ marginBottom: '16px' }}>Free</h3>
            <p style={{ fontSize: '48px', fontWeight: 700, marginBottom: '8px' }}>₩0</p>
            <p style={{ color: '#6B7280', marginBottom: '32px' }}>월간 기본 기능</p>
            
            <ul style={{ listStyle: 'none', textAlign: 'left', color: '#6B7280', marginBottom: '32px' }}>
              <li>✓ 체크리스트 (20 항목)</li>
              <li>✓ 보안 대시보드 요약</li>
              <li>✕ AI 취약점 스캔</li>
              <li>✕ ISMS-P 갭 분석</li>
            </ul>
            
            <Link href="/onboarding" passHref>
              <button {padding: 16px 20px, borderRadius: 8px, fontWeight: 600, cursor: pointer, transition: "all 0.2s", border: "none", outline: "none", minHeight: "44px", background: "#1E3A5F", color: "white"}>무료 시작</button>
            </Link>
          </div>
          
          {/* Pro Plan */}
          <div className="card" style={{ textAlign: 'center', border: '2px solid #00B4D8' }}>
            <h3 style={{ marginBottom: '16px' }}>Pro</h3>
            <p style={{ fontSize: '48px', fontWeight: 700, marginBottom: '8px' }}>₩79,000</p>
            <p style={{ color: '#6B7280', marginBottom: '32px' }}>월간</p>
            
            <ul style={{ listStyle: 'none', textAlign: 'left', color: '#6B7280', marginBottom: '32px' }}>
              <li>✓ 전체 체크리스트 (80+ 항목)</li>
              <li>✓ AI 취약점 스캔 (월 5 회)</li>
              <li>✓ ISMS-P 갭 분석</li>
              <li>✓ PDF 리포트 다운로드</li>
            </ul>
            
            <Link href="/onboarding?plan=pro" passHref>
              <button {padding: 16px 20px, borderRadius: 8px, fontWeight: 600, cursor: pointer, transition: "all 0.2s", border: "none", outline: "none", minHeight: "44px", background: "#1E3A5F", color: "white"}>7 일 무료 체험</button>
            </Link>
          </div>
          
          {/* Enterprise Plan */}
          <div className="card" style={{ textAlign: 'center' }}>
            <h3 style={{ marginBottom: '16px' }}>Enterprise</h3>
            <p style={{ fontSize: '48px', fontWeight: 700, marginBottom: '8px' }}>₩390,000+</p>
            <p style={{ color: '#6B7280', marginBottom: '32px' }}>월간 (연간 할인 적용)</p>
            
            <ul style={{ listStyle: 'none', textAlign: 'left', color: '#6B7280', marginBottom: '32px' }}>
              <li>✓ 무제한 AI 스캔</li>
              <li>✓ 화이트라벨 리포트</li>
              <li>✓ 위협 인텔리전스</li>
              <li>✓ 전담 매니저 지원</li>
            </ul>
            
            <Link href="/contact" passHref>
              <button className="btn btn-secondary">문의하기</button>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer style={{ padding: '48px 24px', textAlign: 'center', borderTop: '1px solid #E5E7EB' }}>
        <p style={{ color: '#6B7280' }}>CERT Security Lab (주서트) | 보안을 쉽게, 신뢰를 빠르게</p>
        <div style={{ marginTop: '16px', display: 'flex', gap: '32px', justifyContent: 'center', flexWrap: 'wrap' }}>
          <a href="/privacy" style={{ color: '#6B7280', fontSize: '14px' }}>개인정보처리방침</a>
          <a href="/terms" style={{ color: '#6B7280', fontSize: '14px' }}>이용약관</a>
          <a href="/contact" style={{ color: '#6B7280', fontSize: '14px' }}>문의하기</a>
        </div>
      </footer>
    </div>
  );
}
: '#6B7280', fontSize: '14px' }}>문의하기</a>
        </div>
      </footer>
    </div>
  );
}
