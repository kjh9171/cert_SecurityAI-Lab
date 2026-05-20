import React, { useState, useEffect } from 'react';
import { inquiries, admin } from '../services/api';
import { User } from '../App';

interface Props { user: User; }

export default function CustomerCenterPage({ user }: Props) {
  const [tab, setTab] = useState('notices');
  const [noticeList, setNoticeList] = useState<any[]>([]);
  const [inquiryList, setInquiryList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNew, setShowNew] = useState(false);
  const [inquiryForm, setInquiryForm] = useState({ title: '', content: '', category: 'general' });

  const isAdmin = user.role === 'admin';

  const fetchData = async () => {
    setLoading(true);
    try {
      const notices = await admin.notices();
      setNoticeList(notices);
      const inqs = await inquiries.list();
      setInquiryList(inqs);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, []);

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

  if (loading) return <div className="animate-pulse space-y-4">{Array(3).fill(0).map((_, i) => <div key={i} className="h-16 bg-gray-200 rounded-xl" />)}</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">고객센터</h1>
          <p className="text-sm text-gray-500">공지사항 및 문의사항 관리</p>
        </div>
      </div>

      <div className="flex bg-slate-200/80 p-1 rounded-xl self-start">
        <button onClick={() => setTab('notices')} className={`px-4 py-2 rounded-lg text-xs font-bold transition ${tab === 'notices' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}>공지사항</button>
        <button onClick={() => setTab('inquiries')} className={`px-4 py-2 rounded-lg text-xs font-bold transition ${tab === 'inquiries' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}>
          문의사항 {inquiryList.filter(i => i.status === 'pending').length > 0 && <span className="ml-1 text-[10px] bg-red-500 text-white px-1.5 py-0.5 rounded-full">{inquiryList.filter(i => i.status === 'pending').length}</span>}
        </button>
      </div>

      {tab === 'notices' && (
        <div className="space-y-3">
          {isAdmin && <AdminNoticeForm onCreated={fetchData} />}
          {noticeList.length === 0 ? (
            <div className="bg-white border border-gray-200 rounded-xl p-12 text-center shadow-sm">
              <p className="text-gray-400 font-medium">등록된 공지사항이 없습니다.</p>
            </div>
          ) : (
            noticeList.map((n) => (
              <div key={n.id} className={`bg-white border rounded-xl p-5 shadow-sm ${n.is_pinned ? 'border-blue-200 bg-blue-50/30' : 'border-gray-200'}`}>
                <div className="flex items-center gap-2 mb-1">
                  {n.is_pinned && <span className="text-[10px] bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-bold">공지</span>}
                  <span className="text-[10px] bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">{n.category === 'general' ? '일반' : n.category === 'system' ? '시스템' : n.category === 'security' ? '보안' : '업데이트'}</span>
                  <span className="text-[10px] text-gray-400 ml-auto">{new Date(n.created_at).toLocaleDateString('ko-KR')}</span>
                </div>
                <h3 className="text-sm font-bold text-gray-900">{n.title}</h3>
                <p className="text-xs text-gray-600 mt-1 whitespace-pre-wrap">{n.content}</p>
                {isAdmin && <button onClick={() => admin.deleteNotice(n.id).then(fetchData)} className="mt-2 text-[10px] text-red-500 hover:text-red-600">삭제</button>}
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'inquiries' && (
        <div className="space-y-3">
          {!isAdmin && (
            <button onClick={() => setShowNew(true)} className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 12h14"/><path d="M12 5v14"/></svg>
              문의하기
            </button>
          )}

          {inquiryList.length === 0 ? (
            <div className="bg-white border border-gray-200 rounded-xl p-12 text-center shadow-sm">
              <p className="text-gray-400 font-medium">문의 내역이 없습니다.</p>
            </div>
          ) : (
            inquiryList.map((inq) => (
              <div key={inq.id} className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm">
                <div className="flex items-center gap-2 mb-1">
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${inq.status === 'pending' ? 'bg-amber-100 text-amber-700' : inq.status === 'answered' ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-100 text-gray-600'}`}>
                    {inq.status === 'pending' ? '대기' : inq.status === 'answered' ? '답변완료' : '처리중'}
                  </span>
                  <span className="text-[10px] text-gray-400">{inq.user_name || user.name}</span>
                  <span className="text-[10px] text-gray-400 ml-auto">{new Date(inq.created_at).toLocaleDateString('ko-KR')}</span>
                </div>
                <h3 className="text-sm font-bold text-gray-900">{inq.title}</h3>
                <p className="text-xs text-gray-600 mt-1 whitespace-pre-wrap">{inq.content}</p>
                {inq.answer && (
                  <div className="mt-3 p-3 bg-blue-50 border border-blue-100 rounded-lg">
                    <p className="text-[10px] text-blue-500 font-bold mb-1">답변</p>
                    <p className="text-xs text-blue-900">{inq.answer}</p>
                  </div>
                )}
                {isAdmin && inq.status !== 'answered' && (
                  <AdminAnswerForm inquiryId={inq.id} onAnswered={handleAnswer} />
                )}
              </div>
            ))
          )}

          {showNew && (
            <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
              <div className="bg-white rounded-xl shadow-2xl border border-gray-200 max-w-md w-full p-6 space-y-4">
                <h3 className="text-base font-bold text-gray-900">새 문의</h3>
                <div className="space-y-3 text-xs">
                  <div>
                    <label className="block text-gray-500 font-semibold mb-1">분류</label>
                    <select value={inquiryForm.category} onChange={e => setInquiryForm(f => ({ ...f, category: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white outline-none focus:border-blue-500">
                      <option value="general">일반 문의</option>
                      <option value="technical">기술 문의</option>
                      <option value="billing">결제 문의</option>
                      <option value="account">계정 문의</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-gray-500 font-semibold mb-1">제목</label>
                    <input type="text" value={inquiryForm.title} onChange={e => setInquiryForm(f => ({ ...f, title: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none focus:border-blue-500" />
                  </div>
                  <div>
                    <label className="block text-gray-500 font-semibold mb-1">내용</label>
                    <textarea rows={4} value={inquiryForm.content} onChange={e => setInquiryForm(f => ({ ...f, content: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none focus:border-blue-500" />
                  </div>
                </div>
                <div className="flex gap-2 text-xs pt-2">
                  <button onClick={() => setShowNew(false)} className="flex-1 py-2.5 border border-gray-300 text-gray-600 font-bold rounded-lg hover:bg-gray-50 transition">취소</button>
                  <button onClick={handleNewInquiry} className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg transition">등록</button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function AdminNoticeForm({ onCreated }: { onCreated: () => void }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ title: '', content: '', category: 'general', is_pinned: false });

  const handleCreate = async () => {
    if (!form.title || !form.content) return;
    await admin.createNotice(form);
    setOpen(false);
    setForm({ title: '', content: '', category: 'general', is_pinned: false });
    onCreated();
  };

  if (!open) return <button onClick={() => setOpen(true)} className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition">
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 12h14"/><path d="M12 5v14"/></svg>
    새 공지사항
  </button>;

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm space-y-3">
      <h3 className="text-sm font-bold text-gray-900">새 공지사항 작성</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
        <div>
          <label className="block text-gray-500 font-semibold mb-1">제목</label>
          <input type="text" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none focus:border-blue-500" />
        </div>
        <div>
          <label className="block text-gray-500 font-semibold mb-1">분류</label>
          <select value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white outline-none focus:border-blue-500">
            <option value="general">일반</option><option value="system">시스템</option><option value="security">보안</option><option value="update">업데이트</option>
          </select>
        </div>
      </div>
      <div className="text-xs">
        <label className="block text-gray-500 font-semibold mb-1">내용</label>
        <textarea rows={4} value={form.content} onChange={e => setForm(f => ({ ...f, content: e.target.value }))}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none focus:border-blue-500" />
      </div>
      <label className="flex items-center gap-2 text-xs text-gray-600">
        <input type="checkbox" checked={form.is_pinned} onChange={e => setForm(f => ({ ...f, is_pinned: e.target.checked }))} className="rounded" />
        상단 고정
      </label>
      <div className="flex gap-2 text-xs">
        <button onClick={() => setOpen(false)} className="px-4 py-2 border border-gray-300 text-gray-600 font-bold rounded-lg hover:bg-gray-50 transition">취소</button>
        <button onClick={handleCreate} className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg transition">등록</button>
      </div>
    </div>
  );
}

function AdminAnswerForm({ inquiryId, onAnswered }: { inquiryId: string; onAnswered: (id: string, answer: string) => void }) {
  const [answer, setAnswer] = useState('');
  return (
    <div className="mt-3 flex gap-2">
      <input type="text" value={answer} onChange={e => setAnswer(e.target.value)} placeholder="답변 입력..."
        className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-xs outline-none focus:border-blue-500" />
      <button onClick={() => onAnswered(inquiryId, answer)} disabled={!answer}
        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition disabled:opacity-50">답변 등록</button>
    </div>
  );
}
