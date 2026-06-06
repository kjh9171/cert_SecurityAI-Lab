/**
 * Pipeline End-to-End Test
 * 
 * For each of the 6 asset types (SERVER, NETWORK, DATABASE, WEB, CLOUD, ENDPOINT):
 * 1. Generate the diagnostic script using script-generator
 * 2. Create a simulated result file (what the script would output when executed)
 * 3. Test AI analysis (basicAnalyze/parseTxtResult) against the result
 * 4. Generate a unified report from the result
 * 5. Report any inconsistencies
 */

import { generateScriptForAssetType, getSupportedDistros } from '../src/lib/services/script-generator';
import { basicAnalyze, analyzeChecklistResults } from '../src/lib/ai';
import { generateUnifiedReport, calculateComplianceScore, CheckItemResult } from '../src/lib/services/report-generator';
import { extractOSInfo } from '../src/lib/cve-analyzer';

const ASSET_TYPES = ['SERVER', 'NETWORK', 'DATABASE', 'WEB', 'CLOUD', 'ENDPOINT'] as const;

interface SimulatedResult {
  assetType: string;
  txtContent: string;
  description: string;
}

function generateSimulatedResult(assetType: string): SimulatedResult {
  const desc = `${assetType} 보안 진단 결과`;
  
  const lines: string[] = [];
  
  // Header matching the generated script output format
  lines.push('========================================================================');
  lines.push('===                    CERT SecurityAI Lab 보안 진단 결과                    ===');
  lines.push('========================================================================');
  lines.push('');
  lines.push(`진단 대상: test-${assetType.toLowerCase()}-001`);
  lines.push(`진단 시간: $(date -u +"%Y-%m-%dT%H:%M:%SZ")`);
  lines.push(`자산 유형: ${assetType}`);
  lines.push('');
  lines.push('========================================================================');
  lines.push('');
  lines.push('=== 시스템 정보 ===');
  lines.push('');
  
  // System info per asset type
  const sysInfo: Record<string, { os: string; kernel: string; hostname: string; ip: string; services: string[] }> = {
    SERVER:   { os: 'Ubuntu 22.04 LTS', kernel: '5.15.0-86-generic', hostname: 'svr-web-001', ip: '10.10.1.10', services: ['ssh: OpenSSH_8.9', 'nginx: nginx/1.24.0', 'mysql: MySQL 8.0.35'] },
    NETWORK:  { os: 'Cisco IOS XE 17.3', kernel: '', hostname: 'core-sw-01', ip: '10.10.0.1', services: ['snmp', 'ssh'] },
    DATABASE: { os: 'CentOS 7.9', kernel: '3.10.0-1160', hostname: 'db-master-01', ip: '10.10.2.5', services: ['mysql: MySQL 8.0.36', 'postgresql: PostgreSQL 15.4'] },
    WEB:      { os: 'Rocky Linux 8.8', kernel: '4.18.0-477', hostname: 'web-was-01', ip: '10.10.3.20', services: ['apache: Apache/2.4.57', 'php: PHP 8.1.22', 'java: Java 17.0.8'] },
    CLOUD:    { os: 'Amazon Linux 2023', kernel: '6.1.75-99.163', hostname: 'ip-10-0-1-50', ip: '10.0.1.50', services: ['docker: Docker 24.0.7', 'nginx: nginx/1.24.0'] },
    ENDPOINT: { os: 'Windows 11 Pro 23H2', kernel: '22631.2861', hostname: 'DESKTOP-A3B8C2', ip: '192.168.1.100', services: ['windows defender', 'bitlocker'] },
  };
  
  const info = sysInfo[assetType] || sysInfo.SERVER;
  
  lines.push('  [시스템 정보]');
  lines.push(`  OS: ${info.os}`);
  lines.push(`  커널: ${info.kernel}`);
  lines.push(`  호스트명: ${info.hostname}`);
  lines.push(`  IP: ${info.ip}`);
  lines.push('');
  
  lines.push('  [설치된 서비스/패키지 정보]');
  for (const svc of info.services) {
    lines.push(`  ${svc}`);
  }
  lines.push('');
  
  // Check items per asset type (simulating PASS/FAIL/NA)
  const checkResults: Array<{ id: string; checkName: string; result: 'GOOD' | 'BAD' | 'N/A'; severity: string; category: string }> = [];
  
  switch (assetType) {
    case 'SERVER':
      checkResults.push(
        { id: '1', checkName: 'root 계정 원격 접속 제한', result: 'BAD', severity: 'high', category: '계정관리' },
        { id: '2', checkName: '패스워드 복잡도 정책 설정', result: 'GOOD', severity: 'high', category: '계정관리' },
        { id: '3', checkName: '불필요한 계정 존재 여부', result: 'GOOD', severity: 'medium', category: '계정관리' },
        { id: '4', checkName: '계정 잠금 임계값 설정', result: 'BAD', severity: 'high', category: '계정관리' },
        { id: '5', checkName: '세션 타임아웃 설정', result: 'BAD', severity: 'medium', category: '계정관리' },
        { id: '6', checkName: '불필요한 서비스 제거', result: 'GOOD', severity: 'medium', category: '서비스관리' },
        { id: '7', checkName: 'cron 파일 권한 설정', result: 'GOOD', severity: 'low', category: '서비스관리' },
        { id: '8', checkName: '최신 보안 패치 적용 여부', result: 'BAD', severity: 'high', category: '패치관리' },
        { id: '9', checkName: 'syslog 로그 설정', result: 'GOOD', severity: 'medium', category: '로그관리' },
        { id: '10', checkName: '로그 파일 권한 설정', result: 'GOOD', severity: 'medium', category: '로그관리' },
        { id: '11', checkName: '세계 쓰기 가능 파일 존재 여부', result: 'GOOD', severity: 'high', category: '파일시스템' },
        { id: '12', checkName: '/tmp 파티션 분리 여부', result: 'N/A', severity: 'medium', category: '파일시스템' },
        { id: '13', checkName: 'SSH 프로토콜 버전 설정', result: 'GOOD', severity: 'high', category: '네트워크' },
        { id: '14', checkName: '방화벽 실행 여부', result: 'GOOD', severity: 'high', category: '네트워크' },
        { id: '15', checkName: '불필요한 포트 오픈 확인', result: 'BAD', severity: 'medium', category: '네트워크' },
      );
      break;
    case 'NETWORK':
      checkResults.push(
        { id: '1', checkName: '관리자 계정 보안 설정', result: 'GOOD', severity: 'high', category: '계정관리' },
        { id: '2', checkName: '원격 접속 프로토콜 설정', result: 'GOOD', severity: 'high', category: '계정관리' },
        { id: '3', checkName: 'SNMP 커뮤니티 스트링', result: 'BAD', severity: 'critical', category: '네트워크' },
        { id: '4', checkName: 'ACL 설정 상태', result: 'BAD', severity: 'high', category: '네트워크' },
        { id: '5', checkName: '불필요한 포트 차단', result: 'GOOD', severity: 'medium', category: '네트워크' },
        { id: '6', checkName: '로그 기록 설정', result: 'BAD', severity: 'medium', category: '네트워크' },
        { id: '7', checkName: 'VTP/VLAN 설정 보안', result: 'GOOD', severity: 'medium', category: '네트워크' },
        { id: '8', checkName: 'STP 보안 설정', result: 'GOOD', severity: 'low', category: '네트워크' },
        { id: '9', checkName: '비밀번호 암호화 설정', result: 'GOOD', severity: 'high', category: '계정관리' },
        { id: '10', checkName: 'NTP 설정 상태', result: 'GOOD', severity: 'low', category: '네트워크' },
      );
      break;
    case 'DATABASE':
      checkResults.push(
        { id: '1', checkName: '기본 계정 제거', result: 'BAD', severity: 'high', category: '계정관리' },
        { id: '2', checkName: '불필요한 사용자 계정 존재 여부', result: 'GOOD', severity: 'medium', category: '계정관리' },
        { id: '3', checkName: '원격 접속 제한', result: 'BAD', severity: 'critical', category: '접근제어' },
        { id: '4', checkName: '네트워크 접근 제한 설정', result: 'GOOD', severity: 'high', category: '접근제어' },
        { id: '5', checkName: '패스워드 정책 설정', result: 'GOOD', severity: 'high', category: '계정관리' },
        { id: '6', checkName: '감사 로그 설정', result: 'BAD', severity: 'high', category: '감사' },
        { id: '7', checkName: '에러 로그 설정', result: 'GOOD', severity: 'medium', category: '감사' },
        { id: '8', checkName: '통신 구간 암호화', result: 'N/A', severity: 'high', category: '암호화' },
        { id: '9', checkName: '데이터 암호화 설정', result: 'BAD', severity: 'high', category: '암호화' },
        { id: '10', checkName: 'DB 버전 및 패치 상태', result: 'GOOD', severity: 'medium', category: '서비스관리' },
        { id: '11', checkName: 'DB 데이터 파일 권한', result: 'GOOD', severity: 'medium', category: '파일시스템' },
      );
      break;
    case 'WEB':
      checkResults.push(
        { id: '1', checkName: 'HTTP 보안 헤더 설정', result: 'BAD', severity: 'high', category: '보안헤더' },
        { id: '2', checkName: 'CORS 정책 설정', result: 'GOOD', severity: 'high', category: '보안헤더' },
        { id: '3', checkName: 'Content Security Policy 설정', result: 'BAD', severity: 'high', category: '보안헤더' },
        { id: '4', checkName: '세션 쿠키 보안 속성', result: 'GOOD', severity: 'high', category: '세션관리' },
        { id: '5', checkName: '세션 타임아웃 설정', result: 'GOOD', severity: 'medium', category: '세션관리' },
        { id: '6', checkName: '로그인 시도 제한', result: 'BAD', severity: 'high', category: '인증' },
        { id: '7', checkName: '비밀번호 정책 적용', result: 'GOOD', severity: 'medium', category: '인증' },
        { id: '8', checkName: 'SQL Injection 방어', result: 'BAD', severity: 'critical', category: '입력검증' },
        { id: '9', checkName: 'XSS 방어', result: 'GOOD', severity: 'critical', category: '입력검증' },
        { id: '10', checkName: '파일 업로드 제한', result: 'BAD', severity: 'high', category: '입력검증' },
        { id: '11', checkName: 'HTTPS 강제 전환', result: 'GOOD', severity: 'high', category: '암호화' },
        { id: '12', checkName: '전송 구간 암호화(TLS)', result: 'GOOD', severity: 'high', category: '암호화' },
        { id: '13', checkName: '웹 접근 로그 설정', result: 'BAD', severity: 'medium', category: '로그관리' },
      );
      break;
    case 'CLOUD':
      checkResults.push(
        { id: '1', checkName: '루트 계정 MFA 설정', result: 'BAD', severity: 'critical', category: 'IAM' },
        { id: '2', checkName: 'IAM 사용자 MFA 활성화', result: 'GOOD', severity: 'high', category: 'IAM' },
        { id: '3', checkName: '불필요한 IAM 계정 및 키', result: 'BAD', severity: 'high', category: 'IAM' },
        { id: '4', checkName: 'IAM 정책 최소 권한 원칙', result: 'GOOD', severity: 'high', category: 'IAM' },
        { id: '5', checkName: 'S3 버킷 공개 접근 차단', result: 'BAD', severity: 'critical', category: '스토리지' },
        { id: '6', checkName: 'S3 버킷 암호화 설정', result: 'GOOD', severity: 'high', category: '스토리지' },
        { id: '7', checkName: '보안 그룹 규칙 감사', result: 'BAD', severity: 'critical', category: '네트워크' },
        { id: '8', checkName: 'VPC Flow Logs 활성화', result: 'GOOD', severity: 'medium', category: '네트워크' },
        { id: '9', checkName: 'CloudTrail 로깅 설정', result: 'GOOD', severity: 'high', category: '네트워크' },
        { id: '10', checkName: 'CloudWatch 알림 설정', result: 'GOOD', severity: 'medium', category: '감사' },
        { id: '11', checkName: 'EBS 볼륨 암호화', result: 'BAD', severity: 'high', category: '암호화' },
        { id: '12', checkName: '비밀번호 정책 설정', result: 'GOOD', severity: 'medium', category: 'IAM' },
      );
      break;
    case 'ENDPOINT':
      checkResults.push(
        { id: '1', checkName: '백신 소프트웨어 설치 및 실행', result: 'GOOD', severity: 'critical', category: '엔드포인트보안' },
        { id: '2', checkName: '백신 정의 업데이트 상태', result: 'GOOD', severity: 'high', category: '엔드포인트보안' },
        { id: '3', checkName: 'Windows Defender 방화벽 활성화', result: 'BAD', severity: 'high', category: '엔드포인트보안' },
        { id: '4', checkName: '화면 보호기 및 잠금 설정', result: 'BAD', severity: 'medium', category: '시스템보안' },
        { id: '5', checkName: '최신 보안 업데이트 상태', result: 'GOOD', severity: 'high', category: '시스템보안' },
        { id: '6', checkName: '디스크 암호화(BitLocker) 상태', result: 'BAD', severity: 'high', category: '암호화' },
        { id: '7', checkName: 'BitLocker 복구 키 백업', result: 'GOOD', severity: 'medium', category: '암호화' },
        { id: '8', checkName: 'UAC(사용자 계정 컨트롤) 설정', result: 'GOOD', severity: 'medium', category: '접근제어' },
        { id: '9', checkName: 'USB 저장 장치 제어', result: 'GOOD', severity: 'medium', category: '접근제어' },
        { id: '10', checkName: '원격 데스크톱 설정', result: 'GOOD', severity: 'high', category: '시스템보안' },
        { id: '11', checkName: '로컬 관리자 계정 관리', result: 'BAD', severity: 'medium', category: '계정관리' },
        { id: '12', checkName: '게스트 계정 비활성화', result: 'GOOD', severity: 'high', category: '계정관리' },
        { id: '13', checkName: 'Windows 이벤트 로그 설정', result: 'GOOD', severity: 'medium', category: '로그관리' },
        { id: '14', checkName: 'Wi-Fi 보안 설정', result: 'GOOD', severity: 'high', category: '네트워크' },
        { id: '15', checkName: 'PowerShell 실행 정책', result: 'GOOD', severity: 'medium', category: '시스템보안' },
      );
      break;
  }
  
  // Write check items in the format parseTxtResult expects
  lines.push('------------------------------------------------------------------------');
  for (const check of checkResults) {
    lines.push(`Checklist ${check.id}`);
    lines.push(check.checkName);
    lines.push(`Result : ${check.result}`);
    lines.push(`Severity : ${check.severity}`);
    lines.push(`Category : ${check.category}`);
    lines.push('');
  }
  
  // Summary
  const good = checkResults.filter(r => r.result === 'GOOD').length;
  const bad = checkResults.filter(r => r.result === 'BAD').length;
  const na = checkResults.filter(r => r.result === 'N/A').length;
  const total = checkResults.length;
  const score = total > 0 ? Math.round((good / total) * 100) : 0;
  
  lines.push('========================================================================');
  lines.push('===                         진단 요약                              ===');
  lines.push('========================================================================');
  lines.push('');
  lines.push(`총 점검 항목: ${total}개`);
  lines.push(`양호 (GOOD): ${good}개`);
  lines.push(`취약 (BAD): ${bad}개`);
  lines.push(`해당없음 (N/A): ${na}개`);
  lines.push(`보안 점수: ${score}점 / 100점`);
  lines.push('');
  lines.push('========================================================================');
  lines.push('===                    CERT SecurityAI Lab 보안 진단 완료                    ===');
  lines.push('========================================================================');
  
  return {
    assetType,
    txtContent: lines.join('\n'),
    description: desc,
  };
}

async function main() {
  console.log('='.repeat(80));
  console.log('CERT SecurityAI Lab - 자산별 진단 파이프라인 종합 테스트');
  console.log('='.repeat(80));
  console.log();
  
  const results: Array<{
    assetType: string;
    scriptGenerated: boolean;
    scriptItemCount: number;
    osInfoExtracted: boolean;
    basicAnalyzeSuccess: boolean;
    basicAnalyzeScore: number;
    reportGenerated: boolean;
    reportScore: number;
    issues: string[];
  }> = [];
  
  for (const assetType of ASSET_TYPES) {
    console.log(`\n${'─'.repeat(60)}`);
    console.log(`  📋 ${assetType} 진단 테스트 시작`);
    console.log(`${'─'.repeat(60)}\n`);
    
    const issues: string[] = [];
    
    // Step 1: Script Generation
    console.log('  [1/5] 스크립트 생성 중...');
    let scriptGenerated = false;
    let scriptItemCount = 0;
    try {
      const script = await generateScriptForAssetType(assetType);
      if (script) {
        scriptGenerated = true;
        scriptItemCount = script.itemCount;
        console.log(`         ✅ 생성됨: ${script.fileName} (${script.itemCount}개 항목, ${script.version})`);
        console.log(`         📄 파일 크기: ${(script.fileSize / 1024).toFixed(1)}KB`);
        
        if (script.itemCount === 0) {
          issues.push(`${assetType}: 스크립트에 점검 항목이 0개입니다`);
        }
      } else {
        console.log('         ❌ 스크립트 생성 실패 (DB에 활성 스크립트 없음)');
        issues.push(`${assetType}: DB에 활성 ScanScript가 없습니다. seed-script-items.ts를 먼저 실행하세요.`);
        // Create fallback check items to still test the pipeline
        scriptItemCount = 0;
      }
    } catch (err) {
      console.log(`         ❌ 스크립트 생성 오류: ${err}`);
      issues.push(`${assetType}: 스크립트 생성 실패 - ${err}`);
    }
    
    // Step 2: Create simulated result
    console.log('  [2/5] 시뮬레이션된 진단 결과 생성 중...');
    const sim = generateSimulatedResult(assetType);
    console.log(`         ✅ 생성됨 (${sim.txtContent.length} bytes, ${assetType} 시뮬레이션)`);
    
    // Step 3: OS Info Extraction
    console.log('  [3/5] OS 정보 추출 중...');
    let osInfoExtracted = false;
    try {
      const osInfo = extractOSInfo(sim.txtContent);
      if (osInfo.osName && osInfo.osName !== '') {
        osInfoExtracted = true;
        console.log(`         ✅ 추출됨: ${osInfo.osName} ${osInfo.osVersion} (${osInfo.osType})`);
        console.log(`         서비스: ${osInfo.services.length > 0 ? osInfo.services.join(', ') : '없음'}`);
      } else {
        console.log(`         ⚠️  OS 이름을 추출할 수 없음 (osType=${osInfo.osType}, osName='${osInfo.osName}')`);
        issues.push(`${assetType}: extractOSInfo가 OS 이름을 추출하지 못함`);
      }
    } catch (err) {
      console.log(`         ❌ OS 정보 추출 오류: ${err}`);
      issues.push(`${assetType}: OS 정보 추출 실패 - ${err}`);
    }
    
    // Step 4: basicAnalyze (TXT parsing)
    console.log('  [4/5] AI 분석(기본 파서) 실행 중...');
    let basicAnalyzeSuccess = false;
    let basicAnalyzeScore = 0;
    try {
      const analysis = basicAnalyze(sim.txtContent);
      if (analysis.isValid) {
        basicAnalyzeSuccess = true;
        basicAnalyzeScore = analysis.score;
        console.log(`         ✅ 분석 성공 - 점수: ${analysis.score}점`);
        console.log(`         취약점: 치명=${analysis.critical} 높음=${analysis.high} 보통=${analysis.medium} 낮음=${analysis.low}`);
        console.log(`         분석 결과: ${analysis.summary?.substring(0, 80)}`);
      } else {
        console.log(`         ❌ 분석 실패 (isValid=false)`);
        console.log(`         오류: ${analysis.errorMessage}`);
        issues.push(`${assetType}: basicAnalyze가 TXT 결과를 파싱하지 못함 - ${analysis.errorMessage}`);
      }
    } catch (err) {
      console.log(`         ❌ 분석 오류: ${err}`);
      issues.push(`${assetType}: basicAnalyze 오류 - ${err}`);
    }
    
    // Step 5: Report Generation
    console.log('  [5/5] 통합 보고서 생성 중...');
    let reportGenerated = false;
    let reportScore = 0;
    
    if (basicAnalyzeSuccess) {
      try {
        const analysis = basicAnalyze(sim.txtContent);
        
        // Convert findings to CheckItemResult format
        const checkResults: CheckItemResult[] = analysis.findings.map((f, idx) => ({
          id: `finding-${idx}`,
          code: `V-${String(idx + 1).padStart(2, '0')}`,
          category: '취약점',
          checkName: f.title || '미분류 취약점',
          checkStandard: f.description,
          severity: f.severity,
          importance: f.severity === 'critical' || f.severity === 'high' ? '상' : f.severity === 'medium' ? '중' : '하',
          result: 'FAIL' as const,
          score: 0,
          maxScore: f.severity === 'critical' || f.severity === 'high' ? 3 : f.severity === 'medium' ? 2 : 1,
          remediation: f.recommendation,
        }));
        
        // Also add "passed" items from the full checklist to make a complete report
        const simResults = generateSimulatedResult(assetType);
        const txtAnalysis = basicAnalyze(simResults.txtContent);
        
        // Simulate full check results (passed + failed)
        const fullCheckResults: CheckItemResult[] = [];
        
        // Re-parse the TXT to extract individual check items (with severity from Severity: field)
        const lines = sim.txtContent.split('\n');
        let inChecklist = false;
        let currentId = '';
        let currentName = '';
        let currentResult = '';
        let currentSeverity = '';
        
        for (const line of lines) {
          const trimmed = line.trim();
          const clMatch = trimmed.match(/^Checklist\s+([\d.]+)/i);
          if (clMatch) {
            if (currentId && currentResult) {
              const isPass = currentResult === 'GOOD';
              const isNa = currentResult === 'N/A';
              const severity = isPass || isNa ? 'low' : (['critical', 'high', 'medium', 'low'].includes(currentSeverity) ? currentSeverity : 'medium');
              const importance = severity === 'critical' || severity === 'high' ? '상' : severity === 'medium' ? '중' : '하';
              fullCheckResults.push({
                id: `check-${currentId}`,
                code: currentId,
                category: '보안점검',
                checkName: currentName || '점검 항목',
                severity,
                importance,
                result: isPass ? 'PASS' : isNa ? 'NA' : 'FAIL',
                score: isPass ? 2 : 0,
                maxScore: 2,
              });
            }
            currentId = clMatch[1].replace(/\.+$/, '');
            currentName = '';
            currentResult = '';
            currentSeverity = '';
            continue;
          }
          
          if (currentId) {
            const resultMatch = trimmed.match(/^Result\s*:\s*(GOOD|BAD|N\/A)/);
            if (resultMatch) {
              currentResult = resultMatch[1];
            } else {
              const sevMatch = trimmed.match(/^Severity\s*:\s*(critical|high|medium|low)/i);
              if (sevMatch) {
                currentSeverity = sevMatch[1].toLowerCase();
              } else if (!currentName && !trimmed.match(/^Category\s*:/)) {
                currentName = trimmed;
              }
            }
          }
        }
        
        // Last check item
        if (currentId && currentResult) {
          const isPass = currentResult === 'GOOD';
          const isNa = currentResult === 'N/A';
          const severity = isPass || isNa ? 'low' : (['critical', 'high', 'medium', 'low'].includes(currentSeverity) ? currentSeverity : 'medium');
          const importance = severity === 'critical' || severity === 'high' ? '상' : severity === 'medium' ? '중' : '하';
          fullCheckResults.push({
            id: `check-${currentId}`,
            code: currentId,
            category: '보안점검',
            checkName: currentName || '점검 항목',
            severity,
            importance,
            result: isPass ? 'PASS' : isNa ? 'NA' : 'FAIL',
            score: isPass ? 2 : 0,
            maxScore: 2,
          });
        }
        
        const report = await generateUnifiedReport({
          targetName: `test-${assetType.toLowerCase()}-001`,
          assetType,
          assetAddress: sim.txtContent.match(/IP:\s*([^\s]+)/)?.[1] || '',
          checkResults: fullCheckResults.length > 0 ? fullCheckResults : checkResults,
        });
        
        reportGenerated = true;
        reportScore = report.score;
        console.log(`         ✅ 보고서 생성됨 - 보고서 ID: ${report.reportId}`);
        console.log(`         점수: ${report.score}점, 준수율: ${report.complianceRate}%`);
        console.log(`         전체: ${report.totalItems}개, 양호: ${report.passedItems}개, 취약: ${report.failedItems}개, N/A: ${report.naItems}개`);
        console.log(`         취약점 분포: 치명=${report.severityCounts.critical} 높음=${report.severityCounts.high} 보통=${report.severityCounts.medium} 낮음=${report.severityCounts.low}`);
        console.log(`         ISMS-P 매핑: ${report.ismsMappings.length}개`);
        console.log(`         조치 권고: ${report.remediationList.length}개`);
        
        // Check for issue: all items considered FAIL even if passed
        const expectedFailCount = simResults.txtContent.split('\n').filter(l => l.includes('Result : BAD')).length;
        if (report.failedItems !== expectedFailCount) {
          issues.push(`${assetType}: 보고서 취약 항목 수 불일치 (예상=${expectedFailCount}, 실제=${report.failedItems})`);
        }
      } catch (err) {
        console.log(`         ❌ 보고서 생성 오류: ${err}`);
        issues.push(`${assetType}: 보고서 생성 실패 - ${err}`);
      }
    } else {
      console.log(`         ⏭️  분석 실패로 보고서 생성 생략`);
    }
    
    results.push({
      assetType,
      scriptGenerated,
      scriptItemCount,
      osInfoExtracted,
      basicAnalyzeSuccess,
      basicAnalyzeScore,
      reportGenerated,
      reportScore,
      issues,
    });
  }
  
  // Summary
  console.log('\n\n');
  console.log('='.repeat(80));
  console.log('                         📊 테스트 결과 요약');
  console.log('='.repeat(80));
  console.log();
  
  const header = `${'자산 유형'.padEnd(15)} | ${'스크립트'.padEnd(10)} | ${'항목수'.padEnd(6)} | ${'OS정보'.padEnd(8)} | ${'분석'.padEnd(8)} | ${'점수'.padEnd(6)} | ${'보고서'.padEnd(8)} | ${'이슈'}`;
  console.log(header);
  console.log('-'.repeat(header.length));
  
  let totalIssues = 0;
  for (const r of results) {
    const issueStr = r.issues.length > 0 ? `❌ ${r.issues.length}개` : '✅';
    console.log(
      `${r.assetType.padEnd(15)} | ${r.scriptGenerated ? '✅' : '❌'.padEnd(10)} | ${String(r.scriptItemCount).padEnd(6)} | ${r.osInfoExtracted ? '✅'.padEnd(8) : '❌'.padEnd(8)} | ${r.basicAnalyzeSuccess ? '✅'.padEnd(8) : '❌'.padEnd(8)} | ${String(r.basicAnalyzeScore).padEnd(6)} | ${r.reportGenerated ? '✅'.padEnd(8) : '❌'.padEnd(8)} | ${issueStr}`
    );
    if (r.issues.length > 0) {
      for (const issue of r.issues) {
        console.log(`     └─ ${issue}`);
      }
    }
    totalIssues += r.issues.length;
  }
  
  console.log();
  console.log('-'.repeat(60));
  console.log(`총 ${results.length}개 자산 유형 테스트 완료`);
  console.log(`전체 이슈: ${totalIssues}개`);
  
  if (totalIssues > 0) {
    console.log('\n❌ 수정이 필요한 이슈가 있습니다.');
  } else {
    console.log('\n✅ 모든 자산 유형에서 파이프라인이 정상 동작합니다.');
  }
  
  // Detailed inconsistency analysis
  console.log('\n\n');
  console.log('='.repeat(80));
  console.log('                🔍 일관성 분석 - 모든 자산 유형 비교');
  console.log('='.repeat(80));
  console.log();
  
  // Check 1: All asset types should have scripts
  const allHaveScripts = results.every(r => r.scriptGenerated);
  console.log(`[1] 모든 자산 유형이 스크립트를 생성하는가? ${allHaveScripts ? '✅ 예' : '❌ 아니오'}`);
  if (!allHaveScripts) {
    const missing = results.filter(r => !r.scriptGenerated).map(r => r.assetType);
    console.log(`    누락: ${missing.join(', ')}`);
  }
  
  // Check 2: All asset types' results should parse with basicAnalyze
  const allParseSuccess = results.every(r => r.basicAnalyzeSuccess);
  console.log(`[2] 모든 자산 유형의 결과가 TXT 파서로 파싱되는가? ${allParseSuccess ? '✅ 예' : '❌ 아니오'}`);
  if (!allParseSuccess) {
    const failed = results.filter(r => !r.basicAnalyzeSuccess).map(r => r.assetType);
    console.log(`    실패: ${failed.join(', ')}`);
  }
  
  // Check 3: Reports generated for all
  const allReportsGenerated = results.every(r => r.reportGenerated);
  console.log(`[3] 모든 자산 유형의 통합 보고서가 생성되는가? ${allReportsGenerated ? '✅ 예' : '❌ 아니오'}`);
  if (!allReportsGenerated) {
    const noReport = results.filter(r => !r.reportGenerated).map(r => r.assetType);
    console.log(`    실패: ${noReport.join(', ')}`);
  }
  
  // Check 4: OS info extraction consistent across types
  const allOSExtracted = results.every(r => r.osInfoExtracted);
  console.log(`[4] 모든 자산 유형에서 OS 정보가 추출되는가? ${allOSExtracted ? '✅ 예' : '❌ 아니오'}`);
  if (!allOSExtracted) {
    const noOS = results.filter(r => !r.osInfoExtracted).map(r => r.assetType);
    console.log(`    실패: ${noOS.join(', ')}`);
  }
  
  // Check 5: Score consistency
  console.log(`[5] 점수 분포: ${results.map(r => `${r.assetType}=${r.basicAnalyzeScore}`).join(', ')}`);
  
  console.log('\n');
  console.log('='.repeat(80));
  console.log('                  💡 권장 개선사항');
  console.log('='.repeat(80));
  
  // Categorize issues
  const pipelineIssues = results.filter(r => r.issues.length > 0);
  if (pipelineIssues.length === 0) {
    console.log('\n✅ 발견된 일관성 문제 없음 - 모든 자산 유형에서 파이프라인이 정상 동작');
  } else {
    for (const r of pipelineIssues) {
      console.log(`\n❌ ${r.assetType}:`);
      for (const issue of r.issues) {
        console.log(`   - ${issue}`);
      }
    }
  }
  
  process.exit(0);
}

main().catch(err => {
  console.error('테스트 오류:', err);
  process.exit(1);
});
