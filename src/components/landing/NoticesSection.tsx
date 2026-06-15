"use client"; // 클라이언트 컴포넌트

import React, { useState } from 'react'; // React 임포트
import { Megaphone, ChevronDown } from 'lucide-react'; // 아이콘 임포트

export default function NoticesSection() { // 공지사항 컴포넌트
  const [openIndex, setOpenIndex] = useState<number | null>(null); // 상태 관리

  const toggleNotice = (index: number) => { // 토글 함수
    setOpenIndex(openIndex === index ? null : index); // 열고 닫기
  }; // 함수 끝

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
        <span className="text-xs font-mono text-slate-500 bg-slate-900 border border-white/5 px-3.5 py-2 rounded-xl">Last Updated: 2026.06.15</span> {/* 업데이트 날짜 */}
      </div> {/* 헤더 끝 */}

      <div className="space-y-4"> {/* 목록 컨테이너 */}
        {/* Notice Card 1 */}
        <div className="bg-slate-900/40 border border-slate-800/60 rounded-2xl overflow-hidden transition-all duration-300 hover:border-slate-700"> {/* 카드 래퍼 */}
          <button onClick={() => toggleNotice(1)} className="w-full p-6 text-left flex items-center justify-between gap-4"> {/* 버튼 */}
            <div className="flex items-center space-x-4"> {/* 아이템 그룹 */}
              <span className="px-2.5 py-1 bg-red-500/10 text-red-400 border border-red-500/20 text-[10px] font-extrabold rounded-md uppercase tracking-wider">긴급보안</span> {/* 뱃지 */}
              <div> {/* 제목 그룹 */}
                <h3 className="text-sm sm:text-base font-bold text-white transition-colors hover:text-blue-400">OpenSSL 원격 코드 실행 취약점(CVE-2026-XXXX) 분석 엔진 배포 공지</h3> {/* 제목 */}
                <p className="text-xs text-slate-500 mt-1">등록일자: 2026.06.12 • 작성자: CERT 보안기술연구소</p> {/* 메타 */}
              </div> {/* 제목 그룹 끝 */}
            </div> {/* 아이템 그룹 끝 */}
            <ChevronDown className={`w-5 h-5 text-slate-500 transition-transform ${openIndex === 1 ? 'rotate-180' : ''}`} /> {/* 아이콘 */}
          </button> {/* 버튼 끝 */}
          {openIndex === 1 && ( // 조건부 렌더링
            <div className="px-6 pb-6 text-xs sm:text-sm text-slate-400 leading-relaxed border-t border-slate-800/40 pt-4 bg-slate-950/40"> {/* 내용 래퍼 */}
              안녕하십니까, CERT SecurityAI Lab팀입니다.<br/><br/>
              최근 OpenSSL 라이브러리에서 발견된 심각도 'High' 등급의 원격 코드 실행 및 버퍼 오버플로우 취약점(CVE-2026-XXXX)에 대한 정밀 점검 스크립트 업데이트가 완료되었습니다.<br/><br/>
              <strong>[업데이트 대상 엔진]</strong><br/>
              - Linux OS 패키지 분석 엔진 v2.5.4 이상<br/>
              - Kubernetes 컨테이너 점검 룰셋 호환 규격 v1.9<br/><br/>
              현재 CERT SecurityAI의 원클릭 쉘 스크립트를 통해 스캔을 실행하시면, 대상 서버 및 Docker 파일 내 해당 고위험 OpenSSL 라이브러리 탑재 여부를 즉시 검출하고 알림을 드립니다. 위협 분석이 끝나는 즉시 관리자 대시보드 내에서 자동 하드닝 솔루션 및 보안 가이드라인 패치 방법을 제공하오니 즉각적인 진단 점검을 권고해 드립니다.
            </div> // 내용 끝
          )} {/* 조건부 끝 */}
        </div> {/* 카드 끝 */}

        {/* Notice Card 2 */}
        <div className="bg-slate-900/40 border border-slate-800/60 rounded-2xl overflow-hidden transition-all duration-300 hover:border-slate-700"> {/* 카드 래퍼 */}
          <button onClick={() => toggleNotice(2)} className="w-full p-6 text-left flex items-center justify-between gap-4"> {/* 버튼 */}
            <div className="flex items-center space-x-4"> {/* 아이템 그룹 */}
              <span className="px-2.5 py-1 bg-blue-500/10 text-blue-400 border border-blue-500/20 text-[10px] font-extrabold rounded-md uppercase tracking-wider">공지사항</span> {/* 뱃지 */}
              <div> {/* 제목 그룹 */}
                <h3 className="text-sm sm:text-base font-bold text-white transition-colors hover:text-blue-400">2026년도 최신 KISA ISMS-P 기술적 보호대책 개정 심사 규격 반영</h3> {/* 제목 */}
                <p className="text-xs text-slate-500 mt-1">등록일자: 2026.05.28 • 작성자: 가이드라인 컴플라이언스 파트</p> {/* 메타 */}
              </div> {/* 제목 그룹 끝 */}
            </div> {/* 아이템 그룹 끝 */}
            <ChevronDown className={`w-5 h-5 text-slate-500 transition-transform ${openIndex === 2 ? 'rotate-180' : ''}`} /> {/* 아이콘 */}
          </button> {/* 버튼 끝 */}
          {openIndex === 2 && ( // 조건부 렌더링
            <div className="px-6 pb-6 text-xs sm:text-sm text-slate-400 leading-relaxed border-t border-slate-800/40 pt-4 bg-slate-950/40"> {/* 내용 래퍼 */}
              안녕하세요. 컴플라이언스 파트 총괄 수석 컨설턴트입니다.<br/><br/>
              한국인터넷진흥원(KISA)의 2026년도 개정판 정보보호 및 개인정보보호 관리체계(ISMS-P) '보호대책 요구사항' 심사 가이드 중, <strong>2.5. 서비스 플랫폼 접근 통제 및 계정관리 권고 조항</strong>이 보다 정밀하고 높은 암호 해시 알고리즘 수준을 적용하도록 변경되었습니다.<br/><br/>
              이에 발맞춰 저희 CERT SecurityAI Lab의 분석 알고리즘을 100% 최신화 완료하였습니다.<br/>
              주요 핵심 개정사항은 다음과 같습니다:<br/>
              1. 암호 알고리즘 최소 권장 강도 검증 고도화 (PBKDF2 이상, SHA-256 이상 상향 권고)<br/>
              2. 원격 접근 통제 감사 로깅 필수 유지 규칙 자동 정합성 체크 구현<br/><br/>
              Standard 플랜 이용 고객사들께서는 다운로드받으시는 <strong>종합 보안 진단서 PDF</strong>에 상기 최신 세부 통제 매핑표가 즉각 반영되오니, 심사 제출용 서류 구비 시 참조해 주시기 바랍니다.
            </div> // 내용 끝
          )} {/* 조건부 끝 */}
        </div> {/* 카드 끝 */}

        {/* Notice Card 3 */}
        <div className="bg-slate-900/40 border border-slate-800/60 rounded-2xl overflow-hidden transition-all duration-300 hover:border-slate-700"> {/* 카드 래퍼 */}
          <button onClick={() => toggleNotice(3)} className="w-full p-6 text-left flex items-center justify-between gap-4"> {/* 버튼 */}
            <div className="flex items-center space-x-4"> {/* 아이템 그룹 */}
              <span className="px-2.5 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-extrabold rounded-md uppercase tracking-wider">기능패치</span> {/* 뱃지 */}
              <div> {/* 제목 그룹 */}
                <h3 className="text-sm sm:text-base font-bold text-white transition-colors hover:text-blue-400">서버 인프라 다중 자산 동시 스캔 모듈 릴리즈 안내</h3> {/* 제목 */}
                <p className="text-xs text-slate-500 mt-1">등록일자: 2026.05.15 • 작성자: 플랫폼 개발 본부</p> {/* 메타 */}
              </div> {/* 제목 그룹 끝 */}
            </div> {/* 아이템 그룹 끝 */}
            <ChevronDown className={`w-5 h-5 text-slate-500 transition-transform ${openIndex === 3 ? 'rotate-180' : ''}`} /> {/* 아이콘 */}
          </button> {/* 버튼 끝 */}
          {openIndex === 3 && ( // 조건부 렌더링
            <div className="px-6 pb-6 text-xs sm:text-sm text-slate-400 leading-relaxed border-t border-slate-800/40 pt-4 bg-slate-950/40"> {/* 내용 래퍼 */}
              플랫폼 개발본부에서 다중 자산 모니터링 편의성 증대를 위한 패치를 보고드립니다.<br/><br/>
              기존 자산 등록 시 개별 인프라 자산을 일일이 단일 쉘로만 분석하던 구조에서, 다중 클러스터(VPC 내 서브넷 전체 자산 분산)를 동시에 수집하여 <strong>하나의 타임라인 대시보드</strong>로 한눈에 정렬 및 분석할 수 있는 병렬 수집 백엔드 모듈이 릴리즈되었습니다.<br/><br/>
              대시보드 페이지 내 "새로운 진단 스캔 실행" 버튼을 조작하여 인프라 전체 자산의 조치 상황을 일괄 병렬 업데이트해보시기 바랍니다. 더욱 정교하고 안정적인 보안 경험을 드리기 위해 노력하겠습니다. 감사합니다.
            </div> // 내용 끝
          )} {/* 조건부 끝 */}
        </div> {/* 카드 끝 */}
      </div> {/* 목록 컨테이너 끝 */}
    </section> // 섹션 래퍼 끝
  ); // JSX 끝
} // 공지사항 컴포넌트 끝
