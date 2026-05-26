// ============================================================
// 자산 유형별 진단 스크립트 동적 생성 서비스
//
// 관리자 대시보드에서 등록한 ScriptCheckItem(보안 점검 항목)을
// 기반으로 실제 실행 가능한 진단 스크립트를 자동 생성합니다.
//
// 지원 자산 유형:
// - SERVER: Linux Bash 스크립트
// - NETWORK: Linux Bash 스크립트 (네트워크 장비 연동)
// - DATABASE: Linux Bash 스크립트 (DB 연동)
// - WEB: Linux Bash 스크립트 (웹 서버 점검)
// - CLOUD: Linux Bash 스크립트 (CLI 기반 클라우드 점검)
// - ENDPOINT: Windows PowerShell 스크립트
// ============================================================

import prisma from '@/lib/prisma';
import { createHash } from 'crypto';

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
}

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
    outputFile: 'secuaudit_result.json',
    dateCmd: 'date -u +"%Y-%m-%dT%H:%M:%SZ"',
    shellType: 'bash',
  },
  NETWORK: {
    extension: '.sh',
    shebang: '#!/bin/bash',
    commentChar: '#',
    outputFile: 'secuaudit_result.json',
    dateCmd: 'date -u +"%Y-%m-%dT%H:%M:%SZ"',
    shellType: 'bash',
  },
  DATABASE: {
    extension: '.sh',
    shebang: '#!/bin/bash',
    commentChar: '#',
    outputFile: 'secuaudit_result.json',
    dateCmd: 'date -u +"%Y-%m-%dT%H:%M:%SZ"',
    shellType: 'bash',
  },
  WEB: {
    extension: '.sh',
    shebang: '#!/bin/bash',
    commentChar: '#',
    outputFile: 'secuaudit_result.json',
    dateCmd: 'date -u +"%Y-%m-%dT%H:%M:%SZ"',
    shellType: 'bash',
  },
  CLOUD: {
    extension: '.sh',
    shebang: '#!/bin/bash',
    commentChar: '#',
    outputFile: 'secuaudit_result.json',
    dateCmd: 'date -u +"%Y-%m-%dT%H:%M:%SZ"',
    shellType: 'bash',
  },
  ENDPOINT: {
    extension: '.ps1',
    shebang: '<#',
    commentChar: '#',
    outputFile: 'secuaudit_result.json',
    dateCmd: 'Get-Date -Format "yyyy-MM-ddTHH:mm:ssZ"',
    shellType: 'powershell',
  },
};

/**
 * ScriptCheckItem 레코드를 기반으로 Bash 진단 스크립트 생성
 * 각 항목의 command를 실행하고 결과를 JSON으로 출력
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
  lines.push(`${config.commentChar} SecuAudit ${assetType} Security Diagnostic Script`);
  lines.push(`${config.commentChar} Auto-generated from admin-managed check items`);
  lines.push(`${config.commentChar} Generated at: $(date)`);
  lines.push(`${config.commentChar} ============================================================`);
  lines.push('');
  lines.push('set -e');
  lines.push('');
  lines.push('OUTPUT_FILE="' + outputFileName + '"');
  lines.push('TARGET=$(hostname)');
  lines.push('TIMESTAMP=$(' + config.dateCmd + ')');
  lines.push('');
  lines.push('cat > "$OUTPUT_FILE" << EOFSCRIPTHEADER');
  lines.push('{');
  lines.push('  "target": "$TARGET",');
  lines.push('  "timestamp": "$TIMESTAMP",');
  lines.push('  "assetType": "' + assetType + '",');
  lines.push('  "summary": {');
  lines.push('    "score": 0,');
  lines.push('    "total": ' + items.length + ',');
  lines.push('    "passed": 0,');
  lines.push('    "failed": 0,');
  lines.push('    "na": 0');
  lines.push('  },');
  lines.push('  "findings": [');
  lines.push('EOFSCRIPTHEADER');
  lines.push('');

  items.forEach((item, idx) => {
    const isLast = idx === items.length - 1;
    const comma = isLast ? '' : ',';

    lines.push(`echo "  {"`);
    lines.push(`echo "    \\"code\\": \\"${assetType}-${String(item.order).padStart(2, '0')}\\""`);
    lines.push(`echo "    \\"category\\": \\"${item.category}\\""`);
    lines.push(`echo "    \\"title\\": \\"${item.checkName}\\""`);
    lines.push(`echo "    \\"severity\\": \\"${item.severity}\\""`);

    if (item.command) {
      lines.push(`echo "    \\"command\\": \\"${item.command}\\""`);
      lines.push('');
      lines.push(`echo "    \\"result\\": \\"checking\\""`);
      lines.push('');
      // 실행 결과 확인
      lines.push(`CHECK_RESULT=$(eval "${item.command}" 2>/dev/null || echo "ERROR")`);
      lines.push(`EXPECTED="${item.expectedResult || ''}"`);
      lines.push('');
      lines.push(`if echo "$CHECK_RESULT" | grep -qi "$EXPECTED" 2>/dev/null; then`);
      lines.push(`  echo "    \\"checkResult\\": \\"PASS\\""`);
      lines.push(`  echo "    \\"actualValue\\": \\"$CHECK_RESULT\\""`);
      lines.push('else');
      lines.push(`  echo "    \\"checkResult\\": \\"FAIL\\""`);
      lines.push(`  echo "    \\"actualValue\\": \\"$CHECK_RESULT\\""`);
      lines.push('fi');
    } else {
      lines.push(`echo "    \\"result\\": \\"manual\\""`);
    }

    if (item.remediation) {
      lines.push(`echo "    \\"remediation\\": \\"${item.remediation}\\""`);
    }

    lines.push(`echo "  }${comma}"`);
    lines.push('');
  });

  lines.push('  ]');
  lines.push('}');
  lines.push('');
  lines.push('echo "=== Diagnostic complete ==="');
  lines.push('echo "Output saved to: $OUTPUT_FILE"');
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
  lines.push(`  SecuAudit ${assetType} Security Diagnostic Script`);
  lines.push('.DESCRIPTION');
  lines.push('  Auto-generated from admin-managed check items');
  lines.push(`  Generated at: $(Get-Date)`);
  lines.push('#>');
  lines.push('');
  lines.push('$ErrorActionPreference = "Stop"');
  lines.push('');
  lines.push('$outputFile = "' + outputFileName + '"');
  lines.push('$target = $env:COMPUTERNAME');
  lines.push('$timestamp = Get-Date -Format "yyyy-MM-ddTHH:mm:ssZ"');
  lines.push('');
  lines.push('$findings = @()');
  lines.push('');

  items.forEach((item) => {
    lines.push(`# [${item.category}] ${item.checkName}`);
    lines.push('$finding = @{');
    lines.push(`  code = "${assetType}-${String(item.order).padStart(2, '0')}"`);
    lines.push(`  category = "${item.category}"`);
    lines.push(`  title = "${item.checkName}"`);
    lines.push(`  severity = "${item.severity}"`);

    if (item.command) {
      lines.push('  command = @"');
      lines.push(item.command);
      lines.push('"@');
      lines.push('  checkResult = "checking"');
      lines.push('}');
      lines.push(`try {`);
      lines.push(`  $result = Invoke-Expression "${item.command}" 2>&1`);
      lines.push(`  $expected = "${item.expectedResult || ''}"`);
      lines.push(`  if ($result -match $expected) {`);
      lines.push(`    $finding.checkResult = "PASS"`);
      lines.push('  } else {');
      lines.push(`    $finding.checkResult = "FAIL"`);
      lines.push('  }');
      lines.push('  $finding.actualValue = "$result"');
      lines.push('} catch {');
      lines.push('  $finding.checkResult = "ERROR"');
      lines.push('  $finding.error = "$_"');
      lines.push('}');
    } else {
      lines.push('  result = "manual"');
      lines.push('}');
    }

    if (item.remediation) {
      lines.push(`$finding.remediation = "${item.remediation}"`);
    }

    lines.push('');
    lines.push('$findings += $finding');
    lines.push('');
  });

  lines.push('');
  lines.push('$summary = @{');
  lines.push('  score = 0');
  lines.push(`  total = ${items.length}`);
  lines.push('  passed = ($findings | Where-Object { $_.checkResult -eq "PASS" }).Count');
  lines.push('  failed = ($findings | Where-Object { $_.checkResult -eq "FAIL" }).Count');
  lines.push('  na = ($findings | Where-Object { $_.checkResult -eq "NA" }).Count');
  lines.push('}');
  lines.push('');
  lines.push('$report = @{');
  lines.push('  target = $target');
  lines.push('  timestamp = $timestamp');
  lines.push(`  assetType = "${assetType}"`);
  lines.push('  summary = $summary');
  lines.push('  findings = $findings');
  lines.push('}');
  lines.push('');
  lines.push('$report | ConvertTo-Json -Depth 10 | Set-Content -Path $outputFile');
  lines.push('');
  lines.push('Write-Host "=== Diagnostic complete ==="');
  lines.push('Write-Host "Output saved to: $outputFile"');
  lines.push('Get-Content $outputFile');

  return lines.join('\n');
}

/**
 * 주어진 자산 유형에 대한 진단 스크립트를 DB(ScriptCheckItem)에서 조회하여 생성합니다.
 *
 * @param assetType - 자산 유형 (SERVER, NETWORK, DATABASE, WEB, CLOUD, ENDPOINT)
 * @returns 생성된 스크립트 정보 (파일명, 내용, 체크섬 등)
 */
export async function generateScriptForAssetType(assetType: string): Promise<GeneratedScript | null> {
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

    // 3. 체크섬 계산
    const checksumSha256 = createHash('sha256').update(scriptContent, 'utf-8').digest('hex');
    const fileSize = Buffer.byteLength(scriptContent, 'utf-8');

    return {
      fileName: script.fileName,
      content: scriptContent,
      checksumSha256,
      version: script.version,
      description: script.description || `${assetType} 보안 진단 스크립트`,
      fileSize,
      itemCount: items.length,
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
