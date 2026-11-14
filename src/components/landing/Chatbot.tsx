'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';

interface QA {
  keywords: string[];
  answer: string;
  link?: { href: string; label: string };
}

const FAQS: QA[] = [
  {
    keywords: ['isms', 'isms-p', '인증', '감사', '컴플라이언스'],
    answer: 'CERT SecurityAI Lab은 KISA ISMS-P 인증기준 80개 항목과 1:1로 매핑되는 정밀 리포트를 자동 생성합니다. 갭 분석·운영명세서·위험분석 기능은 Pro 플랜에서 잠금 해제됩니다.',
    link: { href: '/pricing-comparison', label: '요금제 보기' },
  },
  {
    keywords: ['가격', '요금', 'pro', 'enterprise', '플랜', 'free'],
    answer: 'Free 플랜은 자산 3개·월 5회 진단까지 무료로 체험할 수 있습니다. Pro 플랜은 자산 30개·월 100회 진단·PDF 보고서·Gap 분석·운영명세서를 제공합니다. Enterprise는 무제한·맞춤 컨설팅을 지원합니다.',
    link: { href: '/pricing-comparison', label: '요금제 비교' },
  },
  {
    keywords: ['진단', '스캔', '스크립트', '서버', '취약점'],
    answer: '자산 등록 → 스크립트 다운로드 → 대상 서버에서 실행 → 결과 JSON 업로드 → AI 분석 순서로 진행됩니다. 진단 스크립트는 비침투성 오프라인 쉘 스크립트로, 외부 접속 없이 실행 가능합니다.',
    link: { href: '/scan', label: '진단 페이지' },
  },
  {
    keywords: ['pdf', '보고서', '리포트', 'export'],
    answer: 'Pro 플랜부터 PDF 보고서·통합 보고서 내보내기를 지원합니다. ISMS-P 갭 분석 결과와 운영명세서도 PDF로 추출할 수 있습니다.',
    link: { href: '/reports', label: '보고서 페이지' },
  },
  {
    keywords: ['gap', '갭', '운영명세서', '명세서'],
    answer: 'ISMS-P Gap 분석과 운영명세서 관리는 Pro 플랜에서 이용 가능합니다. ISMS-P 80개 통제항목의 이행 현황을 진단 결과 기반으로 자동 매핑합니다.',
    link: { href: '/gap', label: 'Gap 분석' },
  },
  {
    keywords: ['교육', 'training', '영상', '강의'],
    answer: '온라인 보안교육 메뉴에서 KISA ISMS-P 관련 교육 콘텐츠와 YouTube 채널 영상을 시청할 수 있습니다.',
    link: { href: '/training', label: '교육 페이지' },
  },
  {
    keywords: ['결제', 'paypal', 'upgrade', '업그레이드'],
    answer: 'Pro 플랜은 PayPal을 통해 결제하며, 결제 완료 후 자동으로 활성화됩니다 (보통 1분 이내). 자동 활성화가 안 되면 결제 거래ID를 입력해 즉시 검증할 수 있습니다.',
    link: { href: '/pricing-comparison', label: '결제 페이지' },
  },
  {
    keywords: ['계정', '회원가입', '로그인', '비밀번호', 'email', '이메일'],
    answer: '회원가입 후 이메일 인증을 통해 계정을 활성화합니다. 비밀번호는 8자 이상, 영문자와 숫자를 모두 포함해야 합니다. 비밀번호를 잊으셨다면 로그인 화면의 "비밀번호 찾기"를 이용해주세요.',
    link: { href: '/auth/register', label: '회원가입' },
  },
];

const FALLBACK = '죄송합니다, 정확히 이해하지 못했습니다. 아래의 문의하기를 통해 자세한 답변을 받으실 수 있습니다.';

function findAnswer(input: string): QA | null {
  const lower = input.toLowerCase();
  let best: { qa: QA; score: number } | null = null;
  for (const qa of FAQS) {
    const score = qa.keywords.reduce((acc, kw) => acc + (lower.includes(kw.toLowerCase()) ? 1 : 0), 0);
    if (score > 0 && (!best || score > best.score)) best = { qa, score };
  }
  return best?.qa ?? null;
}

interface Message { role: 'user' | 'bot'; text: string; link?: { href: string; label: string } }

export default function Chatbot() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<Message[]>([
    { role: 'bot', text: '안녕하세요! CERT SecurityAI Lab에 대해 궁금한 점을 물어보세요. (예: ISMS-P, 요금제, 진단 방법)' },
  ]);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [open, messages]);

  const handleSend = (e?: React.FormEvent) => {
    e?.preventDefault();
    const text = input.trim();
    if (!text) return;
    const answer = findAnswer(text);
    setMessages((prev) => [
      ...prev,
      { role: 'user', text },
      { role: 'bot', text: answer ? answer.answer : FALLBACK, link: answer?.link },
    ]);
    setInput('');
  };

  return (
    <>
      {open && (
        <div className="fixed bottom-20 right-4 w-80 max-w-[calc(100vw-2rem)] bg-[#0F1629] border border-white/10 rounded-xl shadow-2xl z-50 overflow-hidden flex flex-col">
          <div className="flex items-center justify-between px-4 py-3 border-b border-white/10 bg-[#0A0E1A]">
            <h3 className="text-white font-semibold text-sm flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center text-xs">AI</span>
              CERT 챗봇
            </h3>
            <button onClick={() => setOpen(false)} className="text-slate-400 hover:text-white text-lg leading-none" aria-label="닫기">×</button>
          </div>
          <div ref={scrollRef} className="text-slate-300 text-sm h-64 overflow-y-auto p-3 space-y-3">
            {messages.map((m, i) => (
              <div key={i} className={m.role === 'user' ? 'text-right' : 'text-left'}>
                <div className={`inline-block max-w-[90%] rounded-lg px-3 py-2 ${m.role === 'user' ? 'bg-cyan-500/20 text-cyan-100' : 'bg-slate-800/60 text-slate-200'}`}>
                  {m.text}
                  {m.link && (
                    <div className="mt-2">
                      <Link href={m.link.href} className="text-cyan-400 hover:underline text-xs font-semibold">
                        {m.link.label} →
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
          <form onSubmit={handleSend} className="flex gap-2 p-3 border-t border-white/10 bg-[#0A0E1A]">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="질문을 입력하세요..."
              className="flex-1 px-3 py-2 bg-[#050B16] border border-white/20 rounded text-sm text-white focus:outline-none focus:border-cyan-500"
            />
            <button type="submit" className="px-3 py-2 bg-cyan-500 hover:bg-cyan-400 text-white rounded text-sm font-semibold transition-colors">
              전송
            </button>
          </form>
          <div className="px-3 py-2 border-t border-white/10 bg-[#0A0E1A] text-center">
            <Link href="/inquiry" className="text-xs text-slate-400 hover:text-cyan-400 transition-colors">
              더 자세한 답변이 필요하신가요? 문의하기 →
            </Link>
          </div>
        </div>
      )}
      <button
        onClick={() => setOpen(!open)}
        className="fixed bottom-4 right-4 w-12 h-12 bg-cyan-500 rounded-full flex items-center justify-center shadow-lg text-white z-50 hover:bg-cyan-400 transition-colors"
        aria-label="AI 챗봇 토글"
      >
        <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
        </svg>
      </button>
    </>
  );
}
