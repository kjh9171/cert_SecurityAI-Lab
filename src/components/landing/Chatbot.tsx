'use client';

import { useState, useRef, useEffect, type FormEvent } from 'react';
import Link from '@/lib/router-link';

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

interface Message {
  role: 'user' | 'bot';
  text: string;
  link?: { href: string; label: string };
}

export default function Chatbot() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<Message[]>([
    { role: 'bot', text: '안녕하세요. CERT SecurityAI Lab에 대해 궁금한 점을 물어보세요. (예: ISMS-P, 요금제, 진단 방법)' },
  ]);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [open, messages]);

  const handleSend = (event?: FormEvent) => {
    event?.preventDefault();
    const text = input.trim();
    if (!text) return;
    const answer = findAnswer(text);
    setMessages((previous) => [
      ...previous,
      { role: 'user', text },
      { role: 'bot', text: answer ? answer.answer : FALLBACK, link: answer?.link },
    ]);
    setInput('');
  };

  return (
    <>
      {open && (
        <div className="fixed bottom-[4.5rem] right-5 z-40 flex max-h-[70svh] w-[min(380px,calc(100vw-2.5rem))] flex-col border border-white/10 bg-[#0b0b0e]">
          <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
            <h3 className="lp-mono text-white/55">Support / CERT</h3>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="챗봇 닫기"
              className="lp-mono text-white/50 transition-colors hover:text-white"
            >
              Close ×
            </button>
          </div>

          <div ref={scrollRef} className="h-64 space-y-4 overflow-y-auto p-4 text-[13px]">
            {messages.map((message, index) =>
              message.role === 'user' ? (
                <p key={index} className="text-right leading-relaxed text-white/85">
                  {message.text}
                </p>
              ) : (
                <div key={index} className="border-l border-white/15 pl-3">
                  <p className="leading-relaxed text-white/55">{message.text}</p>
                  {message.link && (
                    <Link
                      href={message.link.href}
                      className="lp-mono mt-2 inline-block text-white/60 underline-offset-4 transition-colors hover:text-white hover:underline"
                    >
                      {message.link.label} →
                    </Link>
                  )}
                </div>
              )
            )}
          </div>

          <form onSubmit={handleSend} className="flex items-center gap-3 border-t border-white/10 px-4 py-3">
            <label htmlFor="chatbot-input" className="sr-only">
              질문 입력
            </label>
            <input
              id="chatbot-input"
              type="text"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="질문을 입력하세요"
              className="w-full bg-transparent text-[13px] text-white placeholder:text-white/55 focus:outline-none"
            />
            <button type="submit" className="lp-mono shrink-0 text-white/50 transition-colors hover:text-white">
              Send →
            </button>
          </form>

          <div className="border-t border-white/10 px-4 py-2.5">
            <Link href="/inquiry" className="lp-mono text-white/50 transition-colors hover:text-white/70">
              더 자세한 답변이 필요하신가요? 문의하기 →
            </Link>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-label="AI 챗봇 토글"
        aria-expanded={open}
        className="lp-mono fixed bottom-5 right-5 z-40 flex h-11 w-11 items-center justify-center border border-white/15 bg-[#09090b] text-[10px] text-white/60 transition-colors duration-300 hover:bg-white hover:text-black"
      >
        AI
      </button>
    </>
  );
}
