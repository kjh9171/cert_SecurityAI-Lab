# 디자인 정의서 (Design Definition)

플랫폼의 일관된 UI/UX 구축을 위한 디자인 시스템과 공통 컴포넌트 정책을 정의합니다.

## 1. 디자인 시스템 (Design System)

### 테마 및 컬러 팔레트 (Color Palette)
- **Primary Color**: 
  - `Cyan-500` (`#06b6d4`) / `Cyan-600` (`#0891b2`) - 핵심 액션 버튼, 링크 텍스트
  - `Blue-500` (`#3b82f6`) / `Blue-600` (`#2563eb`) - 인포메이션 배지 및 부가 UI 포인트
- **Background Color**: 
  - `Slate-950` (`#020617`) - 글로벌 페이지 배경 (다크 모드 메인)
  - `Slate-900` (`#0f172a`) - 카드 뷰 및 모달 배경
  - `Slate-800` (`#1e293b`) - 입력 폼(Input) 배경
- **Text Color**:
  - `White` (`#ffffff`) - 주요 타이틀
  - `Slate-300` (`#cbd5e1`) - 본문 텍스트
  - `Slate-400` (`#94a3b8`) - 부가 설명 텍스트, 비활성 요소
- **Status (Semantic Colors)**:
  - Success: `Green-500` (`#22c55e`)
  - Warning/Partial: `Yellow-500` (`#eab308`)
  - Error/No: `Red-500` (`#ef4444`)
  - Info: `Blue-400` (`#60a5fa`)

### 타이포그래피 (Typography)
- 시스템 기본 Sans-serif 폰트(Pretendard, Inter 등) 적용.
- `h1`: 24px (Bold)
- `h2`: 18px (Semi-Bold)
- `body`: 14px (Regular / Medium)
- `caption`: 12px (Regular)

## 2. 공통 UI 컴포넌트 가이드라인

### 레이아웃 및 여백 (Layout & Spacing)
- **Border Radius**: 컴포넌트 및 카드 테두리에 둥근 처리(`rounded-lg` 또는 `rounded-xl`)를 적용하여 부드러운 느낌을 부여.
- **Shadow**: `shadow-sm`, `shadow-md`를 활용해 깊이(Depth)감을 조절 (단, 다크 테마 시 테두리 색상(`border-slate-800`)으로 대비를 주는 방식을 우선 활용).

### 폼 요소 (Forms)
- Input, Select 박스는 배경색을 어둡게(`bg-slate-800`), 테두리를 미세하게(`border-slate-700`) 설정.
- Focus 상태일 경우 `focus:ring-cyan-500`, `focus:border-cyan-500`를 적용하여 명확한 상호작용 피드백 제공.

### 아이콘 체계 (Icons)
- **Lucide-react** 아이콘 라이브러리 사용.
- 액션 버튼이나 메뉴 항목 좌측에 `size={16}` ~ `size={20}`를 배치해 시인성을 높임.

### 차트 데이터 시각화 (Data Visualization)
- **Recharts** 컴포넌트를 표준으로 사용.
- Gap 분석과 같은 성숙도 데이터는 시인성을 높이기 위해 `RadarChart`(방사형)와 `BarChart`를 혼용.
- 차트 툴팁(Tooltip) 스타일은 `bg-slate-900`과 `border-slate-700`을 상속받아 일체감을 맞춤.

## 3. 다크모드 및 반응형 적용 정책
- 기본적으로 관리자(Admin) 페이지는 White/Light 테마를 혼용하여 데이터를 선명하게 확인할 수 있도록 설정 (`bg-slate-50`).
- 이용자(User) 랜딩 페이지, 로그인 등 서비스 전면부는 Dark 테마(`bg-slate-950`)를 채택하여 프리미엄 SaaS로서의 전문성을 강조.
- 모바일 호환을 위해 Tailwind의 `md:`, `lg:` 반응형 유틸리티 적극 활용 (Flex Wrap 및 Grid Columns 분할).
