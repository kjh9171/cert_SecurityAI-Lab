import React, { useState, useEffect } from 'react';
import { inquiries, admin } from '../services/api';
import { User } from '../App';

interface Props { user: User | null; }

export default function CustomerCenterPage({ user }: Props) {
  const [tab, setTab] = useState<'notices' | 'inquiries'>('notices');
  const [noticeList, setNoticeList] = useState<any[]>([]);
  const [inquiryList, setInquiryList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNew, setShowNew] = useState(false);
  const [inquiryForm, setInquiryForm] = useState({ title: '', content: '', category: 'general' });
  const [selectedNotice, setSelectedNotice] = useState<any>(null);

  const isLoggedIn = !!user;
  const isAdmin = user?.role === 'admin';

  const fetchData = async () => {
    setLoading(true);
    try {
      // Notices are now public - no auth required
      const notices = await fetch('/api/notices').then(r => r.json()).catch(() => []);
      setNoticeList(Array.isArray(notices) ? notices : []);
      
      // Inquiries - only if logged in
      if (isLoggedIn) {
        const inqs = await inquiries.list();
        setInquiryList(Array.isArray(inqs) ? inqs : []);
      }
    } catch (e) { 
      console.error(e); 
    }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, [isLoggedIn]);

  const handleNewInquiry = async () => {
    if (!inquiryForm.title || !inquiryForm.content) return;
    await inquiries.create(inquiryForm);
    setShowNew(false);
    setInquiryForm({ title: '', content: '', category: 'general' });
    fetchData();
  };

  const handleAnswer = async (id: string, answer: string) => {
    await inquiries.answer(id, answer, 'answered');
    fetchData();
  };

  const categoryLabels: Record<string, string> = {
    general: '일반',
    technical: '기술',
    billing: '결제',
    account: '계정',
  };

  const statusConfig: Record<string, { bg: string; text: string; label: string }> = {
    pending: { bg: 'bg-amber-100', text: 'text-amber-700', label: '대기중' },
    answered: { bg: 'bg-emerald-100', text: 'text-emerald-700', label: '답변완료' },
    in_progress: { bg: 'bg-blue-100', text: 'text-blue-700', label: '진행중' },
  };

  if (loading) return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4">{Array(2).fill(0).map((_, i) => <div key={i} className="h-10 bg-gray-200 rounded-xl animate-pulse" />)}</div>
      {Array(3).fill(0).map((_, i) => <div key={i} className="h-32 bg-gray-200 rounded-xl animate-pulse" />)}
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">고객센터</h1>
          {!isLoggedIn && (
            <p className="text-sm text-amber-600">로그인 후 문의를 작성할 수 있습니다</p>
          )}
        </div>
      </div>

      {/* 탭 */}
      <div className="flex gap-2">
        <button onClick={() => { setTab('notices'); setSelectedNotice(null); }} 
          className={`px-5 py-2.5 rounded-xl text-sm font-medium transition ${tab === 'notices' ? 'bg-slate-800 text-white' : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'}`}>
          📢 공지사항
        </button>
        <button onClick={() => setTab('inquiries')} 
          className={`px-5 py-2.5 rounded-xl text-sm font-medium transition ${tab === 'inquiries' ? 'bg-slate-800 text-white' : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'}`}>
          💬 1:1 문의
          {isLoggedIn && inquiryList.filter(i => i.status === 'pending').length > 0 && (
            <span className="ml-2 text-xs bg-red-500 text-white px-2 py-0.5 rounded-full">{inquiryList.filter(i => i.status === 'pending').length}</span>
          )}
        </button>
      </div>

      {/* 공지사항 탭 - PUBLIC (로그인 없이도 접근 가능) */}
      {tab === 'notices' && !selectedNotice && (
        <div className="space-y-4">
          {isAdmin && (
            <button onClick={() => setShowNew(true)} className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 5v14M5 12h14"/></svg>
              새 공지사항
            </button>
          )}

          {noticeList.length === 0 ? (
            <div className="bg-white border border-gray-200 rounded-xl p-12 text-center shadow-sm">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth="2">
                  <path d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"/>
                </svg>
              </div>
              <p className="text-gray-500 font-medium">등록된 공지사항이 없습니다</p>
            </div>
          ) : (
            noticeList.map((n) => (
              <div key={n.id} 
                onClick={() => setSelectedNotice(n)}
                className={`bg-white border rounded-xl p-5 shadow-sm cursor-pointer hover:shadow-md transition ${n.is_pinned ? 'border-blue-300 bg-blue-50/30' : 'border-gray-200'}`}>
                <div className="flex items-center gap-2 mb-2">
                  {n.is_pinned && <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-full font-medium">📌 공지</span>}
                  <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded-full">{n.category === 'general' ? '일반' : n.category === 'system' ? '시스템' : n.category === 'security' ? '보안' : '업데이트'}</span>
                  <span className="text-xs text-gray-400 ml-auto">{new Date(n.created_at).toLocaleDateString('ko-KR')}</span>
                </div>
                <h3 className="font-bold text-gray-900 text-base mb-2">{n.title}</h3>
                <p className="text-sm text-gray-600 line-clamp-2">{n.content}</p>
                {isAdmin && (
                  <button onClick={(e) => { e.stopPropagation(); admin.deleteNotice(n.id).then(fetchData); }} className="mt-3 text-xs text-red-500 hover:text-red-600">
                    삭제
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* 공지사항 상세 */}
      {tab === 'notices' && selectedNotice && (
        <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
          <button onClick={() => setSelectedNotice(null)} className="text-sm text-blue-600 hover:text-blue-700 mb-4 flex items-center gap-1">
            ← 목록으로
          </button>
          <div className="flex items-center gap-2 mb-4">
            {selectedNotice.is_pinned && <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-full font-medium">📌 공지</span>}
            <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded-full">{selectedNotice.category === 'general' ? '일반' : selectedNotice.category === 'system' ? '시스템' : selectedNotice.category === 'security' ? '보안' : '업데이트'}</span>
            <span className="text-xs text-gray-400 ml-auto">{new Date(selectedNotice.created_at).toLocaleDateString('ko-KR')}</span>
          </div>
          <h2 className="text-xl font-bold text-gray-900 mb-4">{selectedNotice.title}</h2>
          <div className="prose max-w-none text-gray-700 whitespace-pre-wrap">{selectedNotice.content}</div>
        </div>
      )}

      {/* 문의하기 탭 - PRIVATE (로그인 필요, 자신의 문의만 표시) */}
      {tab === 'inquiries' && (
        <div className="space-y-4">
          {!isLoggedIn ? (
            <div className="bg-white border border-gray-200 rounded-xl p-8 shadow-sm text-center">
              <div className="w-16 h-16 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#D97706" strokeWidth="2">
                  <path d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/>
                </svg>
              </div>
              <h3 className="text-lg font-bold text-gray-900 mb-2">로그인이 필요합니다</h3>
              <p className="text-gray-500 mb-4">1:1 문의를 작성하려면 로그인해 주세요.</p>
              <p className="text-sm text-gray-400">로그인 후“我的 문의”에서 작성한 문의를 확인할 수 있습니다.</p>
            </div>
          ) : (
            <>
              <button onClick={() => setShowNew(true)} className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 5v14M5 12h14"/></svg>
                새 문의하기
              </button>

              {inquiryList.length === 0 ? (
                <div className="bg-white border border-gray-200 rounded-xl p-12 text-center shadow-sm">
                  <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth="2">
                      <path d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"/>
                    </svg>
                  </div>
                  <p className="text-gray-500 font-medium">문의 내역이 없습니다</p>
                  <p className="text-sm text-gray-400 mt-1">새 문의를 작성해 보세요.</p>
                </div>
              ) : (
                inquiryList.map((inq) => {
                  const status = statusConfig[inq.status] || statusConfig.pending;
                  return (
                    <div key={inq.id} className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm">
                      <div className="flex items-center gap-2 mb-2">
                        <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${status.bg} ${status.text}`}>{status.label}</span>
                        <span className="text-xs text-gray-400">{categoryLabels[inq.category] || inq.category}</span>
                        <span className="text-xs text-gray-400 ml-auto">{new Date(inq.created_at).toLocaleDateString('ko-KR')}</span>
                      </div>
                      <h3 className="font-bold text-gray-900 mb-1">{inq.title}</h3>
                      <p className="text-sm text-gray-600 mb-3">{inq.content}</p>
                      {inq.answer && (
                        <div className="mt-3 p-4 bg-blue-50 border border-blue-100 rounded-lg">
                          <p className="text-xs font-semibold text-blue-600 mb-1">📝 답변</p>
                          <p className="text-sm text-blue-900">{inq.answer}</p>
                        </div>
                      )}
                      {isAdmin && inq.status !== 'answered' && (
                        <AdminAnswerForm inquiryId={inq.id} onAnswered={handleAnswer} />
                      )}
                    </div>
                  );
                })
              )}
            </>
          )}
        </div>
      )}

      {/* 새 문의/공지 모달 */}
      {showNew && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full">
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
              <h3 className="text-lg font-bold text-gray-900">
                {tab === 'notices' && isAdmin ? '새 공지사항' : '새 문의'}
              </h3>
              <button onClick={() => setShowNew(false)} className="text-gray-400 hover:text-gray-600">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12"/></svg>
              </button>
            </div>
            <div className="p-6 space-y-4">
              {tab === 'notices' && isAdmin ? (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">분류</label>
                    <select value={inquiryForm.category} onChange={e => setInquiryForm(f => ({ ...f, category: e.target.value }))}
                      className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none bg-white">
                      <option value="general">일반</option>
                      <option value="system">시스템</option>
                      <option value="security">보안</option>
                      <option value="update">업데이트</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">제목</label>
                    <input type="text" value={inquiryForm.title} onChange={e => setInquiryForm(f => ({ ...f, title: e.target.value }))}
                      className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">내용</label>
                    <textarea value={inquiryForm.content} onChange={e => setInquiryForm(f => ({ ...f, content: e.target.value }))} rows={8}
                      className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none resize-none" />
                  </div>
                  <div className="flex items-center gap-2">
                    <input type="checkbox" id="is_pinned" className="rounded border-gray-300" />
                    <label htmlFor="is_pinned" className="text-sm text-gray-600">상단 고정</label>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">분류</label>
                    <select value={inquiryForm.category} onChange={e => setInquiryForm(f => ({ ...f, category: e.target.value }))}
                      className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none bg-white">
                      <option value="general">일반 문의</option>
                      <option value="technical">기술 문의</option>
                      <option value="billing">결제 문의</option>
                      <option value="account">계정 문의</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">제목</label>
                    <input type="text" value={inquiryForm.title} onChange={e => setInquiryForm(f => ({ ...f, title: e.target.value }))}
                      className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">내용</label>
                    <textarea value={inquiryForm.content} onChange={e => setInquiryForm(f => ({ ...f, content: e.target.value }))} rows={5}
                      className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none resize-none" />
                  </div>
                </>
              )}
            </div>
            <div className="px-6 py-4 bg-gray-50 flex gap-3 rounded-b-2xl">
              <button onClick={() => setShowNew(false)} className="flex-1 py-2.5 border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-100 transition">
                취소
              </button>
              <button onClick={async () => {
                if (tab === 'notices' && isAdmin) {
                  await admin.createNotice({ 
                    title: inquiryForm.title, 
                    content: inquiryForm.content, 
                    category: inquiryForm.category,
                    is_pinned: (document.getElementById('is_pinned') as HTMLInputElement)?.checked 
                  });
                } else {
                  await inquiries.create(inquiryForm);
                }
                setShowNew(false);
                setInquiryForm({ title: '', content: '', category: 'general' });
                fetchData();
              }} className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition">
                {tab === 'notices' && isAdmin ? '등록' : '문의하기'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function AdminAnswerForm({ inquiryId, onAnswered }: { inquiryId: string; onAnswered: (id: string, answer: string) => void }) {
  const [answer, setAnswer] = useState('');
  return (
    <div className="mt-3 flex gap-2">
      <input type="text" value={answer} onChange={e => setAnswer(e.target.value)} placeholder="답변 입력..."
        className="flex-1 px-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
      <button onClick={() => onAnswered(inquiryId, answer)} disabled={!answer}
        className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition disabled:opacity-50">
        답변
      </button>
    </div>
  );
}