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

export default function TrainingVideosAdminPage() {
  const [activeTab, setActiveTab] = useState<'videos' | 'reviews'>('videos');
  const [videos, setVideos] = useState<TrainingVideo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingVideo, setEditingVideo] = useState<TrainingVideo | null>(null);

  const [reviews, setReviews] = useState<any[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [reviewsPagination, setReviewsPagination] = useState<any>(null);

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
      <div className="flex items-center justify-center h-64">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-slate-400 text-sm">로딩 중...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-900/20 border border-red-700/30 rounded-xl p-8 text-center">
        <p className="text-red-400 font-semibold mb-2">데이터 로딩 실패</p>
        <p className="text-sm text-slate-400 mb-4">{error}</p>
        <button
          onClick={fetchVideos}
          className="px-4 py-2 bg-cyan-500 text-white rounded-lg text-sm font-bold hover:bg-cyan-600 transition"
        >
          다시 시도
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-cyan-400">교육 콘텐츠 관리</h1>
      </div>

      <div className="flex gap-2 border-b border-slate-700 pb-2">
        <button
          onClick={() => { setActiveTab('videos'); setError(null); }}
          className={`px-4 py-2 rounded-lg text-sm font-bold transition ${
            activeTab === 'videos'
              ? 'bg-cyan-500 text-white'
              : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
          }`}
        >
          교육 영상
        </button>
        <button
          onClick={() => { setActiveTab('reviews'); setError(null); }}
          className={`px-4 py-2 rounded-lg text-sm font-bold transition ${
            activeTab === 'reviews'
              ? 'bg-cyan-500 text-white'
              : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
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
              className="bg-cyan-500 hover:bg-cyan-600 text-white"
            >
              {showAddForm ? '취소' : '+ 직접 추가'}
            </Button>
          </div>

          {/* Add Form */}
          {showAddForm && (
            <Card className="p-6">
              <h3 className="text-lg font-bold text-cyan-400 mb-4">새 비디오 추가</h3>
              <div className="space-y-4">
                <div>
                  <label htmlFor="newTitle" className="text-slate-300 text-sm">제목</label>
                  <input
                    id="newTitle"
                    type="text"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="비디오 제목"
                    className="w-full bg-slate-900 border border-slate-700 rounded px-3 py-2 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label htmlFor="newYoutubeUrl" className="text-slate-300 text-sm">YouTube URL</label>
                  <input
                    id="newYoutubeUrl"
                    type="text"
                    value={newYoutubeUrl}
                    onChange={(e) => setNewYoutubeUrl(e.target.value)}
                    placeholder="https://youtube.com/watch?v=..."
                    className="w-full bg-slate-900 border border-slate-700 rounded px-3 py-2 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label htmlFor="newDescription" className="text-slate-300 text-sm">설명</label>
                  <textarea
                    id="newDescription"
                    value={newDescription}
                    onChange={(e) => setNewDescription(e.target.value)}
                    placeholder="비디오 설명"
                    rows={4}
                    className="w-full bg-slate-900 border border-slate-700 rounded px-3 py-2 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div className="flex items-center space-x-2">
                  <input
                    id="newIsFeatured"
                    type="checkbox"
                    checked={newIsFeatured}
                    onChange={(e) => setNewIsFeatured(e.target.checked)}
                    className="w-4 h-4 bg-slate-900 border-slate-700 rounded focus:ring-cyan-500 focus:ring-2"
                  />
                  <label htmlFor="newIsFeatured" className="text-slate-300 text-sm">피드 강조</label>
                </div>
                <div className="flex items-center space-x-2">
                  <input
                    id="newIsPublished"
                    type="checkbox"
                    checked={newIsPublished}
                    onChange={(e) => setNewIsPublished(e.target.checked)}
                    className="w-4 h-4 bg-slate-900 border-slate-700 rounded focus:ring-cyan-500 focus:ring-2"
                  />
                  <label htmlFor="newIsPublished" className="text-slate-300 text-sm">공개</label>
                </div>
                <div>
                  <label htmlFor="newOrder" className="text-slate-300 text-sm">순서</label>
                  <input
                    id="newOrder"
                    type="number"
                    value={newOrder}
                    onChange={(e) => setNewOrder(parseInt(e.target.value) || 0)}
                    className="w-full bg-slate-900 border border-slate-700 rounded px-3 py-2 text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={createVideo}
                    className="px-4 py-2 bg-cyan-500 text-white text-sm font-bold rounded hover:bg-cyan-600 transition disabled:opacity-50"
                    disabled={!newTitle || !newYoutubeUrl}
                  >
                    추가
                  </button>
                  <button
                    onClick={() => setShowAddForm(false)}
                    className="px-4 py-2 bg-slate-700 text-slate-300 text-sm font-bold rounded hover:bg-slate-600 transition"
                  >
                    취소
                  </button>
                </div>
              </div>
            </Card>
          )}

          {/* Videos List */}
          <Card>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-cyan-400">교육 비디오 목록</h3>
              <Badge variant="neutral" className="text-xs">
                총 {filteredVideos.length}개
              </Badge>
            </div>

            {loading ? (
              <div className="flex items-center justify-center h-32"><div className="w-8 h-8 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin" /></div>
            ) : filteredVideos.length === 0 ? (
              <p className="text-slate-500 text-center py-8">
                {searchTerm ? '검색 결과가 없습니다.' : '등록된 교육 비디오가 없습니다.'}
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="text-slate-400 border-b border-slate-700">
                      <th className="text-left py-2 px-2">제목</th>
                      <th className="text-left py-2 px-2">YouTube URL</th>
                      <th className="text-left py-2 px-2">설명</th>
                      <th className="text-center py-2 px-2">피드 강조</th>
                      <th className="text-center py-2 px-2">순서</th>
                      <th className="text-center py-2 px-2">상태</th>
                      <th className="text-left py-2 px-2">생성일</th>
                      <th className="text-center py-2 px-2">관리</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredVideos.map((video) => (
                      <tr key={video.id} className="border-b border-slate-800 hover:bg-slate-800/50">
                        {editingVideo?.id === video.id ? (
                          <>
                            <td className="py-2 px-2">
                              <input type="text" value={editingVideo.title} onChange={(e) => setEditingVideo({ ...editingVideo, title: e.target.value })}
                                className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white text-sm focus:outline-none focus:border-cyan-500" />
                            </td>
                            <td className="py-2 px-2">
                              <input type="text" value={editingVideo.youtubeUrl} onChange={(e) => setEditingVideo({ ...editingVideo, youtubeUrl: e.target.value })}
                                className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white text-sm focus:outline-none focus:border-cyan-500" />
                            </td>
                            <td className="py-2 px-2">
                              <textarea value={editingVideo.description} onChange={(e) => setEditingVideo({ ...editingVideo, description: e.target.value })}
                                rows={2} className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white text-sm focus:outline-none focus:border-cyan-500" />
                            </td>
                            <td className="py-2 px-2 text-center">
                              <input type="checkbox" checked={editingVideo.isFeatured} onChange={(e) => setEditingVideo({ ...editingVideo, isFeatured: e.target.checked })}
                                className="w-4 h-4 bg-slate-900 border-slate-700 rounded focus:ring-cyan-500" />
                            </td>
                            <td className="py-2 px-2">
                              <input type="number" value={editingVideo.order} onChange={(e) => setEditingVideo({ ...editingVideo, order: parseInt(e.target.value) || 0 })}
                                className="w-16 bg-slate-900 border border-slate-700 rounded px-2 py-1 text-white text-sm focus:outline-none focus:border-cyan-500" />
                            </td>
                            <td className="py-2 px-2 text-center">
                              <input type="checkbox" checked={editingVideo.isPublished} onChange={(e) => setEditingVideo({ ...editingVideo, isPublished: e.target.checked })}
                                className="w-4 h-4 bg-slate-900 border-slate-700 rounded focus:ring-cyan-500" />
                            </td>
                            <td className="py-2 px-2 text-slate-400">{new Date(video.createdAt).toLocaleDateString('ko-KR')}</td>
                            <td className="py-2 px-2 text-center">
                              <div className="flex items-center justify-center gap-1">
                                <button onClick={() => updateVideo(editingVideo)} className="px-2 py-1 bg-green-500 text-white text-xs font-bold rounded hover:bg-green-600 transition">저장</button>
                                <button onClick={cancelEditing} className="px-2 py-1 bg-slate-600 text-slate-300 text-xs font-bold rounded hover:bg-slate-500 transition">취소</button>
                              </div>
                            </td>
                          </>
                        ) : (
                          <>
                            <td className="py-2 px-2 text-white font-medium">{video.title}</td>
                            <td className="py-2 px-2 text-slate-300 max-w-xs truncate">
                              <a href={video.youtubeUrl} target="_blank" rel="noopener noreferrer" className="text-cyan-400 hover:underline">{video.youtubeUrl}</a>
                            </td>
                            <td className="py-2 px-2 text-slate-400 max-w-xs truncate">{video.description}</td>
                            <td className="py-2 px-2 text-center">
                              {video.isFeatured ? <Badge variant="high" className="text-[10px]">피드 강조</Badge> : <span className="text-slate-500 text-xs">-</span>}
                            </td>
                            <td className="py-2 px-2 text-center text-slate-400">{video.order}</td>
                            <td className="py-2 px-2 text-center">
                              {video.isPublished ? <Badge variant="low" className="text-[10px]">공개</Badge> : <Badge variant="neutral" className="text-[10px]">비공개</Badge>}
                            </td>
                            <td className="py-2 px-2 text-slate-400 whitespace-nowrap">{new Date(video.createdAt).toLocaleDateString('ko-KR')}</td>
                            <td className="py-2 px-2 text-center">
                              <div className="flex items-center justify-center gap-1">
                                <button onClick={() => startEditing(video)} className="px-2 py-1 bg-cyan-500 text-white text-xs font-bold rounded hover:bg-cyan-600 transition">수정</button>
                                <button onClick={() => deleteVideo(video.id)} className="px-2 py-1 bg-red-500 text-white text-xs font-bold rounded hover:bg-red-600 transition">삭제</button>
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
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-cyan-400">교육 후기 관리</h3>
            <Badge variant="neutral" className="text-xs">
              총 {reviews.length}개
            </Badge>
          </div>

          {reviewsLoading ? (
            <div className="flex items-center justify-center h-32"><div className="w-8 h-8 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin" /></div>
          ) : reviews.length === 0 ? (
            <p className="text-slate-500 text-center py-8">등록된 후기가 없습니다.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-slate-400 border-b border-slate-700">
                    <th className="text-left py-2 px-2">작성자</th>
                    <th className="text-center py-2 px-2">평점</th>
                    <th className="text-left py-2 px-2">내용</th>
                    <th className="text-left py-2 px-2">작성일</th>
                    <th className="text-center py-2 px-2">관리</th>
                  </tr>
                </thead>
                <tbody>
                  {reviews.map((review) => (
                    <tr key={review.id} className="border-b border-slate-800 hover:bg-slate-800/50">
                      <td className="py-2 px-2 text-white font-medium">{review.authorName}</td>
                      <td className="py-2 px-2 text-center">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          review.rating >= 4 ? 'bg-yellow-500/10 text-yellow-400' :
                          review.rating >= 3 ? 'bg-amber-500/10 text-amber-400' :
                          'bg-slate-500/10 text-slate-400'
                        }`}>
                          <Star className="w-3 h-3" />
                          {review.rating}
                        </span>
                      </td>
                      <td className="py-2 px-2 text-slate-300 max-w-md truncate">{review.content}</td>
                      <td className="py-2 px-2 text-slate-400 whitespace-nowrap">
                        {new Date(review.createdAt).toLocaleDateString('ko-KR')}
                      </td>
                      <td className="py-2 px-2 text-center">
                        <button
                          onClick={() => deleteReview(review.id)}
                          className="inline-flex items-center gap-1 px-2 py-1 bg-red-500/10 text-red-400 text-xs font-bold rounded hover:bg-red-500/20 transition"
                        >
                          <Trash2 className="w-3 h-3" />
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
