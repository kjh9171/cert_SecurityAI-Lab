'use client';

export interface PaginationData {
  total: number;
  totalPages: number;
}

export interface LogPaginationProps {
  pagination: PaginationData;
  currentPage: number;
  onPageChange: (page: number) => void;
}

export function LogPagination({ pagination, currentPage, onPageChange }: LogPaginationProps) {
  if (pagination.totalPages <= 1) return null;

  return (
    <div className="mt-4 flex items-center justify-between border-t border-default pt-4">
      <span className="font-mono text-[12px] uppercase tracking-[0.08em] text-safe">
        {currentPage} / {pagination.totalPages} 페이지 (총 {pagination.total}건)
      </span>
      <div className="flex gap-2">
        <button
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1}
          className="border border-hover px-3 py-1 text-xs text-secondary transition-colors duration-300 hover:text-accent/70 hover:text-accent disabled:cursor-not-allowed disabled:opacity-30"
        >
          이전
        </button>
        <button
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage >= pagination.totalPages}
          className="border border-hover px-3 py-1 text-xs text-secondary transition-colors duration-300 hover:text-accent/70 hover:text-accent disabled:cursor-not-allowed disabled:opacity-30"
        >
          다음
        </button>
      </div>
    </div>
  );
}
