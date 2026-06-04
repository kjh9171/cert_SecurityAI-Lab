import '@testing-library/jest-dom';
import { render, screen, fireEvent } from '@testing-library/react';
import { LogTable } from '../LogTable';
import { LogPagination } from '../LogPagination';
import { LogSearchBar } from '../LogSearchBar';

describe('LogComponents', () => {
  const mockLogs = [
    {
      id: '1',
      userId: 'u1',
      type: 'LOGIN',
      action: '로그인 성공',
      target: null,
      ip: '192.168.1.1',
      userAgent: null,
      createdAt: '2026-06-01T10:00:00Z',
      user: { name: '홍길동', email: 'hong@test.com', role: 'USER' },
    },
    {
      id: '2',
      userId: 'u2',
      type: 'ADMIN_ACTION',
      action: '사용자 권한 변경',
      target: 'u3',
      ip: '10.0.0.1',
      userAgent: null,
      createdAt: '2026-06-01T11:00:00Z',
      user: { name: '관리자', email: 'admin@test.com', role: 'ADMIN' },
    },
  ];

  test('S1: LogTable renders activity logs correctly', () => {
    render(<LogTable logs={mockLogs} isLoading={false} />);

    expect(screen.getByText('홍길동')).toBeInTheDocument();
    expect(screen.getByText('관리자')).toBeInTheDocument();
    expect(screen.getByText('로그인 성공')).toBeInTheDocument();
    expect(screen.getByText('사용자 권한 변경')).toBeInTheDocument();
  });

  test('S2: LogTable shows empty message when no logs', () => {
    render(<LogTable logs={[]} isLoading={false} />);

    expect(screen.getByText('로그가 없습니다.')).toBeInTheDocument();
  });

  test('S3: LogPagination shows page info', () => {
    // LogPagination expects pagination object, not individual props
    render(
      <LogPagination
        pagination={{ total: 150, totalPages: 5 }}
        currentPage={2}
        onPageChange={jest.fn()}
      />
    );

    expect(screen.getByText(/2/)).toBeInTheDocument();
    expect(screen.getByText(/5/)).toBeInTheDocument();
    expect(screen.getByText(/150/)).toBeInTheDocument();
  });

  test('S4: LogSearchBar calls onChange when search input changes', () => {
    const onChange = jest.fn();
    const onSearch = jest.fn();
    const onReset = jest.fn();

    render(
      <LogSearchBar
        searchValue=""
        typeValue=""
        dateFrom=""
        dateTo=""
        onSearch={onSearch}
        onReset={onReset}
        onChange={onChange}
      />
    );

    const searchInput = screen.getByPlaceholderText('검색어...');
    expect(searchInput).toBeInTheDocument();

    fireEvent.change(searchInput, { target: { value: 'admin' } });
    expect(onChange).toHaveBeenCalledWith('search', 'admin');
  });
});
