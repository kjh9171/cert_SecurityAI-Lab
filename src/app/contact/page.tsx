'use client';
import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/Button';
import { Navbar } from '@/components/layout/Navbar';
import Link from '@/lib/router-link';

const fieldClass =
  'w-full border border-white/[0.08] bg-transparent text-sm text-[#ededef] placeholder:text-white/25 transition-colors duration-300 focus:border-white/50 focus:outline-none';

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
    <div className="min-h-screen bg-[#09090B] text-[#ededef]">
      <Navbar />
      <main className="mx-auto w-full max-w-xl px-4 py-16 sm:px-6 break-keep">
        <div className="mb-8 border-b border-white/[0.08] pb-8">
          <svg className="mb-4 h-6 w-6 text-white/30" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M8.625 9.75a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375m-13.5 3.01c0 1.6 1.123 2.994 2.707 3.227 1.087.16 2.185.283 3.293.369V21l4.184-4.183a1.14 1.14 0 01.778-.332 48.294 48.294 0 005.83-.498c1.585-.233 2.708-1.626 2.708-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z" />
          </svg>
          <h1 className="text-2xl font-medium tracking-[-0.03em]">문의하기</h1>
          <p className="mt-2 text-sm leading-relaxed text-white/45">
            궁금한 점이나 문의사항이 있으시면 편하게 남겨주세요.
          </p>
        </div>

        {/* Contact Info Strip */}
        <div className="mb-6 border border-white/[0.08] bg-[#111114] p-5">
          <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.12em] text-white/40">📧 대표 이메일</p>
          <a href="mailto:gimjonghwan319@gmail.com" className="text-sm font-medium text-[#ededef] underline underline-offset-4 transition-colors duration-300 hover:text-white">
            gimjonghwan319@gmail.com
          </a>
          <p className="mt-2 text-xs text-white/35">🕐 평일 09:00–18:00 (KST)</p>
          <p className="mt-2 text-xs text-white/35">📬 예상 응답 시간: 영업일 기준 24시간 이내</p>
        </div>

        {successMessage ? (
          <div className="border border-white/[0.08] bg-[#111114] p-8 text-center">
            <svg className="mx-auto mb-4 h-6 w-6 text-white/40" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
            </svg>
            <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.14em] text-white/40">접수 완료</p>
            <p className="text-sm leading-relaxed text-white/45">{successMessage.replace('✅ ', '')}</p>
            <Button variant="outline" className="mt-6" onClick={() => setSuccessMessage('')}>
              새로운 문의하기
            </Button>
          </div>
        ) : (
          <Button variant="primary" className="h-12 w-full text-base" onClick={() => setShowForm(true)}>
            문의 작성하기
          </Button>
        )}

        {showForm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/70 p-4">
            <div className="my-8 w-full max-w-[420px] border border-white/[0.18] bg-[#111114] p-6">
              <div className="mb-5 flex items-center justify-between border-b border-white/[0.08] pb-4">
                <h3 className="text-base font-medium tracking-[-0.02em]">문의 작성</h3>
                <button onClick={() => setShowForm(false)} className="flex h-7 w-7 items-center justify-center border border-transparent text-white/30 transition-colors duration-300 hover:border-white/20 hover:text-white">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <div className="space-y-3.5">
                <div>
                  <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.12em] text-white/40">이름</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className={`h-12 px-4 ${fieldClass}`}
                    placeholder="홍길동"
                    required
                  />
                </div>
                <div>
                  <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.12em] text-white/40">이메일</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={`h-12 px-4 ${fieldClass}`}
                    placeholder="example@company.com"
                    required
                  />
                </div>
                <div>
                  <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.12em] text-white/40">문의 유형</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className={`h-12 appearance-none px-4 ${fieldClass}`}
                    required
                  >
                    <option value="" disabled className="text-white/25">문의 유형을 선택해주세요</option>
                    <option value="요금 문의" className="text-[#ededef]">요금 문의</option>
                    <option value="기술 지원" className="text-[#ededef]">기술 지원</option>
                    <option value="기타 문의" className="text-[#ededef]">기타 문의</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.12em] text-white/40">기업 규모</label>
                  <select
                    value={companySize}
                    onChange={(e) => setCompanySize(e.target.value)}
                    className={`h-12 appearance-none px-4 ${fieldClass}`}
                  >
                    <option value="">선택 (선택사항)</option>
                    <option value="1-10">1~10명</option>
                    <option value="11-50">11~50명</option>
                    <option value="51-200">51~200명</option>
                    <option value="200+">200명 이상</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.12em] text-white/40">관심 플랜</label>
                  <select
                    value={interestedPlan}
                    onChange={(e) => setInterestedPlan(e.target.value)}
                    className={`h-12 appearance-none px-4 ${fieldClass}`}
                  >
                    <option value="PRO">Pro (월 구독)</option>
                    <option value="ENTERPRISE">Enterprise (맞춤 견적)</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.12em] text-white/40">제목</label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className={`h-12 px-4 ${fieldClass}`}
                    placeholder="문의 제목"
                    required
                  />
                </div>
                <div>
                  <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.12em] text-white/40">내용</label>
                  <textarea
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    className={`resize-none px-4 py-3 ${fieldClass}`}
                    rows={5}
                    placeholder="문의 내용을 자세히 작성해주세요."
                    required
                  />
                </div>
              </div>
              <div className="mt-6 flex gap-3">
                <Button variant="outline" className="h-12 flex-1" onClick={() => setShowForm(false)}>취소</Button>
                <Button variant="primary" className="h-12 flex-1" isLoading={saving} onClick={handleSubmit}>제출</Button>
              </div>
            </div>
          </div>
        )}

        <div className="mt-12 border-t border-white/[0.08] pt-8 text-center">
          <p className="mb-2 text-sm text-white/35">이미 계정이 있으신가요?</p>
          <Link href="/auth/login" className="text-sm font-medium text-[#ededef] underline underline-offset-4 transition-colors duration-300 hover:text-white">
            로그인하여 문의 내역 확인하기 →
          </Link>
        </div>
      </main>
    </div>
  );
}
