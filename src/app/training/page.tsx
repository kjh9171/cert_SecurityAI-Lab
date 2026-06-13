'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

const YOUTUBE_CHANNEL_URL = 'https://www.youtube.com/@zerotrust-AI-Lab';

interface TrainingVideo {
  id: string;
  title: string;
  youtubeUrl: string;
  description: string;
  isFeatured: boolean;
  order: number;
  createdAt: string;
  updatedAt: string;
}

interface Review {
  id: string;
  authorName: string;
  content: string;
  rating: number;
  createdAt: string;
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
  const [success, setSuccess] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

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
      setSuccess('소중한 의견 감사합니다!');
      setAuthorName('');
      setContent('');
      setRating(0);
      onSubmitted();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : '등록 중 오류가 발생했습니다.');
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
      {success && <p className="text-xs text-emerald-400">{success}</p>}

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

export default function TrainingPage() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [videos, setVideos] = useState<TrainingVideo[]>([]);
  const [videosLoading, setVideosLoading] = useState(true);

  const loadReviews = async () => {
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

  const loadVideos = async () => {
    try {
      const res = await fetch('/api/training/videos');
      if (res.ok) {
        const data = await res.json();
        setVideos(data.videos || []);
      }
    } catch {
      // ignore
    } finally {
      setVideosLoading(false);
    }
  };

  useEffect(() => {
    loadReviews();
    loadVideos();
  }, []);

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
              제로트러스트 보안 연구소의 전문가 강의를 통해 최신 보안 트렌드와 실무 노하우를 학습하세요.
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
      {/* Featured Training Videos */}
      <div className="max-w-6xl mx-auto px-4 pb-12">
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-cyan-400 mb-4 flex items-center gap-2">
            <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
            </svg>
            추천 교육 영상
          </h2>
          {videosLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="w-8 h-8 border-2 border-cyan-400/30 border-t-cyan-400 rounded-full animate-spin" />
            </div>
          ) : videos.filter(v => v.isFeatured).length === 0 ? (
            <div className="text-center py-8 bg-[#0D1321] rounded-xl border border-gray-800">
              <svg className="w-10 h-10 mx-auto text-gray-600 mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.815c.969 0 1.371 1.232.588 1.977l-3.932 2.832a1 1 0 00-.364 1.68l1.459 4.474a1 1 0 00 1.535-.994L13 19.847a1 1 0 00-1.995.11L9.534 16.5a1 1 0 00-1.535.994l1.459-4.474a1 1 0 00-.364-1.68l-3.932-2.832c-.783-.745-.38-1.977.588-1.977h4.815c.363 0 .682.212.95.69L12.049 2.927z" />
              </svg>
              <p className="text-gray-500 text-sm">현재 추천된 교육 영상이 없습니다.</p>
              <p className="text-gray-600 text-xs mt-1">관리자 페이지에서 영상을 추가해주세요.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {videos
                .filter(v => v.isFeatured)
                .sort((a, b) => a.order - b.order)
                .map((video) => (
                  <div key={video.id} className="bg-[#0D1321] border-2 border-cyan-500/30 rounded-xl overflow-hidden hover:border-cyan-400 hover:scale-105 transition-all duration-300 shadow-lg hover:shadow-cyan-500/20">
                    <div className="aspect-video bg-gray-900 relative">
                      <iframe
                        src={video.youtubeUrl.replace('watch?v=', 'embed/').replace('youtu.be/', 'youtube-nocookie.com/embed/')}
                        title={video.title}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                        className="w-full h-full"
                      />
                    </div>
                    <div className="p-5">
                      <div className="flex items-start justify-between mb-2">
                        <h3 className="text-lg font-bold text-white line-clamp-2 flex-1 mr-2">{video.title}</h3>
                        <span className="inline-flex items-center px-2 py-1 rounded-full bg-cyan-500/20 text-cyan-400 text-xs font-bold flex-shrink-0">
                          <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 24 24">
                            <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                          </svg>
                          추천
                        </span>
                      </div>
                      <p className="text-sm text-gray-400 line-clamp-3 mb-3">{video.description}</p>
                      <div className="flex items-center text-xs text-gray-500">
                        <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m0 0a7 7 0 11-14 0 7 7 0 0114 0z" />
                        </svg>
                        {new Date(video.createdAt).toLocaleDateString('ko-KR')}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* All Training Videos */}
        <div className="mt-12">
          <h2 className="text-2xl font-bold text-cyan-400 mb-6">모든 교육 영상</h2>
          {videosLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="w-8 h-8 border-2 border-cyan-400/30 border-t-cyan-400 rounded-full animate-spin" />
            </div>
          ) : videos.filter(v => !v.isFeatured).length === 0 ? (
            <div className="text-center py-12 bg-[#0D1321] rounded-xl border border-gray-800">
              <svg className="w-12 h-12 mx-auto text-gray-600 mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
              <p className="text-gray-500 text-sm">등록된 교육 영상이 없습니다.</p>
              <p className="text-gray-600 text-xs mt-1">
                <a href="/admin/training-videos" className="text-cyan-400 hover:underline">관리자 페이지</a>에서 영상을 추가해주세요.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {videos
                .filter(v => !v.isFeatured)
                .sort((a, b) => a.order - b.order)
                .map((video) => (
                  <div key={video.id} className="bg-[#0D1321] border border-gray-800 rounded-xl overflow-hidden hover:border-cyan-500/50 hover:scale-105 transition-all duration-300">
                    <div className="aspect-video bg-gray-900 relative">
                      <iframe
                        src={video.youtubeUrl.replace('watch?v=', 'embed/').replace('youtu.be/', 'youtube-nocookie.com/embed/')}
                        title={video.title}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                        className="w-full h-full"
                      />
                    </div>
                    <div className="p-4">
                      <h3 className="text-lg font-bold text-white mb-2 line-clamp-2">{video.title}</h3>
                      <p className="text-sm text-gray-400 line-clamp-3">{video.description}</p>
                      <div className="flex items-center justify-between mt-3">
                        {video.isFeatured && (
                          <span className="inline-flex items-center px-2 py-1 rounded-full bg-cyan-500/20 text-cyan-400 text-xs font-medium">
                            <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 24 24">
                              <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                            </svg>
                            추천
                          </span>
                        )}
                        <span className="text-xs text-gray-500">#{video.order}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="text-center mt-8">
          <a
            href={YOUTUBE_CHANNEL_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-6 py-3 bg-red-600 hover:bg-red-700 text-white text-sm font-semibold rounded-xl transition-colors"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
              <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
            </svg>
            더 많은 영상은 YouTube 채널에서 확인하세요
          </a>
        </div>
      )}
      {/* Reviews Section */}
      <div className="max-w-4xl mx-auto px-4 pb-20">
        <div className="grid md:grid-cols-5 gap-8">
          {/* Review Form */}
          <div className="md:col-span-2">
            <ReviewForm onSubmitted={loadReviews} />
          </div>

          {/* Reviews List */}
          <div className="md:col-span-3">
            <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
              <svg className="w-5 h-5 text-yellow-400" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
              </svg>
              교육 후기 ({reviews.length})
            </h2>

            {reviewsLoading ? (
              <div className="flex items-center justify-center py-12">
                <div className="w-6 h-6 border-2 border-cyan-400/30 border-t-cyan-400 rounded-full animate-spin" />
              </div>
            ) : reviews.length === 0 ? (
              <div className="text-center py-12 bg-[#0D1321] rounded-xl border border-gray-800">
                <svg className="w-12 h-12 mx-auto text-gray-600 mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
                <p className="text-gray-500 text-sm">아직 등록된 후기가 없습니다.<br />가장 먼저 후기를 남겨보세요!</p>
              </div>
            ) : (
              <div className="space-y-4">
                {reviews.map((review) => (
                  <div key={review.id} className="bg-[#0D1321] border border-gray-800 rounded-xl p-5">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-semibold text-white">{review.authorName}</span>
                      <span className="text-xs text-gray-500">
                        {new Date(review.createdAt).toLocaleDateString('ko-KR')}
                      </span>
                    </div>
                    <StarRating value={review.rating} />
                    <p className="text-sm text-gray-300 mt-2 leading-relaxed">{review.content}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="border-t border-gray-800 py-8">
        <div className="max-w-6xl mx-auto px-4 text-center">
          <Link href="/" className="text-sm text-gray-500 hover:text-cyan-400 transition-colors">
            ← CERT SecurityAI Lab 홈으로
          </Link>
        </div>
      </footer>
    </div>
  );
}
