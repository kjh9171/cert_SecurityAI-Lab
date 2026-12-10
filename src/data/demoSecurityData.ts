import type {
  Asset,
  IsmsChecklistItem,
  IsmsStatus,
  ParsedVulnerability,
  RiskItem,
  Severity,
  TenantIdentity,
  VulnerabilityItem,
} from '@/types/security';
import { ISMS_CONTROL_CATALOG } from './ismsControls';
import { calculateAssetScore, createId } from '@/lib/security-utils';

const now = new Date().toISOString();

function vuln(
  tenant: TenantIdentity,
  assetId: string,
  input: {
    code: string;
    category: string;
    title: string;
    severity: Severity;
    status: VulnerabilityItem['status'];
    kisaCriteria: string;
    evidence: string;
    remediationCmd: string;
    impact: string;
  },
): VulnerabilityItem {
  return {
    id: createId('vuln'),
    tenantId: tenant.tenantId,
    organizationId: tenant.organizationId,
    assetId,
    code: input.code,
    category: input.category,
    title: input.title,
    severity: input.severity,
    status: input.status,
    kisaCriteria: input.kisaCriteria,
    evidence: input.evidence,
    remediationCmd: input.remediationCmd,
    impact: input.impact,
    detectedAt: now,
    resolvedAt: input.status === 'SAFE' ? now : null,
    scanId: 'demo-scan',
  };
}

export function buildDemoAssets(tenant: TenantIdentity): Asset[] {
  const base = {
    tenantId: tenant.tenantId,
    organizationId: tenant.organizationId,
    osVersion: '',
    tags: [] as string[],
    lastScanAt: now,
    status: 'ACTIVE' as const,
    createdAt: now,
    updatedAt: now,
  };
  return [
    {
      ...base,
      id: 'asset_demo_web',
      hostname: 'prod-web-01',
      ip: '10.0.12.45',
      osType: 'Linux',
      osVersion: 'Ubuntu 24.04.1 LTS',
      environment: 'PRODUCTION',
      tags: ['web', 'nginx'],
      securityScore: 0,
    },
    {
      ...base,
      id: 'asset_demo_db',
      hostname: 'prod-db-01',
      ip: '10.0.12.46',
      osType: 'Linux',
      osVersion: 'Rocky Linux 9.4',
      environment: 'PRODUCTION',
      tags: ['db', 'postgresql'],
      securityScore: 0,
    },
    {
      ...base,
      id: 'asset_demo_k8s',
      hostname: 'k8s-prod',
      ip: '10.0.20.0/24',
      osType: 'Kubernetes',
      osVersion: 'EKS 1.30',
      environment: 'PRODUCTION',
      tags: ['k8s', 'cluster'],
      securityScore: 0,
    },
  ];
}

export function buildDemoVulnerabilities(tenant: TenantIdentity, assets: Asset[]): VulnerabilityItem[] {
  const web = assets[0]?.id ?? 'asset_demo_web';
  const db = assets[1]?.id ?? 'asset_demo_db';
  const k8s = assets[2]?.id ?? 'asset_demo_k8s';

  return [
    vuln(tenant, web, {
      code: 'U-01',
      category: '계정관리',
      title: 'root 계정 원격 접속 제한',
      severity: 'CRITICAL',
      status: 'VULNERABLE',
      kisaCriteria: 'SSH 원격 접속 시 root 계정 직접 로그인이 제한되어 있어야 한다.',
      evidence: '/etc/ssh/sshd_config: PermitRootLogin yes',
      remediationCmd: "sudo sed -i 's/^PermitRootLogin.*/PermitRootLogin no/' /etc/ssh/sshd_config && sudo systemctl restart sshd",
      impact: 'root 계정 탈취 시 서버 전체 권한이 즉시 노출됩니다.',
    }),
    vuln(tenant, web, {
      code: 'U-02',
      category: '계정관리',
      title: '패스워드 복잡성 설정',
      severity: 'HIGH',
      status: 'VULNERABLE',
      kisaCriteria: '최소 8자 이상, 영문·숫자·특수문자를 조합하도록 설정되어야 한다.',
      evidence: 'pwquality.conf: minlen = 6 (권장 8 이상)',
      remediationCmd: "sudo sed -i 's/^minlen.*/minlen = 8/' /etc/security/pwquality.conf",
      impact: '단순 비밀번호로 인한 무차별 대입 공격에 취약합니다.',
    }),
    vuln(tenant, web, {
      code: 'U-03',
      category: '계정관리',
      title: '계정 잠금 임계값 설정',
      severity: 'HIGH',
      status: 'VULNERABLE',
      kisaCriteria: '로그인 실패 5회 이하 시 계정이 잠겨야 한다.',
      evidence: 'faillock.conf: deny = 10',
      remediationCmd: "sudo sed -i 's/^deny.*/deny = 5/' /etc/security/faillock.conf",
      impact: '비밀번호 대입 공격을 제한하지 못합니다.',
    }),
    vuln(tenant, web, {
      code: 'U-07',
      category: '파일 및 디렉터리 관리',
      title: '/etc/passwd 파일 소유자 및 권한 설정',
      severity: 'MEDIUM',
      status: 'SAFE',
      kisaCriteria: '/etc/passwd 는 root 소유, 644 이하 권한이어야 한다.',
      evidence: 'stat: 644 root:root /etc/passwd',
      remediationCmd: 'sudo chown root:root /etc/passwd && sudo chmod 644 /etc/passwd',
      impact: '계정 정보가 임의로 변조될 수 있습니다.',
    }),
    vuln(tenant, db, {
      code: 'U-04',
      category: '계정관리',
      title: '패스워드 파일 보호',
      severity: 'HIGH',
      status: 'VULNERABLE',
      kisaCriteria: '패스워드는 /etc/shadow 에 해시로 저장되어야 한다.',
      evidence: '/etc/passwd: postgres:x:... (shadow 미사용 계정 존재)',
      remediationCmd: 'sudo pwconv',
      impact: '패스워드 해시가 노출될 수 있습니다.',
    }),
    vuln(tenant, db, {
      code: 'U-08',
      category: '파일 및 디렉터리 관리',
      title: '/etc/shadow 파일 소유자 및 권한 설정',
      severity: 'HIGH',
      status: 'VULNERABLE',
      kisaCriteria: '/etc/shadow 는 root 소유, 400 이하 권한이어야 한다.',
      evidence: 'stat: 640 root:shadow /etc/shadow',
      remediationCmd: 'sudo chown root:root /etc/shadow && sudo chmod 400 /etc/shadow',
      impact: '패스워드 해시에 대한 비인가 접근이 가능합니다.',
    }),
    vuln(tenant, db, {
      code: 'U-18',
      category: '서비스관리',
      title: '접속 IP 및 포트 제한',
      severity: 'HIGH',
      status: 'VULNERABLE',
      kisaCriteria: '허용된 IP와 포트만 접속 가능하도록 방화벽이 설정되어야 한다.',
      evidence: 'ss -lnt: 0.0.0.0:5432 (PostgreSQL 전체 인터페이스 노출)',
      remediationCmd: "sudo firewall-cmd --permanent --add-rich-rule='rule family=ipv4 source address=10.0.12.0/24 port port=5432 protocol=tcp accept'",
      impact: 'DB 포트가 인터넷에 노출되어 무단 접근 위험이 있습니다.',
    }),
    vuln(tenant, db, {
      code: 'U-44',
      category: '계정관리',
      title: 'root 이외 계정의 UID 0 금지',
      severity: 'CRITICAL',
      status: 'VULNERABLE',
      kisaCriteria: 'UID 0 계정은 root만 존재해야 한다.',
      evidence: 'awk -F: ($3==0): root, toor',
      remediationCmd: 'sudo usermod -u 1001 toor',
      impact: 'root와 동일한 권한을 가진 숨은 계정이 존재합니다.',
    }),
    vuln(tenant, k8s, {
      code: 'K-01',
      category: 'Kubernetes',
      title: 'API 서버 익명 접근 비활성화',
      severity: 'CRITICAL',
      status: 'VULNERABLE',
      kisaCriteria: '--anonymous-auth=false 로 설정되어야 한다.',
      evidence: 'kube-apiserver: --anonymous-auth=true',
      remediationCmd: '# kube-apiserver manifest에서 --anonymous-auth=false 설정 후 재기동',
      impact: '인증 없이 API 서버에 접근할 수 있습니다.',
    }),
    vuln(tenant, k8s, {
      code: 'K-02',
      category: 'Kubernetes',
      title: 'Kubelet 익명 인증 비활성화',
      severity: 'HIGH',
      status: 'VULNERABLE',
      kisaCriteria: 'kubelet authentication.anonymous.enabled=false 이어야 한다.',
      evidence: 'kubelet config: authentication.anonymous.enabled=true',
      remediationCmd: '# /var/lib/kubelet/config.yaml 에서 anonymous.enabled: false 설정 후 kubelet 재기동',
      impact: '노드 kubelet API에 비인가 접근이 가능합니다.',
    }),
    vuln(tenant, web, {
      code: 'U-72',
      category: '로그관리',
      title: '정책에 따른 시스템 로깅 설정',
      severity: 'MEDIUM',
      status: 'SAFE',
      kisaCriteria: '시스템 및 보안 이벤트가 로그로 기록되어야 한다.',
      evidence: 'rsyslog active, auditd active',
      remediationCmd: 'sudo systemctl enable --now rsyslog auditd',
      impact: '침해사고 시 추적이 어렵습니다.',
    }),
  ];
}

export function buildDemoChecklist(tenant: TenantIdentity): IsmsChecklistItem[] {
  const demoStatus: Record<string, IsmsStatus> = {
    '1.1.1': 'Y',
    '1.1.2': 'Y',
    '1.1.3': 'P',
    '1.2.1': 'Y',
    '1.2.2': 'P',
    '1.2.3': 'Y',
    '1.3.1': 'Y',
    '1.3.2': 'Y',
    '1.3.3': 'N',
    '1.4.1': 'Y',
    '1.4.2': 'P',
    '1.5.1': 'N',
    '1.5.2': 'Y',
    '2.1.1': 'Y',
    '2.2.1': 'P',
    '2.2.2': 'Y',
    '2.2.3': 'N',
    '2.3.1': 'Y',
    '2.4.1': 'P',
    '2.4.2': 'N',
    '2.4.3': 'P',
    '2.5.1': 'Y',
    '2.5.2': 'N',
    '2.6.1': 'Y',
    '2.6.2': 'NA',
    '2.7.1': 'P',
    '2.8.1': 'NA',
    '2.9.1': 'N',
    '2.10.1': 'Y',
    '3.1.1': 'Y',
    '3.1.2': 'Y',
    '3.2.1': 'P',
    '3.2.2': 'NA',
    '3.3.1': 'P',
    '3.3.2': 'Y',
    '3.4.1': 'N',
    '3.4.2': 'P',
  };
  return ISMS_CONTROL_CATALOG.map((control) => ({
    id: `isms_${control.controlNo.replace(/\./g, '_')}`,
    tenantId: tenant.tenantId,
    organizationId: tenant.organizationId,
    domain: control.domain,
    controlNo: control.controlNo,
    title: control.title,
    question: control.question,
    status: demoStatus[control.controlNo] ?? 'N',
    evidenceMemo:
      demoStatus[control.controlNo] === 'Y'
        ? '정책서·회의록·점검 결과 증적 보관'
        : demoStatus[control.controlNo] === 'P'
          ? '일부 절차만 운영 중'
          : '',
    owner: control.domain === '3.개인정보' ? '개인정보보호책임자' : 'CISO',
    riskScore: control.defaultRiskScore,
    actionPlan: '',
    soaJustification:
      demoStatus[control.controlNo] === 'NA' ? '서비스 특성상 개인정보 국외이전 미해당' : '',
    assetIds:
      control.domain === '2.보호대책'
        ? ['asset_demo_web', 'asset_demo_db']
        : control.domain === '1.관리체계'
          ? ['asset_demo_web']
          : [],
    updatedAt: now,
  }));
}

export function buildDemoRisks(tenant: TenantIdentity, assets: Asset[]): RiskItem[] {
  const web = assets[0]?.id ?? 'asset_demo_web';
  const db = assets[1]?.id ?? 'asset_demo_db';
  const base = {
    tenantId: tenant.tenantId,
    organizationId: tenant.organizationId,
    treatmentPlan: '',
    status: 'IDENTIFIED' as const,
    createdAt: now,
    updatedAt: now,
  };
  return [
    {
      ...base,
      id: 'risk_demo_1',
      assetId: web,
      title: '웹 서버 root 원격접속 허용',
      assetValue: 5,
      threatLikelihood: 4,
      vulnerabilityLevel: 5,
      dor: 100,
      doaExceeded: true,
      treatmentPlan: 'SSH root 로그인 차단 및 sudo 기반 운영 계정 전환',
      owner: '인프라팀',
      status: 'PLANNED',
    },
    {
      ...base,
      id: 'risk_demo_2',
      assetId: db,
      title: 'DB 포트 전체 인터페이스 노출',
      assetValue: 5,
      threatLikelihood: 4,
      vulnerabilityLevel: 4,
      dor: 80,
      doaExceeded: true,
      treatmentPlan: '보안그룹·방화벽 화이트리스트 적용',
      owner: 'DBA팀',
      status: 'IN_PROGRESS',
    },
    {
      ...base,
      id: 'risk_demo_3',
      assetId: db,
      title: '패스워드 복잡성 미흡',
      assetValue: 3,
      threatLikelihood: 3,
      vulnerabilityLevel: 3,
      dor: 27,
      doaExceeded: false,
      treatmentPlan: 'pwquality 정책 강화',
      owner: '보안팀',
      status: 'ACCEPTED',
    },
  ];
}

export function buildDemoState(tenant: TenantIdentity): {
  assets: Asset[];
  vulnerabilities: VulnerabilityItem[];
  checklist: IsmsChecklistItem[];
  risks: RiskItem[];
} {
  const assets = buildDemoAssets(tenant);
  const vulnerabilities = buildDemoVulnerabilities(tenant, assets);
  const assetsWithScore = assets.map((asset) => ({
    ...asset,
    securityScore: calculateAssetScore(vulnerabilities.filter((v) => v.assetId === asset.id)),
  }));
  return {
    assets: assetsWithScore,
    vulnerabilities,
    checklist: buildDemoChecklist(tenant),
    risks: buildDemoRisks(tenant, assets),
  };
}

export function buildSampleScanResults(): ParsedVulnerability[] {
  return [
    {
      code: 'U-01',
      category: '계정관리',
      title: 'root 계정 원격 접속 제한',
      severity: 'CRITICAL',
      status: 'VULNERABLE',
      evidence: '/etc/ssh/sshd_config: PermitRootLogin yes',
      remediation: "sed -i 's/^PermitRootLogin.*/PermitRootLogin no/' /etc/ssh/sshd_config && systemctl restart sshd",
    },
    {
      code: 'U-02',
      category: '계정관리',
      title: '패스워드 복잡성 설정',
      severity: 'HIGH',
      status: 'VULNERABLE',
      evidence: '/etc/security/pwquality.conf: minlen = 6',
      remediation: "sed -i 's/^minlen.*/minlen = 8/' /etc/security/pwquality.conf",
    },
    {
      code: 'U-03',
      category: '계정관리',
      title: '계정 잠금 임계값 설정',
      severity: 'HIGH',
      status: 'VULNERABLE',
      evidence: '/etc/security/faillock.conf: deny = 10',
      remediation: "sed -i 's/^deny.*/deny = 5/' /etc/security/faillock.conf",
    },
    {
      code: 'U-07',
      category: '파일 및 디렉터리 관리',
      title: '/etc/passwd 파일 소유자 및 권한 설정',
      severity: 'MEDIUM',
      status: 'SAFE',
      evidence: '644 root:root /etc/passwd',
      remediation: 'chown root:root /etc/passwd && chmod 644 /etc/passwd',
    },
    {
      code: 'U-08',
      category: '파일 및 디렉터리 관리',
      title: '/etc/shadow 파일 소유자 및 권한 설정',
      severity: 'HIGH',
      status: 'VULNERABLE',
      evidence: '640 root:shadow /etc/shadow',
      remediation: 'chown root:root /etc/shadow && chmod 400 /etc/shadow',
    },
    {
      code: 'U-44',
      category: '계정관리',
      title: 'root 이외 계정의 UID 0 금지',
      severity: 'CRITICAL',
      status: 'VULNERABLE',
      evidence: 'awk -F: UID 0 accounts: root, toor',
      remediation: 'usermod -u 1001 toor',
    },
    {
      code: 'U-60',
      category: '서비스관리',
      title: 'SSH 원격 접속 허용',
      severity: 'LOW',
      status: 'SAFE',
      evidence: 'sshd active, telnet/rsh inactive',
      remediation: 'systemctl enable --now sshd',
    },
    {
      code: 'U-72',
      category: '로그관리',
      title: '정책에 따른 시스템 로깅 설정',
      severity: 'MEDIUM',
      status: 'SAFE',
      evidence: 'rsyslog active, auditd active',
      remediation: 'systemctl enable --now rsyslog auditd',
    },
  ];
}
