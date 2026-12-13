'use client';
import { useState, useEffect } from 'react';
import { useSession } from '@/lib/auth-client';
import { NoticeHtmlContent } from '@/components/NoticeHtmlContent';
import { SecurityAdvisoriesPanel } from '@/components/security/SecurityAdvisoriesPanel';

interface Notice {
  id: string;
  title: string;
  content: string;
  type: string;
  videoUrl?: string;
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
  attachments?: { id: string; fileName: string; fileSize: number; mimeType: string; fileUrl: string; createdAt: string }[];
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes}B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)}KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
}

const TYPE_LABELS: Record<string, string> = {
  GENERAL: '공지',
  UPDATE: '업데이트',
  SECURITY: '보안',
  MAINTENANCE: '점검',
  VIDEO: '영상',
};

const TYPE_COLORS: Record<string, string> = {
  GENERAL: 'border-[#d9dde3] text-[#666666]',
  UPDATE: 'border-[#c8c8c8] text-[#505050]',
  SECURITY: 'border-[#dc2626]/40 text-[#dc2626]',
  MAINTENANCE: 'border-amber-500/30 text-amber-600/80',
  VIDEO: 'border-[#d1d5db] text-[#555555]',
};

function extractYouTubeId(url: string): string | null {
  if (!url) return null;
  const patterns = [
    /(?:youtube\.com\/watch\?v=)([a-zA-Z0-9_-]+)/,
    /(?:youtu\.be\/)([a-zA-Z0-9_-]+)/,
    /(?:youtube\.com\/embed\/)([a-zA-Z0-9_-]+)/,
  ];
  for (const p of patterns) {
    const m = url.match(p);
    if (m) return m[1];
  }
  return null;
}

function YouTubeEmbed({ url }: { url: string }) {
  const videoId = extractYouTubeId(url);
  if (!videoId) return null;

  return (
    <div className="my-6 overflow-hidden border border-[#e2e8f0]">
      <div className="flex items-center gap-2 border-b border-[#e2e8f0] px-4 py-2">
        <svg className="h-3.5 w-3.5 text-[#7d7d7d]" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M23.5 6.19a3.02 3.02 0 00-2.12-2.14C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.38.55A3.02 3.02 0 00.5 6.19 31.6 31.6 0 000 12a31.6 31.6 0 00.5 5.81 3.02 3.02 0 002.12 2.14c1.88.55 9.38.55 9.38.55s7.5 0 9.38-.55a3.02 3.02 0 002.12-2.14A31.6 31.6 0 0024 12a31.6 31.6 0 00-.5-5.81zM9.55 15.57V8.43L15.82 12l-6.27 3.57z" />
        </svg>
        <span className="font-mono text-[12px] uppercase tracking-[0.12em] text-[#737373]">YouTube 영상</span>
      </div>
      <div className="relative w-full" style={{ paddingBottom: '56.25%' }}>
        <iframe
          className="absolute inset-0 w-full h-full"
          src={`https://www.youtube.com/embed/${videoId}`}
          title="YouTube video player"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      </div>
    </div>
  );
}

function stripHtml(html: string): string {
  return html.replace(/<[^>]+>/g, '');
}

function ContentWithYouTube({ text }: { text: string }) {
  const YOUTUBE_REGEX = /(https?:\/\/(?:www\.)?(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)[a-zA-Z0-9_-]+(?:\?[^\s]*)?)/g;

  const parts = text.split(YOUTUBE_REGEX);
  if (parts.length === 1) {
    return <NoticeHtmlContent html={text} />;
  }

  return (
    <div className="space-y-4">
      {parts.map((part, i) => {
        const videoId = extractYouTubeId(part);
        if (videoId) {
          return <YouTubeEmbed key={i} url={part} />;
        }
        return part ? (
          <NoticeHtmlContent key={i} html={part} />
        ) : null;
      })}
    </div>
  );
}

export default function DashboardNotices() {
  const { status } = useSession();
  const [notices, setNotices] = useState<Notice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<Notice | null>(null);
  const [filter, setFilter] = useState('ALL');

  useEffect(() => {
    if (status === 'loading') return;
    if (status === 'unauthenticated') {
      setLoading(false);
      return;
    }

    setLoading(true);
    fetch('/api/notices')
      .then((r) => {
        if (!r.ok) throw new Error('공지사항을 불러오지 못했습니다');
        return r.json();
      })
      .then((d) => {
        if (d.error) {
          console.error('Notices API error:', d.error);
          setError(d.error || '공지사항을 불러오는 중 오류가 발생했습니다.');
          return;
        }
        setNotices(d.notices || []);
      })
      .catch((err) => {
        console.error('Failed to load notices:', err);
        setError(err.message || '공지사항을 불러오는 중 오류가 발생했습니다.');
      })
      .finally(() => setLoading(false));
  }, [status]);

  const filtered = filter === 'ALL'
    ? notices
    : notices.filter((n) => n.type === filter);

  const pinnedNotices = filtered.filter((n) => n.pinned);
  const regularNotices = filtered.filter((n) => !n.pinned);

  // ── 상세 보기 ──
  if (selected) {
    const hasVideoUrl = !!(selected.videoUrl && extractYouTubeId(selected.videoUrl));

    return (
      <div className="mx-auto max-w-4xl">
        <button
          onClick={() => setSelected(null)}
          className="mb-6 inline-flex items-center gap-1 font-mono text-[12px] uppercase tracking-[0.1em] text-[#737373] transition-colors duration-300 hover:text-[#10b981]"
        >
          <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
          </svg>
          목록으로
        </button>

        <div className="border border-[#e2e8f0] bg-white p-6 lg:p-8">
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <span className={`border px-2 py-0.5 font-mono text-[12px] uppercase tracking-[0.08em] ${TYPE_COLORS[selected.type] || TYPE_COLORS.GENERAL}`}>
              {TYPE_LABELS[selected.type] || '일반'}
            </span>
            {selected.pinned && (
              <span className="border border-amber-500/30 px-2 py-0.5 font-mono text-[12px] uppercase tracking-[0.08em] text-amber-600/80">
                고정
              </span>
            )}
            {hasVideoUrl && (
              <span className="border border-[#d1d5db] px-2 py-0.5 font-mono text-[12px] uppercase tracking-[0.08em] text-[#666666]">
                영상
              </span>
            )}
          </div>

          <h1 className="break-keep text-[1.6rem] font-semibold leading-tight tracking-[-0.03em] text-[#1a1a1a]">{selected.title}</h1>
          <p className="mb-6 mt-2 font-mono text-[12px] uppercase tracking-[0.1em] text-[#888888]">
            {new Date(selected.createdAt).toLocaleDateString('ko-KR', {
              year: 'numeric', month: 'long', day: 'numeric',
            })}
          </p>

          {/* YouTube embed: videoUrl 필드 또는 content 내 URL */}
          {hasVideoUrl && <YouTubeEmbed url={selected.videoUrl!} />}

          <div className="border-t border-[#e2e8f0] pt-6">
            <ContentWithYouTube text={selected.content} />
          </div>

          {selected.attachments && selected.attachments.length > 0 && (
            <div className="mt-6 border-t border-[#e2e8f0] pt-6">
              <h3 className="mb-3 font-mono text-[12px] uppercase tracking-[0.12em] text-[#737373]">첨부파일</h3>
              <div className="space-y-2">
                {selected.attachments.map((file) => (
                  <a
                    key={file.id}
                    href={file.fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex items-center gap-3 border border-[#e2e8f0] px-4 py-2.5 transition-colors duration-300 hover:border-[#10b981]/50"
                  >
                    <svg className="h-4 w-4 shrink-0 text-[#7d7d7d]" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12px] text-[#555555] transition-colors duration-300 group-hover:text-[#10b981]">{file.fileName}</p>
                      <p className="font-mono text-[12px] text-[#929292]">{formatFileSize(file.fileSize)}</p>
                    </div>
                    <svg className="h-4 w-4 shrink-0 text-[#929292] transition-colors duration-300 group-hover:text-[#10b981]/60" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                    </svg>
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ── 목록 보기 ──
  return (
    <div>
      <div className="mb-8">
        <p className="mb-2 flex items-center gap-2 font-mono text-[12px] uppercase tracking-[0.16em] text-[#737373]">
          <span aria-hidden className="inline-block h-[3px] w-[3px] bg-[#acacac]" />
          Notices
        </p>
        <h1 className="break-keep text-[1.6rem] font-semibold leading-tight tracking-[-0.03em] text-[#1a1a1a] lg:text-[1.85rem]">공지사항</h1>
        <p className="mt-2 break-keep text-[13px] leading-relaxed text-[#6b6b6b]">
          CERT SecurityAI Lab 서비스 업데이트 및 주요 안내사항
        </p>
      </div>

      {/* Filter Tabs */}
      <div className="mb-8 flex flex-wrap gap-2">
        {[
          { key: 'ALL', label: '전체' },
          { key: 'GENERAL', label: '공지' },
          { key: 'UPDATE', label: '업데이트' },
          { key: 'MAINTENANCE', label: '점검' },
          { key: 'SECURITY', label: '보안' },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setFilter(tab.key)}
            className={`border px-3 py-1.5 font-mono text-[12px] uppercase tracking-[0.08em] transition-colors duration-300 ${
              filter === tab.key
                ? 'border-[#10b981] text-[#0f172a]'
                : 'border-[#e2e8f0] text-[#888888] hover:border-[#10b981]/40 hover:text-[#10b981]/60'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <SecurityAdvisoriesPanel />

      {loading ? (
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="border border-[#e2e8f0] bg-white p-5">
              <div className="mb-3 flex items-center gap-2">
                <div className="h-3 w-12 skeleton" />
                <div className="ml-auto h-3 w-16 skeleton" />
              </div>
              <div className="mb-2 h-4 w-3/4 skeleton" />
              <div className="h-3 w-full skeleton" />
              <div className="mt-1 h-3 w-1/2 skeleton" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="border border-[#dc2626]/30 p-8 text-center">
          <div className="mx-auto mb-4 flex h-10 w-10 items-center justify-center border border-[#dc2626]/40 text-[#dc2626]">
            <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
            </svg>
          </div>
          <p className="mb-2 break-keep text-[13px] font-medium text-[#dc2626]">공지사항 로딩 실패</p>
          <p className="break-keep text-[12px] text-[#737373]">{error}</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="py-16 text-center">
          <p className="mb-1 break-keep text-[13px] font-medium text-[#555555]">공지사항이 없습니다</p>
          <p className="break-keep text-[12px] text-[#888888]">새로운 공지가 올라오면 이곳에 표시됩니다.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {pinnedNotices.map((n) => (
            <div
              key={n.id}
              onClick={() => setSelected(n)}
              className="cursor-pointer border border-amber-500/25 bg-amber-500/[0.03] p-5 transition-colors duration-300 hover:border-amber-500/40"
            >
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <span className="font-mono text-[12px] uppercase tracking-[0.1em] text-amber-600/80">중요 공지</span>
                <span className={`border px-2 py-0.5 font-mono text-[12px] uppercase tracking-[0.08em] ${TYPE_COLORS[n.type] || TYPE_COLORS.GENERAL}`}>
                  {TYPE_LABELS[n.type] || '일반'}
                </span>
                <span className="ml-auto font-mono text-[12px] text-[#929292]">
                  {new Date(n.createdAt).toLocaleDateString('ko-KR')}
                </span>
              </div>
              <h3 className="break-keep text-[13px] font-medium text-[#3a3a3a]">{n.title}</h3>
              <p className="mt-1 line-clamp-2 break-keep text-[12px] leading-relaxed text-[#737373]">{stripHtml(n.content)}</p>
              <div className="mt-3 flex items-center gap-2">
                {n.type === 'VIDEO' && (
                  <span className="border border-[#d1d5db] px-2 py-0.5 font-mono text-[12px] uppercase tracking-[0.08em] text-[#6b6b6b]">
                    영상 포함
                  </span>
                )}
                <span className="ml-auto font-mono text-[12px] uppercase tracking-[0.08em] text-[#7d7d7d]">자세히 보기 →</span>
              </div>
            </div>
          ))}

          {regularNotices.map((n) => (
            <div
              key={n.id}
              onClick={() => setSelected(n)}
              className="cursor-pointer border border-[#e2e8f0] bg-white p-5 transition-colors duration-300 hover:border-[#10b981]/50"
            >
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <span className={`border px-2 py-0.5 font-mono text-[12px] uppercase tracking-[0.08em] ${TYPE_COLORS[n.type] || TYPE_COLORS.GENERAL}`}>
                  {TYPE_LABELS[n.type] || '일반'}
                </span>
                <span className="ml-auto font-mono text-[12px] text-[#929292]">
                  {new Date(n.createdAt).toLocaleDateString('ko-KR')}
                </span>
              </div>
              <h3 className="break-keep text-[13px] font-medium text-[#3a3a3a]">{n.title}</h3>
              <p className="mt-1 line-clamp-2 break-keep text-[12px] leading-relaxed text-[#737373]">{stripHtml(n.content)}</p>
              <div className="mt-3 flex items-center gap-2">
                {n.type === 'VIDEO' && (
                  <span className="border border-[#d1d5db] px-2 py-0.5 font-mono text-[12px] uppercase tracking-[0.08em] text-[#6b6b6b]">
                    영상 포함
                  </span>
                )}
                <span className="ml-auto font-mono text-[12px] uppercase tracking-[0.08em] text-[#7d7d7d]">자세히 보기 →</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}