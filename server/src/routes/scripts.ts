import { Hono } from 'hono';
import { prisma } from '../lib/prisma.js';
import { requireSession } from '../middleware/auth.js';

interface ScriptMetadata {
  id: string;
  name: string;
  platform: string;
  category: string;
  description: string;
  fileName: string;
  outputFormat: string;
  estimatedDuration: number;
  requiredTools: string[];
}

const SCRIPTS: ScriptMetadata[] = [
  // Ubuntu Scripts
  {
    id: 'ubuntu-account-mgmt',
    name: 'Ubuntu 계정관리 점검',
    platform: 'UBUNTU',
    category: 'ACCOUNT_MANAGEMENT',
    description: 'root 계정 원격 접속 제한, 계정 잠금 정책, 비밀번호 복잡성 확인',
    fileName: 'account-management.sh',
    outputFormat: 'JSON',
    estimatedDuration: 30,
    requiredTools: ['grep', 'awk', 'cat'],
  },
  {
    id: 'ubuntu-patch-mgmt',
    name: 'Ubuntu 패치관리 점검',
    platform: 'UBUNTU',
    category: 'PATCH_MANAGEMENT',
    description: '최신 패치 적용 상태, 보안 업데이트 확인',
    fileName: 'patch-management.sh',
    outputFormat: 'JSON',
    estimatedDuration: 45,
    requiredTools: ['apt', 'dpkg'],
  },
  {
    id: 'ubuntu-log-audit',
    name: 'Ubuntu 로그감사 점검',
    platform: 'UBUNTU',
    category: 'LOG_MANAGEMENT',
    description: '시스템 로그 설정, 감사 정책 확인',
    fileName: 'log-audit.sh',
    outputFormat: 'JSON',
    estimatedDuration: 60,
    requiredTools: ['journalctl', 'rsyslog'],
  },
  {
    id: 'ubuntu-network-hardening',
    name: 'Ubuntu 네트워크 강화',
    platform: 'UBUNTU',
    category: 'NETWORK_SECURITY',
    description: '방화벽 설정, 포트 상태, 불필요한 서비스 확인',
    fileName: 'network-hardening.sh',
    outputFormat: 'JSON',
    estimatedDuration: 40,
    requiredTools: ['ufw', 'netstat', 'ss'],
  },

  // CentOS Scripts
  {
    id: 'centos-account-mgmt',
    name: 'CentOS 계정관리 점검',
    platform: 'CENTOS',
    category: 'ACCOUNT_MANAGEMENT',
    description: 'root 계정 설정, 계정 정책, 비밀번호 정책 확인',
    fileName: 'account-management.sh',
    outputFormat: 'JSON',
    estimatedDuration: 30,
    requiredTools: ['grep', 'awk', 'cat'],
  },
  {
    id: 'centos-patch-mgmt',
    name: 'CentOS 패치관리 점검',
    platform: 'CENTOS',
    category: 'PATCH_MANAGEMENT',
    description: '최신 패치 적용 상태, 보안 업데이트 확인',
    fileName: 'patch-management.sh',
    outputFormat: 'JSON',
    estimatedDuration: 45,
    requiredTools: ['yum', 'rpm'],
  },
  {
    id: 'centos-log-audit',
    name: 'CentOS 로그감사 점검',
    platform: 'CENTOS',
    category: 'LOG_MANAGEMENT',
    description: '시스템 로그 설정, 감사 정책 확인',
    fileName: 'log-audit.sh',
    outputFormat: 'JSON',
    estimatedDuration: 60,
    requiredTools: ['auditd', 'rsyslog'],
  },

  // Windows Scripts
  {
    id: 'windows-account-mgmt',
    name: 'Windows 계정관리 점검',
    platform: 'WINDOWS',
    category: 'ACCOUNT_MANAGEMENT',
    description: '로컬 계정 정책, 비밀번호 복잡성, 계정 잠금 설정 확인',
    fileName: 'AccountManagement.ps1',
    outputFormat: 'JSON',
    estimatedDuration: 30,
    requiredTools: ['PowerShell'],
  },
  {
    id: 'windows-patch-mgmt',
    name: 'Windows 패치관리 점검',
    platform: 'WINDOWS',
    category: 'PATCH_MANAGEMENT',
    description: '최신 패치 적용 상태, Windows Update 확인',
    fileName: 'PatchManagement.ps1',
    outputFormat: 'JSON',
    estimatedDuration: 45,
    requiredTools: ['PowerShell', 'WUApi'],
  },
  {
    id: 'windows-security-audit',
    name: 'Windows 보안감사',
    platform: 'WINDOWS',
    category: 'SECURITY_AUDIT',
    description: '보안 정책 설정, 감사 정책, 이벤트 로그 확인',
    fileName: 'SecurityAudit.ps1',
    outputFormat: 'JSON',
    estimatedDuration: 60,
    requiredTools: ['PowerShell', 'secedit'],
  },

  // macOS Scripts
  {
    id: 'macos-account-mgmt',
    name: 'macOS 계정관리 점검',
    platform: 'MACOS',
    category: 'ACCOUNT_MANAGEMENT',
    description: '로컬 계정 설정, 비밀번호 정책, 관리자 권한 확인',
    fileName: 'account-check.sh',
    outputFormat: 'JSON',
    estimatedDuration: 30,
    requiredTools: ['dscl', 'defaults'],
  },
  {
    id: 'macos-security-audit',
    name: 'macOS 보안감사',
    platform: 'MACOS',
    category: 'SECURITY_AUDIT',
    description: '시스템 보안 설정, 방화벽, 파일볼트 확인',
    fileName: 'security-audit.sh',
    outputFormat: 'JSON',
    estimatedDuration: 45,
    requiredTools: ['csrutil', 'defaults', 'launchctl'],
  },

  // Network Scripts
  {
    id: 'network-port-scan',
    name: '네트워크 포트스캔',
    platform: 'NETWORK',
    category: 'NETWORK_SECURITY',
    description: '열린 포트 탐지, 서비스 식별, 불필요한 포트 확인',
    fileName: 'port-scan.sh',
    outputFormat: 'JSON',
    estimatedDuration: 120,
    requiredTools: ['nmap', 'netcat'],
  },
  {
    id: 'network-vuln-detect',
    name: '네트워크 취약점 탐지',
    platform: 'NETWORK',
    category: 'VULNERABILITY_DETECTION',
    description: '네트워크 취약점 스캔, 알려진 CVE 확인',
    fileName: 'vulnerability-detect.sh',
    outputFormat: 'JSON',
    estimatedDuration: 180,
    requiredTools: ['nmap', 'nikto'],
  },
  {
    id: 'network-firewall-check',
    name: '방화벽 설정 점검',
    platform: 'NETWORK',
    category: 'FIREWALL_CONFIG',
    description: '방화벽 규칙 확인, 포트 포워딩 설정 점검',
    fileName: 'firewall-config.sh',
    outputFormat: 'JSON',
    estimatedDuration: 45,
    requiredTools: ['iptables', 'firewalld'],
  },

  // Cloud Scripts
  {
    id: 'cloud-aws-security',
    name: 'AWS 보안설정 검증',
    platform: 'CLOUD',
    category: 'CLOUD_SECURITY',
    description: 'AWS IAM 설정, S3 버킷 정책, VPC 구성 확인',
    fileName: 'aws-security-check.py',
    outputFormat: 'JSON',
    estimatedDuration: 120,
    requiredTools: ['AWS CLI', 'Python'],
  },
  {
    id: 'cloud-azure-compliance',
    name: 'Azure 컴플라이언스 확인',
    platform: 'CLOUD',
    category: 'CLOUD_COMPLIANCE',
    description: 'Azure 리소스 보안 설정, 네트워크 구성 확인',
    fileName: 'azure-compliance.sh',
    outputFormat: 'JSON',
    estimatedDuration: 90,
    requiredTools: ['Azure CLI'],
  },
  {
    id: 'cloud-gcp-hardening',
    name: 'GCP 보안강화 검증',
    platform: 'CLOUD',
    category: 'CLOUD_SECURITY',
    description: 'GCP IAM 설정, 네트워크 구성, 스토리지 정책 확인',
    fileName: 'gcp-hardening.sh',
    outputFormat: 'JSON',
    estimatedDuration: 90,
    requiredTools: ['gcloud'],
  },
];

const scripts = new Hono();

scripts.use('*', requireSession);

// GET /api/scripts/repository
scripts.get('/repository', async (c) => {
  const user = c.get('user');
  if (!user?.id) {
    return c.json({ message: '인증이 필요합니다.' }, 401);
  }

  const platform = c.req.query('platform');
  const category = c.req.query('category');

  let filteredScripts = SCRIPTS;

  if (platform) {
    filteredScripts = filteredScripts.filter(s => s.platform === platform.toUpperCase());
  }
  if (category) {
    filteredScripts = filteredScripts.filter(s => s.category === category.toUpperCase());
  }

  return c.json({ scripts: filteredScripts });
});

// GET /api/scripts/:id/download
scripts.get('/:id/download', async (c) => {
  const user = c.get('user');
  if (!user?.id) {
    return c.json({ message: '인증이 필요합니다.' }, 401);
  }

  const id = c.req.param('id');

  try {
    const script = await prisma.scanScript.findFirst({
      where: { id, isActive: true },
      include: { checkItems: true },
    });

    if (!script) {
      return c.json(
        { message: '스크립트를 찾을 수 없습니다.' },
        404
      );
    }

    return c.json({
      script,
      downloadUrl: `/api/scripts/${id}/file`,
    });
  } catch (error) {
    console.error('Script download error:', error);
    return c.json(
      { message: '스크립트를 불러오는 중 오류가 발생했습니다.' },
      500
    );
  }
});

export default scripts;
