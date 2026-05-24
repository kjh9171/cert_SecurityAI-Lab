# CERT SecuAudit 2.0 — 전체 페이지 디자인 프롬프트 보고서

> **문서 목적** : 대시보드 디자인 시스템을 기준으로 전체 페이지에 일관된 UI/UX를 적용하고,  
> 요청된 기능 변경사항(비밀번호 재설정·공지사항·랜딩 수정)을 포함한 구현 가이드  
> **작성일** : 2026-05-24  
> **기준 URL** : https://audit2microsaas.vercel.app  
> **버전** : v1.0

---

## 목차

1. [디자인 시스템 정의 (Design Token)](#1-디자인-시스템-정의-design-token)
2. [공통 레이아웃 컴포넌트](#2-공통-레이아웃-컴포넌트)
3. [랜딩(홈) 페이지](#3-랜딩홈-페이지--수정사항-반영)
4. [로그인 페이지](#4-로그인-페이지)
5. [회원가입 페이지](#5-회원가입-페이지)
6. [비밀번호 재설정 페이지](#6-비밀번호-재설정-페이지--기능-변경)
7. [이메일 인증 대기 페이지](#7-이메일-인증-대기-페이지)
8. [대시보드 메인](#8-대시보드-메인-기준-디자인)
9. [자산 관리 페이지](#9-자산-관리-페이지)
10. [자산 등록·편집 페이지](#10-자산-등록편집-페이지)
11. [진단 목록 페이지](#11-진단-목록-페이지)
12. [진단 실행 (5단계 위저드)](#12-진단-실행-5단계-위저드)
13. [진단 결과 상세 페이지](#13-진단-결과-상세-페이지)
14. [보고서 목록·상세 페이지](#14-보고서-목록상세-페이지)
15. [ISMS-P Gap 분석 페이지](#15-isms-p-gap-분석-페이지)
16. [운영명세서 관리 페이지](#16-운영명세서-관리-페이지)
17. [운영명세서 입력·편집 페이지](#17-운영명세서-입력편집-페이지)
18. [팀 관리 페이지](#18-팀-관리-페이지)
19. [계정 설정 페이지](#19-계정-설정-페이지)
20. [요금제·결제 관리 페이지](#20-요금제결제-관리-페이지)
21. [공지사항 목록 페이지](#21-공지사항-목록-페이지--기능-추가)
22. [공지사항 상세 페이지](#22-공지사항-상세-페이지--유튜브-웹뷰)
23. [관리자 대시보드](#23-관리자-대시보드)
24. [관리자 이용자 관리](#24-관리자-이용자-관리)
25. [관리자 운영명세서 검토](#25-관리자-운영명세서-검토)
26. [관리자 공지사항 작성](#26-관리자-공지사항-작성)
27. [관리자 알림 발송](#27-관리자-알림-발송)
28. [요금제 비교 페이지](#28-요금제-비교-페이지)
29. [문의하기 페이지](#29-문의하기-페이지)
30. [이용약관·개인정보처리방침](#30-이용약관개인정보처리방침)
31. [Tailwind 전역 설정 및 컴포넌트 클래스](#31-tailwind-전역-설정-및-컴포넌트-클래스)

---

## 1. 디자인 시스템 정의 (Design Token)

> 대시보드의 **네이비·사이언 계열 다크 테마**를 전 페이지에 일관 적용

### 1-1. 색상 팔레트

```css
/* tailwind.config.ts → extend.colors */

/* ── 배경 계층 ── */
--bg-base       : #0A0E1A   /* 최외곽 배경 */
--bg-surface    : #0F1629   /* 카드/패널 배경 */
--bg-elevated   : #161E35   /* 중첩 카드, 드롭다운 */
--bg-hover      : #1E2A45   /* hover 상태 배경 */

/* ── 브랜드 강조색 ── */
--accent-cyan   : #00D4FF   /* 주요 CTA, 링크, 아이콘 강조 */
--accent-cyan-2 : #00B8DC   /* hover 시 darker */
--accent-blue   : #3B82F6   /* 보조 강조, 인포 배지 */
--accent-green  : #10B981   /* 승인·성공·완료 상태 */
--accent-yellow : #F59E0B   /* 경고·검토중 상태 */
--accent-red    : #EF4444   /* 위험·반려·오류 상태 */
--accent-purple : #8B5CF6   /* Enterprise 배지, 특수 기능 */

/* ── 텍스트 계층 ── */
--text-primary  : #F1F5F9   /* 제목, 핵심 텍스트 */
--text-secondary: #94A3B8   /* 부제목, 설명 */
--text-muted    : #475569   /* 비활성, placeholder */
--text-accent   : #00D4FF   /* 강조 텍스트 */

/* ── 보더 ── */
--border-default: rgba(0, 212, 255, 0.12)   /* 카드 테두리 */
--border-focus  : rgba(0, 212, 255, 0.50)   /* focus ring */
--border-hover  : rgba(0, 212, 255, 0.30)   /* hover 테두리 */

/* ── 그라디언트 ── */
--grad-hero     : linear-gradient(135deg, #0A0E1A 0%, #0F1E3D 50%, #0A1628 100%)
--grad-card     : linear-gradient(145deg, #0F1629 0%, #161E35 100%)
--grad-accent   : linear-gradient(90deg, #00D4FF 0%, #3B82F6 100%)
--grad-danger   : linear-gradient(90deg, #EF4444 0%, #B91C1C 100%)
```

### 1-2. 타이포그래피

```css
/* 폰트 패밀리 */
font-display : 'Rajdhani', 'Noto Sans KR', sans-serif  /* 헤딩, 브랜드 */
font-body    : 'Inter', 'Noto Sans KR', sans-serif     /* 본문 */
font-mono    : 'JetBrains Mono', 'Fira Code', monospace /* 코드, 수치 */

/* 스케일 (Tailwind) */
text-xs   : 0.75rem   /* 배지, 캡션 */
text-sm   : 0.875rem  /* 부연설명, 메타 */
text-base : 1rem      /* 기본 본문 */
text-lg   : 1.125rem  /* 카드 제목 */
text-xl   : 1.25rem   /* 섹션 소제목 */
text-2xl  : 1.5rem    /* 페이지 제목 */
text-3xl  : 1.875rem  /* 랜딩 서브타이틀 */
text-5xl  : 3rem      /* 랜딩 메인 헤드라인 */

/* 자간·행간 */
tracking-tight  : -0.02em  /* 대형 헤딩 */
tracking-wide   : 0.08em   /* 배지, 라벨 (대문자) */
leading-relaxed : 1.7      /* 본문 */
```

### 1-3. 간격·둥글기·그림자

```css
/* 카드 기본 radius */
rounded-xl  : 0.75rem  /* 일반 카드 */
rounded-2xl : 1rem     /* 주요 패널 */
rounded-full: 9999px   /* 배지, 아바타 */

/* 그림자 */
shadow-card    : 0 4px 24px rgba(0,0,0,0.4), 0 0 0 1px var(--border-default)
shadow-glow    : 0 0 20px rgba(0,212,255,0.15)
shadow-glow-lg : 0 0 40px rgba(0,212,255,0.2)

/* 블러 효과 */
backdrop-blur-sm : blur(8px)
backdrop-blur-md : blur(16px)  /* 모달, 드롭다운 */
```

### 1-4. 공통 UI 상태 색상 매핑

| 상태 | 배지 배경 | 텍스트 | 보더 |
|------|-----------|--------|------|
| 완료·승인 | `bg-emerald-500/15` | `text-emerald-400` | `border-emerald-500/30` |
| 진행중·검토중 | `bg-blue-500/15` | `text-blue-400` | `border-blue-500/30` |
| 대기·임시저장 | `bg-slate-500/15` | `text-slate-400` | `border-slate-500/30` |
| 경고·반려 | `bg-amber-500/15` | `text-amber-400` | `border-amber-500/30` |
| 위험·오류 | `bg-red-500/15` | `text-red-400` | `border-red-500/30` |
| Enterprise | `bg-purple-500/15` | `text-purple-400` | `border-purple-500/30` |

---

## 2. 공통 레이아웃 컴포넌트

### 2-1. 글로벌 네비게이션 바 (공개 페이지용)

```
디자인 프롬프트:
─────────────────────────────────────────────────────
배경: bg-[#0A0E1A]/90 + backdrop-blur-md
보더: border-b border-[rgba(0,212,255,0.1)]
높이: h-16 (64px), sticky top-0 z-50

[왼쪽] 로고
  - 🔒 아이콘 (text-cyan-400) + "CERT SecuAudit" 텍스트
  - 폰트: Rajdhani Bold, text-xl, text-white
  - "2.0" 슈퍼스크립트 배지: bg-cyan-400/20 text-cyan-400 text-xs px-1.5 rounded

[가운데] 네비게이션 링크 (데스크톱만)
  - 요금제 / 공지사항 / 문의
  - 텍스트: text-slate-400 hover:text-cyan-400 transition-colors
  - 현재 페이지: text-cyan-400 + 하단 2px border-b border-cyan-400

[오른쪽] 액션 버튼
  - "로그인": variant=ghost, text-slate-300 hover:text-white
  - "무료 시작하기": variant=primary (사이언 그라디언트)
  - 모바일: 햄버거 메뉴 버튼 (text-slate-400)
─────────────────────────────────────────────────────
```

### 2-2. 대시보드 사이드바

```
디자인 프롬프트:
─────────────────────────────────────────────────────
너비: w-64 (256px) 고정, 모바일 슬라이드 오버레이
배경: bg-[#0F1629] border-r border-[rgba(0,212,255,0.08)]

[상단] 로고 영역 (h-16)
  - 브랜드 로고 (네비바와 동일)

[중간] 메뉴 그룹
  그룹 라벨: text-xs text-slate-500 uppercase tracking-widest px-4 mb-2

  메뉴 아이템 (기본):
    - px-3 py-2.5 mx-2 rounded-lg
    - 아이콘(20px) + 텍스트 text-sm
    - 기본: text-slate-400, 아이콘 text-slate-500
    - hover: bg-[#1E2A45] text-slate-200 아이콘 text-cyan-400
    - 활성: bg-cyan-500/10 text-cyan-400 아이콘 text-cyan-400
            left border: before:absolute before:left-0 before:h-6
                         before:w-0.5 before:bg-cyan-400 before:rounded-r

  메뉴 항목 순서:
    [메인]
    📊 대시보드        /dashboard
    🖥️ 자산 관리       /dashboard/assets
    🔍 진단 관리       /dashboard/diagnostics
    📄 보고서          /dashboard/reports

    [ISMS 관리] (Pro+ 잠금 표시)
    📋 Gap 분석        /dashboard/gap-analysis
    📝 운영명세서       /dashboard/isms-specs

    [팀·설정]
    👥 팀 관리         /dashboard/team        (Pro+)
    🔔 공지사항        /dashboard/notices
    ⚙️ 설정            /dashboard/settings
    💳 요금제          /dashboard/billing

[하단] 사용자 프로필 카드
  - 아바타 (이니셜 아바타, bg-cyan-500/20 text-cyan-400)
  - 이름 + 이메일 text-xs
  - 플랜 배지: "FREE" | "PRO" | "ENTERPRISE"
  - 로그아웃 아이콘 버튼
─────────────────────────────────────────────────────
```

### 2-3. 대시보드 상단 헤더 (컨텐츠 영역)

```
디자인 프롬프트:
─────────────────────────────────────────────────────
배경: bg-[#0A0E1A]/60 backdrop-blur-sm
보더: border-b border-[rgba(0,212,255,0.08)]
높이: h-14 (56px)

[왼쪽] 페이지 제목
  - 현재 페이지명 text-white font-semibold text-lg
  - 브레드크럼: text-slate-500 text-sm (홈 > 자산 관리 형태)

[오른쪽]
  - 🔔 알림 버튼: 미읽음 배지 (bg-red-500 text-white text-xs)
  - 검색 버튼 (명령팔레트 트리거, ⌘K)
  - 사용자 아바타 드롭다운
─────────────────────────────────────────────────────
```

### 2-4. 공통 카드 컴포넌트

```
디자인 프롬프트:
─────────────────────────────────────────────────────
기본 카드:
  bg-[#0F1629]
  border border-[rgba(0,212,255,0.12)]
  rounded-xl
  shadow: 0 4px 24px rgba(0,0,0,0.4)
  p-6

hover 가능 카드 (추가):
  hover:border-[rgba(0,212,255,0.3)]
  hover:shadow-[0_0_20px_rgba(0,212,255,0.1)]
  transition-all duration-200 cursor-pointer

강조 카드 (CTA용):
  배경: gradient(145deg, #0F1629, #161E35)
  상단 테두리: border-t-2 border-cyan-400
─────────────────────────────────────────────────────
```

### 2-5. 공통 버튼 스타일

```
디자인 프롬프트:
─────────────────────────────────────────────────────
Primary (주요 CTA):
  bg-gradient-to-r from-cyan-500 to-blue-600
  hover: from-cyan-400 to-blue-500
  text-white font-semibold
  px-6 py-2.5 rounded-lg
  shadow-[0_0_20px_rgba(0,212,255,0.3)]
  hover:shadow-[0_0_30px_rgba(0,212,255,0.5)]
  transition-all duration-200

Secondary (보조):
  bg-[#1E2A45] hover:bg-[#253352]
  border border-[rgba(0,212,255,0.2)]
  hover:border-[rgba(0,212,255,0.4)]
  text-slate-200 hover:text-white

Ghost (투명):
  bg-transparent hover:bg-[#1E2A45]
  text-slate-400 hover:text-white
  border border-transparent hover:border-[rgba(0,212,255,0.2)]

Danger (위험):
  bg-red-600/20 hover:bg-red-600/40
  border border-red-500/30 hover:border-red-500/60
  text-red-400

Disabled:
  opacity-40 cursor-not-allowed pointer-events-none

크기:
  sm : px-3 py-1.5 text-sm rounded-md
  md : px-6 py-2.5 text-sm rounded-lg  (기본)
  lg : px-8 py-3   text-base rounded-xl
─────────────────────────────────────────────────────
```

### 2-6. 공통 입력 폼 스타일

```
디자인 프롬프트:
─────────────────────────────────────────────────────
Input / Textarea / Select 공통:
  배경: bg-[#161E35]
  보더: border border-[rgba(0,212,255,0.15)]
  포커스: focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20
  텍스트: text-slate-200 placeholder:text-slate-600
  rounded-lg px-4 py-2.5 text-sm w-full

라벨:
  block text-sm text-slate-400 mb-1.5 font-medium

오류 메시지:
  text-red-400 text-xs mt-1.5 flex items-center gap-1
  아이콘: AlertCircle 16px

성공 상태 보더: border-emerald-500/50 focus:border-emerald-500
오류 상태 보더: border-red-500/50 focus:border-red-500
─────────────────────────────────────────────────────
```

### 2-7. 공통 푸터 (전체 페이지 공통)

```
디자인 프롬프트:
─────────────────────────────────────────────────────
배경: bg-[#070B14]
보더: border-t border-[rgba(0,212,255,0.08)]
패딩: py-12 px-6

[상단 4컬럼 그리드]

컬럼 1 — 브랜드
  로고 + 브랜드명 (네비와 동일)
  슬로건: "KISA 기반 AI 보안 자동 진단 플랫폼"
          text-slate-500 text-sm mt-2
  소셜: 텔레그램 아이콘 버튼 (아이콘 버튼, hover:text-cyan-400)

컬럼 2 — 서비스
  제목: text-xs text-slate-500 uppercase tracking-widest mb-3
  링크: text-slate-400 hover:text-cyan-400 text-sm space-y-2
    - 요금제 비교
    - 공지사항
    - 문의하기
    - 무료 시작하기

컬럼 3 — 법적 고지
  제목: 위 동일
  링크:
    - 이용약관
    - 개인정보처리방침
    - 보안 정책

컬럼 4 — 고객지원
  제목: 위 동일
  내용 (텍스트 형태):
    📧 support@cert-secuaudit.com
    💬 텔레그램 @certsecuaudit
    🕐 평일 09:00–18:00 (KST)

[하단 저작권 라인]
  border-t border-[rgba(255,255,255,0.05)] mt-8 pt-8
  좌: © 2026 CERT Security Lab (주서트). All rights reserved.
  우: 사업자등록번호 000-00-00000 | 대표: [이름]
  텍스트: text-slate-600 text-xs
─────────────────────────────────────────────────────
```

---

## 3. 랜딩(홈) 페이지 — 수정사항 반영

**URL**: `/`  
**수정**: "신뢰받는 기업", "중소벤처기업부·KISA·정보보호협회", "⏰ 무료 플랜 영구 제공" 문구 **전부 제거**, 푸터 교체

```
디자인 프롬프트:
─────────────────────────────────────────────────────────────────
전체 배경: bg-[#0A0E1A] (최상위)
오버레이 패턴: CSS radial-gradient 격자 패턴
  background-image: radial-gradient(rgba(0,212,255,0.04) 1px, transparent 1px)
  background-size: 32px 32px

────────────────────────────────
[섹션 1] 히어로 (Hero)
────────────────────────────────
레이아웃: 중앙 정렬, min-h-screen flex items-center
패딩: pt-24 pb-20

뒤 배경 글로우:
  absolute inset-0
  radial-gradient(ellipse 80% 50% at 50% 0%, rgba(0,212,255,0.08) 0%, transparent 70%)

배지 (최상단):
  inline-flex items-center gap-2 px-4 py-1.5 rounded-full
  배경: bg-cyan-500/10 border border-cyan-500/20
  텍스트: text-cyan-400 text-xs font-medium tracking-wide
  아이콘: 🚀 또는 Shield 아이콘
  내용: "KISA 기반 AI 보안 자동 진단 플랫폼"

메인 헤드라인:
  폰트: Rajdhani Bold text-5xl lg:text-6xl
  색상: text-white (일반) + 그라디언트 텍스트 (강조)
  "보안을 쉽게," — text-white
  "신뢰를 빠르게" — bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent

서브 텍스트:
  text-slate-400 text-lg max-w-2xl mx-auto leading-relaxed
  "자산 등록 → 스크립트 다운로드 → 결과 업로드 → AI 분석 → 보고서"
  "단 5단계로 회사의 보안 현황을 파악하세요."

CTA 버튼 그룹:
  flex gap-4 justify-center flex-wrap mt-8
  - "무료로 시작하기 →": Primary 버튼 Large
  - "요금제 보기": Secondary 버튼 Large

★ 제거 항목: "신용카드 불필요 · 즉시 시작 · 무료 플랜 영구 제공" 라인 삭제
★ 제거 항목: 신뢰 기업 로고 배너 섹션 전체 삭제
★ 제거 항목: 중소벤처기업부·KISA·정보보호협회 배지/문구 삭제

────────────────────────────────
[섹션 2] 진단 흐름 (6단계 스텝)
────────────────────────────────
배경: bg-[#0F1629]/50
패딩: py-20

섹션 타이틀:
  text-white text-3xl font-bold text-center
  하단 데코레이션: mx-auto mt-3 h-1 w-16 rounded bg-gradient-to-r from-cyan-400 to-blue-500

스텝 카드 레이아웃:
  grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4

각 스텝 카드:
  bg-[#0F1629] border border-[rgba(0,212,255,0.1)] rounded-xl p-5
  hover:border-[rgba(0,212,255,0.3)] hover:shadow-[0_0_20px_rgba(0,212,255,0.08)]
  transition-all duration-200

  [아이콘 원형]
    w-12 h-12 rounded-full bg-cyan-500/10 border border-cyan-500/20
    flex items-center justify-center text-2xl mx-auto

  [번호 배지]
    absolute top-3 left-3
    w-5 h-5 rounded-full bg-cyan-500/20 text-cyan-400 text-xs
    flex items-center justify-center font-mono

  [제목] text-white font-semibold text-sm mt-3 text-center
  [설명] text-slate-500 text-xs mt-1 text-center leading-relaxed

────────────────────────────────
[섹션 3] 3가지 핵심 가치
────────────────────────────────
grid grid-cols-1 md:grid-cols-3 gap-6 py-20

각 카드:
  상단 아이콘 컨테이너: w-12 h-12 rounded-lg bg-gradient-to-br
    💰: from-amber-500/20 to-orange-500/20 → 아이콘 text-amber-400
    ⚡: from-cyan-500/20 to-blue-500/20 → 아이콘 text-cyan-400
    📋: from-emerald-500/20 to-teal-500/20 → 아이콘 text-emerald-400
  제목: text-white font-bold text-lg mt-4
  설명: text-slate-400 text-sm leading-relaxed mt-2

────────────────────────────────
[섹션 4] 공지사항 프리뷰 (신규 추가)
────────────────────────────────
  → 공지사항 최신 3건을 비로그인 이용자도 볼 수 있도록 표시
  → 상세 내용은 섹션 21 참고

────────────────────────────────
[섹션 5] CTA 배너 (마지막)
────────────────────────────────
  bg-gradient-to-r from-cyan-500/10 to-blue-600/10
  border border-[rgba(0,212,255,0.15)] rounded-2xl
  py-16 text-center

  제목: "지금 바로 시작하세요" text-white text-3xl font-bold
  설명: "Free 플랜으로 자산 1개, 진단 1회를 무료로 체험하세요." text-slate-400

  CTA 버튼 2개: 무료 가입 (Primary) / 요금제 비교 (Secondary)

────────────────────────────────
[섹션 6] 공통 푸터 (2-7 적용)
────────────────────────────────
─────────────────────────────────────────────────────────────────
```

---

## 4. 로그인 페이지

**URL**: `/auth/login`

```
디자인 프롬프트:
─────────────────────────────────────────────────────────────────
전체 레이아웃:
  min-h-screen bg-[#0A0E1A]
  두 컬럼 (데스크톱): 좌 40% 브랜딩 패널 + 우 60% 폼 패널
  모바일: 단일 컬럼 (폼만 표시)

[왼쪽] 브랜딩 패널
  배경: bg-gradient-to-br from-[#0A1628] to-[#0F1E3D]
  border-r border-[rgba(0,212,255,0.1)]
  flex flex-col justify-center px-12

  로고 (크게): w-16 h-16 rounded-2xl bg-cyan-500/10
               shield 아이콘 text-cyan-400 text-4xl
  브랜드명: "CERT SecuAudit" Rajdhani Bold text-3xl text-white
  버전: "2.0" 배지

  인증 뱃지 목록 (하단):
    ✅ KISA 기반 취약점 분석
    ✅ ISMS-P 80개 항목 자동 매핑
    ✅ AI 기반 즉시 보고서
  스타일: flex items-center gap-2 text-slate-400 text-sm mt-2

  뒤 배경 글로우:
    absolute bottom-0 right-0
    radial-gradient 사이언 글로우

[오른쪽] 폼 패널
  flex items-center justify-center px-8 py-12

  폼 카드: max-w-sm w-full (카드 없이 바로)

  제목: "로그인" text-white text-2xl font-bold
  부제: "계정에 접속하세요" text-slate-400 text-sm mt-1

  폼 필드:
    - 이메일 (label + input)
    - 비밀번호 (label + input + 눈 토글 버튼)

  [비밀번호 찾기] 링크:
    text-right text-cyan-400 text-xs hover:text-cyan-300
    → /auth/forgot-password 이동

  로그인 버튼: Primary 풀너비

  구분선: "또는" (divider with lines)

  구글 로그인 버튼 (선택):
    Secondary 버튼 풀너비
    구글 아이콘 + "Google로 계속하기"

  하단 텍스트:
    "계정이 없으신가요? 무료 회원가입"
    text-slate-500 text-sm + 링크 text-cyan-400

오류 메시지 영역:
  bg-red-500/10 border border-red-500/30 rounded-lg px-4 py-3
  text-red-400 text-sm flex items-center gap-2
─────────────────────────────────────────────────────────────────
```

---

## 5. 회원가입 페이지

**URL**: `/auth/register`

```
디자인 프롬프트:
─────────────────────────────────────────────────────────────────
로그인 페이지와 동일한 2컬럼 레이아웃 (브랜딩 패널 동일)

[오른쪽] 폼 패널

제목: "무료 회원가입" text-white text-2xl font-bold
부제: "지금 가입하고 보안을 무료로 점검하세요." text-slate-400 text-sm

폼 필드 순서:
  1. 이름 또는 회사명 (필수)
  2. 업무용 이메일 (필수)
  3. 비밀번호 (필수)
     → 강도 표시 바: bg-gray-700 h-1.5 rounded 내부에 컬러 바
        약: bg-red-500 w-1/3
        보통: bg-yellow-500 w-2/3
        강: bg-emerald-500 w-full

무료 혜택 요약 박스 (폼 하단):
  bg-cyan-500/5 border border-cyan-500/15 rounded-lg p-4 mt-4
  ✓ 자산 1개 무료 등록
  ✓ AI 보안 진단 1회 무료
  ✓ 신용카드 불필요
  텍스트: text-slate-400 text-xs

약관 동의 체크박스:
  커스텀 체크박스 (accent-cyan-500)
  이용약관 및 개인정보처리방침 링크 text-cyan-400

가입 버튼: Primary 풀너비

하단: "이미 계정이 있으신가요? 로그인" (로그인과 대칭)
─────────────────────────────────────────────────────────────────
```

---

## 6. 비밀번호 재설정 페이지 — 기능 변경

**URL**: `/auth/forgot-password`  
**🔧 변경사항**: 이메일로 재설정 링크 발송 ❌ → 관리자에게 문의 전송 + 텔레그램 안내 ✅

```
디자인 프롬프트:
─────────────────────────────────────────────────────────────────
레이아웃: 단일 중앙 컬럼 (min-h-screen flex items-center justify-center)
카드: max-w-md w-full  bg-[#0F1629] border border-[rgba(0,212,255,0.12)] rounded-2xl p-8

[상단] 아이콘
  w-14 h-14 rounded-full bg-amber-500/10 border border-amber-500/20 mx-auto
  🔒 Lock 아이콘 text-amber-400 text-2xl

제목: "비밀번호 재설정 문의" text-white text-xl font-bold text-center mt-4

안내 문구 박스:
  bg-blue-500/10 border border-blue-500/20 rounded-lg p-4 mt-4
  텍스트: text-slate-300 text-sm leading-relaxed
  내용:
    "보안 정책상 이메일로 재설정 링크를 발송하지 않습니다.
     아래 양식을 작성하시면 관리자가 확인 후 텔레그램으로
     재설정 절차를 안내해드립니다."

폼 필드:
  - 가입한 이메일 주소 (필수)
  - 이름 또는 회사명 (필수)
  - 문의 내용 (선택): textarea placeholder="추가 문의사항이 있으시면 입력하세요."

버튼: Primary "관리자에게 문의 보내기" 풀너비

텔레그램 직접 문의 섹션 (버튼 하단):
  ─────── 또는 직접 연락하기 ───────
  bg-[#0F1629] border border-[rgba(0,212,255,0.1)] rounded-xl p-4

  텔레그램 버튼:
    배경: bg-[#229ED9]/20 border border-[#229ED9]/30
    hover: bg-[#229ED9]/40
    아이콘: Telegram 아이콘 + "@certsecuaudit 텔레그램으로 문의"
    text-[#229ED9]
    → 클릭 시 https://t.me/certsecuaudit 새탭 열기

안내 텍스트 (하단):
  text-slate-500 text-xs text-center
  "평일 09:00–18:00 내 처리 | 영업일 기준 24시간 내 답변"

← 로그인으로 돌아가기 링크

────────────────────────────────
[제출 완료 상태] (폼 숨김 후 표시)
────────────────────────────────
  ✅ 체크 아이콘 (text-emerald-400) 애니메이션 등장
  제목: "문의가 접수되었습니다" text-white text-xl
  설명:
    "관리자가 확인 후 텔레그램 또는 이메일로 연락드립니다.
     텔레그램 @certsecuaudit 를 팔로우해두시면 빠른 답변을 받으실 수 있습니다."
  텔레그램 팔로우 버튼 (위와 동일 스타일)
─────────────────────────────────────────────────────────────────
```

### 6-1. 관리자 수신 처리 흐름

```
이용자 폼 제출
    │
    ▼
POST /api/auth/forgot-password-inquiry
    │
    ├── DB: 문의 테이블에 저장 (이메일, 이름, 내용, 제출일)
    │
    ├── 텔레그램 봇 API 호출:
    │     Bot Token: TELEGRAM_BOT_TOKEN (env)
    │     Chat ID:   TELEGRAM_ADMIN_CHAT_ID (env)
    │     메시지 형식:
    │       🔐 비밀번호 재설정 문의
    │       이메일: user@company.com
    │       이름: 홍길동
    │       제출시각: 2026-05-24 14:30 KST
    │
    ├── 관리자 인앱 알림 생성 (notifications 테이블)
    │
    └── 이용자에게 접수 확인 응답 반환
```

---

## 7. 이메일 인증 대기 페이지

**URL**: `/auth/verify-email`

```
디자인 프롬프트:
─────────────────────────────────────────────────────────────────
레이아웃: 중앙 카드 (로그인과 동일)

아이콘: 📧 이메일 봉투 (animated, 위아래 bounce)
        w-16 h-16 bg-cyan-500/10 border border-cyan-500/20 rounded-full

제목: "이메일을 확인해주세요" text-white text-xl font-bold
설명: "{email}로 인증 링크를 보냈습니다." text-slate-400 text-sm

재발송 버튼 (60초 쿨다운):
  Secondary 버튼
  쿨다운 중: "재발송 (45초 후)" text-slate-500 disabled
  가능 시: "인증 이메일 재발송" text-cyan-400

← 로그인으로 돌아가기
─────────────────────────────────────────────────────────────────
```

---

## 8. 대시보드 메인 (기준 디자인)

**URL**: `/dashboard`

```
디자인 프롬프트:
─────────────────────────────────────────────────────────────────
레이아웃: 사이드바(w-64) + 메인 콘텐츠 (flex-1)
메인 배경: bg-[#0A0E1A]
패딩: p-6 lg:p-8

────────────────────────────────
[1] KPI 카드 4개 — grid grid-cols-2 lg:grid-cols-4 gap-4
────────────────────────────────
각 카드 디자인:
  bg-[#0F1629] border border-[rgba(0,212,255,0.12)] rounded-xl p-5

  [아이콘]
    w-10 h-10 rounded-lg
    색상별: 총자산=cyan, 진단완료=blue, 취약점=red, 명세서=emerald
    bg-{color}-500/10 border border-{color}-500/20
    아이콘 text-{color}-400

  [수치] text-2xl font-bold font-mono text-white
  [라벨] text-xs text-slate-500 mt-1 uppercase tracking-wide
  [변화량] text-xs mt-2
    ▲ text-emerald-400 (증가)
    ▼ text-red-400 (감소)

────────────────────────────────
[2] 최근 진단 목록 — 2/3 너비
────────────────────────────────
카드: bg-[#0F1629] border ... rounded-xl

헤더:
  좌: "최근 진단" text-white font-semibold
  우: "전체 보기 →" text-cyan-400 text-sm

테이블:
  thead: border-b border-[rgba(255,255,255,0.05)]
          th text-slate-500 text-xs uppercase tracking-wide
  tbody: divide-y divide-[rgba(255,255,255,0.03)]
          tr hover:bg-[#161E35] transition-colors

  컬럼: 자산명 | 유형 배지 | 상태 배지 | 취약점 수 | 날짜 | 액션

────────────────────────────────
[3] 알림 목록 — 1/3 너비
────────────────────────────────
  카드 상단: "최근 알림" + "전체 보기 →"

  각 알림 아이템:
    flex gap-3 px-4 py-3 hover:bg-[#161E35]
    border-b border-[rgba(255,255,255,0.03)]

    아이콘 원형 (유형별 색상)
    제목 text-white text-sm font-medium
    시간 text-slate-500 text-xs
    미읽음: 좌측 3px 사이언 보더

────────────────────────────────
[4] 플랜 현황 배너 (Free 이용자만)
────────────────────────────────
  bg-gradient-to-r from-amber-500/10 to-orange-500/10
  border border-amber-500/20 rounded-xl p-4
  텍스트: "Free 플랜: 진단 1/1 사용됨"
  오른쪽: "Pro로 업그레이드" 버튼
─────────────────────────────────────────────────────────────────
```

---

## 9. 자산 관리 페이지

**URL**: `/dashboard/assets`

```
디자인 프롬프트:
─────────────────────────────────────────────────────────────────
[페이지 헤더]
  좌: "자산 관리" h2 + "등록된 서버 및 네트워크 자산" 부제
  우: "+ 자산 등록" Primary 버튼

[필터 바]
  bg-[#0F1629] rounded-xl p-4 mb-6 flex gap-3
  - 검색 input (돋보기 아이콘 내장)
  - 유형 select (전체 / Linux / Windows / Network / DB)
  - 상태 select (전체 / 활성 / 비활성)

[자산 카드 그리드] — grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4

각 자산 카드:
  bg-[#0F1629] border rounded-xl p-5 hover:border-[rgba(0,212,255,0.3)]
  hover:shadow-[0_0_20px_rgba(0,212,255,0.08)] transition-all

  [카드 상단]
    좌: 유형 아이콘 w-10 h-10 rounded-lg bg-{color}/10
        Linux=cyan, Windows=blue, Network=purple, DB=amber
    우: 상태 배지 (활성=emerald / 비활성=slate) + 옵션 메뉴 (⋮)

  자산명: text-white font-semibold text-base mt-3
  IP 주소: text-slate-500 text-xs font-mono
  OS 정보: text-slate-500 text-xs

  [구분선]

  [하단 스탯]
    마지막 진단: text-slate-400 text-xs
    취약점: 🔴 위험 n / 🟡 주의 n / 🟢 양호 n
             text-xs font-mono

  [액션 버튼 그룹]
    "진단 시작" Primary sm + "편집" Ghost sm + "삭제" Ghost sm (text-red-400)

Free 플랜 잠금 오버레이 (2번째 자산부터):
  opacity-40 pointer-events-none
  오버레이: absolute inset-0 rounded-xl backdrop-blur-sm
            bg-[#0A0E1A]/60
            중앙에: 🔒 + "Pro 플랜에서 사용 가능"
─────────────────────────────────────────────────────────────────
```

---

## 10. 자산 등록·편집 페이지

**URL**: `/dashboard/assets/new` | `/dashboard/assets/{id}/edit`

```
디자인 프롬프트:
─────────────────────────────────────────────────────────────────
레이아웃: 중앙 정렬 max-w-2xl

카드: bg-[#0F1629] border rounded-2xl p-8

[헤더]
  ← 뒤로가기 (Ghost 버튼)
  "자산 등록" / "자산 편집" h2

[유형 선택 그리드] — 먼저 선택
  grid grid-cols-2 md:grid-cols-4 gap-3

  각 유형 카드:
    border border-[rgba(0,212,255,0.1)] rounded-xl p-4 text-center cursor-pointer
    hover:border-[rgba(0,212,255,0.3)] hover:bg-[#161E35]
    선택 시: border-cyan-500 bg-cyan-500/10
              체크 배지: absolute top-2 right-2 w-5 h-5 bg-cyan-500 rounded-full
    아이콘 (크게) + 유형명 text-sm

[폼 필드] — 유형 선택 후 아래 표시
  - 자산명 * (input)
  - IP 주소 / 호스트명 (input)
  - OS 정보 (input, placeholder 예시 표시)
  - 설명 (textarea 3행)

[버튼 그룹] 우측 정렬
  취소 (Ghost) + 등록하기 (Primary)
─────────────────────────────────────────────────────────────────
```

---

## 11. 진단 목록 페이지

**URL**: `/dashboard/diagnostics`

```
디자인 프롬프트:
─────────────────────────────────────────────────────────────────
[페이지 헤더]
  좌: "진단 관리"
  우: "+ 새 진단 시작" Primary 버튼

[상태별 탭 필터]
  탭: 전체 | 완료 | 진행중 | 대기 | 실패
  활성 탭: text-cyan-400 border-b-2 border-cyan-400
  비활성: text-slate-500 hover:text-slate-300

[진단 목록 테이블]
  bg-[#0F1629] border rounded-xl overflow-hidden

  thead: bg-[#161E35] border-b border-[rgba(255,255,255,0.05)]
  tr: hover:bg-[#161E35] border-b border-[rgba(255,255,255,0.03)]

  컬럼:
    자산명 / 유형 배지 / 상태 배지 / 취약점(위험/주의/양호) /
    진단 일시 / 소요시간 / 액션(결과보기/보고서)

  취약점 수 표시:
    🔴 n개  🟡 n개  🟢 n개  (color-coded, font-mono text-xs)

[진행중 진단 실시간 상태] (있을 경우)
  bg-blue-500/10 border border-blue-500/20 rounded-xl p-4 mb-4
  진행률 바 + 현재 단계 텍스트 + 예상 완료 시간

[페이지네이션]
  중앙 정렬 flex gap-2 mt-6
  페이지 버튼: bg-[#0F1629] border rounded-lg w-9 h-9
  현재: bg-cyan-500/20 border-cyan-500/30 text-cyan-400
─────────────────────────────────────────────────────────────────
```

---

## 12. 진단 실행 (5단계 위저드)

**URL**: `/dashboard/diagnostics/new`

```
디자인 프롬프트:
─────────────────────────────────────────────────────────────────
레이아웃: max-w-3xl mx-auto

[상단 스텝 인디케이터]
  flex items-center justify-between mb-8

  각 스텝:
    원형 번호: w-9 h-9 rounded-full border-2
    완료: bg-cyan-500 border-cyan-500 text-white ✓
    현재: border-cyan-500 bg-cyan-500/10 text-cyan-400
    미완료: border-slate-700 bg-[#0F1629] text-slate-600

  스텝 간 연결선:
    h-0.5 flex-1 mx-2
    완료 구간: bg-cyan-500
    미완료: bg-slate-700

  스텝명 라벨: text-xs text-slate-500 mt-1 (원형 아래)

────────────────────────────────
[Step 1] 자산 선택
────────────────────────────────
카드 제목: "진단할 자산을 선택하세요"

자산 목록 (라디오 버튼 방식):
  각 자산 행:
    border rounded-xl p-4 cursor-pointer
    선택 시: border-cyan-500 bg-cyan-500/5
    hover: border-[rgba(0,212,255,0.3)] bg-[#161E35]

    라디오 원형 (좌) + 자산 아이콘 + 자산명 + IP + OS
    우측: 마지막 진단일 / 취약점 수

────────────────────────────────
[Step 2] 스크립트 다운로드
────────────────────────────────
선택된 자산 요약 카드 (상단)

스크립트 정보 박스:
  bg-[#161E35] border border-[rgba(0,212,255,0.1)] rounded-xl p-6

  파일명: text-cyan-400 font-mono text-lg
  버전: v2.0.1 배지 / 크기 / 업데이트일

  다운로드 버튼: Primary Large "📥 스크립트 다운로드"
  다운로드 완료 시: ✅ 배지로 전환

실행 방법 안내:
  배경: bg-[#0A0E1A] border rounded-xl p-5
  탭: Linux | Windows | Network

  코드 블록:
    bg-[#070B14] border border-[rgba(0,212,255,0.08)] rounded-lg p-4
    font-mono text-sm text-emerald-400
    우측 상단: 복사 버튼 (아이콘, 클릭 시 ✓ + "복사됨" toast)

────────────────────────────────
[Step 3] 결과 파일 업로드
────────────────────────────────
드래그앤드롭 존:
  border-2 border-dashed border-[rgba(0,212,255,0.2)] rounded-2xl p-12
  hover(드래그오버): border-cyan-500 bg-cyan-500/5
  text-center

  아이콘: ☁️ Upload 아이콘 (text-slate-600 text-5xl)
  텍스트: "파일을 드래그하거나 클릭하여 업로드"
  허용 형식: "지원 형식: .json .txt .log (최대 50MB)"
  text-slate-500 text-sm

업로드 완료 상태:
  파일명 + 파일 크기 + 진행률 바 + 삭제 버튼

────────────────────────────────
[Step 4] AI 분석 (자동 처리)
────────────────────────────────
애니메이션 로딩 화면:
  중앙 원형 spinner (사이언 색상)
  "AI가 분석 중입니다..." text-white text-xl font-semibold

  단계별 진행 목록 (순차 완료 애니메이션):
    ✅ 파일 파싱 완료
    ✅ 취약점 항목 분류 중...
    ⏳ ISMS-P 항목 매핑 중... (현재 단계)
    ⬜ 위험도 산정
    ⬜ 보고서 생성

  예상 시간: "약 30–60초 소요" text-slate-500 text-sm

────────────────────────────────
[Step 5] 완료
────────────────────────────────
성공 아이콘: 초록 체크 애니메이션 (scale-in)

요약 카드:
  bg-[#0F1629] border border-emerald-500/20 rounded-xl p-6
  ┌─────────────────────────────┐
  │ 분석 완료                   │
  │ ─────────────────────────── │
  │ 발견된 취약점: 총 12개       │
  │ 🔴 위험: 3  🟡 주의: 7     │
  │ 🟢 양호: 2                  │
  │ ISMS-P 매핑: 8개 항목 관련  │
  └─────────────────────────────┘

버튼 그룹:
  "📄 상세 결과 보기" Primary
  "📑 보고서 다운로드" Secondary (Pro+)

────────────────────────────────
[하단 네비게이션 버튼]
────────────────────────────────
좌: "← 이전" Ghost
우: "다음 →" Primary / "완료" Primary (마지막 스텝)
─────────────────────────────────────────────────────────────────
```

---

## 13. 진단 결과 상세 페이지

**URL**: `/dashboard/diagnostics/{id}`

```
디자인 프롬프트:
─────────────────────────────────────────────────────────────────
[상단 요약 배너]
  bg-[#0F1629] border rounded-2xl p-6

  좌: 자산명 + OS + IP + 진단일시
  우: 위험도 수치 (도넛 차트 small)
      🔴 위험 3 / 🟡 주의 7 / 🟢 양호 2

  액션: "보고서 생성" Primary / "PDF 다운로드" Secondary

[2컬럼 레이아웃]

[좌 — 취약점 목록] 2/3 너비
  필터 탭: 전체 | 위험 | 주의 | 양호 | ISMS연관

  각 취약점 아이템:
    bg-[#0F1629] border rounded-xl p-5 mb-3

    상단: 위험도 배지 (RED/MEDIUM/LOW) + 항목 코드 (font-mono)
    제목: text-white font-semibold
    설명: text-slate-400 text-sm mt-2

    [접기/펼치기 Accordion]
    펼치면:
      - 발견 내용 (코드블록)
      - ISMS-P 연관 항목: 배지 나열
      - 조치 방안 (Free: 🔒 잠금 / Pro: 전체 텍스트)

[우 — 사이드 패널] 1/3 너비

  ISMS-P 매핑 현황 카드:
    연관된 ISMS-P 항목 칩 나열
    클릭 시 운영명세서 페이지 이동

  위험도 분포 차트 (막대 차트)

  조치 현황:
    ✅ 완료 / ⏳ 진행중 / ⬜ 미착수
    체크리스트 형태
─────────────────────────────────────────────────────────────────
```

---

## 14. 보고서 목록·상세 페이지

**URL**: `/dashboard/reports`

```
디자인 프롬프트:
─────────────────────────────────────────────────────────────────
[목록 페이지]

[헤더] "보고서" + "보고서 생성" 버튼

[보고서 카드 그리드] grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4

각 카드:
  bg-[#0F1629] border rounded-xl p-5
  hover:border-[rgba(0,212,255,0.3)]

  [미리보기 섬네일 영역]
    h-32 bg-[#161E35] rounded-lg flex items-center justify-center
    📄 아이콘 + 유형 텍스트 (취약점/Gap분석/ISMS)

  보고서 유형 배지 + 생성일
  제목: text-white font-semibold mt-3

  [하단 버튼 그룹]
    "열기" Ghost sm / "PDF" Secondary sm / "공유" Ghost sm

  Free 플랜 잠금: 전체 카드 opacity-50 + 잠금 오버레이

────────────────────────────────
[상세 페이지] /dashboard/reports/{id}
────────────────────────────────

[상단 헤더]
  ← 목록으로 / 제목 / PDF 다운로드 버튼

[보고서 뷰어]
  bg-white rounded-2xl shadow-2xl p-8 max-w-4xl mx-auto
  (보고서 내용은 흰 배경으로 출력용 디자인)

  Enterprise 화이트라벨:
    상단에 고객사 로고 + 회사명
─────────────────────────────────────────────────────────────────
```

---

## 15. ISMS-P Gap 분석 페이지

**URL**: `/dashboard/gap-analysis` (Pro+)

```
디자인 프롬프트:
─────────────────────────────────────────────────────────────────
[상단 충족률 요약] 3컬럼

  충족: bg-emerald-500/10 border-emerald-500/20 text-emerald-400
  부분충족: bg-amber-500/10 border-amber-500/20 text-amber-400
  미충족: bg-red-500/10 border-red-500/20 text-red-400

  각 카드: 수치(font-mono text-3xl) + 라벨 + 항목 수

[2컬럼]

[좌] 카테고리별 충족률 차트
  수평 막대 차트 (Recharts)
  각 ISMS-P 카테고리별 충족률 %
  막대: bg-gradient-to-r from-cyan-500 to-blue-500

[우] 미충족 항목 우선순위 목록
  위험도 + 카테고리 + 항목명 + [명세서 작성] 버튼
  "[명세서 작성]" → /dashboard/isms-specs/{controlId}/edit 이동
─────────────────────────────────────────────────────────────────
```

---

## 16. 운영명세서 관리 페이지

**URL**: `/dashboard/isms-specs` (Pro+)

```
디자인 프롬프트:
─────────────────────────────────────────────────────────────────
[상단 통계 카드 4개]
  승인됨 / 검토중 / 작성중 / 미작성
  각각 해당 색상(emerald/blue/amber/slate)

[2컬럼 레이아웃]

[좌 1/3] 항목 트리 네비게이션

  bg-[#0F1629] border rounded-xl h-full overflow-y-auto

  카테고리 헤더:
    px-4 py-3 flex items-center justify-between cursor-pointer
    hover:bg-[#161E35]
    ▶/▼ 아코디언 토글 아이콘

  항목 아이템:
    pl-8 pr-4 py-2.5 flex items-center gap-2 cursor-pointer
    hover:bg-[#161E35]

    상태 아이콘 (왼쪽):
      ✅ emerald / ⏳ blue / 📝 amber / ⬜ slate / ❌ red
    항목 코드: font-mono text-xs text-slate-500
    항목명: text-sm text-slate-300
    선택 시: bg-cyan-500/10 border-l-2 border-cyan-500 text-cyan-400

[우 2/3] 항목 상세 / 명세서 미리보기

  선택 전: 항목을 선택해주세요 (빈 상태 일러스트)

  선택 후:
    항목명 + 인증기준 번호 + 상태 배지
    인증기준 텍스트 박스 (읽기 전용, bg-[#161E35] border rounded p-4)
    현재 입력 내용 요약 (있을 경우)
    [명세서 작성/편집] Primary 버튼
    [검토 요청] Secondary 버튼 (임시저장 상태에서만)
─────────────────────────────────────────────────────────────────
```

---

## 17. 운영명세서 입력·편집 페이지

**URL**: `/dashboard/isms-specs/{controlId}/edit`

```
디자인 프롬프트:
─────────────────────────────────────────────────────────────────
레이아웃: max-w-4xl mx-auto

[페이지 헤더]
  ← 운영명세서 목록으로
  항목 코드 + 항목명 (text-white text-xl font-bold)
  상태 배지 + 버전 배지 (v2)

[2컬럼 레이아웃]

[좌 — 메인 입력 폼] 3/5 너비

  인증기준 참조 박스:
    bg-blue-500/10 border border-blue-500/20 rounded-lg p-4 mb-6
    라벨: "📋 ISMS-P 인증기준 (참고용)" text-blue-400 text-xs
    내용: text-slate-300 text-sm leading-relaxed

  폼 섹션들 (각각 카드로 구분):

  ① 이행 현황 *
    라디오 그룹 (가로 배치):
      완전이행 | 부분이행 | 미이행 | 해당없음
      선택 시: border-cyan-500 bg-cyan-500/5 text-cyan-400

  ② 현황 설명 *
    textarea 6행
    우측 하단: 글자 수 카운터 text-slate-500 text-xs

  ③ 이행 증거 및 방법
    textarea 4행

  ④ 담당 부서/담당자 (input 2개, 같은 행)

  ⑤ 관련 문서 번호 (tag input)
    입력 후 Enter → 태그 칩 생성
    칩: bg-[#1E2A45] text-cyan-400 text-xs px-2 py-1 rounded
        × 삭제 버튼

  ⑥ 개선 계획 (부분/미이행 시 표시)
    textarea + 완료 예정일 date picker

  ⑦ 검토 주기
    마지막 검토일 + 다음 검토일 date picker

  증적 파일 첨부:
    드래그앤드롭 존 (소형)
    첨부 파일 목록 (파일명 + 크기 + 삭제)

  관리자 검토 의견 (제출 후 표시):
    bg-[#161E35] border border-[rgba(255,255,255,0.05)] rounded-lg p-4
    라벨: "👤 관리자 검토 의견"
    승인: border-emerald-500/30 bg-emerald-500/5
    반려: border-red-500/30 bg-red-500/5

[우 — 사이드 패널] 2/5 너비

  진행 상태 카드:
    현재 상태 / 버전 히스토리 목록

  제출 버튼 카드:
    [임시저장] Secondary 풀너비
    [검토 요청 제출] Primary 풀너비
    제출 전 안내: "제출 후에는 관리자 검토 전까지 수정이 제한됩니다."
                  text-amber-400 text-xs

  버전 히스토리:
    v1 (2026-03-01) — 반려
    v2 (2026-05-20) — 검토중
─────────────────────────────────────────────────────────────────
```

---

## 18. 팀 관리 페이지

**URL**: `/dashboard/team` (Pro+)

```
디자인 프롬프트:
─────────────────────────────────────────────────────────────────
[헤더] "팀 관리" + "멤버 초대" Primary 버튼

[플랜 한도 바]
  bg-[#0F1629] border rounded-xl p-4 mb-6
  "팀 멤버: 2/3명 사용 중" (Pro 기준)
  진행 바: h-2 bg-[#161E35] rounded → bg-cyan-500 w-2/3

[멤버 테이블]
  avatar + 이름 + 이메일 + 역할 배지 + 상태 배지 + 초대일 + 액션

  역할 배지: 관리자=cyan / 멤버=slate / 보기전용=gray
  상태: 활성=emerald / 초대중=amber (점선 border)

[초대 모달]
  bg-[#0F1629] border rounded-2xl p-6 max-w-md
  이메일 입력 + 역할 선택 + 초대 버튼
─────────────────────────────────────────────────────────────────
```

---

## 19. 계정 설정 페이지

**URL**: `/dashboard/settings`

```
디자인 프롬프트:
─────────────────────────────────────────────────────────────────
[탭 네비게이션]
  수평 탭: 프로필 | 보안 | 알림 | 연동

[탭 1] 프로필
  아바타 편집 (원형, 이니셜 또는 업로드)
  이름, 회사명, 이메일(변경불가 표시), 전화번호
  [저장] 버튼

[탭 2] 보안
  현재 비밀번호 / 새 비밀번호 / 비밀번호 확인
  2FA 활성화 토글 (선택)
  활성 세션 목록 (디바이스, 마지막 접속, 종료 버튼)

[탭 3] 알림
  토글 스위치 그룹:
    ✅ 진단 완료 알림 — 이메일 / 인앱
    ✅ 운영명세서 검토 결과 — 이메일 / 인앱
    ✅ 구독 만료 알림 — 이메일 / 인앱
    ☑️ 마케팅 이메일 — 이메일

  토글 스위치: 활성=bg-cyan-500 / 비활성=bg-slate-700

[탭 4] 연동
  API 키 섹션 (Enterprise):
    API 키 표시 (마스킹) + 복사 + 재발급
  텔레그램 연동 (알림 수신용)
─────────────────────────────────────────────────────────────────
```

---

## 20. 요금제·결제 관리 페이지

**URL**: `/dashboard/billing`

```
디자인 프롬프트:
─────────────────────────────────────────────────────────────────
[현재 플랜 카드]
  bg-gradient-to-r from-[#0F1629] to-[#161E35]
  border border-cyan-500/20 rounded-2xl p-6

  플랜명 + 금액 + 갱신일
  사용량 요약: 자산 1/1 | 진단 1/1 (Free)
  [업그레이드] Primary 버튼

[결제 히스토리]
  테이블: 날짜 / 플랜 / 금액 / 상태 / 영수증

[플랜 카드 비교] (미니 버전, pricing-comparison 참고)
─────────────────────────────────────────────────────────────────
```

---

## 21. 공지사항 목록 페이지 — 기능 추가

**URL**: `/notices` (비로그인 접근 가능) | `/dashboard/notices` (로그인 후)

**🔧 변경사항**: 랜딩 홈에서도 최신 공지 프리뷰 표시, 비로그인 이용자도 전체 열람 가능

```
디자인 프롬프트:
─────────────────────────────────────────────────────────────────
[접근 방식]
  - /notices 경로는 공개 접근 허용 (공개 레이아웃 사용)
  - 로그인 여부와 무관하게 공지사항 목록·상세 전체 열람 가능
  - 사이드바는 로그인 상태일 때만 표시

[공개 레이아웃 적용 시] (비로그인)
  상단: 공개 네비게이션 바 (2-1 컴포넌트)
  하단: 공통 푸터 (2-7 컴포넌트)

[랜딩 홈 공지사항 프리뷰 섹션] — 섹션 3과 CTA 섹션 사이 삽입

  섹션 타이틀: "📢 공지사항"
  우측: "전체 보기 →" text-cyan-400 /notices 링크

  최신 공지 3건 가로 카드:
    bg-[#0F1629] border rounded-xl p-5
    분류 배지 (공지/업데이트/점검) + 날짜
    제목 text-white font-semibold
    요약 text-slate-400 text-sm (2줄 truncate)
    "자세히 보기" text-cyan-400 text-xs

────────────────────────────────
[공지사항 목록 페이지] /notices
────────────────────────────────
배경: 공개 레이아웃 (랜딩과 동일한 bg-[#0A0E1A])
메인 컨텐츠: max-w-4xl mx-auto py-12 px-4

페이지 헤더:
  "📢 공지사항" text-white text-3xl font-bold
  부제: "CERT SecuAudit 서비스 업데이트 및 주요 안내사항" text-slate-400

[분류 필터 탭]
  전체 | 공지 | 업데이트 | 점검 | 보안
  탭 스타일: pill 형태 (기본=Ghost, 선택=bg-cyan-500/20 text-cyan-400 border-cyan-500/30)

[상단 고정 공지] (중요 공지 1건)
  bg-amber-500/10 border border-amber-500/30 rounded-xl p-5 mb-6
  📌 핀 아이콘 + "중요 공지" 배지
  제목 + 요약

[일반 공지 목록]
  각 행: bg-[#0F1629] border rounded-xl p-5 mb-3
          hover:border-[rgba(0,212,255,0.3)] cursor-pointer

  ┌─────────────────────────────────────────────────────┐
  │  [분류배지]  [날짜]                                  │
  │  제목 text-white font-semibold                      │
  │  요약 text-slate-400 text-sm (2줄 truncate)         │
  │  [태그들]              [📺 YouTube] [→ 자세히 보기]  │
  └─────────────────────────────────────────────────────┘

  YouTube 링크 포함 공지:
    📺 배지 추가: bg-red-500/15 border-red-500/30 text-red-400 text-xs
    "영상 포함" 텍스트
─────────────────────────────────────────────────────────────────
```

---

## 22. 공지사항 상세 페이지 — 유튜브 웹뷰

**URL**: `/notices/{id}` | `/dashboard/notices/{id}`

**🔧 변경사항**: 유튜브 링크를 외부 링크가 아닌 인앱 임베드 플레이어로 표시

```
디자인 프롬프트:
─────────────────────────────────────────────────────────────────
레이아웃: max-w-3xl mx-auto py-10 px-4

[뒤로가기] ← 목록으로

[공지 헤더]
  분류 배지 + 날짜 + 작성자(관리자)
  제목: text-white text-2xl font-bold mt-3
  태그 칩 나열

[구분선]

[공지 본문]
  prose 영역: text-slate-300 leading-relaxed

  일반 텍스트: text-slate-300
  제목(h2): text-white text-xl font-bold mt-6 mb-3
  볼드: text-white font-semibold
  링크: text-cyan-400 hover:underline

  코드 인라인: bg-[#161E35] text-emerald-400 px-1.5 py-0.5 rounded font-mono text-sm
  코드 블록: bg-[#0A0E1A] border rounded-lg p-4 font-mono text-sm text-emerald-400

────────────────────────────────
[유튜브 임베드 웹뷰] ★ 핵심 기능
────────────────────────────────
  공지 본문 내 YouTube URL 감지 방법:
    - youtu.be/{id}
    - youtube.com/watch?v={id}
    - youtube.com/embed/{id}
  → URL을 파싱하여 Video ID 추출
  → <iframe> 임베드로 인라인 렌더링

  임베드 컨테이너:
    bg-[#0A0E1A] border border-[rgba(0,212,255,0.15)] rounded-2xl
    overflow-hidden my-6

    [상단 배지 헤더]
      bg-red-600/20 border-b border-red-500/20
      px-4 py-2 flex items-center gap-2
      📺 YouTube 아이콘 (text-red-400)
      "영상으로 보기" text-slate-300 text-sm

    [iframe 영역]
      aspect-ratio: 16/9 (padding-top: 56.25%)
      position: relative
      iframe:
        position: absolute inset-0
        width: 100% height: 100%
        src: "https://www.youtube.com/embed/{videoId}?rel=0&modestbranding=1"
        allow: "accelerometer; autoplay; clipboard-write; encrypted-media;
                gyroscope; picture-in-picture"
        allowFullScreen
        loading: "lazy"

    [하단 영상 정보] (선택)
      YouTube Data API로 제목/채널명 표시 (API 키 있을 경우)
      없을 경우: 링크만 표시 "YouTube에서 보기 →" text-red-400

  ★ 구현 방식 (Next.js 컴포넌트):

  ```tsx
  // components/YoutubeEmbed.tsx
  export function YoutubeEmbed({ videoId }: { videoId: string }) {
    return (
      <div className="rounded-2xl overflow-hidden border border-red-500/20 bg-[#0A0E1A] my-6">
        <div className="flex items-center gap-2 px-4 py-2 bg-red-600/10 border-b border-red-500/15">
          <span className="text-red-400 text-sm font-medium">📺 YouTube 영상</span>
        </div>
        <div className="relative" style={{ paddingTop: '56.25%' }}>
          <iframe
            className="absolute inset-0 w-full h-full"
            src={`https://www.youtube.com/embed/${videoId}?rel=0&modestbranding=1`}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            loading="lazy"
          />
        </div>
      </div>
    );
  }
  ```

  ★ 본문 파서:
    공지 본문을 렌더링 시 정규식으로 YouTube URL 감지
    → YoutubeEmbed 컴포넌트로 교체
    → 나머지 텍스트는 일반 렌더링

────────────────────────────────
[하단 네비게이션]
────────────────────────────────
  ← 이전 공지   |   다음 공지 →
  텍스트: text-slate-500 text-sm / hover:text-cyan-400

[공유 버튼]
  우측 하단 고정 (sticky) 또는 헤더 우측
  링크 복사 / 텔레그램 공유
─────────────────────────────────────────────────────────────────
```

---

## 23. 관리자 대시보드

**URL**: `/admin`

```
디자인 프롬프트:
─────────────────────────────────────────────────────────────────
레이아웃: 좌 사이드바(w-56) + 우 메인
배경: bg-[#070B14] (이용자 대시보드보다 더 어둡게)
사이드바 배경: bg-[#0A0E1A] border-r border-[rgba(255,255,255,0.05)]

[어드민 사이드바 메뉴]
  🏠 대시보드          /admin
  👥 이용자 관리        /admin/users
  🔍 진단 현황          /admin/diagnostics
  📝 명세서 검토        /admin/isms-specs
  💳 구독 관리          /admin/subscriptions
  📢 공지사항 관리      /admin/notices
  🔔 알림 발송          /admin/notifications
  🖥️ 스크립트 관리     /admin/scripts
  ⚙️ 시스템 설정        /admin/settings (SUPER_ADMIN만)

[ADMIN 배지]
  사이드바 상단 "ADMIN PANEL" 라벨
  bg-red-500/20 text-red-400 text-xs uppercase

[KPI 카드 4개]
  총 이용자 / 활성 Pro+ / 오늘 진단 / 미검토 명세서

  미검토 명세서 카드:
    숫자 > 0 이면: border-amber-500/30 + 애니메이션 pulse

[차트 영역 2컬럼]
  좌: 이용자 증가 추이 (LineChart)
  우: 플랜별 분포 (PieChart)

[알림 목록] 하단 전체 너비
  최신 활동 타임라인 (가입, 결제, 명세서 제출, 진단 완료)
─────────────────────────────────────────────────────────────────
```

---

## 24. 관리자 이용자 관리

**URL**: `/admin/users`

```
디자인 프롬프트:
─────────────────────────────────────────────────────────────────
[검색·필터 바]
  bg-[#0F1629] rounded-xl p-4 mb-4 grid grid-cols-4 gap-3
  검색(이름/이메일) | 플랜 필터 | 상태 필터 | 가입일 범위

[이용자 테이블]
  thead: bg-[#0A0E1A] sticky top-0
  컬럼: □(체크) | 이름 | 이메일 | 플랜배지 | 가입일 | 마지막로그인 | 상태 | 액션

  플랜 배지:
    FREE: bg-slate-700/50 text-slate-400
    PRO: bg-cyan-500/20 text-cyan-400 border-cyan-500/30
    ENTERPRISE: bg-purple-500/20 text-purple-400

  액션 드롭다운 (⋮):
    상세 보기 / 플랜 변경 / 이메일 발송 / 계정 정지

[일괄 액션 바] (체크박스 선택 시 상단에 표시)
  "{n}명 선택됨" + 이메일 발송 / 플랜 변경 버튼

────────────────────────────────
[이용자 상세] /admin/users/{id}
────────────────────────────────
2컬럼:
좌: 프로필 카드 + 구독 히스토리 + 관리자 메모
우: 자산 목록 + 진단 통계 + 운영명세서 현황

플랜 수동 변경:
  Select 드롭다운 + [변경 적용] 버튼
  bg-amber-500/10 border border-amber-500/20 rounded-lg p-4 (경고 박스)
─────────────────────────────────────────────────────────────────
```

---

## 25. 관리자 운영명세서 검토

**URL**: `/admin/isms-specs`

```
디자인 프롬프트:
─────────────────────────────────────────────────────────────────
[상단 탭]
  검토대기 (N건 배지) | 검토중 | 승인완료 | 반려

[검토 대기 목록 테이블]
  이용자명 | 항목코드 | 항목명 | 제출일 | 버전 | 우선도 | [검토하기]

────────────────────────────────
[검토 화면] /admin/isms-specs/{id}/review
────────────────────────────────
레이아웃: 좌 60% 내용 / 우 40% 검토 패널

[좌] 이용자 입력 내용
  항목 정보 헤더 (항목코드, 항목명, 이용자, 버전)
  인증기준 텍스트
  이행 현황 선택값 (읽기전용 배지)
  현황 설명 텍스트
  이행 증거 텍스트
  첨부 파일 목록 (클릭 시 미리보기/다운로드)

  이전 버전 히스토리 아코디언 (있을 경우)

[우] 검토 패널 — 스티키
  bg-[#0F1629] border rounded-2xl p-6 sticky top-6

  검토 결과 선택:
    라디오 카드:
      ✅ 승인: bg-emerald-500/5 border-emerald-500/30
      📋 조건부 승인: bg-amber-500/5 border-amber-500/30
      ❌ 반려: bg-red-500/5 border-red-500/30

  검토 의견:
    textarea (승인이든 반려든 필수)
    placeholder: "검토 의견을 입력하세요. (이용자에게 전달됩니다)"

  [검토 완료] Primary 버튼 풀너비
    → 클릭 시 확인 모달
    → 완료 시 이용자 알림 자동 발송

  이전 검토 이력 (있을 경우):
    border-t pt-4 mt-4
    날짜 / 검토자 / 결과 / 의견 요약
─────────────────────────────────────────────────────────────────
```

---

## 26. 관리자 공지사항 작성

**URL**: `/admin/notices` | `/admin/notices/new` | `/admin/notices/{id}/edit`

```
디자인 프롬프트:
─────────────────────────────────────────────────────────────────
[목록 페이지]
  [+ 공지 작성] Primary 버튼
  테이블: 제목 | 분류 | 게시일 | 상태(게시/비게시) | 액션(편집/삭제/게시토글)

────────────────────────────────
[작성/편집 페이지]
────────────────────────────────
카드: bg-[#0F1629] rounded-2xl p-8 max-w-4xl mx-auto

필드 구성:
  - 제목 * (input)
  - 분류 * (select): 공지 / 업데이트 / 점검 / 보안
  - 중요 공지 여부 (toggle switch): 활성 시 랜딩 상단 고정
  - 태그 (tag input)

본문 에디터:
  마크다운 에디터 (CodeMirror 또는 Tiptap)
  배경: bg-[#0A0E1A] border border-[rgba(0,212,255,0.1)] rounded-xl
  툴바: Bold / Italic / Link / 이미지 / YouTube 삽입

  ★ YouTube 삽입 버튼:
    툴바에 📺 유튜브 버튼 추가
    클릭 → 미니 모달: "YouTube URL 입력" input
    → 본문에 {youtube:videoId} 형태 마크업 삽입
    → 렌더링 시 YoutubeEmbed 컴포넌트로 변환

  미리보기 탭 (에디터/미리보기 토글):
    이용자가 보게 될 실제 화면 미리보기

게시 옵션:
  - 게시 상태: 즉시 게시 / 비공개
  - 게시일 예약 (date picker)

버튼: [임시저장] Secondary + [게시] Primary
─────────────────────────────────────────────────────────────────
```

---

## 27. 관리자 알림 발송

**URL**: `/admin/notifications`

```
디자인 프롬프트:
─────────────────────────────────────────────────────────────────
[발송 대상 선택]
  라디오 그룹:
    ○ 전체 이용자
    ○ 특정 플랜 선택 → select (Free / Pro / Enterprise)
    ○ 개별 이용자 → 이메일 검색

[알림 채널] 멀티 체크박스
  ☑ 인앱 알림  ☑ 이메일  ☑ 텔레그램 (관리자 채널)

[내용 작성]
  제목 input + 내용 textarea
  링크 첨부 (선택): URL input

[미리보기]
  인앱 알림 미리보기 박스
  이메일 템플릿 미리보기

[발송] Primary 버튼 + 확인 모달
  "n명에게 발송합니다. 계속하시겠습니까?"
─────────────────────────────────────────────────────────────────
```

---

## 28. 요금제 비교 페이지

**URL**: `/pricing-comparison`

```
디자인 프롬프트:
─────────────────────────────────────────────────────────────────
배경: bg-[#0A0E1A] (공개 레이아웃)
공개 네비게이션 바 + 공통 푸터 적용

페이지 헤더:
  "요금제 비교" text-white text-4xl font-bold text-center
  부제: "회사 규모와 요구사항에 맞는 최적의 플랜을 선택하세요."

[토글] 월간 / 연간 (연간 20% 할인 배지)
  bg-[#0F1629] rounded-full p-1
  활성 탭: bg-cyan-500/20 rounded-full

[요금제 카드 3개] — grid grid-cols-3 gap-6 mt-12

Free 카드:
  border border-[rgba(0,212,255,0.1)] rounded-2xl p-8

Pro 카드 (추천):
  border-2 border-cyan-500 rounded-2xl p-8
  shadow-[0_0_40px_rgba(0,212,255,0.2)]
  상단 배지: "가장 인기" bg-cyan-500 text-white text-xs px-3 py-1 rounded-full
            -mt-4 mx-auto 카드 밖으로 튀어나오게

Enterprise 카드:
  border border-purple-500/30 rounded-2xl p-8
  bg-gradient-to-b from-purple-500/5 to-transparent

각 카드 구조:
  플랜명: text-white font-bold text-2xl
  금액: text-white text-4xl font-bold font-mono
         "/월" text-slate-400 text-base
  원화 환산: text-slate-500 text-sm

  기능 목록:
    ✓ 항목: text-slate-300 text-sm flex items-center gap-2
            아이콘: text-emerald-400 (✓) / text-slate-600 (✗)

  CTA 버튼:
    Free: "현재 사용 중" disabled/Ghost
    Pro: "프로로 업그레이드" Primary
    Enterprise: "엔터프라이즈 구매" bg-purple-600 hover:bg-purple-500

[상세 기능 비교 테이블]
  bg-[#0F1629] border rounded-2xl overflow-hidden mt-16

  thead: bg-[#161E35] sticky
  카테고리 헤더 행: bg-[#0A0E1A] text-slate-500 text-xs uppercase
  교번 배경: 홀수행 bg-transparent / 짝수행 bg-[#161E35]/30

  ✓: text-emerald-400 CheckCircle 아이콘
  ✗: text-slate-700 XCircle 아이콘
  텍스트값: text-slate-300 text-sm

[맞춤 견적 CTA] (하단)
  bg-[#0F1629] border rounded-2xl p-8 text-center mt-8
─────────────────────────────────────────────────────────────────
```

---

## 29. 문의하기 페이지

**URL**: `/contact`

```
디자인 프롬프트:
─────────────────────────────────────────────────────────────────
배경: 공개 레이아웃

레이아웃: 2컬럼 max-w-5xl mx-auto py-16

[좌] 연락처 정보 카드들 (1/3)

  카드 1 — 텔레그램
    bg-[#229ED9]/10 border border-[#229ED9]/20 rounded-xl p-5
    텔레그램 아이콘 text-[#229ED9]
    "@certsecuaudit" text-[#229ED9] font-medium
    "가장 빠른 응답" 배지

  카드 2 — 이메일
    아이콘 + 이메일 주소 text-cyan-400

  카드 3 — 운영 시간
    📅 평일 09:00–18:00 (KST)
    🕐 영업일 기준 24시간 내 답변

[우] 온라인 문의 폼 (2/3)
  bg-[#0F1629] border rounded-2xl p-8

  이름 * / 이메일 * / 문의 유형 * (select) / 문의 내용 * (textarea 6행)
  [문의 제출] Primary 버튼 풀너비
─────────────────────────────────────────────────────────────────
```

---

## 30. 이용약관·개인정보처리방침

**URL**: `/terms` | `/privacy`

```
디자인 프롬프트:
─────────────────────────────────────────────────────────────────
배경: 공개 레이아웃

레이아웃: 2컬럼 (좌 사이드 목차 + 우 본문)

[좌] 목차 네비게이션 — sticky
  bg-[#0F1629] border rounded-xl p-4 max-w-xs
  각 조 항목 링크: text-slate-400 hover:text-cyan-400 text-sm

  현재 뷰포트 항목: text-cyan-400 border-l-2 border-cyan-400 pl-2

[우] 본문
  max-w-2xl
  h2 조: text-white text-xl font-bold border-b border-[rgba(0,212,255,0.1)] pb-2 mb-4
  p: text-slate-300 leading-relaxed text-sm mb-4
  li: text-slate-400 text-sm mb-2

시행일 배지:
  inline-block bg-cyan-500/10 border border-cyan-500/20 rounded px-3 py-1
  text-cyan-400 text-xs mb-6
─────────────────────────────────────────────────────────────────
```

---

## 31. Tailwind 전역 설정 및 컴포넌트 클래스

### 31-1. tailwind.config.ts 핵심 설정

```typescript
import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // 브랜드 색상
        brand: {
          cyan:    '#00D4FF',
          blue:    '#3B82F6',
          navy:    '#0F1629',
          dark:    '#0A0E1A',
          darker:  '#070B14',
          surface: '#161E35',
          hover:   '#1E2A45',
        },
      },
      fontFamily: {
        display: ['Rajdhani', 'Noto Sans KR', 'sans-serif'],
        body:    ['Inter', 'Noto Sans KR', 'sans-serif'],
        mono:    ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      boxShadow: {
        card:     '0 4px 24px rgba(0,0,0,0.4), 0 0 0 1px rgba(0,212,255,0.12)',
        glow:     '0 0 20px rgba(0,212,255,0.15)',
        'glow-lg':'0 0 40px rgba(0,212,255,0.2)',
        'glow-sm':'0 0 10px rgba(0,212,255,0.1)',
      },
      keyframes: {
        'fade-in': {
          '0%':   { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'pulse-glow': {
          '0%, 100%': { boxShadow: '0 0 10px rgba(0,212,255,0.1)' },
          '50%':      { boxShadow: '0 0 30px rgba(0,212,255,0.3)' },
        },
        'check-in': {
          '0%':   { transform: 'scale(0)', opacity: '0' },
          '70%':  { transform: 'scale(1.1)' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
      },
      animation: {
        'fade-in':    'fade-in 0.3s ease-out',
        'pulse-glow': 'pulse-glow 2s infinite',
        'check-in':   'check-in 0.4s cubic-bezier(0.34,1.56,0.64,1)',
      },
    },
  },
  plugins: [
    require('@tailwindcss/typography'),
    require('@tailwindcss/forms'),
  ],
};

export default config;
```

### 31-2. 재사용 컴포넌트 클래스 정의

```css
/* globals.css */

/* 카드 변형 */
.card-base     { @apply bg-[#0F1629] border border-[rgba(0,212,255,0.12)] rounded-xl shadow-card; }
.card-hover    { @apply card-base hover:border-[rgba(0,212,255,0.3)] hover:shadow-glow transition-all duration-200; }
.card-elevated { @apply bg-[#161E35] border border-[rgba(0,212,255,0.1)] rounded-xl; }

/* 배지 */
.badge-emerald { @apply bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-xs px-2 py-0.5 rounded-full; }
.badge-amber   { @apply bg-amber-500/15 text-amber-400 border border-amber-500/30 text-xs px-2 py-0.5 rounded-full; }
.badge-red     { @apply bg-red-500/15 text-red-400 border border-red-500/30 text-xs px-2 py-0.5 rounded-full; }
.badge-cyan    { @apply bg-cyan-500/15 text-cyan-400 border border-cyan-500/30 text-xs px-2 py-0.5 rounded-full; }
.badge-slate   { @apply bg-slate-500/15 text-slate-400 border border-slate-500/30 text-xs px-2 py-0.5 rounded-full; }
.badge-purple  { @apply bg-purple-500/15 text-purple-400 border border-purple-500/30 text-xs px-2 py-0.5 rounded-full; }

/* 텍스트 그라디언트 */
.text-gradient { @apply bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent; }

/* 구분선 */
.divider       { @apply border-t border-[rgba(255,255,255,0.05)]; }
.divider-cyan  { @apply border-t border-[rgba(0,212,255,0.12)]; }

/* 스크롤바 */
.custom-scrollbar {
  scrollbar-width: thin;
  scrollbar-color: rgba(0,212,255,0.2) transparent;
}
.custom-scrollbar::-webkit-scrollbar { width: 6px; }
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: rgba(0,212,255,0.2);
  border-radius: 3px;
}
.custom-scrollbar::-webkit-scrollbar-thumb:hover {
  background: rgba(0,212,255,0.4);
}
```

### 31-3. Google Fonts 임포트

```html
<!-- app/layout.tsx <head> -->
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
<link
  href="https://fonts.googleapis.com/css2?family=Rajdhani:wght@400;600;700&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&family=Noto+Sans+KR:wght@400;500;700&display=swap"
  rel="stylesheet"
/>
```

---

## 변경사항 요약 체크리스트

| 항목 | 변경 내용 | 페이지 | 상태 |
|------|-----------|--------|------|
| 랜딩 문구 제거 | "신뢰받는 기업", "KISA·중소벤처기업부" 배너 삭제 | `/` | ⬜ |
| 랜딩 문구 제거 | "⏰ 무료 플랜 영구 제공" 문구 삭제 | `/` | ⬜ |
| 공통 푸터 추가 | 4컬럼 푸터 전 공개 페이지 적용 | 전체 | ⬜ |
| 비밀번호 재설정 | 이메일 발송 → 관리자 문의 + 텔레그램 안내 | `/auth/forgot-password` | ⬜ |
| 텔레그램 봇 연동 | 비밀번호 문의 수신 시 텔레그램 알림 | API | ⬜ |
| 공지사항 공개 | 비로그인 이용자도 `/notices` 전체 열람 가능 | `/notices` | ⬜ |
| 랜딩 공지 프리뷰 | 랜딩 홈에 최신 공지 3건 섹션 추가 | `/` | ⬜ |
| YouTube 웹뷰 | 공지 본문 내 YouTube URL → iframe 임베드 렌더링 | `/notices/{id}` | ⬜ |
| 전체 디자인 통일 | 대시보드 디자인 시스템을 전 페이지에 적용 | 전체 | ⬜ |

---

*본 보고서는 CERT Security Lab (주서트) 내부 구현 가이드 문서입니다.*  
*문서 버전: v1.0 | 최종 수정: 2026-05-24*
