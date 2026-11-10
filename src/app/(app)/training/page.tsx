'use client';

import { useEffect, useState } from 'react';
import { Search, CheckCircle, Clock, Play, Filter } from 'lucide-react';
import { extractVideoId } from '@/lib/youtube-utils';
import toast from 'react-hot-toast';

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
          className={`text-2xl transition-colors ${onChange ? 'cursor-pointer hover:scale-110' : 'cursor-default'} ${
            star <= value ? 'text-yellow-400' : 'text-gray-600'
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
    <form onSubmit={handleSubmit} className="bg-[#0D1321] border border-gray-800 rounded-xl p-6 space-y-4">
      <h3 className="text-lg font-bold text-white">교육 후기 남기기</h3>

      <div>
        <label className="text-xs text-gray-400 block mb-1">이름</label>
        <input
          type="text"
          value={authorName}
          onChange={(e) => setAuthorName(e.target.value)}
          placeholder="이름을 입력해주세요"
          className="w-full bg-[#080B11] border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:border-cyan-500/50"
        />
      </div>

      <div>
        <label className="text-xs text-gray-400 block mb-1">평점</label>
        <StarRating value={rating} onChange={setRating} />
      </div>

      <div>
        <label className="text-xs text-gray-400 block mb-1">내용</label>
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="교육에 대한 소중한 의견을 남겨주세요"
          rows={4}
          className="w-full bg-[#080B11] border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:border-cyan-500/50 resize-none"
        />
      </div>

      {error && <p className="text-xs text-red-400">{error}</p>}

      <button
        type="submit"
        disabled={submitting}
        className="w-full py-2.5 px-4 bg-gradient-to-r from-cyan-500 to-blue-500 text-white text-sm font-semibold rounded-xl hover:opacity-90 transition-all disabled:opacity-50"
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
        className="bg-[#0D1321] border border-gray-700 rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 bg-[#0D1321] border-b border-gray-700 px-6 py-4 flex items-center justify-between">
          <h3 className="text-lg font-bold text-white">{video.title}</h3>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-800 rounded-lg transition-colors text-gray-400 hover:text-white"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          {/* Video Player */}
          <div className="aspect-video rounded-xl overflow-hidden bg-black border border-gray-800">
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
            <div className="bg-[#080B11] rounded-xl p-4 border border-gray-800">
              <h4 className="text-sm font-semibold text-white mb-2">설명</h4>
              <p className="text-sm text-gray-400 leading-relaxed">{video.description}</p>
            </div>
          )}

          {/* Progress & Complete Button */}
          <div className="flex items-center justify-between pt-4 border-t border-gray-800">
            <div className="flex items-center gap-3">
              <div className={`px-3 py-1.5 rounded-full text-xs font-medium ${
                progress?.completed
                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                  : 'bg-gray-800 text-gray-400 border border-gray-700'
              }`}>
                {progress?.completed ? '수강 완료' : '수강 중'}
              </div>
              {progress?.completed && (
                <span className="text-xs text-gray-500">
                  {new Date(progress.watchedAt).toLocaleDateString('ko-KR')}
                </span>
              )}
            </div>

            <button
              onClick={handleMarkComplete}
              disabled={progress?.completed || isSubmitting}
              className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
                progress?.completed
                  ? 'bg-gray-800 text-gray-500 cursor-default'
                  : 'bg-cyan-500 hover:bg-cyan-600 text-white'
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
  }, [videos]);

  useEffect(() => {
    if (videos.length > 0) {
      loadVideos(searchQuery, activeCategory === '전체' ? undefined : activeCategory);
    }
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
    <div className="min-h-screen bg-[#080B11]">
      {/* Hero */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-cyan-500/5 via-transparent to-transparent pointer-events-none" />
        <div className="max-w-6xl mx-auto px-4 py-16 md:py-20">
          <div className="text-center">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-xs font-medium mb-4">
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
              CERT SecurityAI Lab
            </div>
            <h1 className="text-3xl md:text-5xl font-bold text-white mb-4">
              온라인 보안 교육
            </h1>
            <p className="text-gray-400 max-w-2xl mx-auto text-sm md:text-base leading-relaxed">
              ISMS-P 인증 대비 및 정보보안 실무 역량 강화를 위한 교육 영상을 제공합니다.
              CERT SecurityAI Lab YouTube 채널(<span className="text-cyan-400 font-medium">{YOUTUBE_CHANNEL_HANDLE}</span>)의 최신 보안 교육 콘텐츠를 조회하고 바로 시청할 수 있습니다.
            </p>
            <a
              href={YOUTUBE_CHANNEL_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 mt-6 px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white text-sm font-semibold rounded-xl transition-colors"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
              </svg>
              YouTube 채널 구경하기
            </a>
          </div>
        </div>
      </div>

      {/* Video Section */}
      <div className="max-w-6xl mx-auto px-4 pb-16">
        {/* Channel Videos (YouTube @certlab_SecuAI) */}
        <section className="mb-12">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <span className="text-red-500">▶</span>
                CERT SecurityAI Lab 채널 영상
              </h2>
              <p className="text-xs text-gray-400 mt-1">YouTube 채널의 최신 교육 영상을 조회하고 바로 시청할 수 있습니다.</p>
            </div>
            <a href={YOUTUBE_CHANNEL_URL} target="_blank" rel="noopener noreferrer" className="text-xs text-cyan-400 hover:text-cyan-300">
              채널 열기 →
            </a>
          </div>
          {channelLoading ? (
            <div className="flex items-center justify-center py-10 bg-[#0D1321] border border-gray-800 rounded-xl">
              <div className="w-7 h-7 border-2 border-cyan-400/30 border-t-cyan-400 rounded-full animate-spin" />
            </div>
          ) : channelVideos.length > 0 ? (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
              {channelVideos.map((video) => (
                <button
                  key={video.videoId}
                  onClick={() => setActiveChannelVideo(video)}
                  className="text-left bg-[#0D1321] border border-gray-800 rounded-xl overflow-hidden hover:border-cyan-500/40 transition-colors group"
                >
                  <div className="relative aspect-video bg-black overflow-hidden">
                    <img src={video.thumbnailUrl || `https://img.youtube.com/vi/${video.videoId}/hqdefault.jpg`} alt={video.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <div className="w-12 h-12 bg-red-600/90 rounded-full flex items-center justify-center">
                        <Play className="w-6 h-6 text-white" />
                      </div>
                    </div>
                  </div>
                  <div className="p-4">
                    <h3 className="text-sm font-semibold text-white group-hover:text-cyan-400 transition-colors line-clamp-2">{video.title}</h3>
                    {video.publishedAt && (
                      <p className="text-[11px] text-gray-500 mt-1">{new Date(video.publishedAt).toLocaleDateString('ko-KR')}</p>
                    )}
                    {video.description && (
                      <p className="text-xs text-gray-500 mt-1.5 line-clamp-2">{video.description}</p>
                    )}
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="text-center py-10 bg-[#0D1321] border border-gray-800 rounded-xl">
              <p className="text-sm text-gray-400 mb-3">{channelMessage || '채널 영상 목록을 표시할 수 없습니다.'}</p>
              <a href={YOUTUBE_CHANNEL_URL} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-semibold rounded-lg transition-colors">
                YouTube 채널에서 보기
              </a>
            </div>
          )}
        </section>

        {/* Progress Stats */}
        <div className="mb-8 bg-[#0D1321] border border-gray-800 rounded-xl p-4">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-cyan-500/10 rounded-lg">
                <CheckCircle className="w-5 h-5 text-cyan-400" />
              </div>
              <div>
                <p className="text-sm text-gray-400">진행률</p>
                <p className="text-lg font-bold text-white">{completedCount}/{totalCount} 영상 완료</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm text-gray-400">완료율</p>
              <p className="text-lg font-bold text-cyan-400">{progressPercentage}%</p>
            </div>
          </div>
          <div className="w-full bg-gray-800 rounded-full h-2">
            <div
              className="bg-gradient-to-r from-cyan-500 to-blue-500 h-2 rounded-full transition-all duration-300"
              style={{ width: `${progressPercentage}%` }}
            />
          </div>
        </div>

        {videosLoading ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-8 h-8 border-2 border-cyan-400/30 border-t-cyan-400 rounded-full animate-spin" />
          </div>
        ) : videos.length === 0 ? (
          <div className="text-center py-16 bg-[#0D1321] rounded-xl border border-gray-800">
            <svg className="w-16 h-16 mx-auto text-gray-600 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
            </svg>
            <p className="text-gray-500 text-sm">아직 등록된 교육 영상이 없습니다.</p>
          </div>
        ) : (
          <>
            {/* Featured Video */}
            {featuredVideo && (
              <div className="mb-12">
                <div className="flex items-center gap-2 mb-4">
                  <span className="px-2.5 py-0.5 bg-cyan-500/10 text-cyan-400 text-xs font-semibold rounded-full border border-cyan-500/20">
                    대표 영상
                  </span>
                  <h2 className="text-xl font-bold text-white">{featuredVideo.title}</h2>
                </div>
                <div className="aspect-video rounded-xl overflow-hidden bg-[#0D1321] border border-gray-800 shadow-2xl">
                  <iframe
                    src={getYouTubeEmbedUrl(featuredVideo.youtubeUrl)}
                    title={featuredVideo.title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="w-full h-full"
                  />
                </div>
                {featuredVideo.description && (
                  <p className="text-sm text-gray-400 mt-3 leading-relaxed">{featuredVideo.description}</p>
                )}
              </div>
            )}

            {/* Search & Filter */}
            <div className="mb-6 space-y-4">
              {/* Search Bar */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="영상 제목이나 설명으로 검색..."
                  className="w-full bg-[#0D1321] border border-gray-700 rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:border-cyan-500/50 transition-colors"
                />
              </div>

              {/* Category Filter Tabs */}
              <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-hide">
                <Filter className="w-4 h-4 text-gray-500 flex-shrink-0 mr-2" />
                <div className="flex gap-2">
                  <button
                    onClick={() => setActiveCategory('전체')}
                    className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
                      activeCategory === '전체'
                        ? 'bg-cyan-500 text-white'
                        : 'bg-[#0D1321] text-gray-400 border border-gray-700 hover:border-gray-600'
                    }`}
                  >
                    전체
                  </button>
                  {categories.map((cat) => (
                    <button
                      key={cat.name}
                      onClick={() => setActiveCategory(cat.name)}
                      className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
                        activeCategory === cat.name
                          ? 'bg-cyan-500 text-white'
                          : 'bg-[#0D1321] text-gray-400 border border-gray-700 hover:border-gray-600'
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
              <h2 className="text-lg font-bold text-white mb-6 flex items-center gap-2">
                <svg className="w-5 h-5 text-cyan-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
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
                      className="bg-[#0D1321] border border-gray-800 rounded-xl overflow-hidden hover:border-gray-700 transition-colors group cursor-pointer"
                      onClick={() => setSelectedVideo(video)}
                    >
                      {/* Thumbnail Card */}
                      <div className="relative aspect-video bg-black overflow-hidden">
                        <img
                          src={`https://img.youtube.com/vi/${extractVideoId(video.youtubeUrl)}/hqdefault.jpg`}
                          alt={video.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                          <div className="w-12 h-12 bg-cyan-500/90 rounded-full flex items-center justify-center">
                            <Play className="w-6 h-6 text-white" />
                          </div>
                        </div>
                        {videoProgress?.completed && (
                          <div className="absolute top-2 right-2 px-2 py-1 bg-emerald-500/90 text-white text-xs font-semibold rounded-full flex items-center gap-1">
                            <CheckCircle className="w-3 h-3" />
                            수강완료
                          </div>
                        )}
                        {!videoProgress?.completed && (
                          <div className="absolute top-2 right-2 px-2 py-1 bg-gray-800/80 text-gray-400 text-xs font-medium rounded-full flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            미수강
                          </div>
                        )}
                      </div>
                      <div className="p-4">
                        <h3 className="text-sm font-semibold text-white group-hover:text-cyan-400 transition-colors line-clamp-2">
                          {video.title}
                        </h3>
                        {video.description && (
                          <p className="text-xs text-gray-500 mt-1.5 line-clamp-2">{video.description}</p>
                        )}
                        {video.category && (
                          <div className="mt-2">
                            <span className="inline-flex items-center px-2 py-0.5 bg-gray-800 text-gray-400 text-xs rounded-full border border-gray-700">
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
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <svg className="w-5 h-5 text-yellow-400" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                </svg>
                교육 후기
              </h2>
              <span className="text-xs font-mono text-gray-500 bg-gray-800 border border-gray-700 px-3 py-1.5 rounded-lg">
                총 {reviews.length}개
              </span>
            </div>

            {reviewsLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 2 }).map((_, i) => (
                  <div key={i} className="bg-[#0D1321] border border-gray-800 rounded-xl overflow-hidden animate-pulse">
                    <div className="p-5">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="h-4 w-16 bg-gray-800 rounded" />
                        <div className="h-3 w-24 bg-gray-800/50 rounded" />
                      </div>
                      <div className="h-3 bg-gray-800/50 rounded w-3/4" />
                    </div>
                  </div>
                ))}
              </div>
            ) : reviews.length === 0 ? (
              <div className="text-center py-12 bg-[#0D1321] rounded-xl border border-gray-800">
                <svg className="w-12 h-12 mx-auto text-gray-600 mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
                <p className="text-gray-500 text-sm">아직 등록된 후기가 없습니다.<br />가장 먼저 후기를 남겨보세요!</p>
              </div>
            ) : (
              <div className="space-y-3">
                {reviews.map((review) => {
                  const ratingColor = review.rating >= 4 ? 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20' :
                                     review.rating >= 3 ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' :
                                     'bg-gray-500/10 text-gray-400 border-gray-500/20';
                  return (
                    <div key={review.id} className="bg-[#0D1321] border border-gray-800 rounded-xl overflow-hidden transition-all duration-200 hover:border-gray-700">
                      <div className="p-5">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-3">
                            <span className={`px-2 py-0.5 border text-[10px] font-bold rounded-md ${ratingColor}`}>
                              ★ {review.rating}
                            </span>
                            <span className="text-sm font-semibold text-white">{review.authorName}</span>
                          </div>
                          <span className="text-[11px] text-gray-500">
                            {new Date(review.createdAt).toLocaleDateString('ko-KR', {
                              year: 'numeric', month: '2-digit', day: '2-digit'
                            })}
                          </span>
                        </div>
                        <p className="text-sm text-gray-300 leading-relaxed mt-1">{review.content}</p>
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
      <footer className="border-t border-gray-800 py-8">
        <div className="max-w-6xl mx-auto px-4 text-center">
          <p className="text-sm text-gray-500">CERT SecurityAI Lab 온라인 보안 교육</p>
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
          <div className="bg-[#0D1321] border border-gray-700 rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto mx-4" onClick={(e) => e.stopPropagation()}>
            <div className="sticky top-0 bg-[#0D1321] border-b border-gray-700 px-6 py-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-white pr-4">{activeChannelVideo.title}</h3>
              <button onClick={() => setActiveChannelVideo(null)} className="p-2 hover:bg-gray-800 rounded-lg transition-colors text-gray-400 hover:text-white">✕</button>
            </div>
            <div className="p-6 space-y-4">
              <div className="aspect-video rounded-xl overflow-hidden bg-black border border-gray-800">
                <iframe src={activeChannelVideo.embedUrl} title={activeChannelVideo.title} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen className="w-full h-full" />
              </div>
              {activeChannelVideo.description && (
                <div className="bg-[#080B11] rounded-xl p-4 border border-gray-800">
                  <p className="text-sm text-gray-400 leading-relaxed whitespace-pre-wrap">{activeChannelVideo.description}</p>
                </div>
              )}
              <div className="flex justify-between items-center text-xs text-gray-500">
                <span>{activeChannelVideo.publishedAt ? new Date(activeChannelVideo.publishedAt).toLocaleString('ko-KR') : ''}</span>
                <a href={activeChannelVideo.url} target="_blank" rel="noopener noreferrer" className="text-cyan-400 hover:text-cyan-300">YouTube에서 열기 →</a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
