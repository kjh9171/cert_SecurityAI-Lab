import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import { SeveritySummary } from '../SeveritySummary';
import { AnomalyCard } from '../AnomalyCard';
import { AnomalyTypeBadge } from '../AnomalyTypeBadge';

describe('AnomalyComponents', () => {
  // S1: SeveritySummary renders all severity counts
  test('S1: SeveritySummary displays all severity levels', () => {
    render(
      <SeveritySummary
        total={50}
        critical={5}
        high={15}
        medium={20}
        low={10}
      />
    );

    expect(screen.getByText('50')).toBeInTheDocument();
    expect(screen.getByText('5')).toBeInTheDocument();
    expect(screen.getByText('15')).toBeInTheDocument();
    expect(screen.getByText('20')).toBeInTheDocument();
    expect(screen.getByText('10')).toBeInTheDocument();
  });

  // S2: SeveritySummary handles zero values
  test('S2: SeveritySummary shows zero values correctly', () => {
    render(
      <SeveritySummary
        total={0}
        critical={0}
        high={0}
        medium={0}
        low={0}
      />
    );

    const zeroElements = screen.getAllByText('0');
    expect(zeroElements.length).toBeGreaterThanOrEqual(5);
  });

  // S3: AnomalyCard renders with severity styling
  test('S3: AnomalyCard renders anomaly details correctly', () => {
    render(
      <AnomalyCard
        title='무차별 대입 공격 감지'
        description='5분간 10회 이상 로그인 실패'
        severity='critical'
        type='BRUTE_FORCE'
        count={15}
        samples={['192.168.1.100', '10.0.0.50']}
        lastAt='2026-06-01T10:30:00Z'
      />
    );

    expect(screen.getByText('무차별 대입 공격 감지')).toBeInTheDocument();
    expect(screen.getByText('5분간 10회 이상 로그인 실패')).toBeInTheDocument();
    // Count rendered as "{count}회" suffix
    expect(screen.getByText(/15/)).toBeInTheDocument();
  });

  // S4: AnomalyTypeBadge maps type to Korean label
  test('S4: AnomalyTypeBadge displays correct Korean labels', () => {
    render(<AnomalyTypeBadge type='BRUTE_FORCE' />);
    expect(screen.getByText('무차별 대입')).toBeInTheDocument();
  });
});
