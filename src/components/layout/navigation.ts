import {
  Home,
  User,
  Server,
  Search,
  FileText,
  AlertTriangle,
  ClipboardList,
  GraduationCap,
  Bell,
  MessageSquare,
  CreditCard,
  FileBarChart,
  ListChecks,
  Network,
  ShieldCheck,
  type LucideIcon,
} from 'lucide-react';

export interface NavChild {
  name: string;
  href: string;
  icon?: LucideIcon;
}

export interface NavItem {
  name: string;
  href: string;
  icon: LucideIcon;
  children?: NavChild[];
  /** 커맨드 팔레트 검색용 키워드 */
  keywords?: string[];
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

/**
 * 서비스 전체 내비게이션 구조.
 * 그룹 순서 = 사용자의 작업 흐름 순서 (개요 → 진단 → 분석/문서 → 지원).
 */
export const NAV_GROUPS: NavGroup[] = [
  {
    label: '개요',
    items: [
      { name: '대시보드', href: '/dashboard', icon: Home, keywords: ['홈', 'home', '현황', '요약'] },
      { name: '내 페이지', href: '/my-page', icon: User, keywords: ['마이페이지', '프로필', '계정', 'profile'] },
    ],
  },
  {
    label: '진단',
    items: [
      {
        name: '자산관리',
        href: '/assets',
        icon: Server,
        keywords: ['asset', '서버', '자산', '등록'],
        children: [
          { name: 'AI 네트워크 구성도', href: '/assets/network-diagram', icon: Network },
        ],
      },
      { name: '통합 진단', href: '/diagnosis', icon: ListChecks, keywords: ['진단', '체크리스트', '자산목록', 'CSV'] }, // 6개 유형 전체 자산 진단
      { name: '진단&보고서', href: '/reports', icon: FileText, keywords: ['report', '보고서', '결과', '리포트'] },
    ],
  },
  {
    label: '분석 · 문서',
    items: [
      { name: '위험분석', href: '/risk-assessment', icon: AlertTriangle, keywords: ['risk', '위험', '위험평가', 'risk-assessment'] },
      { name: 'AI GRC 콘솔', href: '/grc', icon: ShieldCheck, keywords: ['grc', 'AI', '심사', '증적', '패키지', '위험평가', '정책 생성', 'DoR', 'audit'] },
      { name: '갭분석&운영명세서', href: '/gap', icon: ClipboardList, keywords: ['gap', '갭', 'isms', '운영명세서', '명세서'] },
      { name: '통합보고서', href: '/unified-report', icon: FileBarChart, keywords: ['unified', '통합', '종합', '보고서'] },
      { name: '자가진단 체크리스트', href: '/checklist', icon: ListChecks, keywords: ['checklist', '체크리스트', '자가진단'] },
    ],
  },
  {
    label: '지원',
    items: [
      { name: '온라인 보안교육', href: '/training', icon: GraduationCap, keywords: ['training', '교육', '학습', '영상'] },
      { name: '공지사항', href: '/dashboard/notices', icon: Bell, keywords: ['notice', '공지', '알림'] },
      { name: '문의사항', href: '/inquiry', icon: MessageSquare, keywords: ['inquiry', '문의', '고객센터', 'support'] },
      { name: '요금제', href: '/pricing', icon: CreditCard, keywords: ['pricing', '요금', '결제', '플랜', 'upgrade'] },
    ],
  },
];

export const ALL_NAV_ITEMS: NavItem[] = NAV_GROUPS.flatMap((g) => g.items);

/** 경로와 가장 잘 맞는 내비게이션 아이템을 찾습니다. */
export function findNavItemByPath(pathname: string): { item: NavItem; group: NavGroup } | null {
  let best: { item: NavItem; group: NavGroup; score: number } | null = null;

  for (const group of NAV_GROUPS) {
    for (const item of group.items) {
      const candidates = [item, ...(item.children ?? [])];
      for (const c of candidates) {
        const href = c.href;
        if (pathname === href) {
          const score = href.length + 100; // 정확 일치 최우선
          if (!best || score > best.score) best = { item, group, score };
        } else if (pathname.startsWith(href + '/')) {
          const score = href.length;
          if (!best || score > best.score) best = { item, group, score };
        }
      }
    }
  }

  return best ? { item: best.item, group: best.group } : null;
}

/** 서브 경로의 마지막 세그먼트에 대한 사람이 읽기 좋은 라벨. */
const SUBPAGE_LABELS: Record<string, string> = {
  '/dashboard/notices': '공지사항',
  '/dashboard/ismsspec': 'ISMS-P 통제항목',
  '/scan/results': '진단 결과',
  '/scan/results/': '진단 결과',
  '/assets/network-diagram': 'AI 네트워크 구성도',
  '/gap/isms-manuals': '운영명세서',
  '/manual/review': '명세서 검토',
  '/reports': '진단&보고서',
  '/risk-assessment': '위험분석',
  '/grc': 'AI GRC 콘솔',
  '/unified-report': '통합보고서',
  '/checklist': '자가진단 체크리스트',
  '/training': '온라인 보안교육',
  '/my-page': '내 페이지',
  '/settings': '설정',
  '/inquiry': '문의사항',
  '/pricing': '요금제',
  '/contact': '문의하기',
  '/diagnostics': '종합 진단',
};

/**
 * 현재 경로를 기반으로 브레드크럼 항목을 생성합니다.
 */
export function getBreadcrumbs(pathname: string): { label: string; href?: string }[] {
  if (pathname === '/dashboard') return [];

  const crumbs: { label: string; href?: string }[] = [{ label: '대시보드', href: '/dashboard' }];

  const match = findNavItemByPath(pathname);
  if (match) {
    const { item } = match;
    if (item.href !== '/dashboard') {
      crumbs.push({ label: item.name, href: item.href });
    }

    // 자식 경로가 정확히 있는 경우 추가
    const child = item.children?.find(
      (c) => pathname === c.href || pathname.startsWith(c.href + '/'),
    );
    if (child && child.href !== pathname) {
      crumbs.push({ label: child.name, href: child.href });
    } else if (child && child.href === pathname) {
      // 마지막 크럼이 현재 페이지면 href 제거
      const last = crumbs[crumbs.length - 1];
      if (last?.href === child.href) delete last.href;
    }
  }

  // 알려진 서브 페이지 라벨이 있으면 마지막 항목으로 추가
  const knownSub = SUBPAGE_LABELS[pathname];
  if (knownSub && !crumbs.some((c) => c.label === knownSub)) {
    crumbs.push({ label: knownSub });
  } else if (!match) {
    // 내비에 없는 경로는 세그먼트에서 라벨을 만든다
    const seg = pathname.split('/').filter(Boolean).pop();
    if (seg && !seg.startsWith('[')) {
      crumbs.push({ label: decodeURIComponent(seg) });
    }
  }

  // 마지막 크럼은 현재 페이지이므로 href 제거
  if (crumbs.length > 1) delete crumbs[crumbs.length - 1].href;

  return crumbs;
}
