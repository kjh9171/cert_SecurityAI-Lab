'use client';
import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/Button';
import { Navbar } from '@/components/layout/Navbar';
import Link from '@/lib/router-link';

const fieldClass =
  'w-full border border-[#e2e8f0] bg-transparent text-sm text-[#1a1a1a] placeholder:text-[#929292] transition-colors duration-300 focus:border-[#10b981] focus:outline-none';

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
    <div className="min-h-screen bg-[#f8fafc] text-[#1a1a1a]">
      <Navbar />
      <main className="mx-auto w-full max-w-xl px-4 py-16 sm:px-6 break-keep">
        <div className="mb-8 border-b border-[#e2e8f0] pb-8">
          <svg className="mb-4 h-6 w-6 text-[#888888]" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M8.625 9.75a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375m-13.5 3.01c0 1.6 1.123 2.994 2.707 3.227 1.087.16 2.185.283 3.293.369V21l4.184-4.183a1.14 1.14 0 01.778-.332 48.294 48.294 0 005.83-.498c1.585-.233 2.708-1.626 2.708-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z" />
          </svg>
          <h1 className="text-2xl font-medium tracking-[-0.03em]">문의하기</h1>
          <p className="mt-2 text-sm leading-relaxed text-[#6b6b6b]">
            궁금한 점이나 문의사항이 있으시면 편하게 남겨주세요.
          </p>
        </div>

        {/* Contact Info Strip */}
        <div className="mb-6 border border-[#e2e8f0] bg-white p-5">
          <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.12em] text-[#737373]">📧 대표 이메일</p>
          <a href="mailto:gimjonghwan319@gmail.com" className="text-sm font-medium text-[#1a1a1a] underline underline-offset-4 transition-colors duration-300 hover:text-[#10b981]">
            gimjonghwan319@gmail.com
          </a>
          <p className="mt-2 text-xs text-[#7d7d7d]">🕐 평일 09:00–18:00 (KST)</p>
          <p className="mt-2 text-xs text-[#7d7d7d]">📬 예상 응답 시간: 영업일 기준 24시간 이내</p>
        </div>

        {successMessage ? (
          <div className="border border-[#e2e8f0] bg-white p-8 text-center">
            <svg className="mx-auto mb-4 h-6 w-6 text-[#737373]" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
            </svg>
            <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[#737373]">접수 완료</p>
            <p className="text-sm leading-relaxed text-[#6b6b6b]">{successMessage.replace('✅ ', '')}</p>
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
            <div className="my-8 w-full max-w-[420px] border border-[#d1d5db] bg-white p-6">
              <div className="mb-5 flex items-center justify-between border-b border-[#e2e8f0] pb-4">
                <h3 className="text-base font-medium tracking-[-0.02em]">문의 작성</h3>
                <button onClick={() => setShowForm(false)} className="flex h-7 w-7 items-center justify-center border border-transparent text-[#888888] transition-colors duration-300 hover:border-[#10b981]/40 hover:text-[#10b981]">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <div className="space-y-3.5">
                <div>
                  <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.12em] text-[#737373]">이름</label>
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
                  <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.12em] text-[#737373]">이메일</label>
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
                  <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.12em] text-[#737373]">문의 유형</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className={`h-12 appearance-none px-4 ${fieldClass}`}
                    required
                  >
                    <option value="" disabled className="text-[#929292]">문의 유형을 선택해주세요</option>
                    <option value="요금 문의" className="text-[#1a1a1a]">요금 문의</option>
                    <option value="기술 지원" className="text-[#1a1a1a]">기술 지원</option>
                    <option value="기타 문의" className="text-[#1a1a1a]">기타 문의</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.12em] text-[#737373]">기업 규모</label>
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
                  <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.12em] text-[#737373]">관심 플랜</label>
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
                  <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.12em] text-[#737373]">제목</label>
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
                  <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.12em] text-[#737373]">내용</label>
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

        <div className="mt-12 border-t border-[#e2e8f0] pt-8 text-center">
          <p className="mb-2 text-sm text-[#7d7d7d]">이미 계정이 있으신가요?</p>
          <Link href="/auth/login" className="text-sm font-medium text-[#1a1a1a] underline underline-offset-4 transition-colors duration-300 hover:text-[#10b981]">
            로그인하여 문의 내역 확인하기 →
          </Link>
        </div>
      </main>
    </div>
  );
}
