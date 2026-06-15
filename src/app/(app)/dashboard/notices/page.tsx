'use client';
import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { NoticeHtmlContent } from '@/components/NoticeHtmlContent';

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
  GENERAL: 'bg-slate-500/15 text-slate-200 border-slate-500/30',
  UPDATE: 'bg-blue-500/15 text-blue-400 border-blue-500/30',
  SECURITY: 'bg-red-500/15 text-red-400 border-red-500/30',
  MAINTENANCE: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  VIDEO: 'bg-purple-500/15 text-purple-400 border-purple-500/30',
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
    <div className="bg-[#0A0E1A] border border-[rgba(0,212,255,0.15)] rounded-2xl overflow-hidden my-6">
      <div className="bg-red-600/20 border-b border-red-500/20 px-4 py-2 flex items-center gap-2">
        <svg className="w-4 h-4 text-red-400" viewBox="0 0 24 24" fill="currentColor">
          <path d="M23.5 6.19a3.02 3.02 0 00-2.12-2.14C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.38.55A3.02 3.02 0 00.5 6.19 31.6 31.6 0 000 12a31.6 31.6 0 00.5 5.81 3.02 3.02 0 002.12 2.14c1.88.55 9.38.55 9.38.55s7.5 0 9.38-.55a3.02 3.02 0 002.12-2.14A31.6 31.6 0 0024 12a31.6 31.6 0 00-.5-5.81zM9.55 15.57V8.43L15.82 12l-6.27 3.57z" />
        </svg>
        <span className="text-red-400 text-xs font-medium">YouTube 영상</span>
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
  const { data: session, status } = useSession();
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
    const isVideo = selected.type === 'VIDEO';
    const hasVideoUrl = !!(selected.videoUrl && extractYouTubeId(selected.videoUrl));

    return (
      <div className="max-w-4xl mx-auto">
        <button
          onClick={() => setSelected(null)}
          className="inline-flex items-center gap-1 text-cyan-400 text-sm hover:text-cyan-300 transition-colors mb-6"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
          </svg>
          목록으로
        </button>

        <div className="bg-[#0F1629] border border-[rgba(0,212,255,0.12)] rounded-xl p-6 lg:p-8">
          <div className="flex items-center gap-2 mb-4">
            <span className={`text-xs font-medium px-2 py-0.5 rounded-full border ${TYPE_COLORS[selected.type] || TYPE_COLORS.GENERAL}`}>
              {TYPE_LABELS[selected.type] || '일반'}
            </span>
            {selected.pinned && (
              <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-400 border border-amber-500/30">
                📌 고정
              </span>
            )}
            {hasVideoUrl && (
              <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-red-500/15 text-red-400 border border-red-500/30">
                📺 영상
              </span>
            )}
          </div>

          <h1 className="text-2xl font-bold text-white mb-2">{selected.title}</h1>
          <p className="text-xs text-slate-300 mb-6">
            {new Date(selected.createdAt).toLocaleDateString('ko-KR', {
              year: 'numeric', month: 'long', day: 'numeric',
            })}
          </p>

          {/* YouTube embed: videoUrl 필드 또는 content 내 URL */}
          {hasVideoUrl && <YouTubeEmbed url={selected.videoUrl!} />}

          <div className="border-t border-[rgba(255,255,255,0.05)] pt-6">
            <ContentWithYouTube text={selected.content} />
          </div>

          {selected.attachments && selected.attachments.length > 0 && (
            <div className="border-t border-[rgba(255,255,255,0.05)] pt-6 mt-6">
              <h3 className="text-sm font-semibold text-white mb-3">📎 첨부파일</h3>
              <div className="space-y-2">
                {selected.attachments.map((file) => (
                  <a
                    key={file.id}
                    href={file.fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 bg-[#0A0E1A] border border-[rgba(0,212,255,0.08)] rounded-lg px-4 py-2.5 hover:border-[rgba(0,212,255,0.25)] transition-all group"
                  >
                    <svg className="w-5 h-5 shrink-0 text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm text-slate-300 group-hover:text-white transition-colors truncate">{file.fileName}</p>
                      <p className="text-xs text-slate-500">{formatFileSize(file.fileSize)}</p>
                    </div>
                    <svg className="w-4 h-4 shrink-0 text-slate-500 group-hover:text-cyan-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
        <h1 className="text-3xl font-bold text-white">📢 공지사항</h1>
        <p className="text-slate-200 text-sm mt-1">
          CERT SecurityAI Lab 서비스 업데이트 및 주요 안내사항
        </p>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2 mb-8">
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
            className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
              filter === tab.key
                ? 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30'
                : 'bg-transparent text-slate-200 border-[rgba(255,255,255,0.08)] hover:border-[rgba(0,212,255,0.2)] hover:text-slate-300'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-4 animate-pulse">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="bg-[#0F1629] border border-[rgba(0,212,255,0.12)] rounded-xl p-5">
              <div className="flex items-center gap-2 mb-3">
                <div className="h-4 w-12 bg-gray-700 rounded-full" />
                <div className="h-4 w-16 bg-gray-700 rounded-full ml-auto" />
              </div>
              <div className="h-5 w-3/4 bg-gray-700 rounded mb-2" />
              <div className="h-4 w-full bg-gray-700/50 rounded" />
              <div className="h-4 w-1/2 bg-gray-700/50 rounded mt-1" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="bg-red-900/20 border border-red-700/30 rounded-xl p-8 text-center">
          <div className="w-14 h-14 rounded-full bg-red-500/10 mx-auto flex items-center justify-center mb-4">
            <svg className="w-7 h-7 text-red-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
            </svg>
          </div>
          <p className="text-red-400 font-semibold mb-2">공지사항 로딩 실패</p>
          <p className="text-sm text-slate-400">{error}</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16">
          <div className="text-4xl mb-4">📢</div>
          <p className="text-white font-semibold mb-1">공지사항이 없습니다</p>
          <p className="text-slate-300 text-sm">새로운 공지가 올라오면 이곳에 표시됩니다.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {pinnedNotices.map((n) => (
            <div
              key={n.id}
              onClick={() => setSelected(n)}
              className="bg-amber-500/5 border border-amber-500/30 rounded-xl p-5 cursor-pointer hover:border-amber-500/50 transition-all duration-200"
            >
              <div className="flex items-center gap-2 mb-2">
                <span className="text-xs">📌</span>
                <span className="text-xs font-medium text-amber-400">중요 공지</span>
                <span className={`text-xs font-medium px-2 py-0.5 rounded-full border ${TYPE_COLORS[n.type] || TYPE_COLORS.GENERAL}`}>
                  {TYPE_LABELS[n.type] || '일반'}
                </span>
                <span className="text-xs text-slate-300 ml-auto">
                  {new Date(n.createdAt).toLocaleDateString('ko-KR')}
                </span>
              </div>
              <h3 className="text-white font-semibold">{n.title}</h3>
              <p className="text-slate-200 text-sm mt-1 line-clamp-2">{stripHtml(n.content)}</p>
              <div className="flex items-center gap-2 mt-3">
                {n.type === 'VIDEO' && (
                  <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-red-500/15 text-red-400 border border-red-500/30">
                    📺 영상 포함
                  </span>
                )}
                <span className="text-cyan-400 text-xs ml-auto">자세히 보기 →</span>
              </div>
            </div>
          ))}

          {regularNotices.map((n) => (
            <div
              key={n.id}
              onClick={() => setSelected(n)}
              className="bg-[#0F1629] border border-[rgba(0,212,255,0.12)] rounded-xl p-5 cursor-pointer hover:border-[rgba(0,212,255,0.3)] hover:shadow-[0_0_20px_rgba(0,212,255,0.08)] transition-all duration-200"
            >
              <div className="flex items-center gap-2 mb-2">
                <span className={`text-xs font-medium px-2 py-0.5 rounded-full border ${TYPE_COLORS[n.type] || TYPE_COLORS.GENERAL}`}>
                  {TYPE_LABELS[n.type] || '일반'}
                </span>
                <span className="text-xs text-slate-300 ml-auto">
                  {new Date(n.createdAt).toLocaleDateString('ko-KR')}
                </span>
              </div>
              <h3 className="text-white font-semibold">{n.title}</h3>
              <p className="text-slate-200 text-sm mt-1 line-clamp-2">{stripHtml(n.content)}</p>
              <div className="flex items-center gap-2 mt-3">
                {n.type === 'VIDEO' && (
                  <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-red-500/15 text-red-400 border border-red-500/30">
                    📺 영상 포함
                  </span>
                )}
                <span className="text-cyan-400 text-xs ml-auto">자세히 보기 →</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}