'use client';

import { useState } from 'react';
import Link from 'next/link';

export default function OnboardingPage() {
  const [step, setStep] = useState(0);
  const [organizationData, setOrganizationData] = useState({
    industry: '',
    employeeCount: '',
  });

  const steps = ['산업군 선택', '직원 수 입력', '완료'];

  const handleNext = () => {
    if (step < steps.length - 1) setStep(step + 1);
  };

  return (
    <div style={{ minHeight: '100vh', background: '#F9FAFB', padding: '24px' }}>
      <div style={{ maxWidth: '500px', margin: '0 auto' }}>
        {/* Progress Bar */}
        <div style={{ marginBottom: '32px' }}>
          {steps.map((label, idx) => (
            <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <span style={{ fontWeight: 500 }}>{label}</span>
              {idx < steps.length - 1 && (
                <div
                  style={{
                    width: '40px',
                    height: '2px',
                    background: idx <= step ? '#00B4D8' : '#E5E7EB',
                  }}
                />
              )}
            </div>
          ))}
        </div>

        {/* Content */}
        {step === 0 && (
          <div className="card">
            <h2 style={{ fontSize: '24px', marginBottom: '16px' }}>산업군을 선택해주세요</h2>
            <p style={{ color: '#6B7280', marginBottom: '24px' }}>
              맞춤형 보안 진단을 위해 산업군 정보를 입력해주세요.
            </p>
            
            <div style={{ display: 'grid', gap: '12px' }}>
              {['소프트웨어/앱 개발', '이커머스/유통', '금융/결제', '의료/헬스케어', '교육/학원', '기타'].map((industry) => (
                <label key={industry} style={{ display: 'block' }}>
                  <input
                    type="radio"
                    name="industry"
                    value={industry}
                    checked={organizationData.industry === industry}
                    onChange={(e) => setOrganizationData({ ...organizationData, industry: e.target.value })}
                    style={{ marginRight: '12px', accentColor: '#00B4D8' }}
                  />
                  {industry}
                </label>
              ))}
            </div>

            <div style={{ marginTop: '24px', display: 'flex', justifyContent: 'flex-end' }}>
              <Link href="/" passHref>
                <button className="btn btn-secondary">홈으로</button>
              </Link>
              <button className="btn btn-primary" onClick={handleNext}>다음</button>
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="card">
            <h2 style={{ fontSize: '24px', marginBottom: '16px' }}>직원 수를 입력해주세요</h2>
            <p style={{ color: '#6B7280', marginBottom: '24px' }}>
              30 초면 끝나요! 맞춤형 보안 등급을 설정하기 위해 필요합니다.
            </p>

            <div style={{ marginBottom: '24px' }}>
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', color: '#6B7280' }}>
                직원 수
              </label>
              <input
                type="number"
                placeholder="예: 35"
                value={organizationData.employeeCount}
                onChange={(e) => setOrganizationData({ ...organizationData, employeeCount: e.target.value })}
                style={{ width: '100%', padding: '12px', borderRadius: '6px', border: '1px solid #D1D5DB' }}
              />
            </div>

            <div style={{ display: 'flex', gap: '12px' }}>
              <button
                onClick={() => setStep(0)}
                style={{ flex: 1, padding: '12px', borderRadius: '8px', background: '#F3F4F6', border: 'none', cursor: 'pointer' }}
              >
                이전
              </button>
              <button className="btn btn-primary" onClick={handleNext}>완료</button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="card">
            <h2 style={{ fontSize: '24px', marginBottom: '16px' }}>준비완료!</h2>
            <p style={{ color: '#6B7280', marginBottom: '24px' }}>
              {organizationData.industry}${organizationData.employeeCount ? ` (${organizationData.employeeCount}명)` : ''} 조직에 보안 진단을 시작합니다.
            </p>
            <p style={{ color: '#6B7280', marginBottom: '32px' }}>
              3 분이면 첫 진단을 완료할 수 있습니다.
            </p>

            <button
              className="btn btn-primary"
              onClick={() => console.log('Starting audit...', organizationData)}
            >
              진단 시작하기
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
