'use client';
import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Star, Trash2 } from 'lucide-react';

interface TrainingVideo {
  id: string;
  title: string;
  youtubeUrl: string;
  description: string;
  isFeatured: boolean;
  isPublished: boolean;
  order: number;
  createdAt: string;
  updatedAt: string;
}

interface TrainingReview {
  id: string;
  authorName: string;
  rating: number;
  content: string;
  createdAt: string;
}

interface Pagination {
  page: number;
  totalPages: number;
  totalCount?: number;
}

const FIELD_CLASS = 'w-full border border-[#e2e8f0] bg-transparent px-3 py-2 text-[12px] text-[#1a1a1a] placeholder:text-[#9c9c9c] focus:border-[#10b981] focus:outline-none';
const LABEL_CLASS = 'mb-1 block font-mono text-[12px] uppercase tracking-[0.14em] text-[#888888]';

export default function TrainingVideosAdminPage() {
  const [activeTab, setActiveTab] = useState<'videos' | 'reviews'>('videos');
  const [videos, setVideos] = useState<TrainingVideo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingVideo, setEditingVideo] = useState<TrainingVideo | null>(null);

  const [reviews, setReviews] = useState<TrainingReview[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [, setReviewsPagination] = useState<Pagination | null>(null);

  const [newTitle, setNewTitle] = useState('');
  const [newYoutubeUrl, setNewYoutubeUrl] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newIsFeatured, setNewIsFeatured] = useState(false);
  const [newIsPublished, setNewIsPublished] = useState(true);
  const [newOrder, setNewOrder] = useState(0);

  const fetchVideos = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/training-videos');
      if (res.ok) {
        const data = await res.json();
        setVideos(data.videos || []);
      } else {
        setError('교육 비디오 데이터를 불러오지 못했습니다.');
      }
    } catch (err) {
      console.error('Load training videos failed:', err);
      setError('교육 비디오 데이터 로드 중 네트워크 오류가 발생했습니다.');
    }
    setLoading(false);
  };

  const createVideo = async () => {
    if (!newTitle || !newYoutubeUrl) return;
    try {
      const res = await fetch('/api/admin/training-videos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newTitle,
          youtubeUrl: newYoutubeUrl,
          description: newDescription,
          isFeatured: newIsFeatured,
          isPublished: newIsPublished,
          order: newOrder,
        }),
      });
      if (res.ok) {
        setNewTitle('');
        setNewYoutubeUrl('');
        setNewDescription('');
        setNewIsFeatured(false);
        setNewIsPublished(true);
        setNewOrder(0);
        setShowAddForm(false);
        fetchVideos();
      }
    } catch (err) {
      console.error('Create video failed:', err);
    }
  };

  const updateVideo = async (video: TrainingVideo) => {
    try {
      const res = await fetch('/api/admin/training-videos', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(video),
      });
      if (res.ok) {
        setEditingVideo(null);
        fetchVideos();
      }
    } catch (err) {
      console.error('Update video failed:', err);
    }
  };

  const deleteVideo = async (id: string) => {
    if (!confirm('이 교육 비디오를 삭제하시겠습니까?')) return;
    try {
      const res = await fetch(`/api/admin/training-videos?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        fetchVideos();
      }
    } catch (err) {
      console.error('Delete video failed:', err);
    }
  };

  const fetchReviews = async () => {
    setReviewsLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/training-reviews');
      if (res.ok) {
        const data = await res.json();
        setReviews(data.reviews || []);
        setReviewsPagination(data.pagination || null);
      }
    } catch (err) {
      console.error('Load reviews failed:', err);
    }
    setReviewsLoading(false);
  };

  const deleteReview = async (id: string) => {
    if (!confirm('이 후기를 삭제하시겠습니까?')) return;
    try {
      const res = await fetch(`/api/admin/training-reviews?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        fetchReviews();
      }
    } catch (err) {
      console.error('Delete review failed:', err);
    }
  };

  const startEditing = (video: TrainingVideo) => {
    setEditingVideo({ ...video });
  };

  const cancelEditing = () => {
    setEditingVideo(null);
  };

  const filteredVideos = videos.filter(video =>
    video.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    video.description.toLowerCase().includes(searchTerm.toLowerCase())
  );

  useEffect(() => {
    if (activeTab === 'videos') fetchVideos();
    else fetchReviews();
  }, [activeTab]);

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-6 w-6 animate-spin rounded-full border border-[#d1d5db] border-t-white" />
          <p className="font-mono text-[12px] uppercase tracking-[0.14em] text-[#888888]">로딩 중...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="border border-[#dc2626]/30 bg-[#dc2626]/[0.04] p-8 text-center">
        <p className="mb-2 font-mono text-[12px] uppercase tracking-[0.14em] text-[#dc2626]">데이터 로딩 실패</p>
        <p className="mb-4 break-keep text-[12px] text-[#737373]">{error}</p>
        <button
          onClick={fetchVideos}
          className="border border-[#d1d5db] bg-transparent px-4 py-2 text-[12px] font-medium text-[#3a3a3a] transition-colors hover:border-[#10b981] hover:text-[#10b981]"
        >
          다시 시도
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[12px] uppercase tracking-[0.14em] text-[#888888]">Admin / Training</p>
          <h1 className="mt-2 text-[1.6rem] font-semibold leading-tight tracking-[-0.03em] text-[#1a1a1a]">교육 콘텐츠 관리</h1>
        </div>
      </div>

      <div className="flex gap-2 border-b border-[#e2e8f0] pb-2">
        <button
          onClick={() => { setActiveTab('videos'); setError(null); }}
          className={`border px-4 py-2 font-mono text-[12px] uppercase tracking-[0.12em] transition-colors ${
            activeTab === 'videos'
              ? 'border-[#10b981] bg-[#10b981] text-white'
              : 'border-[#d1d5db] bg-transparent text-[#666666] hover:border-[#10b981]/70 hover:text-[#10b981]'
          }`}
        >
          교육 영상
        </button>
        <button
          onClick={() => { setActiveTab('reviews'); setError(null); }}
          className={`border px-4 py-2 font-mono text-[12px] uppercase tracking-[0.12em] transition-colors ${
            activeTab === 'reviews'
              ? 'border-[#10b981] bg-[#10b981] text-white'
              : 'border-[#d1d5db] bg-transparent text-[#666666] hover:border-[#10b981]/70 hover:text-[#10b981]'
          }`}
        >
          교육 후기
        </button>
      </div>

      {/* Videos Tab */}
      {activeTab === 'videos' && (
        <>
          <div className="flex items-center justify-end">
            <Button
              onClick={() => setShowAddForm(!showAddForm)}
              variant={showAddForm ? 'outline' : 'primary'}
              size="sm"
            >
              {showAddForm ? '취소' : '+ 직접 추가'}
            </Button>
          </div>

          {/* Add Form */}
          {showAddForm && (
            <Card className="p-6">
              <h3 className="mb-4 font-mono text-[12px] uppercase tracking-[0.14em] text-[#737373]">새 비디오 추가</h3>
              <div className="space-y-4">
                <div>
                  <label htmlFor="newTitle" className={LABEL_CLASS}>제목</label>
                  <input
                    id="newTitle"
                    type="text"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="비디오 제목"
                    className={FIELD_CLASS}
                  />
                </div>
                <div>
                  <label htmlFor="newYoutubeUrl" className={LABEL_CLASS}>YouTube URL</label>
                  <input
                    id="newYoutubeUrl"
                    type="text"
                    value={newYoutubeUrl}
                    onChange={(e) => setNewYoutubeUrl(e.target.value)}
                    placeholder="https://youtube.com/watch?v=..."
                    className={FIELD_CLASS}
                  />
                </div>
                <div>
                  <label htmlFor="newDescription" className={LABEL_CLASS}>설명</label>
                  <textarea
                    id="newDescription"
                    value={newDescription}
                    onChange={(e) => setNewDescription(e.target.value)}
                    placeholder="비디오 설명"
                    rows={4}
                    className={FIELD_CLASS}
                  />
                </div>
                <div className="flex items-center space-x-2">
                  <input
                    id="newIsFeatured"
                    type="checkbox"
                    checked={newIsFeatured}
                    onChange={(e) => setNewIsFeatured(e.target.checked)}
                    className="h-4 w-4 accent-[#10b981]"
                  />
                  <label htmlFor="newIsFeatured" className="text-[12px] text-[#737373]">피드 강조</label>
                </div>
                <div className="flex items-center space-x-2">
                  <input
                    id="newIsPublished"
                    type="checkbox"
                    checked={newIsPublished}
                    onChange={(e) => setNewIsPublished(e.target.checked)}
                    className="h-4 w-4 accent-[#10b981]"
                  />
                  <label htmlFor="newIsPublished" className="text-[12px] text-[#737373]">공개</label>
                </div>
                <div>
                  <label htmlFor="newOrder" className={LABEL_CLASS}>순서</label>
                  <input
                    id="newOrder"
                    type="number"
                    value={newOrder}
                    onChange={(e) => setNewOrder(parseInt(e.target.value) || 0)}
                    className={FIELD_CLASS}
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={createVideo}
                    className="border border-[#10b981] bg-[#10b981] px-4 py-2 text-[12px] font-medium text-white transition-colors hover:bg-transparent hover:text-[#10b981] disabled:pointer-events-none disabled:opacity-40"
                    disabled={!newTitle || !newYoutubeUrl}
                  >
                    추가
                  </button>
                  <button
                    onClick={() => setShowAddForm(false)}
                    className="border border-[#d1d5db] bg-transparent px-4 py-2 text-[12px] font-medium text-[#555555] transition-colors hover:border-[#10b981] hover:text-[#10b981]"
                  >
                    취소
                  </button>
                </div>
              </div>
            </Card>
          )}

          {/* Videos List */}
          <Card>
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-mono text-[12px] uppercase tracking-[0.14em] text-[#737373]">교육 비디오 목록</h3>
              <Badge variant="neutral" className="text-xs">
                총 {filteredVideos.length}개
              </Badge>
            </div>

            {loading ? (
              <div className="flex h-32 items-center justify-center"><div className="h-6 w-6 animate-spin rounded-full border border-[#d1d5db] border-t-white" /></div>
            ) : filteredVideos.length === 0 ? (
              <p className="py-8 text-center text-[12px] text-[#888888]">
                {searchTerm ? '검색 결과가 없습니다.' : '등록된 교육 비디오가 없습니다.'}
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-[12px]">
                  <thead>
                    <tr className="border-b border-[#e2e8f0] font-mono text-[12px] uppercase tracking-[0.14em] text-[#7d7d7d]">
                      <th className="px-2 py-2.5 font-normal">제목</th>
                      <th className="px-2 py-2.5 font-normal">YouTube URL</th>
                      <th className="px-2 py-2.5 font-normal">설명</th>
                      <th className="px-2 py-2.5 text-center font-normal">피드 강조</th>
                      <th className="px-2 py-2.5 text-center font-normal">순서</th>
                      <th className="px-2 py-2.5 text-center font-normal">상태</th>
                      <th className="px-2 py-2.5 font-normal">생성일</th>
                      <th className="px-2 py-2.5 text-center font-normal">관리</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredVideos.map((video) => (
                      <tr key={video.id} className="border-b border-[#e2e8f0] transition-colors hover:bg-[#fafafa]">
                        {editingVideo?.id === video.id ? (
                          <>
                            <td className="px-2 py-2">
                              <input type="text" value={editingVideo.title} onChange={(e) => setEditingVideo({ ...editingVideo, title: e.target.value })}
                                className="w-full border border-[#e2e8f0] bg-transparent px-2 py-1 text-[12px] text-[#1a1a1a] focus:border-[#10b981] focus:outline-none" />
                            </td>
                            <td className="px-2 py-2">
                              <input type="text" value={editingVideo.youtubeUrl} onChange={(e) => setEditingVideo({ ...editingVideo, youtubeUrl: e.target.value })}
                                className="w-full border border-[#e2e8f0] bg-transparent px-2 py-1 text-[12px] text-[#1a1a1a] focus:border-[#10b981] focus:outline-none" />
                            </td>
                            <td className="px-2 py-2">
                              <textarea value={editingVideo.description} onChange={(e) => setEditingVideo({ ...editingVideo, description: e.target.value })}
                                rows={2} className="w-full border border-[#e2e8f0] bg-transparent px-2 py-1 text-[12px] text-[#1a1a1a] focus:border-[#10b981] focus:outline-none" />
                            </td>
                            <td className="px-2 py-2 text-center">
                              <input type="checkbox" checked={editingVideo.isFeatured} onChange={(e) => setEditingVideo({ ...editingVideo, isFeatured: e.target.checked })}
                                className="h-4 w-4 accent-[#10b981]" />
                            </td>
                            <td className="px-2 py-2">
                              <input type="number" value={editingVideo.order} onChange={(e) => setEditingVideo({ ...editingVideo, order: parseInt(e.target.value) || 0 })}
                                className="w-16 border border-[#e2e8f0] bg-transparent px-2 py-1 text-[12px] text-[#1a1a1a] focus:border-[#10b981] focus:outline-none" />
                            </td>
                            <td className="px-2 py-2 text-center">
                              <input type="checkbox" checked={editingVideo.isPublished} onChange={(e) => setEditingVideo({ ...editingVideo, isPublished: e.target.checked })}
                                className="h-4 w-4 accent-[#10b981]" />
                            </td>
                            <td className="whitespace-nowrap px-2 py-2 text-[#888888]">{new Date(video.createdAt).toLocaleDateString('ko-KR')}</td>
                            <td className="px-2 py-2 text-center">
                              <div className="flex items-center justify-center gap-1">
                                <Button variant="primary" size="sm" className="h-7 px-2 text-[12px]" onClick={() => updateVideo(editingVideo)}>저장</Button>
                                <Button variant="outline" size="sm" className="h-7 px-2 text-[12px]" onClick={cancelEditing}>취소</Button>
                              </div>
                            </td>
                          </>
                        ) : (
                          <>
                            <td className="px-2 py-2 font-medium text-[#1a1a1a]">{video.title}</td>
                            <td className="max-w-xs truncate px-2 py-2 text-[#666666]">
                              <a href={video.youtubeUrl} target="_blank" rel="noopener noreferrer" className="font-mono text-[12px] text-[#555555] underline-offset-2 hover:text-[#10b981] hover:underline">{video.youtubeUrl}</a>
                            </td>
                            <td className="max-w-xs truncate px-2 py-2 text-[#737373]">{video.description}</td>
                            <td className="px-2 py-2 text-center">
                              {video.isFeatured ? <Badge variant="high" className="text-[12px]">피드 강조</Badge> : <span className="text-[12px] text-[#9c9c9c]">-</span>}
                            </td>
                            <td className="px-2 py-2 text-center font-mono text-[12px] text-[#737373]">{video.order}</td>
                            <td className="px-2 py-2 text-center">
                              {video.isPublished ? <Badge variant="low" className="text-[12px]">공개</Badge> : <Badge variant="neutral" className="text-[12px]">비공개</Badge>}
                            </td>
                            <td className="whitespace-nowrap px-2 py-2 text-[#888888]">{new Date(video.createdAt).toLocaleDateString('ko-KR')}</td>
                            <td className="px-2 py-2 text-center">
                              <div className="flex items-center justify-center gap-1">
                                <Button variant="outline" size="sm" className="h-7 px-2 text-[12px]" onClick={() => startEditing(video)}>수정</Button>
                                <Button variant="danger" size="sm" className="h-7 px-2 text-[12px]" onClick={() => deleteVideo(video.id)}>삭제</Button>
                              </div>
                            </td>
                          </>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </>
      )}

      {activeTab === 'reviews' && (
        <Card>
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-mono text-[12px] uppercase tracking-[0.14em] text-[#737373]">교육 후기 관리</h3>
            <Badge variant="neutral" className="text-xs">
              총 {reviews.length}개
            </Badge>
          </div>

          {reviewsLoading ? (
            <div className="flex h-32 items-center justify-center"><div className="h-6 w-6 animate-spin rounded-full border border-[#d1d5db] border-t-white" /></div>
          ) : reviews.length === 0 ? (
            <p className="py-8 text-center text-[12px] text-[#888888]">등록된 후기가 없습니다.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[12px]">
                <thead>
                  <tr className="border-b border-[#e2e8f0] font-mono text-[12px] uppercase tracking-[0.14em] text-[#7d7d7d]">
                    <th className="px-2 py-2.5 font-normal">작성자</th>
                    <th className="px-2 py-2.5 text-center font-normal">평점</th>
                    <th className="px-2 py-2.5 font-normal">내용</th>
                    <th className="px-2 py-2.5 font-normal">작성일</th>
                    <th className="px-2 py-2.5 text-center font-normal">관리</th>
                  </tr>
                </thead>
                <tbody>
                  {reviews.map((review) => (
                    <tr key={review.id} className="border-b border-[#e2e8f0] transition-colors hover:bg-[#fafafa]">
                      <td className="px-2 py-2 font-medium text-[#1a1a1a]">{review.authorName}</td>
                      <td className="px-2 py-2 text-center">
                        <span className={`inline-flex items-center gap-1 border px-2 py-0.5 font-mono text-[12px] ${
                          review.rating >= 4 ? 'border-amber-500/40 bg-amber-500/10 text-amber-600' :
                          review.rating >= 3 ? 'border-yellow-500/30 bg-yellow-500/[0.07] text-yellow-700' :
                          'border-[#d9dde3] bg-[#f7f7f7] text-[#737373]'
                        }`}>
                          <Star className="h-3 w-3" />
                          {review.rating}
                        </span>
                      </td>
                      <td className="max-w-md truncate px-2 py-2 text-[#666666]">{review.content}</td>
                      <td className="whitespace-nowrap px-2 py-2 text-[#888888]">
                        {new Date(review.createdAt).toLocaleDateString('ko-KR')}
                      </td>
                      <td className="px-2 py-2 text-center">
                        <button
                          onClick={() => deleteReview(review.id)}
                          className="inline-flex items-center gap-1 border border-[#dc2626]/30 bg-[#dc2626]/10 px-2 py-1 font-mono text-[12px] uppercase tracking-[0.08em] text-[#dc2626] transition-colors hover:border-[#dc2626] hover:bg-[#dc2626]/20"
                        >
                          <Trash2 className="h-3 w-3" />
                          삭제
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
