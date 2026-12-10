'use client';

import { useEffect, useState } from 'react';
import { Search, CheckCircle, Clock, Play, Filter } from 'lucide-react';
import { extractVideoId } from '@/lib/youtube-utils';
import toast from 'react-hot-toast';
import { PageHeader } from '@/components/ui/PageHeader';

const YOUTUBE_CHANNEL_URL = 'https://www.youtube.com/@certlab_SecuAI';
const YOUTUBE_CHANNEL_HANDLE = '@certlab_SecuAI';

interface TrainingVideo {
  id: string;
  title: string;
  youtubeUrl: string;
  description: string | null;
  category: string | null;
  isFeatured: boolean;
  order: number;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
}

interface UserTrainingProgress {
  id: string;
  userId: string;
  videoId: string;
  watchedAt: string;
  completed: boolean;
  updatedAt: string;
}

interface Review {
  id: string;
  authorName: string;
  content: string;
  rating: number;
  createdAt: string;
}

interface ChannelVideo {
  videoId: string;
  title: string;
  description: string;
  thumbnailUrl: string;
  publishedAt: string;
  channelTitle: string;
  url: string;
  embedUrl: string;
}

interface ApiResponse {
  featured: TrainingVideo | null;
  videos: TrainingVideo[];
  categories: { name: string; count: number }[];
}

function extractYouTubeId(url: string): string | null {
  const match = url.match(
    /(?:youtube\.com\/(?:[^/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?/\s]{11})/
  );
  return match ? match[1] : null;
}

function getYouTubeEmbedUrl(url: string): string {
  const id = extractYouTubeId(url);
  return id ? `https://www.youtube-nocookie.com/embed/${id}` : url;
}

function StarRating({ value, onChange }: { value: number; onChange?: (v: number) => void }) {
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type={onChange ? 'button' : undefined}
          disabled={!onChange}
          onClick={() => onChange?.(star)}
          className={`text-xl transition-colors ${onChange ? 'cursor-pointer' : 'cursor-default'} ${
            star <= value ? 'text-amber-600' : 'text-[#a6a6a6]'
          }`}
        >
          ★
        </button>
      ))}
    </div>
  );
}

function ReviewForm({ onSubmitted }: { onSubmitted: () => void }) {
  const [authorName, setAuthorName] = useState('');
  const [content, setContent] = useState('');
  const [rating, setRating] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!authorName.trim()) { setError('이름을 입력해주세요.'); return; }
    if (!content.trim()) { setError('내용을 입력해주세요.'); return; }
    if (rating < 1) { setError('평점을 선택해주세요.'); return; }

    setSubmitting(true);
    try {
      const res = await fetch('/api/training/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ authorName: authorName.trim(), content: content.trim(), rating }),
      });
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || '등록 실패');
      }
      toast.success('소중한 의견 감사합니다!');
      setAuthorName('');
      setContent('');
      setRating(0);
      onSubmitted();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '등록 중 오류가 발생했습니다.';
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 border border-[#e2e8f0] bg-white p-6">
      <h3 className="text-lg font-semibold tracking-tight text-[#1a1a1a]">교육 후기 남기기</h3>

      <div>
        <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.12em] text-[#7d7d7d]">이름</label>
        <input
          type="text"
          value={authorName}
          onChange={(e) => setAuthorName(e.target.value)}
          placeholder="이름을 입력해주세요"
          className="w-full border border-[#e2e8f0] bg-transparent px-3 py-2 text-sm text-[#1a1a1a] placeholder:text-[#9c9c9c] transition-colors focus:border-[#10b981] focus:outline-none"
        />
      </div>

      <div>
        <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.12em] text-[#7d7d7d]">평점</label>
        <StarRating value={rating} onChange={setRating} />
      </div>

      <div>
        <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.12em] text-[#7d7d7d]">내용</label>
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="교육에 대한 소중한 의견을 남겨주세요"
          rows={4}
          className="w-full resize-none border border-[#e2e8f0] bg-transparent px-3 py-2 text-sm text-[#1a1a1a] placeholder:text-[#9c9c9c] transition-colors focus:border-[#10b981] focus:outline-none"
        />
      </div>

      {error && <p className="text-xs text-[#dc2626]">{error}</p>}

      <button
        type="submit"
        disabled={submitting}
        className="w-full border border-[#10b981] bg-[#10b981] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-transparent hover:text-[#10b981] disabled:opacity-40"
      >
        {submitting ? '등록 중...' : '등록하기'}
      </button>
    </form>
  );
}

function VideoModal({
  video,
  onClose,
  onMarkComplete,
  progress,
}: {
  video: TrainingVideo;
  onClose: () => void;
  onMarkComplete: (videoId: string) => Promise<void>;
  progress: UserTrainingProgress | null;
}) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleMarkComplete = async () => {
    if (!video) return;
    setIsSubmitting(true);
    try {
      await onMarkComplete(video.id);
    } finally {
      setIsSubmitting(false);
    }
  };

  const embedUrl = getYouTubeEmbedUrl(video.youtubeUrl);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-4xl overflow-y-auto border border-[#e2e8f0] bg-white"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 flex items-center justify-between border-b border-[#e2e8f0] bg-white px-6 py-4">
          <h3 className="text-lg font-semibold text-[#1a1a1a]">{video.title}</h3>
          <button
            onClick={onClose}
            aria-label="닫기"
            className="p-2 text-[#737373] transition-colors hover:text-[#10b981]"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="space-y-4 p-6">
          {/* Video Player */}
          <div className="aspect-video overflow-hidden border border-[#e2e8f0] bg-black">
            <iframe
              src={embedUrl}
              title={video.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="w-full h-full"
            />
          </div>

          {/* Description */}
          {video.description && (
            <div className="border border-[#e2e8f0] bg-[#fafafa] p-4">
              <h4 className="mb-2 text-sm font-medium text-[#1a1a1a]">설명</h4>
              <p className="text-sm leading-relaxed text-[#6b6b6b]">{video.description}</p>
            </div>
          )}

          {/* Progress & Complete Button */}
          <div className="flex items-center justify-between border-t border-[#e2e8f0] pt-4">
            <div className="flex items-center gap-3">
              <div className={`border px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.1em] ${
                progress?.completed
                  ? 'border-emerald-500/30 bg-emerald-500/[0.06] text-emerald-600'
                  : 'border-[#d9dde3] bg-[#f7f7f7] text-[#6b6b6b]'
              }`}>
                {progress?.completed ? '수강 완료' : '수강 중'}
              </div>
              {progress?.completed && (
                <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#888888]">
                  {new Date(progress.watchedAt).toLocaleDateString('ko-KR')}
                </span>
              )}
            </div>

            <button
              onClick={handleMarkComplete}
              disabled={progress?.completed || isSubmitting}
              className={`border px-4 py-2 text-sm font-medium transition-colors ${
                progress?.completed
                  ? 'cursor-default border-[#e2e8f0] text-[#929292]'
                  : 'border-[#10b981] bg-[#10b981] text-white hover:bg-transparent hover:text-[#10b981]'
              }`}
            >
              {isSubmitting ? '처리 중...' : progress?.completed ? '수강 완료됨' : '수강 완료'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function TrainingPage() {
  const [videos, setVideos] = useState<TrainingVideo[]>([]);
  const [featuredVideo, setFeaturedVideo] = useState<TrainingVideo | null>(null);
  const [categories, setCategories] = useState<{ name: string; count: number }[]>([]);
  const [videosLoading, setVideosLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('전체');
  const [selectedVideo, setSelectedVideo] = useState<TrainingVideo | null>(null);
  const [progress, setProgress] = useState<Map<string, UserTrainingProgress>>(new Map());
  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [channelVideos, setChannelVideos] = useState<ChannelVideo[]>([]);
  const [channelLoading, setChannelLoading] = useState(true);
  const [channelMessage, setChannelMessage] = useState<string | null>(null);
  const [activeChannelVideo, setActiveChannelVideo] = useState<ChannelVideo | null>(null);

  const loadVideos = async (search?: string, category?: string) => {
    try {
      const params = new URLSearchParams();
      if (search) params.set('q', search);
      if (category && category !== '전체') params.set('category', category);
      const res = await fetch(`/api/training/videos${params.toString() || ''}`);
      if (res.ok) {
        const data: ApiResponse = await res.json();
        setFeaturedVideo(data.featured || null);
        setVideos(data.videos || []);
        setCategories(data.categories || []);
      }
    } catch {
      // ignore
    } finally {
      setVideosLoading(false);
    }
  };

  const loadReviews = async () => {
    setReviewsLoading(true);
    try {
      const res = await fetch('/api/training/reviews');
      if (res.ok) {
        const data = await res.json();
        setReviews(data);
      }
    } catch {
      // ignore
    } finally {
      setReviewsLoading(false);
    }
  };

  const loadChannelVideos = async () => {
    setChannelLoading(true);
    try {
      const res = await fetch('/api/training/channel-videos');
      if (res.ok) {
        const data = await res.json();
        setChannelVideos(data.videos || []);
        setChannelMessage(data.message || null);
      }
    } catch {
      setChannelMessage('채널 영상을 불러오지 못했습니다. YouTube 채널에서 직접 확인해 주세요.');
    } finally {
      setChannelLoading(false);
    }
  };

  const loadProgress = async () => {
    if (videos.length === 0) return;
    const videoIds = videos.map((v) => v.id).join(',');
    try {
      const res = await fetch(`/api/training/progress?videoIds=${videoIds}`);
      if (res.ok) {
        const data: UserTrainingProgress[] = await res.json();
        const progressMap = new Map<string, UserTrainingProgress>();
        data.forEach((item) => progressMap.set(item.videoId, item));
        setProgress(progressMap);
      }
    } catch {
      // ignore
    }
  };

  const markComplete = async (videoId: string) => {
    try {
      const res = await fetch('/api/training/progress', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ videoId, completed: true }),
      });
      if (res.ok) {
        const data = await res.json();
        setProgress((prev) => {
          const newMap = new Map(prev);
          newMap.set(videoId, data);
          return newMap;
        });
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadVideos();
    loadReviews();
    loadChannelVideos();
  }, []);

  useEffect(() => {
    if (videos.length > 0) {
      loadProgress();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reload progress when video list arrives; loadProgress is recreated each render
  }, [videos]);

  useEffect(() => {
    if (videos.length > 0) {
      loadVideos(searchQuery, activeCategory === '전체' ? undefined : activeCategory);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- refetch on query/category change; videos.length is only a guard
  }, [searchQuery, activeCategory]);

  const completedCount = progress.size;
  const totalCount = videos.length;
  const progressPercentage = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const filteredVideos = videos.filter((video) => {
    if (activeCategory !== '전체' && video.category !== activeCategory) {
      return false;
    }
    return true;
  });

  return (
    <div className="space-y-10 break-keep">
      <PageHeader
        eyebrow="ONLINE SECURITY TRAINING"
        title="온라인 보안 교육"
        description={
          <>
            ISMS-P 인증 대비 및 정보보안 실무 역량 강화를 위한 교육 영상을 제공합니다. CERT SecurityAI Lab{' '}
            <span className="font-medium text-[#1a1a1a]">{YOUTUBE_CHANNEL_HANDLE}</span> 채널의 최신 보안 교육 콘텐츠를 조회하고 바로 시청할 수 있습니다.
          </>
        }
        items={[{ label: '지원' }, { label: '온라인 보안 교육' }]}
        actions={
          <a
            href={YOUTUBE_CHANNEL_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 whitespace-nowrap border border-[#d1d5db] px-5 py-2.5 text-[13px] text-[#3a3a3a] transition-colors hover:border-[#10b981] hover:text-[#10b981]"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
              <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
            </svg>
            YouTube 채널 열기
          </a>
        }
      />

      {/* Video Section */}
      <div className="max-w-6xl mx-auto px-4 pb-16">
        {/* Channel Videos (YouTube @certlab_SecuAI) */}
        <section className="mb-12">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight text-[#1a1a1a]">
                <span className="text-[#888888]">▶</span>
                CERT SecurityAI Lab 채널 영상
              </h2>
              <p className="text-xs text-[#6b6b6b] mt-1">YouTube 채널의 최신 교육 영상을 조회하고 바로 시청할 수 있습니다.</p>
            </div>
            <a href={YOUTUBE_CHANNEL_URL} target="_blank" rel="noopener noreferrer" className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#737373] transition-colors hover:text-[#10b981]">
              채널 열기 →
            </a>
          </div>
          {channelLoading ? (
            <div className="flex items-center justify-center border border-[#e2e8f0] bg-white py-10">
              <div className="h-6 w-6 animate-spin rounded-full border border-[#d1d5db] border-t-white" />
            </div>
          ) : channelVideos.length > 0 ? (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
              {channelVideos.map((video) => (
                <button
                  key={video.videoId}
                  onClick={() => setActiveChannelVideo(video)}
                  className="group overflow-hidden border border-[#e2e8f0] bg-white text-left transition-colors hover:border-[#10b981]/40"
                >
                  <div className="relative aspect-video bg-black overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element -- dynamic remote YouTube thumbnail; next/image would need remotePatterns config */}
                    <img src={video.thumbnailUrl || `https://img.youtube.com/vi/${video.videoId}/hqdefault.jpg`} alt={video.title} className="h-full w-full object-cover" />
                    <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity group-hover:opacity-100">
                      <div className="flex h-12 w-12 items-center justify-center border border-[#c0c0c0] bg-black/60">
                        <Play className="h-6 w-6 text-[#1a1a1a]" />
                      </div>
                    </div>
                  </div>
                  <div className="p-4">
                    <h3 className="line-clamp-2 text-sm font-medium text-[#3a3a3a] transition-colors group-hover:text-[#10b981]">{video.title}</h3>
                    {video.publishedAt && (
                      <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.1em] text-[#888888]">{new Date(video.publishedAt).toLocaleDateString('ko-KR')}</p>
                    )}
                    {video.description && (
                      <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#7d7d7d]">{video.description}</p>
                    )}
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="border border-[#e2e8f0] bg-white py-10 text-center">
              <p className="mb-3 text-sm text-[#6b6b6b]">{channelMessage || '채널 영상 목록을 표시할 수 없습니다.'}</p>
              <a href={YOUTUBE_CHANNEL_URL} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 border border-[#d1d5db] px-4 py-2 text-[13px] text-[#3a3a3a] transition-colors hover:border-[#10b981] hover:text-[#10b981]">
                YouTube 채널에서 보기
              </a>
            </div>
          )}
        </section>

        {/* 법정 의무교육 커리큘럼 */}
        <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {[
            { title: '정보보호 교육', target: '전 임직원', cycle: '연 1회', detail: '보안 정책·침해사고 예방·비밀번호 관리' },
            { title: '개인정보보호 교육', target: '개인정보 취급자', cycle: '연 1회', detail: '수집·이용·파기·유출 대응 절차' },
            { title: '침해사고 대응 훈련', target: '보안 담당자', cycle: '연 1회', detail: '모의훈련·신고 체계·복구 절차' },
          ].map((course) => (
            <div key={course.title} className="rounded-lg border border-[#e2e8f0] bg-white p-3.5">
              <p className="text-[12px] font-semibold text-[#0f172a]">{course.title}</p>
              <p className="mt-1 text-[10px] text-[#64748b]">{course.target} · {course.cycle}</p>
              <p className="mt-1.5 break-keep text-[10px] leading-4 text-[#94a3b8]">{course.detail}</p>
            </div>
          ))}
        </div>

        {/* Progress Stats */}
        <div className="mb-8 rounded-lg border border-[#e2e8f0] bg-white p-4">
          <div className="mb-2 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="border border-[#d9dde3] p-2 text-[#555555]">
                <CheckCircle className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[13px] text-[#737373]">진행률</p>
                <p className="text-lg font-semibold text-[#1a1a1a]">{completedCount}/{totalCount} 영상 완료</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-[13px] text-[#737373]">완료율</p>
              <p className="font-mono text-lg text-[#1a1a1a]">{progressPercentage}%</p>
            </div>
          </div>
          <div className="h-1.5 w-full bg-[#ececec]">
            <div
              className="h-full bg-emerald-500 transition-[width] duration-500"
              style={{ width: `${progressPercentage}%` }}
            />
          </div>
        </div>

        {videosLoading ? (
          <div className="flex items-center justify-center py-20">
            <div className="h-7 w-7 animate-spin rounded-full border border-[#d1d5db] border-t-white" />
          </div>
        ) : videos.length === 0 ? (
          <div className="border border-[#e2e8f0] bg-white py-16 text-center">
            <svg className="w-16 h-16 mx-auto text-[#9c9c9c] mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
            </svg>
            <p className="text-[#888888] text-sm">아직 등록된 교육 영상이 없습니다.</p>
          </div>
        ) : (
          <>
            {/* Featured Video */}
            {featuredVideo && (
              <div className="mb-12">
                <div className="mb-4 flex flex-wrap items-center gap-2">
                  <span className="border border-[#d1d5db] px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[#666666]">
                    대표 영상
                  </span>
                  <h2 className="text-lg font-semibold tracking-tight text-[#1a1a1a]">{featuredVideo.title}</h2>
                </div>
                <div className="aspect-video overflow-hidden border border-[#e2e8f0] bg-white">
                  <iframe
                    src={getYouTubeEmbedUrl(featuredVideo.youtubeUrl)}
                    title={featuredVideo.title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="w-full h-full"
                  />
                </div>
                {featuredVideo.description && (
                  <p className="text-sm text-[#6b6b6b] mt-3 leading-relaxed">{featuredVideo.description}</p>
                )}
              </div>
            )}

            {/* Search & Filter */}
            <div className="mb-6 space-y-4">
              {/* Search Bar */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#888888]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="영상 제목이나 설명으로 검색..."
                  className="w-full border border-[#e2e8f0] bg-transparent py-3 pl-10 pr-4 text-sm text-[#1a1a1a] placeholder:text-[#9c9c9c] transition-colors focus:border-[#10b981] focus:outline-none"
                />
              </div>

              {/* Category Filter Tabs */}
              <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-hide">
                <Filter className="w-4 h-4 text-[#888888] flex-shrink-0 mr-2" />
                <div className="flex gap-2">
                  <button
                    onClick={() => setActiveCategory('전체')}
                    className={`whitespace-nowrap border px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.1em] transition-colors ${
                      activeCategory === '전체'
                        ? 'border-[#10b981] bg-[#10b981] text-white'
                        : 'border-[#d9dde3] text-[#737373] hover:border-[#10b981]/60 hover:text-[#10b981]/70'
                    }`}
                  >
                    전체
                  </button>
                  {categories.map((cat) => (
                    <button
                      key={cat.name}
                      onClick={() => setActiveCategory(cat.name)}
                      className={`whitespace-nowrap border px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.1em] transition-colors ${
                        activeCategory === cat.name
                          ? 'border-[#10b981] bg-[#10b981] text-white'
                          : 'border-[#d9dde3] text-[#737373] hover:border-[#10b981]/60 hover:text-[#10b981]/70'
                      }`}
                    >
                      {cat.name} ({cat.count})
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Video Grid */}
            <div>
              <h2 className="mb-6 flex items-center gap-2 text-lg font-semibold tracking-tight text-[#1a1a1a]">
                <svg className="h-5 w-5 text-[#888888]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                </svg>
                전체 영상 ({filteredVideos.length})
              </h2>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredVideos.map((video) => {
                  const videoProgress = progress.get(video.id) || null;
                  return (
                    <div
                      key={video.id}
                      className="group cursor-pointer overflow-hidden border border-[#e2e8f0] bg-white transition-colors hover:border-[#10b981]/40"
                      onClick={() => setSelectedVideo(video)}
                    >
                      {/* Thumbnail Card */}
                      <div className="relative aspect-video bg-black overflow-hidden">
                        {/* eslint-disable-next-line @next/next/no-img-element -- dynamic remote YouTube thumbnail; next/image would need remotePatterns config */}
                        <img
                          src={`https://img.youtube.com/vi/${extractVideoId(video.youtubeUrl)}/hqdefault.jpg`}
                          alt={video.title}
                          className="h-full w-full object-cover"
                        />
                        <div className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 transition-opacity group-hover:opacity-100">
                          <div className="flex h-12 w-12 items-center justify-center border border-[#c0c0c0] bg-black/60">
                            <Play className="h-6 w-6 text-[#1a1a1a]" />
                          </div>
                        </div>
                        {videoProgress?.completed && (
                          <div className="absolute right-2 top-2 flex items-center gap-1 border border-emerald-500/30 bg-emerald-500/10 px-2 py-1 font-mono text-[10px] uppercase tracking-[0.08em] text-emerald-600">
                            <CheckCircle className="h-3 w-3" />
                            수강완료
                          </div>
                        )}
                        {!videoProgress?.completed && (
                          <div className="absolute right-2 top-2 flex items-center gap-1 border border-[#d9dde3] bg-black/60 px-2 py-1 font-mono text-[10px] uppercase tracking-[0.08em] text-[#737373]">
                            <Clock className="h-3 w-3" />
                            미수강
                          </div>
                        )}
                      </div>
                      <div className="p-4">
                        <h3 className="line-clamp-2 text-sm font-medium text-[#3a3a3a] transition-colors group-hover:text-[#10b981]">
                          {video.title}
                        </h3>
                        {video.description && (
                          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#7d7d7d]">{video.description}</p>
                        )}
                        {video.category && (
                          <div className="mt-2">
                            <span className="inline-flex items-center border border-[#d9dde3] px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.08em] text-[#7d7d7d]">
                              {video.category}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </div>

      {/* Reviews Section */}
      <div className="max-w-4xl mx-auto px-4 pb-20">
        <div className="grid md:grid-cols-5 gap-8">
          <div className="md:col-span-2">
            <ReviewForm onSubmitted={loadReviews} />
          </div>

          <div className="md:col-span-3">
            <div className="mb-6 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight text-[#1a1a1a]">
                <svg className="h-5 w-5 text-amber-600/80" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                </svg>
                교육 후기
              </h2>
              <span className="border border-[#d9dde3] px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-[#737373]">
                총 {reviews.length}개
              </span>
            </div>

            {reviewsLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 2 }).map((_, i) => (
                  <div key={i} className="animate-pulse overflow-hidden border border-[#e2e8f0] bg-white">
                    <div className="p-5">
                      <div className="mb-3 flex items-center gap-3">
                        <div className="h-4 w-16 bg-[#f5f5f5]" />
                        <div className="h-3 w-24 bg-[#f7f7f7]" />
                      </div>
                      <div className="h-3 w-3/4 bg-[#f7f7f7]" />
                    </div>
                  </div>
                ))}
              </div>
            ) : reviews.length === 0 ? (
              <div className="border border-[#e2e8f0] bg-white py-12 text-center">
                <svg className="mx-auto mb-3 h-12 w-12 text-[#9c9c9c]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
                <p className="text-sm text-[#888888]">아직 등록된 후기가 없습니다.<br />가장 먼저 후기를 남겨보세요!</p>
              </div>
            ) : (
              <div className="space-y-3">
                {reviews.map((review) => {
                  const ratingColor = review.rating >= 4 ? 'border-amber-500/30 bg-amber-500/[0.06] text-amber-600' :
                                     review.rating >= 3 ? 'border-amber-500/20 bg-amber-500/[0.04] text-amber-600/80' :
                                     'border-[#d9dde3] bg-[#f7f7f7] text-[#6b6b6b]';
                  return (
                    <div key={review.id} className="overflow-hidden border border-[#e2e8f0] bg-white transition-colors duration-200 hover:border-[#10b981]/30">
                      <div className="p-5">
                        <div className="mb-2 flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <span className={`border px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.08em] ${ratingColor}`}>
                              ★ {review.rating}
                            </span>
                            <span className="text-sm font-medium text-[#1a1a1a]">{review.authorName}</span>
                          </div>
                          <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#888888]">
                            {new Date(review.createdAt).toLocaleDateString('ko-KR', {
                              year: 'numeric', month: '2-digit', day: '2-digit'
                            })}
                          </span>
                        </div>
                        <p className="mt-1 text-sm leading-relaxed text-[#555555]">{review.content}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="border-t border-[#e2e8f0] py-8">
        <div className="max-w-6xl mx-auto px-4 text-center">
          <p className="text-sm text-[#888888]">CERT SecurityAI Lab 온라인 보안 교육</p>
        </div>
      </footer>

      {/* Video Modal */}
      {selectedVideo && (
        <VideoModal
          video={selectedVideo}
          onClose={() => setSelectedVideo(null)}
          onMarkComplete={markComplete}
          progress={progress.get(selectedVideo.id) || null}
        />
      )}

      {/* Channel Video Modal */}
      {activeChannelVideo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm" onClick={() => setActiveChannelVideo(null)}>
          <div className="mx-4 max-h-[90vh] w-full max-w-4xl overflow-y-auto border border-[#e2e8f0] bg-white" onClick={(e) => e.stopPropagation()}>
            <div className="sticky top-0 flex items-center justify-between border-b border-[#e2e8f0] bg-white px-6 py-4">
              <h3 className="pr-4 text-lg font-semibold text-[#1a1a1a]">{activeChannelVideo.title}</h3>
              <button onClick={() => setActiveChannelVideo(null)} aria-label="닫기" className="p-2 text-[#737373] transition-colors hover:text-[#10b981]">✕</button>
            </div>
            <div className="space-y-4 p-6">
              <div className="aspect-video overflow-hidden border border-[#e2e8f0] bg-black">
                <iframe src={activeChannelVideo.embedUrl} title={activeChannelVideo.title} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen className="h-full w-full" />
              </div>
              {activeChannelVideo.description && (
                <div className="border border-[#e2e8f0] bg-[#fafafa] p-4">
                  <p className="whitespace-pre-wrap text-sm leading-relaxed text-[#6b6b6b]">{activeChannelVideo.description}</p>
                </div>
              )}
              <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.1em] text-[#888888]">
                <span>{activeChannelVideo.publishedAt ? new Date(activeChannelVideo.publishedAt).toLocaleString('ko-KR') : ''}</span>
                <a href={activeChannelVideo.url} target="_blank" rel="noopener noreferrer" className="text-[#666666] transition-colors hover:text-[#10b981]">YouTube에서 열기 →</a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
