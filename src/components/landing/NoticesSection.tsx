"use client"; // 클라이언트 컴포넌트

import React, { useState, useEffect } from 'react'; // React 임포트
import { Megaphone, ChevronDown } from 'lucide-react'; // 아이콘 임포트
import { NoticeHtmlContent } from '@/components/NoticeHtmlContent'; // HTML 렌더러

interface Notice { // 타입 인터페이스
  id: string;
  title: string;
  content: string;
  createdAt: string;
} // 인터페이스 끝

export default function NoticesSection() { // 공지사항 컴포넌트
  const [notices, setNotices] = useState<Notice[]>([]); // DB공지 상태
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [openIndex, setOpenIndex] = useState<number | null>(null); // 아코디언 상태

  useEffect(() => { // 데이터 패칭 효과
    setLoading(true);
    setError(null);
    fetch('/api/notices?limit=3') // API 호출
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((data) => {
        setNotices(Array.isArray(data) ? data : data.notices ?? []);
        setLoading(false);
      })
      .catch((err) => {
        console.error('[NoticesSection] Failed to fetch notices:', err);
        setError(err.message);
        setLoading(false);
      });
  }, []); // 의존성 배열 끝

  const toggleNotice = (index: number) => { // 토글 함수
    setOpenIndex(openIndex === index ? null : index); // 열고 닫기
  }; // 함수 끝

  // DB 공지만 표시한다. (하드코딩/가짜 보안 공지는 표시하지 않음)
  const displayNotices = notices.length > 0
    ? notices.map((n) => ({
        id: n.id,
        title: n.title,
        badge: '공지사항',
        badgeColor: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
        date: new Date(n.createdAt).toLocaleDateString('ko-KR'),
        author: '운영자',
        content: n.content,
      }))
    : [];

  return ( // JSX 반환
    <section id="notices" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 border-t border-slate-900"> {/* 섹션 래퍼 */}
      <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-4"> {/* 헤더 영역 */}
        <div> {/* 타이틀 그룹 */}
          <h2 className="text-3xl font-extrabold tracking-tight text-white flex items-center space-x-2.5"> {/* 타이틀 */}
            <Megaphone className="text-blue-500 w-8 h-8" /> {/* 아이콘 */}
            <span>공지사항 & 취약점 DB 업데이트</span> {/* 텍스트 */}
          </h2> {/* 타이틀 끝 */}
          <p className="text-slate-400 text-sm mt-3">CERT SecurityAI Lab의 최신 보안 패치 및 중요 공지 안내입니다.</p> {/* 설명 */}
        </div> {/* 타이틀 그룹 끝 */}
        <span className="text-xs font-mono text-slate-500 bg-slate-900 border border-white/5 px-3.5 py-2 rounded-xl">Last Updated: {new Date().toLocaleDateString('ko-KR')}</span> {/* 업데이트 날짜 */}
      </div> {/* 헤더 끝 */}

      <div className="space-y-4"> {/* 목록 컨테이너 */}
        {loading ? ( // 로딩 중 스켈레톤 표시
          Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="bg-slate-900/40 border border-slate-800/60 rounded-2xl overflow-hidden animate-pulse">
              <div className="p-6">
                <div className="flex items-center space-x-4">
                  <div className="h-5 w-16 bg-slate-800 rounded" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-slate-800 rounded w-3/4" />
                    <div className="h-3 bg-slate-800/50 rounded w-1/2" />
                  </div>
                </div>
              </div>
            </div>
          ))
        ) : displayNotices.length === 0 ? ( // DB에 공지가 없을 때
          <div className="text-center py-12 bg-slate-900/20 border border-slate-800/40 rounded-2xl">
            <Megaphone className="w-12 h-12 mx-auto text-slate-600 mb-3" />
            <p className="text-slate-500 text-sm">등록된 공지사항이 없습니다.</p>
          </div>
        ) : ( // 공지 목록 표시
          displayNotices.map((notice, index) => ( // 공지 매핑 시작
          <div key={notice.id} className="bg-slate-900/40 border border-slate-800/60 rounded-2xl overflow-hidden transition-all duration-300 hover:border-slate-700"> {/* 카드 래퍼 */}
            <button onClick={() => toggleNotice(index)} className="w-full p-6 text-left flex items-center justify-between gap-4 focus:outline-none"> {/* 버튼 */}
              <div className="flex items-center space-x-4"> {/* 아이템 그룹 */}
                <span className={`px-2.5 py-1 border text-[10px] font-extrabold rounded-md uppercase tracking-wider ${notice.badgeColor}`}>{notice.badge}</span> {/* 뱃지 */}
                <div> {/* 제목 그룹 */}
                  <h3 className="text-sm sm:text-base font-bold text-white transition-colors hover:text-blue-400">{notice.title}</h3> {/* 제목 */}
                  <p className="text-xs text-slate-500 mt-1">등록일자: {notice.date} • 작성자: {notice.author}</p> {/* 메타 */}
                </div> {/* 제목 그룹 끝 */}
              </div> {/* 아이템 그룹 끝 */}
              <ChevronDown className={`w-5 h-5 text-slate-500 transition-transform flex-shrink-0 ${openIndex === index ? 'rotate-180' : ''}`} /> {/* 아이콘 */}
            </button> {/* 버튼 끝 */}
            
            {openIndex === index && ( // 조건부 렌더링
              <div className="px-6 pb-6 text-xs sm:text-sm text-slate-400 leading-relaxed border-t border-slate-800/40 pt-4 bg-slate-950/40"> {/* 내용 래퍼 */}
                <NoticeHtmlContent html={notice.content} /> {/* HTML 안전 렌더링 */}
              </div> // 내용 끝
            )} {/* 조건부 끝 */}
          </div> // 카드 끝
        )))} {/* 렌더 끝 */}
      </div> {/* 목록 컨테이너 끝 */}
    </section> // 섹션 래퍼 끝
  ); // JSX 끝
} // 공지사항 컴포넌트 끝
