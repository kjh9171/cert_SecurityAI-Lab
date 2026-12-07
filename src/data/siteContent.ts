/**
 * Landing page content.
 *
 * Every string that appears on the public landing page lives here so copy can
 * be revised without touching layout code. Keep the shapes typed and the
 * values free of markup.
 */

export type LinkAction = 'contact';

export interface NavItem {
  label: string;
  href?: string;
  action?: LinkAction;
}

export interface HeroDomain {
  index: string;
  ko: string;
  en: string;
}

export interface Pillar {
  index: string;
  category: string;
  title: string;
  summary: string;
  detail: string;
  href: string;
}

export interface ArchitectureStep {
  index: string;
  english: string;
  title: string;
  description: string;
}

export interface FooterLink {
  label: string;
  href?: string;
  action?: LinkAction;
}

export interface FooterColumn {
  title: string;
  links: FooterLink[];
}

export interface ContactCopy {
  eyebrow: string;
  title: string;
  description: string;
  fields: {
    company: { label: string; placeholder: string };
    name: { label: string; placeholder: string };
    email: { label: string; placeholder: string };
    message: { label: string; placeholder: string };
  };
  consent: string;
  privacyLinkLabel: string;
  finePrint: string;
  submit: string;
  submitting: string;
  successTitle: string;
  successBody: string;
  errorFallback: string;
  close: string;
}

export const navigation: NavItem[] = [
  { label: 'Vision', href: '#vision' },
  { label: 'Solutions', href: '#solutions' },
  { label: 'Architecture', href: '#architecture' },
  { label: 'Contact', action: 'contact' },
];

export const headerCopy = {
  login: '로그인',
  cta: '사업 및 제휴 문의',
  menu: 'MENU',
  close: 'CLOSE',
  accessHref: '#access',
} as const;

export const heroCopy = {
  overline: 'NEXT-GENERATION SECURITY GOVERNANCE',
  titleLines: ['보안은 주장이 아니라,', '증명이어야 한다.'],
  description:
    'KISA ISMS-P 기준에 맞춘 AI 보안 진단 플랫폼. 서버와 네트워크 자산을 한 번의 스캔으로 분석하고, 감사에 바로 쓰이는 증적으로 정리합니다.',
  primaryCta: { label: '무료로 진단 시작', href: '/auth/register' },
  secondaryCta: { label: '요금제 보기', href: '/pricing-comparison' },
  domains: [
    { index: '01', ko: '자동 취약점 진단', en: 'DIAGNOSTICS' },
    { index: '02', ko: 'ISMS-P 통제 매핑', en: 'COMPLIANCE' },
    { index: '03', ko: '증적·운영명세서', en: 'EVIDENCE' },
    { index: '04', ko: 'AI 위험 분석', en: 'INTELLIGENCE' },
  ] satisfies HeroDomain[],
  meta: {
    left: 'KISA ISMS-P ALIGNED',
    right: 'B2B / SECURITY SAAS',
    side: 'SCROLL TO EXPLORE / 001',
  },
} as const;

export const manifestoCopy = {
  index: '(01)',
  label: 'MANIFESTO',
  english: 'Security is a practice of evidence.',
  body: '보안은 한 번의 점검으로 끝나지 않습니다. 기준을 세우고, 측정하고, 증명하는 반복된 실천이 필요합니다. CERT SecurityAI Lab은 그 실천을 자동화된 진단과 축적된 증적으로 지원합니다.',
  footnote: 'CERT SecurityAI Lab / AI-assisted security assessment',
} as const;

export const solutionsCopy = {
  index: '(02)',
  label: 'SOLUTIONS',
  title: '네 개의 층위로 완성되는 보안 거버넌스',
  body: '진단에서 끝나지 않습니다. 결과를 통제 항목에 매핑하고, 증적으로 축적하고, 의사결정에 연결합니다.',
  viewMore: '자세히 보기',
} as const;

export const pillars: Pillar[] = [
  {
    index: '01',
    category: 'DIAGNOSE',
    title: '자동 취약점 진단',
    summary:
      '비침투성 오프라인 스크립트로 서버와 네트워크 자산을 점검하고, 결과를 AI가 위험도순으로 정리합니다.',
    detail:
      '계정 관리, 접근 통제, 서비스 관리, 로그와 암호화 설정을 KISA 기술적 보호조치 기준으로 확인합니다. 원본 결과는 그대로 보존되어 언제든 재검토할 수 있습니다.',
    href: '/scan',
  },
  {
    index: '02',
    category: 'MAP',
    title: 'ISMS-P 통제 매핑',
    summary:
      '진단 결과를 ISMS-P 통제 항목과 1:1로 연결하고, 갭 분석과 이행 현황을 한 화면에 모읍니다.',
    detail:
      '기술적 점검 결과가 인증 기준의 어느 항목에 대응하는지 추적합니다. 미흡 항목은 우선순위와 함께 다음 조치로 이어집니다.',
    href: '/gap',
  },
  {
    index: '03',
    category: 'ARCHIVE',
    title: '증적과 운영명세서',
    summary:
      '점검 결과, 조치 내역, 운영명세서를 한곳에 축적합니다. 감사 시점의 상태를 그대로 재현할 수 있습니다.',
    detail:
      '증적 파일은 비공개 스토리지에 보관되고 권한이 있는 사용자에게만 제공됩니다. 버전별 이력으로 변경 전후를 비교합니다.',
    href: '/manual',
  },
  {
    index: '04',
    category: 'GOVERN',
    title: 'AI 위험 분석과 의사결정',
    summary:
      '자산, 취약점, 통제 현황을 종합해 잔여 위험을 산출하고 경영진 보고에 필요한 결정을 정리합니다.',
    detail:
      '기술 담당자와 경영진이 같은 숫자를 보도록 위험을 하나의 언어로 정리합니다. 인증 대응과 투자 우선순위를 같은 화면에서 판단합니다.',
    href: '/risk-assessment',
  },
];

export const architectureCopy = {
  index: '(03)',
  label: 'ARCHITECTURE',
  title: '한 번의 스캔, 여섯 단계의 증명',
  body: '에이전트 설치 없이, 외부 접속 없이. 수집된 결과는 원본과 함께 보존됩니다.',
  specs: ['OFFLINE', 'NON-INTRUSIVE', 'KISA ISMS-P', 'AI-ASSISTED', 'TRACEABLE'],
} as const;

export const architectureSteps: ArchitectureStep[] = [
  {
    index: '01',
    english: 'ASSET REGISTRY',
    title: '자산 등록',
    description: '진단할 서버와 네트워크 자산을 식별하고 점검 범위를 정의합니다.',
  },
  {
    index: '02',
    english: 'SCRIPT ISSUE',
    title: '스크립트 발급',
    description: '자산 유형에 맞는 비침투성 진단 스크립트를 내려받습니다.',
  },
  {
    index: '03',
    english: 'OFFLINE EXECUTION',
    title: '오프라인 실행',
    description: '대상 인프라 내부에서 실행합니다. 외부 접속이나 에이전트 설치가 필요하지 않습니다.',
  },
  {
    index: '04',
    english: 'RESULT INTAKE',
    title: '결과 수집',
    description: '암호화된 결과를 업로드하면 원본과 함께 보존됩니다.',
  },
  {
    index: '05',
    english: 'ANALYSIS',
    title: 'AI 분석·매핑',
    description: '취약 요인을 ISMS-P 기술 항목과 연결해 분류합니다.',
  },
  {
    index: '06',
    english: 'REPORT & EVIDENCE',
    title: '보고서·증적',
    description: '완화 조치와 함께 감사용 보고서와 증적으로 출력합니다.',
  },
];

export const accessCopy = {
  index: '(04)',
  label: 'ACCESS',
  title: '이미 계정이 있습니까?',
  body: '진단 대시보드, 보고서, 운영명세서는 로그인 후 이용할 수 있습니다. 아직 계정이 없다면 같은 폼에서 바로 가입할 수 있습니다.',
  note: '가입 시 이메일 인증이 필요합니다.',
} as const;

export const noticesCopy = {
  index: '(05)',
  label: 'DISPATCH',
  title: '최근 공지',
  empty: '등록된 공지사항이 없습니다.',
  error: '공지사항을 불러오지 못했습니다.',
  all: '전체 보기',
  author: '운영자',
} as const;

export const ctaCopy = {
  english: 'Trust, documented.',
  korean: '보안 제안과 제휴를 기다립니다.',
  button: '사업 및 제휴 문의',
  email: 'gimjonghwan319@gmail.com',
} as const;

export const footerCopy = {
  statement: 'KISA ISMS-P 기준의 AI 보안 진단 플랫폼.',
  columns: [
    {
      title: 'PRODUCT',
      links: [
        { label: '주요 영역', href: '#solutions' },
        { label: '진단 아키텍처', href: '#architecture' },
        { label: '요금제', href: '/pricing-comparison' },
        { label: '온라인 교육', href: '/training' },
      ],
    },
    {
      title: 'COMPANY',
      links: [
        { label: '비전', href: '#vision' },
        { label: '공지사항', href: '/notices' },
        { label: '문의하기', action: 'contact' },
        { label: 'gimjonghwan319@gmail.com', href: 'mailto:gimjonghwan319@gmail.com' },
      ],
    },
    {
      title: 'LEGAL',
      links: [
        { label: '이용약관', href: '/terms' },
        { label: '개인정보처리방침', href: '/privacy' },
      ],
    },
    {
      title: 'ACCESS',
      links: [
        { label: '로그인', href: '#access' },
        { label: '회원가입', href: '/auth/register' },
        { label: '대시보드', href: '/dashboard' },
      ],
    },
  ] satisfies FooterColumn[],
  hours: '평일 09:00–18:00 KST',
  meta: 'KISA ISMS-P · AI SECURITY DIAGNOSTICS',
  rights: 'ALL RIGHTS RESERVED',
} as const;

export const contactCopy: ContactCopy = {
  eyebrow: 'CONTACT / PARTNERSHIP',
  title: '사업 및 제휴 문의',
  description: '제안 내용을 남겨주시면 영업일 기준 24시간 이내에 회신드립니다.',
  fields: {
    company: { label: '회사명', placeholder: '예: CERT SecurityAI Lab' },
    name: { label: '담당자명', placeholder: '성함을 입력해주세요' },
    email: { label: '업무용 이메일', placeholder: 'name@company.com' },
    message: { label: '문의 내용', placeholder: '제안 또는 문의 내용을 입력해주세요' },
  },
  consent: '개인정보 수집·이용에 동의합니다.',
  privacyLinkLabel: '처리방침 보기',
  finePrint: '문의 내용은 상담 목적으로만 사용되며, 개인정보처리방침에 따라 보관됩니다.',
  submit: '문의 보내기',
  submitting: '전송 중',
  successTitle: '문의가 접수되었습니다.',
  successBody: '영업일 기준 24시간 이내에 회신드립니다.',
  errorFallback: '문의 전송에 실패했습니다. 잠시 후 다시 시도해주세요.',
  close: '닫기',
};
