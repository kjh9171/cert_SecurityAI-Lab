import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import KPIDashboard from '../KPIDashboard';

describe('KPIDashboard Widget Integration', () => {
  const mockStats = {
    totalUsers: 100,
    freeUsers: 50,
    proUsers: 30,
    enterpriseUsers: 20,
    mrr: 5000000,
    totalScans: 200,
    avgScore: 75,
    critical: 10,
    high: 20,
    medium: 30,
    low: 40,
    pendingInquiries: 5,
    answeredToday: 3,
    avgResponseTime: '2h',
    activityCount24h: 45,
    activeSessions: 12,
  };

  // S1: Happy Path - renders all widgets with correct values
  test('S1: renders all KPI widgets with stats data', () => {
    render(<KPIDashboard stats={mockStats} />);

    // UserStatsWidget - 100 displays as "100", not "1,000"
    expect(screen.getByText('100')).toBeInTheDocument();

    // RevenueStatsWidget - MRR formatted
    expect(screen.getByText(/5,000,000/)).toBeInTheDocument();

    // SecurityStatsWidget
    expect(screen.getByText('200')).toBeInTheDocument();

    // SupportStatsWidget
    expect(screen.getByText('5')).toBeInTheDocument();

    // SystemStatsWidget
    expect(screen.getByText('정상')).toBeInTheDocument();
  });

  // S2: Edge - zero/null values
  test('S2: handles zero/undefined stats gracefully', () => {
    const emptyStats = {
      totalUsers: 0,
      freeUsers: 0,
      proUsers: 0,
      enterpriseUsers: 0,
      mrr: 0,
      totalScans: 0,
      pendingInquiries: 0,
    };

    render(<KPIDashboard stats={emptyStats} />);

    // Multiple "0" elements exist across widgets - use getAllByText
    const zeroElements = screen.getAllByText('0');
    expect(zeroElements.length).toBeGreaterThanOrEqual(4);
  });

  // S3: Large numbers formatting
  test('S3: renders without crashing with large numbers', () => {
    const largeStats = {
      ...mockStats,
      totalUsers: 1000000,
      mrr: 999999999,
      totalScans: 50000,
    };

    render(<KPIDashboard stats={largeStats} />);

    // Numbers are toLocaleString() formatted in widgets
    expect(screen.getByText('1,000,000')).toBeInTheDocument();
    expect(screen.getByText(/999,999,999/)).toBeInTheDocument();
    expect(screen.getByText('50,000')).toBeInTheDocument();
  });
});
