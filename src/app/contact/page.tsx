'use client';
import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/Button';
import { Navbar } from '@/components/layout/Navbar';
import Link from 'next/link';

export default function ContactPage() {
  useEffect(() => {
    document.title = '문의하기 | CERT SecurityAI Lab';
  }, []);

  const [showForm, setShowForm] = useState(false);
  const [companySize, setCompanySize] = useState('');
  const [interestedPlan, setInterestedPlan] = useState('ENTERPRISE');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [category, setCategory] = useState('');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [saving, setSaving] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  const handleSubmit = async () => {
    if (!name.trim() || !email.trim() || !title.trim() || !content.trim()) return;
    setSaving(true);
    try {
      const res = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, category, title, content, companySize, interestedPlan }),
      });
      if (res.ok) {
        setName('');
        setEmail('');
        setTitle('');
        setContent('');
        setShowForm(false);
        setSuccessMessage('✅ 문의가 정상적으로 접수되었습니다. 빠른 시일 내에 답변드리겠습니다.');
      } else {
        const data = await res.json();
        alert(data.message || '문의 제출에 실패했습니다.');
      }
    } catch {
      alert('서버 오류가 발생했습니다.');
    }
    setSaving(false);
  };

  return (
    <div className="min-h-screen bg-[#0A0E1A]">
      <Navbar />
      <main className="max-w-lg mx-auto px-4 sm:px-6 py-16 text-center">
        <div className="mb-8">
          <div className="w-16 h-16 rounded-full bg-cyan-500/10 border border-cyan-500/20 mx-auto flex items-center justify-center mb-4">
            <svg className="w-8 h-8 text-cyan-400" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M8.625 9.75a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375m-13.5 3.01c0 1.6 1.123 2.994 2.707 3.227 1.087.16 2.185.283 3.293.369V21l4.184-4.183a1.14 1.14 0 01.778-.332 48.294 48.294 0 005.83-.498c1.585-.233 2.708-1.626 2.708-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-white">문의하기</h1>
          <p className="text-slate-400 text-sm mt-2">
            궁금한 점이나 문의사항이 있으시면 편하게 남겨주세요.
          </p>
        </div>

        {/* Contact Info Strip */}
        <div className="bg-[#0F1629]/60 border border-[rgba(0,212,255,0.08)] rounded-xl p-4 mb-6 text-left">
          <p className="text-xs font-semibold text-slate-400 mb-2">📧 대표 이메일</p>
          <a href="mailto:gimjonghwan319@gmail.com" className="text-sm text-cyan-400 hover:text-cyan-300 transition-colors font-medium">
            gimjonghwan319@gmail.com
          </a>
          <p className="text-xs text-slate-500 mt-1.5">🕐 평일 09:00–18:00 (KST)</p>
          <p className="text-xs text-slate-500 mt-2">📬 예상 응답 시간: 영업일 기준 24시간 이내</p>
        </div>

        {successMessage ? (
          <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-8 text-center">
            <div className="w-14 h-14 rounded-full bg-emerald-500/10 border border-emerald-500/20 mx-auto flex items-center justify-center mb-4">
              <svg className="w-7 h-7 text-emerald-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
              </svg>
            </div>
            <p className="text-emerald-400 font-semibold mb-2">접수 완료</p>
            <p className="text-sm text-slate-400">{successMessage.replace('✅ ', '')}</p>
            <Button variant="outline" className="mt-6" onClick={() => setSuccessMessage('')}>
              새로운 문의하기
            </Button>
          </div>
        ) : (
          <Button variant="primary" className="w-full h-12 text-base" onClick={() => setShowForm(true)}>
            문의 작성하기
          </Button>
        )}

        {showForm && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-[#0F1629] border border-[rgba(0,212,255,0.12)] rounded-2xl w-[420px] p-6 shadow-2xl">
              <div className="flex items-center justify-between mb-5">
                <h3 className="text-base font-bold text-white">문의 작성</h3>
                <button onClick={() => setShowForm(false)} className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-white/5 text-slate-500 hover:text-slate-300 transition">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <div className="space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5">이름</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full h-12 bg-[#0A0E1A] border border-[rgba(0,212,255,0.15)] rounded-lg px-4 text-sm text-white placeholder:text-slate-600 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 outline-none transition-all"
                    placeholder="홍길동"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5">이메일</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full h-12 bg-[#0A0E1A] border border-[rgba(0,212,255,0.15)] rounded-lg px-4 text-sm text-white placeholder:text-slate-600 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 outline-none transition-all"
                    placeholder="example@company.com"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5">문의 유형</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full h-12 bg-[#0A0E1A] border border-[rgba(0,212,255,0.15)] rounded-lg px-4 text-sm text-white focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 outline-none transition-all appearance-none"
                    required
                  >
                    <option value="" disabled className="text-slate-600">문의 유형을 선택해주세요</option>
                    <option value="요금 문의" className="text-white">요금 문의</option>
                    <option value="기술 지원" className="text-white">기술 지원</option>
                    <option value="기타 문의" className="text-white">기타 문의</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5">기업 규모</label>
                  <select
                    value={companySize}
                    onChange={(e) => setCompanySize(e.target.value)}
                    className="w-full h-12 bg-[#0A0E1A] border border-[rgba(0,212,255,0.15)] rounded-lg px-4 text-sm text-white focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 outline-none transition-all appearance-none"
                  >
                    <option value="">선택 (선택사항)</option>
                    <option value="1-10">1~10명</option>
                    <option value="11-50">11~50명</option>
                    <option value="51-200">51~200명</option>
                    <option value="200+">200명 이상</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5">관심 플랜</label>
                  <select
                    value={interestedPlan}
                    onChange={(e) => setInterestedPlan(e.target.value)}
                    className="w-full h-12 bg-[#0A0E1A] border border-[rgba(0,212,255,0.15)] rounded-lg px-4 text-sm text-white focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 outline-none transition-all appearance-none"
                  >
                    <option value="PRO">Pro (월 구독)</option>
                    <option value="ENTERPRISE">Enterprise (맞춤 견적)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5">제목</label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full h-12 bg-[#0A0E1A] border border-[rgba(0,212,255,0.15)] rounded-lg px-4 text-sm text-white placeholder:text-slate-600 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 outline-none transition-all"
                    placeholder="문의 제목"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5">내용</label>
                  <textarea
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    className="w-full bg-[#0A0E1A] border border-[rgba(0,212,255,0.15)] rounded-lg px-4 py-3 text-sm text-white placeholder:text-slate-600 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 outline-none transition-all resize-none"
                    rows={5}
                    placeholder="문의 내용을 자세히 작성해주세요."
                    required
                  />
                </div>
              </div>
              <div className="flex gap-3 mt-6">
                <Button variant="outline" className="flex-1 h-12" onClick={() => setShowForm(false)}>취소</Button>
                <Button variant="primary" className="flex-1 h-12" isLoading={saving} onClick={handleSubmit}>제출</Button>
              </div>
            </div>
          </div>
        )}

        <div className="mt-12 text-center">
          <p className="text-sm text-slate-500 mb-2">이미 계정이 있으신가요?</p>
          <Link href="/auth/login" className="text-sm text-cyan-400 hover:text-cyan-300 transition-colors font-medium">
            로그인하여 문의 내역 확인하기 →
          </Link>
        </div>
      </main>
    </div>
  );
}
