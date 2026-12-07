/**
 * Phase 4 — 정책 문서 템플릿 및 프로파일 정규화.
 *
 * 실제 LLM이 사용 불가할 때의 결정론적 폴백(renderPolicyTemplate)과
 * 기업 프로파일 입력 정규화를 담당한다. LLM 생성물도 항상 이 섹션 구조를 따르도록
 * 프롬프트에 섹션 목차를 주입한다.
 */

export type PolicyType = 'isms-policy' | 'privacy-policy' | 'internal-mgmt-plan';

export interface CompanyProfileInput {
  companyName?: unknown;
  industry?: unknown;
  employeeCount?: unknown;
  ceoName?: unknown;
  cloudStack?: unknown;
  tools?: unknown;
  dataCategories?: unknown;
  environment?: unknown;
}

export interface CompanyProfile {
  companyName: string;
  industry: string | null;
  employeeCount: number | null;
  ceoName: string | null;
  cloudStack: string[];
  tools: string[];
  dataCategories: string[];
  environment: 'on-premise' | 'cloud' | 'hybrid';
}

const ENVIRONMENTS = new Set(['on-premise', 'cloud', 'hybrid']);

function asCleanString(value: unknown, maxLength = 120): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return trimmed.slice(0, maxLength);
}

function asCleanStringArray(value: unknown, maxItems = 30, maxLength = 60): string[] {
  if (!Array.isArray(value)) return [];
  const out: string[] = [];
  const seen = new Set<string>();
  for (const raw of value) {
    const item = asCleanString(raw, maxLength);
    if (!item) continue;
    const key = item.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(item);
    if (out.length >= maxItems) break;
  }
  return out;
}

/** 프로파일 입력을 정규화한다. companyName 없으면 null 반환. */
export function normalizeCompanyProfile(input: CompanyProfileInput | null | undefined): CompanyProfile | null {
  const companyName = asCleanString(input?.companyName, 200);
  if (!companyName) return null;

  let employeeCount: number | null = null;
  const rawCount = Number(input?.employeeCount);
  if (Number.isFinite(rawCount) && rawCount > 0 && rawCount <= 1_000_000) {
    employeeCount = Math.floor(rawCount);
  }

  const environmentRaw = typeof input?.environment === 'string' ? input.environment : 'hybrid';
  const environment = (ENVIRONMENTS.has(environmentRaw) ? environmentRaw : 'hybrid') as CompanyProfile['environment'];

  return {
    companyName,
    industry: asCleanString(input?.industry, 100),
    employeeCount,
    ceoName: asCleanString(input?.ceoName, 60),
    cloudStack: asCleanStringArray(input?.cloudStack),
    tools: asCleanStringArray(input?.tools),
    dataCategories: asCleanStringArray(input?.dataCategories),
    environment,
  };
}

export interface PolicyTypeSpec {
  title: string;
  /** 근거 검색용 질의 (retrieveControls 입력) */
  retrievalQuery: string;
  sections: string[];
}

export const POLICY_TYPES: Record<PolicyType, PolicyTypeSpec> = {
  'isms-policy': {
    title: '정보보호정책서',
    retrievalQuery: '정보보호 정책 수립 관리체계 조직 자산 위험 관리',
    sections: [
      '목적 및 적용범위',
      '정보보호 관리체계 (조직, 역할과 책임)',
      '정보자산의 분류 및 취급',
      '접근통제 및 권한관리',
      '암호화 관리',
      '물리적 보호대책',
      '운영 보안 (변경관리, 백업, 로깅, 패치)',
      '침해사고 대응',
      '정책의 검토 및 개선',
    ],
  },
  'privacy-policy': {
    title: '개인정보처리방침',
    retrievalQuery: '개인정보 처리 수집 이용 보유 파기 위탁 권리',
    sections: [
      '개인정보의 처리 목적',
      '처리하는 개인정보의 항목',
      '개인정보의 처리 및 보유기간',
      '개인정보의 제3자 제공',
      '개인정보 처리의 위탁',
      '이용자 및 법정대리인의 권리와 행사 방법',
      '개인정보의 파기 절차 및 방법',
      '안전성 확보 조치',
      '개인정보보호책임자의 연락처',
      '권익침해 구제방법',
    ],
  },
  'internal-mgmt-plan': {
    title: '개인정보 내부관리계획',
    retrievalQuery: '내부관리계획 접근권한 인증 접속기록 암호화 보호조치',
    sections: [
      '내부관리계획의 목적 및 적용범위',
      '개인정보보호책임자의 자격과 지정',
      '개인정보보호책임자의 역할 및 책임',
      '접근권한의 관리',
      '접근매체의 관리',
      '접속기록의 보관 및 점검',
      '암호화',
      '악성프로그램 방지',
      '물리적 보호조치',
      '침해사고 대응절차 및 교육',
    ],
  },
};

export const POLICY_TYPE_VALUES = Object.keys(POLICY_TYPES) as PolicyType[];
export function isPolicyType(value: unknown): value is PolicyType {
  return typeof value === 'string' && value in POLICY_TYPES;
}

function joinList(items: string[], fallback: string): string {
  return items.length > 0 ? items.join(', ') : fallback;
}

/**
 * 결정론적 폴백 정책 초안 (LLM 불가 시). 모든 섹션에 구체 문단을 채우되,
 * 마지막에 "초안 — 검토 필요" 고지를 명시한다.
 */
export function renderPolicyTemplate(
  policyType: PolicyType,
  profile: CompanyProfile,
  groundedControls: Array<{ controlCode: string; title: string }>,
): string {
  const spec = POLICY_TYPES[policyType];
  const today = new Date().toISOString().slice(0, 10);
  const lines: string[] = [];

  lines.push(`# ${profile.companyName} ${spec.title}`);
  lines.push('');
  lines.push(`- 제정일: ${today}`);
  lines.push(`- 버전: 1.0 (초안)`);
  lines.push(`- 시행일: 경영진 승인 후 시행`);
  lines.push('');

  const industry = profile.industry ?? '해당 산업';
  const cloud = joinList(profile.cloudStack, '자체 전산실/온프레미스');
  const tools = joinList(profile.tools, '내부 업무 시스템');
  const dataCategories = joinList(profile.dataCategories, '업무상 취급하는 정보');
  const size = profile.employeeCount ? `임직원 ${profile.employeeCount.toLocaleString()}명` : '해당 규모';
  const envText =
    profile.environment === 'cloud' ? '클라우드 환경' : profile.environment === 'on-premise' ? '온프레미스 환경' : '하이브리드(온프레미스+클라우드) 환경';

  lines.push('## 1. 목적 및 적용범위');
  lines.push(
    `본 ${spec.title}은(는) ${profile.companyName}(이하 "회사")의 ${industry} 업무에 적용되는 정보보호/개인정보보호 기준을 정함을 목적으로 한다. ` +
      `적용범위는 ${envText}에서 운영되는 ${tools} 및 ${cloud} 상의 시스템, 그리고 회사가 취급하는 ${dataCategories}에 대하여 모든 임직원·외주·위탁사에 적용된다. ` +
      `회사는 ${size} 규모의 조직으로서 본 문서에 따라 관리체계를 수립·운영한다.`,
  );
  lines.push('');

  for (const section of spec.sections.slice(1)) {
    lines.push(`## ${spec.sections.indexOf(section) + 1}. ${section}`);
    lines.push(sectionBody(section, profile, { cloud, tools, dataCategories }));
    lines.push('');
  }

  if (groundedControls.length > 0) {
    lines.push('## 관련 ISMS-P 통제항목');
    for (const c of groundedControls) {
      lines.push(`- **${c.controlCode}** — ${c.title}`);
    }
    lines.push('');
  }

  lines.push('---');
  lines.push('> 본 문서는 AI가 생성한 **초안**입니다. 법적 효력을 갖는 확정본은 반드시 정보보호책임자와 법무 검토를 거쳐 경영진 승인을 받아 시행해야 합니다.');
  return lines.join('\n');
}

function sectionBody(
  section: string,
  profile: CompanyProfile,
  ctx: { cloud: string; tools: string; dataCategories: string },
): string {
  const map: Array<[RegExp, string]> = [
    [/접근통제|접근권한|접근매체/, `회사는 업무 수행에 필요한 최소한의 접근권한만을 부여하고(최소권한 원칙), ${ctx.tools} 계정은 개인별 고유 식별자로 발급한다. 권한 부여·변경·회수는 신청-승인 절차를 거치며, 분기별로 권한을 검토하여 불필요한 권한은 즉시 회수한다. 퇴직 또는 직무변경 시 지체 없이 접근권한을 회수한다. (클라우드 자산: ${ctx.cloud})`],
    [/암호화/, `저장 시와 전송 시 모두 ${ctx.dataCategories} 등 중요정보에 대하여 검증된 암호화 알고리즘(AES-256, TLS 1.2 이상)을 적용한다. 암호키는 HSM 또는 동급의 안전한 매체에 보관하고, 키 접근은 최소 인원으로 제한하며 키 반출입을 기록한다. 비밀번호 등 인증정보는 단방향 해시(bcrypt/argon2 등)로 저장한다.`],
    [/로그|접속기록/, `접근·변경·인증 성공/실패 이벤트를 로그로 기록하고, 위·변조 방지를 위해 분리 저장한다. 접속기록은 법령이 정한 기간(최소 1년, 개인정보 관련 접속기록은 2년) 동안 보관하며, 반기 1회 이상(개인정보 관련은 월 1회 이상) 정기적으로 점검하고 그 결과를 기록한다.`],
    [/백업/, `핵심 자산(${ctx.cloud}, ${ctx.tools} 및 데이터베이스)은 정기적으로 백업하고, 백업본은 물리적으로 분리된 저장소에 보관한다. 연 1회 이상 복구 테스트를 실시하여 백업의 유효성을 확인하고 결과를 기록한다.`],
    [/침해사고|사고 대응/, `침해사고 징후 탐지 시 24시간 이내에 정보보호책임자에게 보고하고, 지정된 대응 절차(초동조치→격리→분석→복구→사후분석)를 따른다. 개인정보 유출이 확인되면 관계 법령에 따라 지체 없이 이용자 및 관계기관(개인정보보호위원회·KISA)에 신고·통지한다. 연 1회 이상 모의훈련을 실시한다.`],
    [/위탁|제3자|수탁/, `개인정보 또는 중요정보 처리를 위탁하는 경우 계약서에 처리목적·범위·보호조치·재위탁 제한·반환/폐기 조항을 명시하고, 수탁사의 보호조치 이행 여부를 연 1회 이상 점검한다. 수탁 현황과 점검 결과는 문서로 관리한다.`],
    [/교육/, `전 임직원을 대상으로 입사 시 및 연 1회 이상 정보보호·개인정보보호 교육을 실시하고, 교육 이수 여부를 기록한다. 개인정보를 직접 취급하는 부서는 별도의 심화 교육을 연 1회 이상 실시한다.`],
    [/물리/, `서버실·전산실 등 보호구역은 인가자만 출입할 수 있도록 출입통제·출입이력 관리(출입카드/생체인증)를 적용하고, 반입·반출 물품을 통제한다. 화재·정전·누수 등 환경적 위험에 대비한 보호조치를 적용한다.`],
    [/검토|개선/, `본 문서와 관련 지침은 연 1회 이상 또는 중대한 변경(법령 개정, 조직 개편, 시스템 변경)이 있을 때 검토·개정한다. 개정 이력은 버전 관리로 추적하고, 개정 사실은 전 임직원에 공지한다.`],
    [/파기/, `개인정보 보유기간 경과 시 지체 없이(5일 이내) 파기한다. 전자적 파일은 복구 불가능한 방식으로 영구 삭제하고, 종이 문서는 파쇄·소각한다. 파기 지침과 파기 대장을 작성하여 사후 확인한다.`],
    [/책임자|책임과/, `회사는 임원급의 정보보호 최고책임자(또는 개인정보보호책임자)를 지정하고, 그 성명·부서·연락처를 전사에 공지한다. 최고책임자는 관리체계 총괄, 위험평가, 보호대책 이행 확인, 침해사고 대응의 최종 의사결정을 담당한다.`],
  ];
  for (const [pattern, body] of map) {
    if (pattern.test(section)) return body;
  }
  return `${profile.companyName}는 본 항목에 대하여 사내 규정과 법령에 따라 절차를 수립·이행하고, 이행 여부를 정기적으로 점검하며 그 결과를 문서로 보관한다. 세부 사항은 관련 지침에서 정한다.`;
}
