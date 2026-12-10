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
    <div className="mt-4 flex items-center justify-between border-t border-[#e2e8f0] pt-4">
      <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#7d7d7d]">
        {currentPage} / {pagination.totalPages} 페이지 (총 {pagination.total}건)
      </span>
      <div className="flex gap-2">
        <button
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1}
          className="border border-[#d9dde3] px-3 py-1 text-xs text-[#555555] transition-colors duration-300 hover:border-[#10b981]/70 hover:text-[#10b981] disabled:cursor-not-allowed disabled:opacity-30"
        >
          이전
        </button>
        <button
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage >= pagination.totalPages}
          className="border border-[#d9dde3] px-3 py-1 text-xs text-[#555555] transition-colors duration-300 hover:border-[#10b981]/70 hover:text-[#10b981] disabled:cursor-not-allowed disabled:opacity-30"
        >
          다음
        </button>
      </div>
    </div>
  );
}
