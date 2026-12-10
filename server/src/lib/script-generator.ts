// ============================================================
// 자산 유형별 진단 스크립트 동적 생성 서비스
//
// 관리자 대시보드에서 등록한 ScriptCheckItem(보안 점검 항목)을
// 기반으로 실제 실행 가능한 진단 스크립트를 자동 생성합니다.
//
// 지원 자산 유형:
// - SERVER: Linux Bash 스크립트 (Ubuntu, CentOS, RockyOS, Debian, RHEL)
// - NETWORK: Linux Bash 스크립트 (네트워크 장비 연동)
// - DATABASE: Linux Bash 스크립트 (DB 연동)
// - WEB: Linux Bash 스크립트 (웹 서버 점검)
// - CLOUD: Linux Bash 스크립트 (CLI 기반 클라우드 점검)
// - ENDPOINT: Windows PowerShell 스크립트
// ============================================================

import { prisma } from './prisma.js';
import { createHash } from 'crypto';
import { existsSync, readFileSync } from 'fs';
import { join } from 'path';

// ============================================================
// 타입 정의
// ============================================================

export interface ScriptCheckItemInfo {
  id: string;
  category: string;
  checkName: string;
  description: string | null;
  command: string | null;
  expectedResult: string | null;
  severity: string;
  remediation: string | null;
  order: number;
}

export interface GeneratedScript {
  fileName: string;
  content: string;
  checksumSha256: string;
  version: string;
  description: string;
  fileSize: number;
  itemCount: number;
  updatedAt: string;
}

// ============================================================
// 리눅스 배포판 타입
// ============================================================

export type LinuxDistro = 'ubuntu' | 'centos' | 'rocky' | 'debian' | 'rhel' | 'generic';

// ============================================================
// 자산 유형별 확장자 및 헤더 매핑
// ============================================================

const SCRIPT_CONFIG: Record<string, {
  extension: string;
  shebang: string;
  commentChar: string;
  outputFile: string;
  dateCmd: string;
  shellType: 'bash' | 'powershell';
}> = {
  SERVER: {
    extension: '.sh',
    shebang: '#!/bin/bash',
    commentChar: '#',
    outputFile: 'secuaudit_result.txt',
    dateCmd: 'date -u +"%Y-%m-%dT%H:%M:%SZ"',
    shellType: 'bash',
  },
  NETWORK: {
    extension: '.sh',
    shebang: '#!/bin/bash',
    commentChar: '#',
    outputFile: 'secuaudit_result.txt',
    dateCmd: 'date -u +"%Y-%m-%dT%H:%M:%SZ"',
    shellType: 'bash',
  },
  DATABASE: {
    extension: '.sh',
    shebang: '#!/bin/bash',
    commentChar: '#',
    outputFile: 'secuaudit_result.txt',
    dateCmd: 'date -u +"%Y-%m-%dT%H:%M:%SZ"',
    shellType: 'bash',
  },
  WEB: {
    extension: '.sh',
    shebang: '#!/bin/bash',
    commentChar: '#',
    outputFile: 'secuaudit_result.txt',
    dateCmd: 'date -u +"%Y-%m-%dT%H:%M:%SZ"',
    shellType: 'bash',
  },
  CLOUD: {
    extension: '.sh',
    shebang: '#!/bin/bash',
    commentChar: '#',
    outputFile: 'secuaudit_result.txt',
    dateCmd: 'date -u +"%Y-%m-%dT%H:%M:%SZ"',
    shellType: 'bash',
  },
  ENDPOINT: {
    extension: '.ps1',
    shebang: '<#',
    commentChar: '#',
    outputFile: 'secuaudit_result.txt',
    dateCmd: 'Get-Date -Format "yyyy-MM-ddTHH:mm:ssZ"',
    shellType: 'powershell',
  },
};

// ============================================================
// 배포판별 패키지 매니저 감지 함수
// ============================================================

function getDistroDetectCode(): string {
  return `
# OS 배포판 감지
detect_distro() {
  if [ -f /etc/os-release ]; then
    . /etc/os-release
    DISTRO_ID="$ID"
    DISTRO_VERSION="$VERSION_ID"
    DISTRO_NAME="$PRETTY_NAME"
  elif [ -f /etc/centos-release ]; then
    DISTRO_ID="centos"
    DISTRO_VERSION=$(grep -oE '[0-9]+\\.[0-9]+' /etc/centos-release | head -1)
    DISTRO_NAME=$(cat /etc/centos-release)
  elif [ -f /etc/redhat-release ]; then
    DISTRO_ID="rhel"
    DISTRO_VERSION=$(grep -oE '[0-9]+\\.[0-9]+' /etc/redhat-release | head -1)
    DISTRO_NAME=$(cat /etc/redhat-release)
  else
    DISTRO_ID="unknown"
    DISTRO_VERSION="unknown"
    DISTRO_NAME="Unknown Linux"
  fi
  
  if command -v apt-get &>/dev/null; then
    PKG_MANAGER="apt"
  elif command -v yum &>/dev/null; then
    PKG_MANAGER="yum"
  elif command -v dnf &>/dev/null; then
    PKG_MANAGER="dnf"
  elif command -v pacman &>/dev/null; then
    PKG_MANAGER="pacman"
  else
    PKG_MANAGER="unknown"
  fi
  
  echo "[시스템 정보]"
  echo "  OS: $DISTRO_NAME"
  echo "  배포판: $DISTRO_ID $DISTRO_VERSION"
  echo "  패키지 매니저: $PKG_MANAGER"
  echo "  커널: $(uname -r)"
  echo "  호스트명: $(hostname)"
  echo "  IP: $(hostname -I 2>/dev/null | awk '{print $1}' || echo 'N/A')"
  echo ""
}

collect_service_info() {
  echo "[설치된 서비스/패키지 정보]"
  
  if command -v sshd &>/dev/null || systemctl is-active sshd &>/dev/null 2>&1; then
    SSH_VER=$(sshd -V 2>&1 | grep -oE 'OpenSSH_[0-9]+\\.[0-9]+' | head -1 || echo "unknown")
    echo "  SSH: $SSH_VER"
  fi
  
  if command -v apache2 &>/dev/null || command -v httpd &>/dev/null; then
    APACHE_VER=$(apache2 -v 2>/dev/null || httpd -v 2>/dev/null | grep -oE 'Apache/[0-9]+\\.[0-9]+\\.[0-9]+' | head -1 || echo "unknown")
    echo "  Apache: $APACHE_VER"
  fi
  
  if command -v nginx &>/dev/null; then
    NGINX_VER=$(nginx -v 2>&1 | grep -oE 'nginx/[0-9]+\\.[0-9]+\\.[0-9]+' || echo "unknown")
    echo "  Nginx: $NGINX_VER"
  fi
  
  if command -v mysql &>/dev/null; then
    MYSQL_VER=$(mysql --version 2>/dev/null | grep -oE 'MySQL [0-9]+\\.[0-9]+\\.[0-9]+' || echo "unknown")
    echo "  MySQL: $MYSQL_VER"
  fi
  
  if command -v psql &>/dev/null; then
    PG_VER=$(psql --version 2>/dev/null | grep -oE 'PostgreSQL [0-9]+\\.[0-9]+' || echo "unknown")
    echo "  PostgreSQL: $PG_VER"
  fi
  
  if command -v docker &>/dev/null; then
    DOCKER_VER=$(docker --version 2>/dev/null | grep -oE 'Docker version [0-9]+\\.[0-9]+\\.[0-9]+' || echo "unknown")
    echo "  Docker: $DOCKER_VER"
  fi
  
  if command -v php &>/dev/null; then
    PHP_VER=$(php -v 2>/dev/null | grep -oE 'PHP [0-9]+\\.[0-9]+\\.[0-9]+' | head -1 || echo "unknown")
    echo "  PHP: $PHP_VER"
  fi
  
  if command -v java &>/dev/null; then
    JAVA_VER=$(java -version 2>&1 | grep -oE 'version "[0-9]+\\.[0-9]+' | head -1 || echo "unknown")
    echo "  Java: $JAVA_VER"
  fi
  
  echo ""
}

detect_distro
collect_service_info
`;
}

/**
 * ScriptCheckItem 레코드를 기반으로 Bash 진단 스크립트 생성
 * 각 항목의 command를 실행하고 결과를 JSON으로 출력
 * TXT 형식과 JSON 형식 모두 지원
 */
function generateBashScript(
  items: ScriptCheckItemInfo[],
  assetType: string,
  outputFileName: string,
): string {
  const lines: string[] = [];
  const config = SCRIPT_CONFIG[assetType] || SCRIPT_CONFIG.SERVER;

  lines.push(config.shebang);
  lines.push(`${config.commentChar} ============================================================`);
  lines.push(`${config.commentChar} CERT SecurityAI Lab - ${assetType} 보안 진단 스크립트`);
  lines.push(`${config.commentChar} 자동 생성됨 (관리자 보안 점검 항목 기반)`);
  lines.push(`${config.commentChar} 생성 시간: $(date)`);
  lines.push(`${config.commentChar} ============================================================`);
  lines.push('');
  lines.push('set -e');
  lines.push('');
  
  lines.push(getDistroDetectCode());
  
  lines.push('OUTPUT_FILE="' + outputFileName + '"');
  lines.push('TARGET=$(hostname)');
  lines.push('TIMESTAMP=$(' + config.dateCmd + ')');
  lines.push('');
  lines.push('> "$OUTPUT_FILE"');
  lines.push('');
  
  lines.push('cat >> "$OUTPUT_FILE" << EOFHEADER');
  lines.push('========================================================================');
  lines.push('===                    CERT SecurityAI Lab 보안 진단 결과                    ===');
  lines.push('========================================================================');
  lines.push('');
  lines.push('진단 대상: $TARGET');
  lines.push('진단 시간: $TIMESTAMP');
  lines.push('자산 유형: ' + assetType);
  lines.push('');
  lines.push('========================================================================');
  lines.push('');
  lines.push('=== 시스템 정보 ===');
  lines.push('');
  lines.push('EOFHEADER');
  lines.push('');

  items.forEach((item) => {
    const code = `${assetType}-${String(item.order).padStart(2, '0')}`;

    lines.push(`echo "------------------------------------------------------------------------" >> "$OUTPUT_FILE"`);
    lines.push(`echo "항목 ${code}: ${item.checkName}" >> "$OUTPUT_FILE"`);
    lines.push(`echo "카테고리: ${item.category}" >> "$OUTPUT_FILE"`);
    lines.push(`echo "심각도: ${item.severity}" >> "$OUTPUT_FILE"`);
    
    if (item.description) {
      lines.push(`echo "설명: ${item.description}" >> "$OUTPUT_FILE"`);
    }
    
    lines.push(`echo "명령어: ${item.command || '수동 점검'}" >> "$OUTPUT_FILE"`);
    lines.push('');

    if (item.command) {
      lines.push(`CHECK_RESULT=$(eval "${item.command}" 2>/dev/null || echo "ERROR")`);
      lines.push(`EXPECTED="${item.expectedResult || ''}"`);
      lines.push('');
      lines.push(`if echo "$CHECK_RESULT" | grep -qi "$EXPECTED" 2>/dev/null; then`);
      lines.push(`  RESULT_TEXT="양호"`);
      lines.push(`  RESULT_COLOR="\\e[0;32m"`);
      lines.push('else');
      lines.push(`  RESULT_TEXT="취약"`);
      lines.push(`  RESULT_COLOR="\\e[0;31m"`);
      lines.push('fi');
      lines.push('');
      lines.push(`echo "점검 결과: \${RESULT_COLOR}\${RESULT_TEXT}\e[0m" >> "$OUTPUT_FILE"`);
      lines.push(`echo "현재 값: $CHECK_RESULT" >> "$OUTPUT_FILE"`);
      lines.push(`echo "기대 값: $EXPECTED" >> "$OUTPUT_FILE"`);
    } else {
      lines.push(`echo "점검 결과: 수동 점검 필요" >> "$OUTPUT_FILE"`);
    }

    if (item.remediation) {
      lines.push(`echo "조치 방법: ${item.remediation}" >> "$OUTPUT_FILE"`);
    }

    lines.push(`echo "" >> "$OUTPUT_FILE"`);
    lines.push('');
  });

  lines.push('TOTAL=' + items.length);
  lines.push('PASSED=$(grep -c "양호" "$OUTPUT_FILE" || echo 0)');
  lines.push('FAILED=$(grep -c "취약" "$OUTPUT_FILE" || echo 0)');
  lines.push('NA=$(grep -c "수동 점검 필요" "$OUTPUT_FILE" || echo 0)');
  lines.push('SCORE=$((PASSED * 100 / TOTAL))');
  lines.push('');
  
  lines.push('cat >> "$OUTPUT_FILE" << EOFSUMMARY');
  lines.push('========================================================================');
  lines.push('===                         진단 요약                                  ===');
  lines.push('========================================================================');
  lines.push('');
  lines.push('총 점검 항목: ' + items.length + '개');
  lines.push('양호 (PASS): $PASSED개');
  lines.push('취약 (FAIL): $FAILED개');
  lines.push('해당없음 (N/A): $NA개');
  lines.push('보안 점수: $SCORE점 / 100점');
  lines.push('');
  lines.push('========================================================================');
  lines.push('===                    CERT SecurityAI Lab 보안 진단 완료                    ===');
  lines.push('========================================================================');
  lines.push('');
  lines.push('위 결과 파일을 CERT SecurityAI Lab 대시보드에 업로드하세요.');
  lines.push('EOFSUMMARY');
  lines.push('');
  
  lines.push('echo "=== Diagnostic complete ==="');
  lines.push('echo "결과 파일: $OUTPUT_FILE"');
  lines.push('echo ""');
  lines.push('echo "보안 점수: $SCORE점 / 100점"');
  lines.push('echo "양호: $PASSED개 | 취약: $FAILED개 | 해당없음: $NA개"');
  lines.push('echo ""');
  lines.push('cat "$OUTPUT_FILE"');

  return lines.join('\n');
}

/**
 * ScriptCheckItem 레코드를 기반으로 PowerShell 진단 스크립트 생성
 * (ENDPOINT 자산 유형 등 Windows 대상)
 */
function generatePowerShellScript(
  items: ScriptCheckItemInfo[],
  assetType: string,
  outputFileName: string,
): string {
  const lines: string[] = [];

  lines.push('<#');
  lines.push('.SYNOPSIS');
  lines.push(`  CERT SecurityAI Lab - ${assetType} 보안 진단 스크립트`);
  lines.push('.DESCRIPTION');
  lines.push('  자동 생성됨 (관리자 보안 점검 항목 기반)');
  lines.push(`  생성 시간: $(Get-Date)`);
  lines.push('#>');
  lines.push('');
  lines.push('$ErrorActionPreference = "Stop"');
  lines.push('');
  lines.push('Write-Host "=== 시스템 정보 ===" -ForegroundColor Cyan');
  lines.push('Write-Host "  컴퓨터 이름: $env:COMPUTERNAME"');
  lines.push('Write-Host "  OS: $([System.Environment]::OSVersion.VersionString)"');
  lines.push('Write-Host "  IP: $((Get-NetIPAddress -AddressFamily IPv4 | Where-Object {$_.IPAddress -ne "127.0.0.1"} | Select-Object -First 1).IPAddress)"');
  lines.push('Write-Host "  사용자: $env:USERNAME"');
  lines.push('Write-Host ""');
  lines.push('');
  lines.push('$outputFile = "' + outputFileName + '"');
  lines.push('$target = $env:COMPUTERNAME');
  lines.push('$timestamp = Get-Date -Format "yyyy-MM-ddTHH:mm:ssZ"');
  lines.push('');
  lines.push('$passed = 0');
  lines.push('$failed = 0');
  lines.push('$na = 0');
  lines.push('');

  items.forEach((item) => {
    const code = `${assetType}-${String(item.order).padStart(2, '0')}`;
    lines.push(`# [${item.category}] ${item.checkName}`);
    
    if (item.command) {
      lines.push('try {');
      lines.push(`  $result = Invoke-Expression "${item.command}" 2>&1`);
      lines.push(`  $expected = "${item.expectedResult || ''}"`);
      lines.push(`  if ($result -match $expected) {`);
      lines.push(`    $script:passed++`);
      lines.push(`    Write-Host "[${code}] ${item.checkName}: " -NoNewline`);
      lines.push(`    Write-Host "양호" -ForegroundColor Green`);
      lines.push('  } else {');
      lines.push(`    $script:failed++`);
      lines.push(`    Write-Host "[${code}] ${item.checkName}: " -NoNewline`);
      lines.push(`    Write-Host "취약" -ForegroundColor Red`);
      lines.push('  }');
      lines.push('} catch {');
      lines.push(`  Write-Host "[${code}] ${item.checkName}: " -NoNewline`);
      lines.push(`  Write-Host "오류" -ForegroundColor Yellow`);
      lines.push('}');
    } else {
      lines.push(`  Write-Host "[${code}] ${item.checkName}: " -NoNewline`);
      lines.push(`  Write-Host "수동 점검 필요" -ForegroundColor Yellow`);
    }

    lines.push('');
  });

  lines.push('Write-Host ""');
  lines.push('Write-Host "=== 진단 완료 ===" -ForegroundColor Green');
  lines.push('Write-Host "총 점검: ${items.length}개 | 양호: $passed개 | 취약: $failed개"');

  return lines.join('\n');
}

/**
 * 주어진 자산 유형에 대한 진단 스크립트를 DB(ScriptCheckItem)에서 조회하여 생성합니다.
 *
 * @param assetType - 자산 유형 (SERVER, NETWORK, DATABASE, WEB, CLOUD, ENDPOINT)
 * @param distro - 리눅스 배포판 (선택, 기본값: generic)
 * @returns 생성된 스크립트 정보 (파일명, 내용, 체크섬 등)
 */
export async function generateScriptForAssetType(
  assetType: string,
  distro?: LinuxDistro,
): Promise<GeneratedScript | null> {
  try {
    // 1. 해당 자산 유형의 활성화된 ScanScript 조회
    const script = await prisma.scanScript.findFirst({
      where: {
        assetType: assetType,
        isActive: true,
      },
      orderBy: { createdAt: 'desc' },
      include: {
        checkItems: {
          where: { isActive: true },
          orderBy: { order: 'asc' },
        },
      },
    });

    if (!script) {
      console.warn(`[ScriptGenerator] No active script found for asset type: ${assetType}`);
      return null;
    }

    const items: ScriptCheckItemInfo[] = script.checkItems;
    if (items.length === 0) {
      console.warn(`[ScriptGenerator] No check items for script: ${script.fileName}`);
      return null;
    }

    // 2. 자산 유형에 적합한 스크립트 생성
    const config = SCRIPT_CONFIG[assetType] || SCRIPT_CONFIG.SERVER;
    const outputFileName = config.outputFile;

    let scriptContent: string;
    if (config.shellType === 'powershell') {
      scriptContent = generatePowerShellScript(items, assetType, outputFileName);
    } else {
      scriptContent = generateBashScript(items, assetType, outputFileName);
    }

    // 3. 파일명에 배포판 정보 추가 (Linux인 경우)
    let fileName = script.fileName;
    if (distro && distro !== 'generic' && config.shellType === 'bash') {
      const ext = config.extension;
      fileName = script.fileName.replace(ext, `_${distro}${ext}`);
    }

    // 4. 체크섬 계산
    const checksumSha256 = createHash('sha256').update(scriptContent, 'utf-8').digest('hex');
    const fileSize = Buffer.byteLength(scriptContent, 'utf-8');

    return {
      fileName,
      content: scriptContent,
      checksumSha256,
      version: script.version,
      description: script.description || `${assetType} 보안 진단 스크립트`,
      fileSize,
      itemCount: items.length,
      updatedAt: script.updatedAt.toISOString(),
    };
  } catch (error) {
    console.error(`[ScriptGenerator] Error generating script for ${assetType}:`, error);
    return null;
  }
}

/**
 * 모든 자산 유형의 진단 스크립트 정보를 조회합니다 (메타데이터만).
 * 스크립트 내용 없이 파일명, 버전, 항목 개수 등만 반환합니다.
 */
export async function getAllScriptMeta(): Promise<Record<string, {
  fileName: string;
  version: string;
  description: string;
  itemCount: number;
  checksumSha256?: string;
  fileSize?: number;
}>> {
  const scripts = await prisma.scanScript.findMany({
    where: { isActive: true },
    include: {
      _count: { select: { checkItems: true } },
    },
    orderBy: { assetType: 'asc' },
  });

  const result: Record<string, {
    fileName: string;
    version: string;
    description: string;
    itemCount: number;
  }> = {};

  for (const s of scripts) {
    result[s.assetType] = {
      fileName: s.fileName,
      version: s.version,
      description: s.description || '',
      itemCount: s._count.checkItems,
    };
  }

  return result;
}

/**
 * 지원되는 리눅스 배포판 목록 반환
 */
export function getSupportedDistros(): Array<{ id: LinuxDistro; name: string; description: string }> {
  return [
    { id: 'ubuntu', name: 'Ubuntu', description: 'Ubuntu 18.04/20.04/22.04/24.04 LTS' },
    { id: 'centos', name: 'CentOS', description: 'CentOS 7/8/Stream' },
    { id: 'rocky', name: 'Rocky Linux', description: 'Rocky Linux 8/9' },
    { id: 'debian', name: 'Debian', description: 'Debian 10/11/12' },
    { id: 'rhel', name: 'RHEL', description: 'Red Hat Enterprise Linux 7/8/9' },
    { id: 'generic', name: '범용 Linux', description: '호환 가능한 범용 Bash 스크립트' },
  ];
}

// ============================================================
// KISA 정적 스크립트 (KISA-CIIP-2026 기반)
// DB 기반 동적 생성과는 별개로, 디스크의 scripts/kisa-*.* 정적 파일을 서빙
// ============================================================

/**
 * KISA 진단 스크립트 도메인 정의 (총 7개 자산 유형)
 *
 * 정적 파일은 프로젝트 루트의 scripts/ 디렉터리에 위치:
 *   - server-linux: kisa-server-linux.sh
 *   - server-windows: kisa-server-windows.ps1
 *   - network: kisa-network.sh
 *   - database: kisa-database.sh
 *   - cloud: kisa-cloud.sh
 *   - web: kisa-web.sh
 *   - pc: kisa-pc.sh
 */
export const KISA_DOMAINS: ReadonlyArray<{
  id: 'server-linux' | 'server-windows' | 'network' | 'database' | 'cloud' | 'web' | 'pc';
  fileName: string;
  contentType: 'text/x-sh' | 'text/x-powershell';
  label: string;
}> = [
  { id: 'server-linux',   fileName: 'kisa-server-linux.sh',   contentType: 'text/x-sh',          label: 'KISA Linux 서버 (Ubuntu/CentOS/Rocky/Amazon)' },
  { id: 'server-windows', fileName: 'kisa-server-windows.ps1', contentType: 'text/x-powershell', label: 'KISA Windows Server (2019/2022)' },
  { id: 'network',        fileName: 'kisa-network.sh',         contentType: 'text/x-sh',          label: 'KISA 네트워크 장비 (Cisco/Linux router)' },
  { id: 'database',       fileName: 'kisa-database.sh',        contentType: 'text/x-sh',          label: 'KISA DBMS (MySQL/PostgreSQL/Oracle/MSSQL)' },
  { id: 'cloud',          fileName: 'kisa-cloud.sh',           contentType: 'text/x-sh',          label: 'KISA 클라우드 (AWS/Azure/GCP)' },
  { id: 'web',            fileName: 'kisa-web.sh',             contentType: 'text/x-sh',          label: 'KISA 웹 서버 (Apache/Nginx/IIS)' },
  { id: 'pc',             fileName: 'kisa-pc.sh',              contentType: 'text/x-sh',          label: 'KISA PC (Windows/macOS)' },
];

export interface KisaScriptResult {
  domain: string;
  fileName: string;
  contentType: 'text/x-sh' | 'text/x-powershell';
  content: string;
  contentSize: number;
  fileSize: number;          // 디스크 상의 byte 크기 (UTF-8)
  checksumSha256: string;
  label: string;
}

const KISA_SCRIPTS_DIR = process.env.KISA_SCRIPTS_DIR || join(process.cwd(), 'scripts');

/**
 * 주어진 KISA 도메인 ID에 해당하는 정적 스크립트 파일을 읽어 반환.
 * - 파일이 없거나 domain id가 KISA_DOMAINS에 없으면 null 반환
 * - disk read 실패(권한 등)도 null 반환
 */
export function getKisaScript(
  domainId: typeof KISA_DOMAINS[number]['id'] | string,
): KisaScriptResult | null {
  const entry = KISA_DOMAINS.find(d => d.id === domainId);
  if (!entry) return null;

  const filePath = join(KISA_SCRIPTS_DIR, entry.fileName);
  if (!existsSync(filePath)) return null;

  let content: string;
  try {
    content = readFileSync(filePath, 'utf-8');
  } catch (err) {
    console.error(`[ScriptGenerator] Failed to read KISA script ${filePath}:`, err);
    return null;
  }

  const checksumSha256 = createHash('sha256').update(content, 'utf-8').digest('hex');
  const fileSize = Buffer.byteLength(content, 'utf-8');

  return {
    domain: entry.id,
    fileName: entry.fileName,
    contentType: entry.contentType,
    content,
    contentSize: content.length,
    fileSize,
    checksumSha256,
    label: entry.label,
  };
}

export interface KisaScriptMeta {
  domain: string;
  fileName: string;
  contentType: 'text/x-sh' | 'text/x-powershell';
  contentSize: number;
  fileSize: number;
  checksumSha256: string;
  label: string;
}

/**
 * 디스크에 실제로 존재하는 KISA 정적 스크립트의 메타데이터 배열 반환.
 * 파일이 아직 작성되지 않은 도메인은 자동으로 제외됨.
 */
export function listKisaScripts(): KisaScriptMeta[] {
  const out: KisaScriptMeta[] = [];
  for (const entry of KISA_DOMAINS) {
    const script = getKisaScript(entry.id);
    if (script) {
      const { content: _content, ...meta } = script;
      void _content;
      out.push(meta);
    }
  }
  return out;
}
