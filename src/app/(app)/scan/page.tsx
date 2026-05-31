'use client';
import { useState, useEffect, useRef } from 'react';
import { Card } from '@/app/(app)/ui/Card';
import { Button } from '@/app/(app)/ui/Button';
import { Badge } from '@/app/(app)/ui/Badge';
import Link from 'next/link';
import { getAllItems, getChecklistByCategory, getStats } from '@/data/unix-security-checklist';
import type { SecurityCheckItem, CheckResult } from '@/data/unix-security-checklist';
import { CENTOS_SCAN_ACTUAL_RESULTS, toCheckResult, CENTOS_SERVER_INFO, CENTOS_SCAN_DETAILS } from '@/data/centos-scan-result';
import PaywallModal from '@/components/plan/PaywallModal';

interface Asset {
  id: string;
  name: string;
  type: string;
  address: string;
  description: string | null;
  location: string | null;
  os: string | null;
  status: string;
  tags: string | null;
  managerName: string | null;
  responsiblePerson: string | null;
  createdAt: string;
  updatedAt: string;
  _count?: { scanUploads: number };
}

interface ScanResult {
  id: string;
  fileName: string;
  originalName: string;
  status: string;
  score: number | null;
  critical: number;
  high: number;
  medium: number;
  low: number;
  findings: unknown[];
  createdAt: string;
}

// ============================================================
// 자산 유형별 스크립트 메타데이터 조회
// DB(ScanScript 모델)에서 해당 자산 유형의 진단 스크립트 정보를 조회합니다.
// 기존 하드코딩된 SCRIPTS 객체를 대체하는 동적 방식입니다.
// ============================================================
const ASSET_TYPES = ['SERVER', 'NETWORK', 'DATABASE', 'WEB', 'CLOUD', 'ENDPOINT'] as const;
type AssetTypeLabel = typeof ASSET_TYPES[number];

/** 자산 유형별 한글 레이블 매핑 */
const ASSET_TYPE_LABELS: Record<string, string> = {
  SERVER: '서버 (OS)',
  NETWORK: '네트워크',
  DATABASE: '데이터베이스',
  WEB: '웹/WAS',
  CLOUD: '클라우드',
  ENDPOINT: '엔드포인트',
};

/** 자산 유형별 아이콘 매핑 */
const ASSET_TYPE_ICONS: Record<string, string> = {
  SERVER: '🖥️',
  NETWORK: '🌐',
  DATABASE: '🗄️',
  WEB: '🌍',
  CLOUD: '☁️',
  ENDPOINT: '💻',
};

const STEPS = ['자산 선택', '스크립트 다운로드', '결과 업로드', 'AI 분석', '보고서'];

const MOCK_PRESETS = {
  linux: {
    title: '리눅스 서버 보안 취약점 점검항목 예제',
    text: `[U-01] root 계정 원격 접속 제한
진단 기준: 원격 접속 시 root 계정 직접 로그인 금지 설정 적용 여부 확인.
조치 방법: /etc/ssh/sshd_config 파일에서 PermitRootLogin 설정을 no로 변경하고 ssh 서비스를 재기동한다.

[U-02] 패스워드 복잡성 설정 관리
진단 기준: 패스워드 설정 시 영문 대소문자, 숫자, 특수문자 혼용 여부 강제화 규격 점검.
조치 방법: /etc/pam.d/system-auth 파일에서 pam_pwquality.so 설정에 minlen=8 dcredit=-1 ucredit=-1 lcredit=-1 ocredit=-1 옵션을 적용한다.

[U-14] SUID, SGID 설정 파일 점검
진단 기준: 시스템 관리상 불필요한 SUID, SGID 설정 파일 방치 여부 확인.
조치 방법: 주요 명령어(newgrp 등)에 대해 SUID 권한을 제거하여 보안을 강화한다 (chmod -s /usr/bin/newgrp).

[U-03] 계정 잠금 임계값 설정
진단 기준: 원격 계정 접근 무단 시도시 5회 오류시 임시 잠금 처리 정책 점검.
조치 방법: /etc/pam.d/system-auth 파일 내 pam_tally2.so deny=5 unlock_time=120 옵션을 활성화한다.`,
  },
  windows: {
    title: '윈도우 서버 주요 보안 점검 가이드',
    text: `[W-01] Administrator 계정 이름 변경
진단 기준: 기본 관리자 계정 이름이 Administrator로 방치되어 무차별 대입 공격에 악용될 수 있는지 점검.
조치 방법: 로컬 사용자 관리자 그룹 내 관리자 계정 이름을 임의의 SecuredAdmin 등으로 개칭 변경합니다.

[W-02] 게스트 계정 비활성화 상태 확인
진단 기준: 비인가 외부 사용자 사용 목적의 Guest 계정이 활성 상태인지 점검.
조치 방법: 로컬 게스트 계정의 활성화 옵션을 비활성화(Disable) 처리합니다 (Disable-LocalUser -Name "Guest").

[W-03] 패스워드 최소 길이 제한
진단 기준: 로컬 사용자 패스워드 최소 자릿수가 8자 미만으로 적용되어 안전 수준이 미달인지 점검.
조치 방법: 로컬 보안 정책 중 암호 정책의 암호 최소 길이를 8자 이상으로 상향 조절합니다.`,
  },
};

export default function Scan() {
  const [step, setStep] = useState(0);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null);
  const [history, setHistory] = useState<ScanResult[]>([]);
  const [uploading, setUploading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [selectedScan, setSelectedScan] = useState<ScanResult | null>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [activeTab, setActiveTab] = useState<'diagnosis' | 'scriptbuilder' | 'security_checklist'>('diagnosis');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Script builder state
  const [sbTargetOs, setSbTargetOs] = useState<'linux' | 'windows'>('linux');
  const [sbInputMode, setSbInputMode] = useState<'url' | 'text'>('text');
  const [sbInputUrl, setSbInputUrl] = useState('');
  const [sbInputText, setSbInputText] = useState('');
  const [sbStructuredData, setSbStructuredData] = useState<Record<string, unknown> | null>(null);
  const [sbGeneratedScript, setSbGeneratedScript] = useState('');
  const [sbLoading, setSbLoading] = useState(false);
  const [sbResultTab, setSbResultTab] = useState<'table' | 'script' | 'terminal'>('table');
  const [sbTerminalLogs, setSbTerminalLogs] = useState<string[]>([]);
  const [sbTerminalRunning, setSbTerminalRunning] = useState(false);
  const [scriptMeta, setScriptMeta] = useState<{ checksumSha256: string; version: string; osVersions: string; description: string; fileSize: number } | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadProgressText, setUploadProgressText] = useState('');
  // ============================================================
  // 보안 점검 항목 상태 (자산 유형별 지원)
  // ============================================================
  // Unix 체크리스트 (기본, 하위 호환성 유지)
  const [checklistItems, setChecklistItems] = useState<SecurityCheckItem[]>(() => getAllItems());
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set(['계정 및 패스워드 관리']));
  const [clFilter, setClFilter] = useState<'all' | '미흡' | '양호' | '해당없음'>('all');
  const [clGenerating, setClGenerating] = useState(false);
  const [clReportResult, setClReportResult] = useState<{ score: number; reportId: string } | null>(null);
  const [showPaywall, setShowPaywall] = useState(false);
  const [showDlOptions, setShowDlOptions] = useState(false);
  const [dlDistro, setDlDistro] = useState<'ubuntu' | 'centos' | 'rocky' | 'debian' | 'rhel' | 'generic'>('generic');
  const [reportGenerated, setReportGenerated] = useState(false);
  
  // ============================================================
  // 진단 결과 → 보안 점검 항목 연동 상태
  // ============================================================
  const [autoPopulating, setAutoPopulating] = useState(false);
  const [autoPopulateMessage, setAutoPopulateMessage] = useState('');
  const [savingEval, setSavingEval] = useState(false);
  const [evalSaveMessage, setEvalSaveMessage] = useState('');
  const [clLastSaved, setClLastSaved] = useState<number>(0);
  
  // ============================================================
  // 통합 보고서 연동 상태 (점검 항목별 결과)
  // AI 분석 완료 후 unified report에서 추출한 항목별 점검 결과
  // ============================================================
  const [checkItemResults, setCheckItemResults] = useState<Array<{
    code: string;
    category: string;
    checkName: string;
    severity: string;
    result: string;
    score: number;
    maxScore: number;
  }> | null>(null);
  const [ismsMappingResults, setIsmsMappingResults] = useState<Array<{
    controlId: string;
    domain: string;
    title: string;
    result: string;
  }> | null>(null);
  
  // ============================================================
  // 자산 유형별 점검 항목 상태 (DB 기반)
  // 사용자가 선택한 자산 유형에 따라 API에서 점검 항목을 동적으로 로드합니다.
  // ============================================================
  const [checklistAssetType, setChecklistAssetType] = useState<string>('SERVER');
  const [checklistDbItems, setChecklistDbItems] = useState<Array<{
    category: string;
    items: Array<{
      id: string;
      checkName: string;
      description: string | null;
      command: string | null;
      expectedResult: string | null;
      severity: string;
      remediation: string | null;
      order: number;
      result?: 'PASS' | 'FAIL' | 'NA';
    }>;
  }>>([]);
  const [checklistDbLoading, setChecklistDbLoading] = useState(false);
  
  // ============================================================
  // CentOS 실제 진단 결과 연동 상태
  // 프로젝트_result.txt의 실제 점검 결과를 Unix 체크리스트에 매핑하여 표시합니다.
  // ============================================================
  const [centosScanLoaded, setCentosScanLoaded] = useState(false);
  const [centosScanApplied, setCentosScanApplied] = useState(false);
  
  // ============================================================
  // 스크립트 메타데이터 상태 (동적 로드)
  // ============================================================
  const [scriptInfoCache, setScriptInfoCache] = useState<Record<string, {
    fileName: string;
    version: string;
    checksumSha256?: string;
    description?: string;
    fileSize?: number;
    itemCount?: number;
  }>>({});

  useEffect(() => {
    loadAssets();
    loadHistory();
  }, []);

  useEffect(() => {
    if (!analyzing) return;
    const timer = setInterval(() => {
      setProgress((p) => {
        if (p >= 100) {
          clearInterval(timer);
          setAnalyzing(false);
          setStep(4);
          loadHistory();
          return 100;
        }
        return p + 3;
      });
    }, 100);
    return () => clearInterval(timer);
  }, [analyzing]);

  // ============================================================
  // 분석 완료(Step 4) 시 보안 점검 항목 자동 연동
  // 진단 결과(findings) → ScriptCheckItem 매핑 → 통합 보고서 조회
  // ============================================================
  useEffect(() => {
    if (step === 4 && selectedScan && selectedAsset) {
      // 1. 진단 결과를 보안 점검 항목에 자동 매핑
      fetch('/api/checklist/auto-populate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scanUploadId: selectedScan.id,
          assetType: selectedAsset.type,
        }),
      }).then(res => res.json()).then(data => {
        if (data.success && data.items.length > 0) {
          setAutoPopulateMessage(data.message || `${data.mappingStats.matched}개 항목 매핑됨`);
          // 2. 매핑된 항목을 체크리스트 DB items에 저장
          setChecklistDbItems(data.items);
          setChecklistAssetType(selectedAsset.type);
          // 3. 매핑된 결과를 Evaluation 테이블에 저장
          const evaluationItems = data.items.flatMap((cat: any) =>
            cat.items
              .filter((i: any) => i.result !== undefined && i.result !== null)
              .map((i: any) => ({ itemId: i.id, result: i.result }))
          );
          if (evaluationItems.length > 0) {
            fetch('/api/checklist/save-evaluations', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ assetType: selectedAsset.type, items: evaluationItems }),
            }).catch(() => {});
          }
          // 4. 통합 보고서에서 checkResults 추출
          const allItems = data.items.flatMap((cat: any) => cat.items);
          const results = allItems.map((item: any) => ({
            code: String(item.order),
            category: item.category,
            checkName: item.checkName,
            severity: item.severity,
            result: item.result === 'PASS' ? '양호' : item.result === 'FAIL' ? '취약' : 'N/A',
            score: item.result === 'PASS' ? 1 : 0,
            maxScore: 1,
          }));
          setCheckItemResults(results);
          setClLastSaved(Date.now());
        }
      }).catch(() => {});
      // 5. 통합 보고서 조회 (ISMS-P 매핑 정보)
      fetch(`/api/reports?includeDetails=true&limit=5`)
        .then(res => res.json())
        .then(data => {
          if (data.reports && data.reports.length > 0) {
            const latest = data.reports[0];
            if (latest.parsedContent?.ismsMappings) {
              setIsmsMappingResults(latest.parsedContent.ismsMappings);
            }
          }
        }).catch(() => {});
    }
  }, [step, selectedScan?.id]);

  // ============================================================
  // 자산 선택 시 스크립트 메타데이터 자동 로드
  // 사용자가 진단할 자산을 선택하면 해당 자산 유형의 스크립트 정보를
  // DB(ScanScript)에서 조회하여 화면에 표시합니다.
  // ============================================================
  useEffect(() => {
    if (selectedAsset) {
      loadScriptMeta(selectedAsset.type);
    }
  }, [selectedAsset]);

  const loadAssets = async () => {
    try {
      const res = await fetch('/api/assets');
      if (res.ok) {
        const data = await res.json();
        setAssets(data.assets || []);
      }
    } catch { /* ignore */ }
  };

  const loadHistory = async () => {
    try {
      const res = await fetch('/api/scan');
      if (res.ok) {
        const data = await res.json();
        setHistory(data.scans || []);
      }
    } catch { /* ignore */ }
  };

  // ============================================================
  // 자산 유형별 보안 점검 항목 로드
  // 사용자가 선택한 자산 유형에 따라 DB에서 점검 항목을 조회합니다.
  // ============================================================
  const loadChecklistByAssetType = async (assetType: string) => {
    setChecklistDbLoading(true);
    try {
      const res = await fetch(`/api/checklist/by-asset-type?assetType=${assetType}`);
      if (res.ok) {
        const data = await res.json();
        if (data.success && data.checklistItems) {
          setChecklistDbItems(data.checklistItems);
        }
      }
    } catch {
      console.error('[Checklist] Failed to load items for:', assetType);
    }
    setChecklistDbLoading(false);
  };

  // ============================================================
  // 스크립트 메타데이터 로드
  // 선택한 자산 유형의 진단 스크립트 정보를 API에서 조회합니다.
  // ============================================================
  const loadScriptMeta = async (assetType: string) => {
    if (scriptInfoCache[assetType]) return scriptInfoCache[assetType];
    try {
      const res = await fetch(`/api/scan/script?type=${assetType}&meta=true`);
      if (res.ok) {
        const meta = await res.json();
        const info = {
          fileName: meta.fileName || `${assetType.toLowerCase()}_security_check.sh`,
          version: meta.version || '1.0.0',
          checksumSha256: meta.checksumSha256,
          description: meta.description || `${ASSET_TYPE_LABELS[assetType] || assetType} 보안 진단 스크립트`,
          fileSize: meta.fileSize,
          itemCount: meta.itemCount || 0,
        };
        setScriptInfoCache(prev => ({ ...prev, [assetType]: info }));
        return info;
      }
    } catch {
      console.error('[ScriptMeta] Failed to load for:', assetType);
    }
    return null;
  };

  // ============================================================
  // 자산 유형 변경 시 점검 항목 자동 로드
  // security_checklist 탭에서 자산 유형을 선택하면 해당 유형의
  // 보안 점검 항목을 DB에서 조회하여 표시합니다.
  // ============================================================
  useEffect(() => {
    if (activeTab === 'security_checklist') {
      loadChecklistByAssetType(checklistAssetType);
    }
  }, [activeTab, checklistAssetType, clLastSaved]);

  // 보안 점검 항목 탭 활성화 시 저장된 평가 로드
  useEffect(() => {
    if (activeTab === 'security_checklist' && checklistDbItems.length > 0) {
      loadSavedEvaluations(checklistAssetType);
    }
  }, [activeTab, clLastSaved]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith('.json') && !file.name.endsWith('.txt')) {
      setError('JSON 또는 TXT 파일만 업로드 가능합니다.');
      return;
    }

    setUploading(true);
    setError('');
    setSuccess('');
    setUploadProgress(0);
    setUploadProgressText('업로드 준비 중...');

    try {
      const formData = new FormData();
      formData.append('file', file);
      if (selectedAsset) formData.append('assetId', selectedAsset.id);

      const xhr = new XMLHttpRequest();
      xhr.upload.addEventListener('progress', (event) => {
        if (event.lengthComputable) {
          const pct = Math.round((event.loaded / event.total) * 100);
          setUploadProgress(pct);
          setUploadProgressText(`업로드 중... ${pct}% (${(event.loaded / 1024 / 1024).toFixed(1)}MB / ${(event.total / 1024 / 1024).toFixed(1)}MB)`);
        }
      });

      const result = await new Promise<{ ok: boolean; data: Record<string, unknown> }>((resolve, reject) => {
        xhr.addEventListener('load', () => {
          try {
            const data = JSON.parse(xhr.responseText);
            resolve({ ok: xhr.status >= 200 && xhr.status < 300, data });
          } catch {
            reject(new Error('응답 파싱 실패'));
          }
        });
        xhr.addEventListener('error', () => reject(new Error('네트워크 오류')));
        xhr.addEventListener('abort', () => reject(new Error('업로드 취소됨')));
        xhr.open('POST', '/api/scan/upload');
        xhr.send(formData);
      });

      if (result.ok) {
        setUploadProgressText('업로드 완료! AI 분석을 시작합니다...');
        setSuccess('✅ 파일이 업로드되었습니다!');
        setSelectedScan(result.data.scan as ScanResult);
        setTimeout(() => {
          setStep(3);
          setProgress(0);
          setAnalyzing(true);
        }, 500);
      } else {
        if ((result.data.code as string) === 'PLAN_LIMIT') {
          setShowPaywall(true);
        } else {
          setError((result.data.message as string) || '업로드 실패');
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '서버 오류');
    }
    setUploading(false);
    setUploadProgress(0);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

const handleDownloadScript = async (assetType: string, options?: { distro?: string }) => {
    const meta = await loadScriptMeta(assetType);
    if (!meta) {
      alert(`[${ASSET_TYPE_LABELS[assetType] || assetType}] 자산 유형에 대한 스크립트 정보를 찾을 수 없습니다.`);
      return;
    }

    let url = `/api/scan/script?type=${assetType}`;
    if (options?.distro && options.distro !== 'generic') {
      url += `&distro=${options.distro}`;
    }

    const link = document.createElement('a');
    link.href = url;
    link.download = meta.fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setScriptMeta({
      checksumSha256: meta.checksumSha256 || '',
      version: meta.version,
      osVersions: '',
      description: meta.description || '',
      fileSize: meta.fileSize || 0,
    });
    setShowDlOptions(false);
};

const handleScanReport = async (scan: ScanResult) => {
  try {
    const res = await fetch('/api/reports/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ scanId: scan.id }),
    });
    if (res.ok) {
      setReportGenerated(true);
      setTimeout(() => setReportGenerated(false), 5000);
    } else {
      const data = await res.json();
      alert(data.message || '보고서 생성에 실패했습니다.');
    }
  } catch {
    alert('보고서 생성 중 오류가 발생했습니다.');
  }
};

  const startDiagnosis = (asset: Asset) => {
    setSelectedAsset(asset);
    setStep(1);
  };

  const resetScan = () => {
    setStep(0);
    setSelectedAsset(null);
    setSelectedScan(null);
    setProgress(0);
    setAnalyzing(false);
    setError('');
    setSuccess('');
  };

  const analysisMessage = progress < 25 ? '점검 아카이브 파싱 및 정합성 검증 중...'
    : progress < 50 ? 'KISA 기술적 가이드라인 제어 통제점 대조 중...'
    : progress < 75 ? '도출 약점 기반 취약항목 자동 등급화 분류 중...'
    : '종합 진단 보고서 데이터 파이프라인 마운팅 중...';

  // Script builder functions
  const compileLinuxScript = (structured: Record<string, unknown>) => {
    const items = (structured.items as Array<Record<string, string>>) || [];
    const lines = [
      '#!/bin/bash',
      '# ==============================================================================',
      '# [자동 생성] 리눅스 서버 취약점 진단 및 보안 조치 자동화 스크립트',
      '# 생성 타겟 OS: Linux (CentOS/Ubuntu/RHEL 계열 통합 호환)',
      '# 주의사항: 이 스크립트는 원활한 설정 파일 편집을 위해 root 권한에서 실행되어야 합니다.',
      '# ==============================================================================',
      '',
      '# root(UID: 0) 관리자 권한 상호 검증 유효성 검사 루틴',
      'if [ "$EUID" -ne 0 ]; then',
      '  echo "[X] 에러: 보안 컴플라이언스 적용을 위해 root 권한으로 실행하십시오."',
      '  exit 1',
      'fi',
      '',
      'LOG_FILE="/var/log/security_hardening_$(date +%Y%m%d).log"',
      'echo "[+] 리눅스 보안 조치 자동 스크립트를 로드합니다. (로그 위치: $LOG_FILE)"',
      'echo "=============================================================================="',
      '',
    ];

    items.forEach(item => {
      lines.push(`echo "------------------------------------------------------------------------------"`);
      lines.push(`echo "[진행] 항목 코드 ${item.item_code} | 명칭: ${item.title}"`);
      lines.push(`echo "[상태] 점검 기준: ${item.check_logic?.replace(/"/g, '\\"') || ''}"`);
      lines.push(`echo "[조치] 이행 스크립트 실행..."`);
      lines.push(`{`);
      (item.remediation_cmd || '').split('\n').forEach((cmd: string) => {
        if (cmd.trim()) lines.push(`  ${cmd.trim()}`);
      });
      lines.push(`} >> "$LOG_FILE" 2>&1`);
      lines.push(`if [ $? -eq 0 ]; then`);
      lines.push(`  echo "[OK] 보안 취약 조치 완료"`);
      lines.push(`else`);
      lines.push(`  echo "[WARNING] 조치 과정 중 일부 예외 발생 (로그 참고)"`);
      lines.push(`fi`);
      lines.push('');
    });

    lines.push('echo "=============================================================================="');
    lines.push('echo "[+] 모든 취약점 점검 및 보안 조치가 정상 종료되었습니다."');
    return lines.join('\n');
  };

  const compileWindowsScript = (structured: Record<string, unknown>) => {
    const items = (structured.items as Array<Record<string, string>>) || [];
    const lines = [
      '# Requires -RunAsAdministrator',
      '# ==============================================================================',
      '# [자동 생성] 윈도우 인프라 취약점 진단 및 보안 이행 자동화 파워셸 스크립트',
      '# 생성 타겟 OS: Windows Server 2016 / 2019 / 2022 / Client OS',
      '# 주의사항: 반드시 관리자 권한(Administrator)으로 상승된 PowerShell에서 구동하십시오.',
      '# ==============================================================================',
      '',
      '# 관리자(Admin) 권한 보유 확인 유효성 진단 프로세스',
      '$isAdmin = ([Security.Principal.WindowsPrincipal] [Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)',
      'if (-not $isAdmin) {',
      "    Write-Error '[X] 치명적 오류: 해당 조치 스크립트는 반드시 관리자 상승 콘솔에서 수행되어야 합니다.'",
      '    Exit',
      '}',
      '',
      "$LogPath = \"$env:SystemDrive\\Security_Hardening_$(Get-Date -Format 'yyyyMMdd').log\"",
      "Write-Host '[+] 윈도우 인프라 보안 개선 적용 엔진 구동' -ForegroundColor Green",
      "Write-Host '=============================================================================='",
      '',
    ];

    items.forEach(item => {
      lines.push(`Write-Host '------------------------------------------------------------------------------'`);
      lines.push(`Write-Host '[진행] 항목 코드 ${item.item_code} | 명칭: ${item.title}' -ForegroundColor Cyan`);
      lines.push(`Write-Host '[상태] 점검 기준: ${item.check_logic?.replace(/'/g, "''") || ''}' -ForegroundColor DarkGray`);
      lines.push(`Write-Host '[조치] 로컬 정책 변경 및 인스턴스 반영 시도...' -ForegroundColor Yellow`);
      lines.push(`try {`);
      (item.remediation_cmd || '').split('\n').forEach((cmd: string) => {
        if (cmd.trim()) lines.push(`    ${cmd.trim()} | Out-File -FilePath $LogPath -Append`);
      });
      lines.push(`    Write-Host '[OK] 정상 보안 조치 이행 성공' -ForegroundColor Green`);
      lines.push(`} catch {`);
      lines.push(`    Write-Host "[Error] 보안 설정 수정에 예외 발생: $_" -ForegroundColor Red`);
      lines.push(`    "[FAIL] Code: ${item.item_code} - Error: $_" | Out-File -FilePath $LogPath -Append`);
      lines.push(`}`);
      lines.push('');
    });

    lines.push("Write-Host '=============================================================================='");
    lines.push("Write-Host '[+] 전개된 모든 로컬 보안 이행 설정 작업이 안전하게 완료되었습니다.' -ForegroundColor Green");
    return lines.join('\n');
  };

  const handleSbGenerate = async () => {
    const content = sbInputMode === 'url' ? sbInputUrl.trim() : sbInputText.trim();
    if (!content) return;

    setSbLoading(true);
    try {
      const preset = sbTargetOs === 'linux' ? MOCK_PRESETS.linux : MOCK_PRESETS.windows;
      const textToAnalyze = sbInputMode === 'text' && sbInputText.trim() ? sbInputText.trim() : preset.text;

      const items: Array<Record<string, string>> = [];
      const lines = textToAnalyze.split('\n').filter(l => l.trim());
      let currentItem: Record<string, string> | null = null;

      for (const line of lines) {
        const codeMatch = line.match(/^\[([^\]]+)\]\s*(.+)/);
        if (codeMatch) {
          if (currentItem) items.push(currentItem);
          currentItem = { item_code: codeMatch[1], title: codeMatch[2], check_logic: '', remediation_cmd: '' };
        } else if (currentItem) {
          if (line.startsWith('진단 기준:')) {
            currentItem.check_logic = line.replace('진단 기준:', '').trim();
          } else if (line.startsWith('조치 방법:')) {
            currentItem.remediation_cmd = line.replace('조치 방법:', '').trim();
          }
        }
      }
      if (currentItem) items.push(currentItem);

      const structured = { os_type: sbTargetOs, items };
      setSbStructuredData(structured);

      if (sbTargetOs === 'linux') {
        setSbGeneratedScript(compileLinuxScript(structured));
      } else {
        setSbGeneratedScript(compileWindowsScript(structured));
      }

      setSbResultTab('table');
    } catch (err) {
      console.error(err);
    }
    setSbLoading(false);
  };

  const handleSbCopy = () => {
    navigator.clipboard.writeText(sbGeneratedScript);
  };

  const handleSbDownload = () => {
    const blob = new Blob([sbGeneratedScript], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = sbTargetOs === 'linux' ? 'security_hardening.sh' : 'security_hardening.ps1';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const runTerminalSimulation = () => {
    if (!sbStructuredData) return;
    setSbTerminalRunning(true);
    setSbTerminalLogs([]);

    const items = (sbStructuredData.items as Array<Record<string, string>>) || [];
    const logs: string[] = [];

    if (sbTargetOs === 'linux') {
      logs.push('root@target-linux-server:~# chmod +x security_hardening.sh');
      logs.push('root@target-linux-server:~# ./security_hardening.sh');
      logs.push('[+] 리눅스 보안 조치 자동 스크립트를 로드합니다.');
      logs.push('==============================================================================');
      items.forEach(item => {
        logs.push(`------------------------------------------------------------------------------`);
        logs.push(`[진행] 항목 코드 ${item.item_code} | 명칭: ${item.title}`);
        logs.push(`[상태] 점검 기준: ${item.check_logic}`);
        logs.push(`[조치] 이행 스크립트 실행...`);
        logs.push(`[OK] 보안 취약 조치 완료`);
      });
      logs.push('==============================================================================');
      logs.push('[+] 모든 취약점 점검 및 보안 조치가 정상 종료되었습니다.');
    } else {
      logs.push('PS C:\\Windows\\system32> Set-ExecutionPolicy Bypass -Scope Process -Force');
      logs.push('PS C:\\Windows\\system32> .\\security_hardening.ps1');
      logs.push('[+] 윈도우 인프라 보안 개선 적용 엔진 구동');
      logs.push('==============================================================================');
      items.forEach(item => {
        logs.push(`------------------------------------------------------------------------------`);
        logs.push(`[진행] 항목 코드 ${item.item_code} | 명칭: ${item.title}`);
        logs.push(`[상태] 점검 기준: ${item.check_logic}`);
        logs.push(`[조치] 로컬 정책 변경 및 인스턴스 반영 시도...`);
        logs.push(`[OK] 정상 보안 조치 이행 성공`);
      });
      logs.push('==============================================================================');
      logs.push('[+] 전개된 모든 로컬 보안 이행 설정 작업이 안전하게 완료되었습니다.');
    }

    let i = 0;
    const interval = setInterval(() => {
      if (i < logs.length) {
        setSbTerminalLogs(prev => [...prev, logs[i]]);
        i++;
      } else {
        clearInterval(interval);
        setSbTerminalRunning(false);
      }
    }, 300);
  };

  const applySbPreset = (os: 'linux' | 'windows') => {
    setSbTargetOs(os);
    setSbInputMode('text');
    setSbInputText(MOCK_PRESETS[os].text);
  };

  // Security checklist functions
  const toggleCategory = (name: string) => {
    setExpandedCategories(prev => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  };

  const setCheckResult = (id: string, result: CheckResult) => {
    setChecklistItems(prev => prev.map(item => item.id === id ? { ...item, result } : item));
  };

  const filteredCategories = getChecklistByCategory().map(cat => ({
    ...cat,
    items: clFilter === 'all' ? cat.items : cat.items.filter(item => {
      if (clFilter === '미흡') return item.result === 'FAIL' || item.result === null;
      if (clFilter === '양호') return item.result === 'PASS';
      if (clFilter === '해당없음') return item.result === 'NA';
      return true;
    })
  })).filter(cat => cat.items.length > 0);

  const clStats = getStats(checklistItems);

  const handleGenerateReport = async () => {
    setClGenerating(true);
    setClReportResult(null);
    try {
      const evaluatedItems = checklistItems.map(item => ({
        order: item.order,
        checkItem: item.checkItem,
        importance: item.importance,
        checkStandard: item.checkStandard,
        result: item.result,
      }));

      const res = await fetch('/api/scan/from-checklist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: evaluatedItems,
          targetName: 'Unix 서버 보안 점검',
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setClReportResult({ score: data.scan.score, reportId: data.reportId });
        loadHistory();
      }
    } catch { /* ignore */ }
    setClGenerating(false);
  };

  // ============================================================
  // 진단 결과 → 보안 점검 항목 자동 매핑
  // ============================================================
  const handleAutoPopulateChecklist = async () => {
    if (!selectedScan || !selectedAsset) return;
    setAutoPopulating(true);
    setAutoPopulateMessage('');
    try {
      const res = await fetch('/api/checklist/auto-populate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scanUploadId: selectedScan.id,
          assetType: selectedAsset.type,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success && data.items.length > 0) {
        // auto-populated items → checklistDbItems에 반영
        setChecklistDbItems(data.items);
        setChecklistAssetType(selectedAsset.type);
        setAutoPopulateMessage(data.message || `${data.mappingStats.matched}개 항목 매핑됨`);
        // 보안 점검 항목 탭으로 전환
        setActiveTab('security_checklist');
      } else {
        setAutoPopulateMessage(data.message || '매핑된 항목이 없습니다.');
      }
    } catch {
      setAutoPopulateMessage('자동 매핑 중 오류가 발생했습니다.');
    }
    setAutoPopulating(false);
  };

  // ============================================================
  // 보안 점검 항목 평가 저장 (DB)
  // ============================================================
  const handleSaveEvaluations = async () => {
    setSavingEval(true);
    setEvalSaveMessage('');
    try {
      // checklistDbItems 우선, 없으면 Unix checklistItems 사용
      const items = checklistDbItems.length > 0
        ? checklistDbItems.flatMap(cat =>
            cat.items
              .filter(i => i.result !== undefined)
              .map(i => ({ itemId: i.id, result: i.result! }))
          )
        : checklistItems
            .filter(i => i.result !== undefined)
            .map(i => ({ itemId: i.id, result: i.result! }));

      if (items.length === 0) {
        setEvalSaveMessage('저장할 평가 결과가 없습니다.');
        setSavingEval(false);
        return;
      }

      const res = await fetch('/api/checklist/save-evaluations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          assetType: checklistAssetType,
          items,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setEvalSaveMessage(`${data.savedCount}개 항목 저장 완료`);
        setClLastSaved(Date.now());
      } else {
        setEvalSaveMessage(data.message || '저장 실패');
      }
    } catch {
      setEvalSaveMessage('저장 중 오류 발생');
    }
    setSavingEval(false);
  };

  // ============================================================
  // 저장된 보안 점검 항목 평가 로드
  // ============================================================
  const loadSavedEvaluations = async (assetType: string) => {
    try {
      const res = await fetch(`/api/checklist/save-evaluations?assetType=${assetType}`);
      if (res.ok) {
        const data = await res.json();
        if (data.success && data.items.length > 0) {
          // DB items에 저장된 결과 적용
          setChecklistDbItems(prev => prev.map(cat => ({
            ...cat,
            items: cat.items.map(item => {
              const saved = data.items.find((i: { itemId: string }) => i.itemId === item.id);
              return saved ? { ...item, result: saved.result as 'PASS' | 'FAIL' | 'NA' } : item;
            }),
          })));
          // Unix checklist items에 저장된 결과 적용
          setChecklistItems(prev => prev.map(item => {
            const saved = data.items.find((i: { itemId: string }) => i.itemId === item.id);
            return saved ? { ...item, result: saved.result as 'PASS' | 'FAIL' | 'NA' | null } : item;
          }));
        }
      }
    } catch {
      // 조회 실패는 무시
    }
  };

  // ============================================================
  // 보안 점검 항목 탭 (자산 유형별)
  // 자산 유형을 선택하면 해당 유형의 보안 점검 항목을 DB에서 조회하여 표시합니다.
  // 기본값은 SERVER(Unix 서버)이며, 하위 호환성을 위해 기존 unix-security-checklist 데이터를 함께 표시합니다.
  // ============================================================
  if (activeTab === 'security_checklist') {
    // DB 기반 또는 Unix 체크리스트 중 어느 데이터를 표시할지 결정
    const isAssetChecklist = checklistAssetType !== 'SERVER' || (checklistDbItems.length > 0 && checklistAssetType === 'SERVER');
    const displayItems = isAssetChecklist && checklistDbItems.length > 0
      ? checklistDbItems
      : getChecklistByCategory().filter(cat => {
          if (clFilter === 'all') return true;
          const filteredItems = cat.items.filter(item => {
            if (clFilter === '미흡') return item.result === 'FAIL' || item.result === null;
            if (clFilter === '양호') return item.result === 'PASS';
            if (clFilter === '해당없음') return item.result === 'NA';
            return true;
          });
          return filteredItems.length > 0;
        });
    
    // 통계 계산 (Unix 체크리스트 기반 - 기존 유지)
    const statsForDisplay = getStats(checklistItems);

    return (
      <div className="space-y-6">
        {/* 헤더: 자산 유형 선택 + 탭 네비게이션 */}
        <div className="flex justify-between items-center border-b pb-4 border-slate-700/50">
          <div>
            <h1 className="text-2xl font-bold text-brand-primary">보안 점검 항목</h1>
            <p className="text-sm text-text-secondary mt-1">
              자산 유형별 보안 취약점 점검 항목을 확인하고 진단 결과를 입력합니다.
            </p>
          </div>
          <div className="flex items-center gap-3">
            {/* 통계 요약 */}
            <div className="flex items-center gap-2 text-xs text-text-secondary">
              <span className="inline-block w-2 h-2 rounded-full bg-green-500" /> 양호 {statsForDisplay.passed}
              <span className="inline-block w-2 h-2 rounded-full bg-red-500 ml-2" /> 미흡 {statsForDisplay.failed}
              <span className="inline-block w-2 h-2 rounded-full bg-slate-600 ml-2" /> 해당없음 {statsForDisplay.na}
              <span className="inline-block w-2 h-2 rounded-full bg-slate-700 border border-slate-600 ml-2" /> 미점검 {statsForDisplay.unchecked}
            </div>
            <div className="flex bg-slate-700 p-1 rounded-xl">
              <button onClick={() => setActiveTab('diagnosis')} className="px-4 py-2 rounded-lg text-xs font-bold transition text-slate-300">서버진단</button>
              <button onClick={() => setActiveTab('security_checklist')} className="px-4 py-2 rounded-lg text-xs font-bold transition bg-bg-elevated text-text-primary shadow-sm border border-slate-600">보안 점검 항목</button>
              <button onClick={() => setActiveTab('scriptbuilder')} className="px-4 py-2 rounded-lg text-xs font-bold transition text-slate-300">스크립트 빌더</button>
            </div>
          </div>
        </div>

        {/* 자산 유형 선택 탭 */}
        <div>
          <p className="text-xs font-semibold text-text-secondary mb-2">자산 유형 선택</p>
          <div className="flex flex-wrap gap-2">
            {ASSET_TYPES.map(type => (
              <button key={type} onClick={() => setChecklistAssetType(type)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition 
                  ${checklistAssetType === type 
                    ? 'bg-brand-accent text-white shadow-sm' 
                    : 'bg-slate-800 text-text-secondary hover:bg-slate-700 border border-slate-700/50'}`}>
                <span>{ASSET_TYPE_ICONS[type]}</span>
                <span>{ASSET_TYPE_LABELS[type]}</span>
              </button>
            ))}
          </div>
        </div>

        {/* 통계 요약 (Unix 체크리스트 기준) */}
        <div className="grid grid-cols-5 gap-3">
          <div className="bg-bg-elevated border border-slate-700/50 rounded-xl p-4 text-center">
            <p className="text-2xl font-bold text-text-primary">{statsForDisplay.total}</p>
            <p className="text-[10px] text-text-secondary">전체 항목</p>
          </div>
          <div className="bg-bg-elevated border border-slate-700/50 rounded-xl p-4 text-center">
            <p className="text-2xl font-bold text-green-400">{statsForDisplay.passed}</p>
            <p className="text-[10px] text-text-secondary">양호</p>
          </div>
          <div className="bg-bg-elevated border border-slate-700/50 rounded-xl p-4 text-center">
            <p className="text-2xl font-bold text-red-400">{statsForDisplay.failed}</p>
            <p className="text-[10px] text-text-secondary">미흡</p>
          </div>
          <div className="bg-bg-elevated border border-slate-700/50 rounded-xl p-4 text-center">
            <p className="text-2xl font-bold text-amber-400">{statsForDisplay.unchecked}</p>
            <p className="text-[10px] text-text-secondary">미점검</p>
          </div>
          <div className="bg-bg-elevated border border-slate-700/50 rounded-xl p-4 text-center">
            <p className="text-2xl font-bold text-blue-400">{statsForDisplay.complianceRate}%</p>
            <p className="text-[10px] text-text-secondary">준수율</p>
          </div>
        </div>

        {/* 보고서 생성 + 평가 저장 */}
        <div className="flex items-center justify-between bg-bg-elevated border border-slate-700/50 rounded-xl p-4">
          <div>
            <p className="text-sm font-bold text-text-primary">보안 점검 보고서 생성</p>
            <p className="text-xs text-text-secondary mt-1">점검 결과를 바탕으로 진단 보고서를 생성합니다.</p>
            {evalSaveMessage && (
              <p className={`text-xs mt-1 ${evalSaveMessage.includes('완료') ? 'text-green-400' : 'text-amber-400'}`}>
                {evalSaveMessage}
              </p>
            )}
          </div>
          <div className="flex items-center gap-3">
            {clReportResult && (
              <Link href="/reports">
                <Button variant="outline" className="text-xs py-1.5 h-auto">📄 보고서 확인</Button>
              </Link>
            )}
            <Button variant="secondary" className="text-xs py-1.5 h-auto" onClick={handleSaveEvaluations} isLoading={savingEval}>
              {savingEval ? '저장 중...' : '💾 평가 저장'}
            </Button>
            <Button variant="primary" className="text-xs py-1.5 h-auto" onClick={handleGenerateReport} isLoading={clGenerating}>
              {clGenerating ? '생성 중...' : '📋 보고서 생성'}
            </Button>
          </div>
        </div>

        {/* 필터 */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-text-secondary">필터:</span>
          {(['all', '미흡', '양호', '해당없음'] as const).map(f => (
            <button key={f} onClick={() => setClFilter(f)}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition ${clFilter === f ? 'bg-brand-accent text-white' : 'bg-slate-800 text-text-secondary hover:bg-slate-700'}`}>
              {f === 'all' ? '전체' : f}
            </button>
          ))}
          {checklistDbLoading && <span className="text-xs text-text-secondary ml-2">로딩 중...</span>}
        </div>

        {/* ============================================================
             CentOS 실제 진단 결과 연동 (프로젝트_result.txt 기반)
             CentOS Checklist Ver 2.0으로 수집된 실제 서버(prd-web-002)의
             점검 결과를 Unix 체크리스트 항목에 자동 매핑하여 표시합니다.
             ============================================================ */}
        {!isAssetChecklist && checklistAssetType === 'SERVER' && (
          <div className={`rounded-xl border overflow-hidden transition-all ${
            centosScanLoaded 
              ? 'bg-cyan-900/20 border-cyan-700/50' 
              : 'bg-cyan-900/10 border-cyan-700/30'
          }`}>
            <div className="p-4">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-lg">🖥️</span>
                    <h3 className="text-sm font-bold text-cyan-300">
                      {centosScanLoaded ? 'CentOS 실제 진단 결과 적용됨' : 'CentOS 실제 진단 결과 불러오기'}
                    </h3>
                    {centosScanLoaded && (
                      <span className="text-[10px] bg-green-900/30 text-green-400 px-2 py-0.5 rounded-full font-bold">적용 완료</span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-text-secondary">
                    <span>서버: <strong className="text-cyan-300">{CENTOS_SERVER_INFO.hostname}</strong></span>
                    <span>IP: <strong>{CENTOS_SERVER_INFO.ip}</strong></span>
                    <span>OS: <strong>{CENTOS_SERVER_INFO.os}</strong></span>
                    <span>진단일: <strong>{CENTOS_SERVER_INFO.diagnosticDate}</strong></span>
                  </div>
                  {centosScanLoaded && (
                    <div className="flex gap-2 mt-2 text-xs">
                      <span className="px-2 py-0.5 bg-emerald-900/30 text-emerald-400 rounded font-medium">양호 {CENTOS_SERVER_INFO.good}건</span>
                      <span className="px-2 py-0.5 bg-rose-900/30 text-rose-400 rounded font-medium">취약 {CENTOS_SERVER_INFO.bad}건</span>
                      <span className="px-2 py-0.5 bg-slate-700/50 text-slate-400 rounded font-medium">N/A {CENTOS_SERVER_INFO.na}건</span>
                      <span className="px-2 py-0.5 bg-cyan-900/30 text-cyan-400 rounded font-medium">준수율 {CENTOS_SERVER_INFO.complianceRate}%</span>
                    </div>
                  )}
                  {!centosScanLoaded && (
                    <p className="text-xs text-text-secondary mt-1">
                      CentOS Checklist Ver 2.0으로 실제 수집된 <strong>prd-web-002</strong> 서버의 진단 결과(30개 항목)를
                      Unix 체크리스트에 자동 매핑합니다.
                    </p>
                  )}
                </div>
                <div className="flex gap-2 shrink-0">
                  {!centosScanLoaded ? (
                    <button
                      onClick={() => {
                        // 체크리스트 항목에 실제 결과 자동 매핑
                        setChecklistItems(prev => prev.map(item => {
                          const actualResult = CENTOS_SCAN_ACTUAL_RESULTS[item.order];
                          if (actualResult) {
                            return { ...item, result: toCheckResult(actualResult) };
                          }
                          return item;
                        }));
                        setCentosScanLoaded(true);
                        setCentosScanApplied(true);
                      }}
                      className="px-4 py-2 bg-cyan-700 hover:bg-cyan-600 text-white text-xs font-bold rounded-lg transition shadow-sm"
                    >
                      📥 결과 불러오기
                    </button>
                  ) : (
                    <button
                      onClick={() => {
                        setChecklistItems(prev => prev.map(item => {
                          delete item.result;
                          return { ...item, result: null };
                        }));
                        setCentosScanLoaded(false);
                        setCentosScanApplied(false);
                      }}
                      className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white text-xs font-bold rounded-lg transition"
                    >
                      초기화
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================
             카테고리별 점검 항목 목록
             - SERVER 유형: 기존 Unix 체크리스트 데이터 사용 (filteredCategories)
             - 기타 자산 유형: DB에서 조회한 ScriptCheckItem 데이터 사용 (checklistDbItems)
             ============================================================ */}
        {checklistDbItems.length > 0 && isAssetChecklist ? (
          /* DB 기반 자산 유형별 점검 항목 */
          <div className="space-y-4">
            {checklistDbItems.map(cat => (
              <div key={cat.category} className="bg-bg-elevated border border-slate-700/50 rounded-xl overflow-hidden shadow-card">
                <button onClick={() => {
                  const newSet = new Set(expandedCategories);
                  if (newSet.has(cat.category)) newSet.delete(cat.category);
                  else newSet.add(cat.category);
                  setExpandedCategories(newSet);
                }} className="w-full flex items-center justify-between px-5 py-4 hover:bg-slate-800/50 transition">
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-bold text-text-primary">{cat.category}</span>
                    <span className="text-[10px] bg-slate-800 text-text-secondary px-2 py-0.5 rounded-full font-bold">{cat.items.length}항목</span>
                  </div>
                  <span className={`text-text-secondary transition ${expandedCategories.has(cat.category) ? 'rotate-180' : ''}`}>▼</span>
                </button>
                {expandedCategories.has(cat.category) && (
                  <div className="overflow-x-auto border-t border-slate-700/50">
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="bg-slate-800/60 text-text-secondary">
                          <th className="p-3 text-left w-12">번호</th>
                          <th className="p-3 text-left">점검 항목</th>
                          <th className="p-3 text-center w-16">중요도</th>
                          <th className="p-3 text-left">점검 기준</th>
                          <th className="p-3 text-center w-28">점검 결과</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-700/50">
                        {cat.items.map(item => (
                          <tr key={item.id} className="hover:bg-slate-700/30 transition">
                            <td className="p-3 font-mono font-bold text-brand-accent">{item.order}</td>
                            <td className="p-3 font-medium text-text-primary">{item.checkName}</td>
                            <td className="p-3 text-center">
                              <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                item.severity === 'FAIL' ? 'bg-red-900/30 text-red-300' :
                                item.severity === 'CHECK' ? 'bg-amber-900/30 text-amber-300' :
                                'bg-blue-900/30 text-blue-300'
                              }`}>
                                {item.severity === 'FAIL' ? '상' : item.severity === 'CHECK' ? '중' : '하'}
                              </span>
                            </td>
                            <td className="p-3 text-text-secondary max-w-md">
                              <p className="leading-relaxed">{item.description || item.expectedResult || '-'}</p>
                              {item.command && (
                                <details className="mt-1">
                                  <summary className="text-[10px] text-brand-accent cursor-pointer hover:underline">진단 명령어</summary>
                                  <p className="text-[10px] text-text-secondary mt-1 font-mono bg-slate-800 p-2 rounded">{item.command}</p>
                                </details>
                              )}
                            </td>
                            <td className="p-3 text-center">
                              <div className="flex gap-1 justify-center">
                                {(['PASS', 'FAIL', 'NA'] as Array<'PASS' | 'FAIL' | 'NA'>).map(r => (
                                  <button key={r}
                                    onClick={() => {
                                      setChecklistDbItems(prev => prev.map(c => ({
                                        ...c,
                                        items: c.items.map(i => i.id === item.id ? { ...i, result: i.result === r ? undefined : r } : i)
                                      })));
                                    }}
                                    className={`px-2 py-1 rounded text-[10px] font-bold transition ${
                                      item.result === r
                                        ? r === 'PASS' ? 'bg-green-600 text-white'
                                          : r === 'FAIL' ? 'bg-red-600 text-white'
                                          : 'bg-slate-600 text-white'
                                        : 'bg-slate-700/80 text-text-secondary hover:bg-slate-600'
                                    }`}
                                  >
                                    {r === 'PASS' ? '양호' : r === 'FAIL' ? '미흡' : 'N/A'}
                                  </button>
                                ))}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          /* Unix 체크리스트 기반 점검 항목 (기존, 하위 호환) */
          <div className="space-y-4">
            {checklistDbLoading ? (
              <div className="text-center py-8 text-text-secondary text-sm">자산 유형별 점검 항목을 불러오는 중...</div>
            ) : (
              filteredCategories.map(cat => (
                <div key={cat.name} className="bg-bg-elevated border border-slate-700/50 rounded-xl overflow-hidden shadow-card">
                  <button onClick={() => toggleCategory(cat.name)} className="w-full flex items-center justify-between px-5 py-4 hover:bg-slate-800/50 transition">
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-bold text-text-primary">{cat.name}</span>
                      <span className="text-[10px] bg-slate-800 text-text-secondary px-2 py-0.5 rounded-full font-bold">{cat.items.length}항목</span>
                    </div>
                    <span className={`text-text-secondary transition ${expandedCategories.has(cat.name) ? 'rotate-180' : ''}`}>▼</span>
                  </button>
                  {expandedCategories.has(cat.name) && (
                    <div className="overflow-x-auto border-t border-slate-700/50">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="bg-slate-800/60 text-text-secondary">
                            <th className="p-3 text-left w-12">번호</th>
                            <th className="p-3 text-left">점검 항목</th>
                            <th className="p-3 text-center w-16">중요도</th>
                            <th className="p-3 text-center w-14">점수</th>
                            {centosScanLoaded && <th className="p-3 text-center w-20">실제 진단</th>}
                            <th className="p-3 text-left">점검 기준</th>
                            <th className="p-3 text-center w-28">점검 결과</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-700/50">
                          {cat.items.map(item => {
                            const actualResult = CENTOS_SCAN_ACTUAL_RESULTS[item.order];
                            const detail = CENTOS_SCAN_DETAILS[item.order];
                            return (
                            <tr key={item.id} className={`hover:bg-slate-700/30 transition ${centosScanLoaded && actualResult ? 'bg-cyan-900/5' : ''}`}>
                              <td className="p-3 font-mono font-bold text-brand-accent">{item.order}</td>
                              <td className="p-3 font-medium text-text-primary">
                                <div className="flex items-center gap-1.5">
                                  <span>{item.checkItem}</span>
                                  {centosScanLoaded && actualResult && (
                                    <span className={`inline-block w-1.5 h-1.5 rounded-full ${
                                      actualResult === 'GOOD' ? 'bg-emerald-400' :
                                      actualResult === 'BAD' ? 'bg-rose-400' :
                                      'bg-slate-500'
                                    }`} title={`실제 진단: ${actualResult}`} />
                                  )}
                                </div>
                              </td>
                              <td className="p-3 text-center">
                                <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                  item.importance === '상' ? 'bg-red-900/30 text-red-300' :
                                  item.importance === '중' ? 'bg-amber-900/30 text-amber-300' :
                                  'bg-blue-900/30 text-blue-300'
                                }`}>
                                  {item.importance}
                                </span>
                              </td>
                              <td className="p-3 text-center font-mono text-text-secondary">{item.score}</td>
                              {centosScanLoaded && (
                                <td className="p-3 text-center">
                                  {actualResult ? (
                                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold ${
                                      actualResult === 'GOOD' ? 'bg-emerald-900/30 text-emerald-300 border border-emerald-700/30' :
                                      actualResult === 'BAD' ? 'bg-rose-900/30 text-rose-300 border border-rose-700/30' :
                                      'bg-slate-700/50 text-slate-400 border border-slate-600/30'
                                    }`}>
                                      {actualResult === 'GOOD' ? '✓' : actualResult === 'BAD' ? '✗' : '-'}
                                      <span>{actualResult === 'GOOD' ? '양호' : actualResult === 'BAD' ? '취약' : 'N/A'}</span>
                                    </span>
                                  ) : (
                                    <span className="text-[10px] text-slate-500">-</span>
                                  )}
                                </td>
                              )}
                              <td className="p-3 text-text-secondary max-w-md">
                                <p className="leading-relaxed">{item.checkStandard}</p>
                                {item.checkMethod && (
                                  <details className="mt-1">
                                    <summary className="text-[10px] text-brand-accent cursor-pointer hover:underline">점검 방법</summary>
                                    <p className="text-[10px] text-text-secondary mt-1 font-mono bg-slate-800 p-2 rounded">{item.checkMethod}</p>
                                  </details>
                                )}
                              </td>
                              <td className="p-3 text-center">
                                <div className="flex flex-col items-center gap-1.5">
                                  <div className="flex gap-1 justify-center">
                                    {(['PASS', 'FAIL', 'NA'] as CheckResult[]).map(r => (
                                      <button key={r}
                                        onClick={() => setCheckResult(item.id, item.result === r ? null : r)}
                                        className={`px-2 py-1 rounded text-[10px] font-bold transition ${
                                          item.result === r
                                            ? r === 'PASS' ? 'bg-green-600 text-white'
                                              : r === 'FAIL' ? 'bg-red-600 text-white'
                                              : 'bg-slate-600 text-white'
                                            : 'bg-slate-700/80 text-text-secondary hover:bg-slate-600'
                                        }`}
                                      >
                                        {r === 'PASS' ? '양호' : r === 'FAIL' ? '미흡' : 'N/A'}
                                      </button>
                                    ))}
                                  </div>
                                  {centosScanLoaded && actualResult && detail && (
                                    <button
                                      onClick={() => {
                                        const detailText = `[실제 진단 상세]\n항목: ${detail.checkName}\n현재 상태: ${detail.actualValue}\n기준: ${detail.standardValue}\n\n분석: ${detail.description}`;
                                        alert(detailText);
                                      }}
                                      className="text-[9px] text-cyan-500 hover:text-cyan-300 transition"
                                      title="실제 진단 상세 정보"
                                    >
                                      진단 상세 &#9432;
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        <div className="text-[10px] text-text-secondary text-center border-t border-slate-700/50 pt-4">
          ※ 보안 점검 항목은 KISMA/ISMS-P 기준을 기반으로 자산 유형별로 선정되었습니다.
        </div>
      </div>
    );
  }

  if (activeTab === 'scriptbuilder') {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center border-b pb-4 border-slate-700/50">
          <div>
            <h1 className="text-2xl font-bold text-brand-primary">보안 자동화 스크립트 빌더</h1>
            <p className="text-sm text-text-secondary mt-1">보안 취약점 점검 항목을 분석하여 OS별 진단/조치 스크립트를 자동 생성합니다.</p>
          </div>
          <div className="flex bg-slate-700 p-1 rounded-xl">
            <button onClick={() => setActiveTab('diagnosis')} className="px-4 py-2 rounded-lg text-xs font-bold transition text-slate-300">서버진단</button>
            <button onClick={() => setActiveTab('security_checklist')} className="px-4 py-2 rounded-lg text-xs font-bold transition text-slate-300">보안 점검 항목</button>
            <button onClick={() => setActiveTab('scriptbuilder')} className="px-4 py-2 rounded-lg text-xs font-bold transition bg-bg-elevated text-text-primary shadow-sm border border-slate-600">스크립트 빌더</button>
          </div>
        </div>

        <div className="flex gap-6 min-h-[600px]">
          {/* 좌측 입력 패널 */}
          <div className="w-80 flex-shrink-0 space-y-4">
            <Card>
              <h3 className="text-xs font-bold text-text-secondary mb-3 uppercase">1. 대상 운영체제 선택</h3>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setSbTargetOs('linux')}
                  className={`flex flex-col items-center p-3 border rounded-xl transition ${sbTargetOs === 'linux' ? 'bg-brand-accent/10 border-brand-accent text-brand-accent' : 'border-slate-700/50 text-text-secondary hover:border-slate-500'}`}
                >
                  <span className="text-xl mb-1">🐧</span>
                  <span className="text-xs font-semibold">Linux (Bash)</span>
                </button>
                <button
                  onClick={() => setSbTargetOs('windows')}
                  className={`flex flex-col items-center p-3 border rounded-xl transition ${sbTargetOs === 'windows' ? 'bg-brand-accent/10 border-brand-accent text-brand-accent' : 'border-slate-700/50 text-text-secondary hover:border-slate-500'}`}
                >
                  <span className="text-xl mb-1">🪟</span>
                  <span className="text-xs font-semibold">Windows (PS)</span>
                </button>
              </div>
            </Card>

            <Card>
              <h3 className="text-xs font-bold text-text-secondary mb-3 uppercase">2. 분석 소스 제공 방식</h3>
              <div className="flex bg-slate-800 p-1 rounded-lg mb-3">
                <button onClick={() => setSbInputMode('url')} className={`flex-1 py-1 text-center text-xs font-medium rounded-md transition ${sbInputMode === 'url' ? 'bg-bg-elevated text-text-primary shadow-sm border border-slate-600' : 'text-slate-400'}`}>URL</button>
                <button onClick={() => setSbInputMode('text')} className={`flex-1 py-1 text-center text-xs font-medium rounded-md transition ${sbInputMode === 'text' ? 'bg-bg-elevated text-text-primary shadow-sm border border-slate-600' : 'text-slate-400'}`}>직접입력</button>
              </div>

              {sbInputMode === 'url' ? (
                <input
                  type="text"
                  value={sbInputUrl}
                  onChange={(e) => setSbInputUrl(e.target.value)}
                  placeholder="https://blog.example.com/security-guide"
                  className="w-full bg-slate-800 border border-slate-600 rounded-lg p-3 text-xs focus:ring-2 focus:ring-brand-accent focus:border-transparent"
                />
              ) : (
                <textarea
                  value={sbInputText}
                  onChange={(e) => setSbInputText(e.target.value)}
                  placeholder="취약점 조치 대상 항목과 가이드라인을 여기에 복사해 넣어주세요..."
                  className="w-full bg-slate-800 border border-slate-600 rounded-lg p-3 text-xs font-mono resize-none focus:ring-2 focus:ring-brand-accent focus:border-transparent"
                  rows={10}
                />
              )}
            </Card>

            <Card>
              <h3 className="text-xs font-bold text-text-secondary mb-2 uppercase">⚡ 즉시 체험 프리셋</h3>
              <p className="text-[10px] text-text-secondary mb-3">입력 없이 바로 스크립트 빌드를 테스트해보세요.</p>
              <div className="flex gap-2">
                <Button variant="outline" className="text-xs flex-1" onClick={() => applySbPreset('linux')}>리눅스 가이드</Button>
                <Button variant="outline" className="text-xs flex-1" onClick={() => applySbPreset('windows')}>윈도우 가이드</Button>
              </div>
            </Card>

            <Button variant="primary" className="w-full" isLoading={sbLoading} onClick={handleSbGenerate}>
              🔍 분석 및 스크립트 빌드
            </Button>
          </div>

          {/* 우측 결과 패널 */}
          <div className="flex-1">
            {!sbStructuredData ? (
              <Card className="text-center py-20">
                <div className="text-5xl mb-4">🛡️</div>
                <h3 className="text-lg font-bold text-text-primary mb-2">보안 자동화 스크립트 빌더</h3>
                <p className="text-sm text-text-secondary max-w-md mx-auto mb-6">
                  보안 가이드 URL을 입력하거나 보안 지침을 직접 입력하여 서버에 바로 적용할 수 있는 진단/조치 스크립트를 생성하십시오.
                </p>
                <div className="flex gap-3 justify-center">
                  <Button variant="outline" className="text-xs" onClick={() => applySbPreset('linux')}>리눅스 예시 실행</Button>
                  <Button variant="outline" className="text-xs" onClick={() => applySbPreset('windows')}>윈도우 예시 실행</Button>
                </div>
              </Card>
            ) : (
              <div className="space-y-4">
                {/* 결과 탭 */}
                <div className="flex items-center justify-between">
                  <div className="flex space-x-2">
                    <button onClick={() => setSbResultTab('table')} className={`px-4 py-2 text-xs font-semibold border-b-2 transition ${sbResultTab === 'table' ? 'border-brand-accent text-brand-accent' : 'border-transparent text-text-secondary'}`}>구조화 분석</button>
                    <button onClick={() => setSbResultTab('script')} className={`px-4 py-2 text-xs font-semibold border-b-2 transition ${sbResultTab === 'script' ? 'border-brand-accent text-brand-accent' : 'border-transparent text-text-secondary'}`}>스크립트 코드</button>
                    <button onClick={() => setSbResultTab('terminal')} className={`px-4 py-2 text-xs font-semibold border-b-2 transition ${sbResultTab === 'terminal' ? 'border-brand-accent text-brand-accent' : 'border-transparent text-text-secondary'}`}>가상 시뮬레이션</button>
                  </div>
                  {sbResultTab === 'script' && (
                    <div className="flex gap-2">
                      <Button variant="outline" className="text-xs" onClick={handleSbCopy}>코드 복사</Button>
                      <Button variant="primary" className="text-xs" onClick={handleSbDownload}>다운로드</Button>
                    </div>
                  )}
                </div>

                {/* 구조화 테이블 */}
                {sbResultTab === 'table' && (
                  <Card>
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-sm font-bold text-text-primary">AI 분석 가이드 파싱 데이터</h3>
                      <Badge level="low">{(sbStructuredData.items as Array<unknown>)?.length || 0}개 항목 추출</Badge>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="bg-slate-800/60 text-text-secondary">
                            <th className="p-3 text-left">식별 코드</th>
                            <th className="p-3 text-left">점검 항목명</th>
                            <th className="p-3 text-left">진단 탐지 로직</th>
                            <th className="p-3 text-left">조치 명령어</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y">
                          {(sbStructuredData.items as Array<Record<string, string>>)?.map((item, idx) => (
                            <tr key={idx} className="hover:bg-slate-700/30">
                              <td className="p-3 font-mono font-bold text-brand-accent">{item.item_code}</td>
                              <td className="p-3 font-medium">{item.title}</td>
                              <td className="p-3 text-text-secondary">{item.check_logic}</td>
                              <td className="p-3"><pre className="bg-gray-950 text-green-400 p-2 rounded font-mono text-[10px] whitespace-pre-wrap">{item.remediation_cmd}</pre></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </Card>
                )}

                {/* 스크립트 코드 */}
                {sbResultTab === 'script' && (
                  <Card>
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-sm font-bold text-text-primary">생성된 {sbTargetOs === 'linux' ? 'Bash' : 'PowerShell'} 스크립트</h3>
                      <span className="text-xs text-text-secondary font-mono">{sbTargetOs === 'linux' ? 'security_hardening.sh' : 'security_hardening.ps1'}</span>
                    </div>
                    <div className="bg-gray-950 rounded-xl overflow-hidden">
                      <div className="bg-gray-900 px-4 py-2 flex justify-between items-center text-xs text-gray-400">
                        <span className="font-mono">READONLY VIEW | AUTO-COMPILED COMPLIANCE SCRIPT</span>
                        <div className="flex space-x-1.5">
                          <span className="w-2.5 h-2.5 rounded-full bg-red-500"></span>
                          <span className="w-2.5 h-2.5 rounded-full bg-yellow-500"></span>
                          <span className="w-2.5 h-2.5 rounded-full bg-green-500"></span>
                        </div>
                      </div>
                      <pre className="p-4 text-xs leading-relaxed font-mono text-gray-200 overflow-auto max-h-[500px] whitespace-pre">{sbGeneratedScript}</pre>
                    </div>
                  </Card>
                )}

                {/* 가상 터미널 */}
                {sbResultTab === 'terminal' && (
                  <Card>
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-sm font-bold text-text-primary">가상 샌드박스 보안 조치 실행기</h3>
                      <div className="flex gap-2">
                        <Button variant="outline" className="text-xs" onClick={() => { setSbTerminalLogs([]); setSbTerminalRunning(false); }}>클리어</Button>
                        <Button variant="primary" className="text-xs" onClick={runTerminalSimulation} isLoading={sbTerminalRunning}>모의 실행</Button>
                      </div>
                    </div>
                    <div className="bg-gray-950 rounded-xl overflow-hidden">
                      <div className="bg-gray-900 px-4 py-2 flex items-center justify-between text-xs text-gray-400">
                        <div className="flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-red-500"></span>
                          <span className="font-mono font-semibold text-gray-300">{sbTargetOs === 'linux' ? 'root@target-server:~' : 'PS C:\\Windows\\system32>'}</span>
                        </div>
                        <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded ${sbTerminalRunning ? 'bg-amber-500/10 text-amber-500' : 'bg-gray-800 text-gray-400'}`}>
                          {sbTerminalRunning ? '실행 중' : sbTerminalLogs.length > 0 ? '종료됨' : '대기 중'}
                        </span>
                      </div>
                      <div className="p-4 font-mono text-xs text-green-400 space-y-1 max-h-[500px] overflow-y-auto">
                        {sbTerminalLogs.length === 0 && (
                          <div className="text-gray-500">// 모의 점검/조치 실행 버튼을 클릭하여 스크립트 실행을 시뮬레이션하세요.</div>
                        )}
                        {sbTerminalLogs.map((log, idx) => (
                          <div key={idx} className="py-0.5">{log}</div>
                        ))}
                        {sbTerminalLogs.length > 0 && (
                          <div className="flex items-center gap-1">
                            <span className="text-blue-400 font-bold">{sbTargetOs === 'linux' ? 'root@target-server:~#' : 'PS C:\\Windows\\system32>'}</span>
                            <span className="text-white animate-pulse">_</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </Card>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex justify-between items-center border-b pb-4 border-slate-700/50">
        <div>
          <h1 className="text-2xl font-bold text-brand-primary">서버 진단</h1>
          <p className="text-sm text-text-secondary mt-1">자산 선택 → 스크립트 다운로드 → 결과 업로드 → AI 분석 → 보고서</p>
        </div>
        <div className="flex gap-2">
          {step > 0 && (
            <Button variant="outline" className="text-xs py-1.5 h-auto" onClick={resetScan}>
              처음으로
            </Button>
          )}
          <div className="flex bg-slate-700 p-1 rounded-xl">
            <button onClick={() => setActiveTab('diagnosis')} className="px-4 py-2 rounded-lg text-xs font-bold transition bg-bg-elevated text-text-primary shadow-sm border border-slate-600">서버진단</button>
            <button onClick={() => setActiveTab('security_checklist')} className="px-4 py-2 rounded-lg text-xs font-bold transition text-slate-300">보안 점검 항목</button>
            <button onClick={() => setActiveTab('scriptbuilder')} className="px-4 py-2 rounded-lg text-xs font-bold transition text-slate-300">스크립트 빌더</button>
          </div>
        </div>
      </div>

      {/* Step indicator */}
      <div className="flex items-center justify-between gap-2 bg-bg-elevated border border-slate-700/50 rounded-xl p-4 shadow-card">
        {STEPS.map((s, idx) => {
          const isDone = idx < step;
          const isActive = idx === step;
          return (
            <div key={idx} className="flex-1 flex items-center gap-2">
              <div className="flex flex-col items-center sm:flex-row gap-1.5">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-all ${
                  isDone ? 'bg-green-500 text-white' : isActive ? 'bg-brand-accent text-white ring-4 ring-brand-accent/20' : 'bg-slate-700 text-slate-400'
                }`}>
                  {isDone ? '✓' : idx + 1}
                </div>
                <span className={`text-xs font-bold ${isActive ? 'text-brand-accent' : isDone ? 'text-green-400' : 'text-slate-400'} hidden lg:inline`}>
                  {s}
                </span>
              </div>
              {idx < STEPS.length - 1 && <div className={`flex-1 h-0.5 ${idx < step ? 'bg-green-400' : 'bg-slate-700'}`} />}
            </div>
          );
        })}
      </div>

      {/* Step 0: Asset selection */}
      {step === 0 && (
        <Card>
          <h3 className="text-lg font-medium mb-4 text-text-primary">진단 대상 자산 선택</h3>
          {assets.length > 0 ? (
            <div className="space-y-2">
              {assets.map((a) => (
                <button
                  key={a.id}
                  onClick={() => startDiagnosis(a)}
                  className="w-full flex items-center justify-between p-4 border border-slate-700/50 rounded-xl hover:border-brand-accent hover:bg-slate-800/50 transition text-left"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">🖥️</span>
                    <div>
                      <span className="text-sm font-bold text-text-primary">{a.name}</span>
                      <p className="text-xs text-text-secondary">{a.os || 'OS 미등록'} • {a.address}</p>
                    </div>
                  </div>
                  <span className="text-brand-accent">→</span>
                </button>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-text-secondary mb-4">등록된 자산이 없습니다.</p>
              <Link href="/assets">
                <Button variant="primary">자산 등록하러 가기</Button>
              </Link>
            </div>
          )}
        </Card>
      )}

      {/* ============================================================
           Step 1: 스크립트 다운로드
           자산 유형에 따라 동적으로 스크립트 정보를 표시하고 다운로드합니다.
           ============================================================ */}
      {step === 1 && selectedAsset && (
        <Card>
          <h3 className="text-lg font-medium mb-2 text-text-primary">스크립트 다운로드</h3>
          <p className="text-sm text-text-secondary mb-4">
            자산 <strong>{selectedAsset.name}</strong> ({selectedAsset.address})용 진단 스크립트를 다운로드하여 서버에서 실행하세요.
          </p>
          {/* 동적 스크립트 정보 표시 */}
          <div className="bg-slate-800 border border-slate-700/50 rounded-xl p-4 space-y-3 mb-4">
            <div className="flex justify-between text-xs">
              <span className="font-semibold text-text-secondary">자산 유형:</span>
              <span className="font-bold text-brand-accent">{ASSET_TYPE_LABELS[selectedAsset.type] || selectedAsset.type}</span>
            </div>
            {scriptInfoCache[selectedAsset.type] ? (
              <>
                <div className="flex justify-between text-xs">
                  <span className="font-semibold text-text-secondary">지정 파일:</span>
                  <span className="font-mono font-bold">{scriptInfoCache[selectedAsset.type].fileName}</span>
                </div>
                {scriptInfoCache[selectedAsset.type].itemCount !== undefined && (
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold text-text-secondary">점검 항목:</span>
                    <span className="bg-brand-accent/10 text-brand-accent px-2 py-0.5 rounded font-bold">{scriptInfoCache[selectedAsset.type].itemCount}개</span>
                  </div>
                )}
                <div className="flex justify-between text-xs">
                  <span className="font-semibold text-text-secondary">버전:</span>
                  <span className="font-mono">{scriptInfoCache[selectedAsset.type].version}</span>
                </div>
              </>
            ) : (
              <div className="text-xs text-text-secondary text-center py-2">스크립트 정보를 불러오는 중...</div>
            )}
          </div>
          <div className="flex gap-3 flex-wrap mb-4">
            <Button variant="primary" onClick={() => setShowDlOptions(!showDlOptions)}>
              📥 스크립트 다운로드
            </Button>
            {showDlOptions && (
              <div className="w-full bg-slate-800 border border-slate-700/60 rounded-xl p-4 mt-2 space-y-3 animate-fadeIn">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-text-secondary uppercase tracking-wider">다운로드 옵션</span>
                  <button onClick={() => setShowDlOptions(false)} className="text-slate-500 hover:text-white text-sm">✕</button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] font-bold text-text-secondary block mb-1.5">리눅스 배포판</label>
                    <select value={dlDistro} onChange={(e) => setDlDistro(e.target.value as any)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-brand-accent">
                      <option value="ubuntu">Ubuntu (18.04/20.04/22.04/24.04)</option>
                      <option value="centos">CentOS (7/8/Stream)</option>
                      <option value="rocky">Rocky Linux (8/9)</option>
                      <option value="debian">Debian (10/11/12)</option>
                      <option value="rhel">RHEL (7/8/9)</option>
                      <option value="generic">범용 Linux (호환)</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-text-secondary block mb-1.5">스크립트 형식</label>
                    <div className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white">
                      전체 진단 스크립트 (JSON + TXT)
                    </div>
                  </div>
                </div>
                <div className="text-[10px] text-text-secondary bg-slate-900/50 rounded-lg p-3">
                  <p className="font-semibold text-text-primary mb-1">출력 파일</p>
                  <p>• <span className="text-brand-accent">secuaudit_result.txt:</span> 진단 결과 보고서 (양호/취약 구분)</p>
                  <p className="mt-1">서버에서 실행 후 결과 파일을 대시보드에 업로드하세요.</p>
                </div>
                <div className="flex justify-end gap-2 pt-2 border-t border-slate-700/50">
                  <Button variant="outline" className="text-xs py-1.5 h-auto" onClick={() => setShowDlOptions(false)}>취소</Button>
                  <Button variant="primary" className="text-xs py-1.5 h-auto" onClick={() => handleDownloadScript(selectedAsset.type, { distro: dlDistro })}>
                    📥 다운로드
                  </Button>
                </div>
              </div>
            )}
            <Button variant="secondary" onClick={() => setStep(2)}>
                결과 파일 업로드 →
              </Button>
            </div>
          </Card>
        )}

        {/* Step 2: Upload result */}
      {step === 2 && (
        <Card>
          <h3 className="text-lg font-medium mb-2 text-text-primary">진단 결과 파일 업로드</h3>
          <p className="text-sm text-text-secondary mb-4">
            스크립트 실행 후 생성된 결과 파일을 업로드하세요.
          </p>

          {/* Upload progress bar */}
          {uploading && uploadProgress > 0 && (
            <div className="mb-4 bg-slate-800 border border-slate-700/50 rounded-xl p-4">
              <div className="flex justify-between text-xs text-text-secondary mb-1">
                <span>{uploadProgressText}</span>
                <span className="font-mono font-bold">{uploadProgress}%</span>
              </div>
              <div className="w-full bg-slate-700 rounded-full h-2 overflow-hidden">
                <div
                  className="bg-brand-accent h-2 rounded-full transition-all duration-200"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}

          <div
            className={`border-2 border-dashed rounded-xl p-8 text-center transition-colors cursor-pointer ${
              uploading ? 'border-brand-accent/50 bg-brand-accent/5 pointer-events-none opacity-60' : 'border-slate-600 hover:border-brand-accent'
            }`}
            onClick={() => !uploading && fileInputRef.current?.click()}
            onDragOver={(e) => { if (!uploading) { e.preventDefault(); e.stopPropagation(); } }}
            onDrop={(e) => {
              if (uploading) return;
              e.preventDefault();
              e.stopPropagation();
              const file = e.dataTransfer.files[0];
              if (file) {
                const input = fileInputRef.current;
                if (input) {
                  const dt = new DataTransfer();
                  dt.items.add(file);
                  input.files = dt.files;
                  input.dispatchEvent(new Event('change', { bubbles: true }));
                }
              }
            }}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,.txt"
              onChange={handleFileUpload}
              className="hidden"
              id="scan-file-upload"
              disabled={uploading}
            />
            <div className="text-4xl mb-3">{uploading ? '⏳' : '📤'}</div>
            <p className="text-sm text-text-secondary mb-2">
              {uploading ? '파일 업로드 중...' : '클릭하거나 파일을 드래그하여 JSON/TXT 파일 선택'}
            </p>
            <p className="text-xs text-text-secondary mb-3">
              지원 형식: JSON (진단 결과), TXT (SECUCHECK 체크리스트 결과)
            </p>
            <Button variant="outline" isLoading={uploading} disabled={uploading}>
              {uploading ? '업로드 중...' : '파일 업로드'}
            </Button>
          </div>
          {error && <div className="mt-4 text-sm text-red-400 bg-red-900/30 p-3 rounded-lg border border-red-900/50">❌ {error}</div>}
          {success && <div className="mt-4 text-sm text-green-400 bg-green-900/30 p-3 rounded-lg border border-green-900/50">{success}</div>}
        </Card>
      )}

      {/* Step 3: AI Analysis */}
      {step === 3 && (
        <Card className="text-center py-12">
          <div className="w-16 h-16 rounded-full bg-brand-accent/10 text-brand-accent flex items-center justify-center mx-auto animate-spin mb-6">
            <span className="text-2xl">🔍</span>
          </div>
          <h3 className="text-lg font-bold text-text-primary mb-2">{analysisMessage}</h3>
          <p className="text-sm text-text-secondary mb-6">AI가 진단 결과를 분석하고 있습니다...</p>
          <div className="max-w-md mx-auto space-y-2">
            <div className="w-full bg-slate-700 rounded-full h-2 overflow-hidden">
              <div className="bg-brand-accent h-2 rounded-full transition-all duration-100" style={{ width: `${progress}%` }} />
            </div>
            <p className="text-xs font-mono text-text-secondary text-right">{progress}%</p>
          </div>
        </Card>
      )}

      {/* ============================================================
           Step 4: Report (AI 분석 완료 + 보안 점검 항목 연동)
           분석 결과를 ScriptCheckItem + VulnISMSMapping과 자동 매핑하여
           점검 항목별 결과를 표시하고 통합 보고서를 생성합니다.
           ============================================================ */}
      {step === 4 && selectedScan && (
        <div className="space-y-4">
          <Card className="text-center py-8">
            <div className="w-16 h-16 rounded-full bg-green-900/30 text-green-400 flex items-center justify-center mx-auto mb-6">
              <span className="text-3xl">✅</span>
            </div>
            <h3 className="text-xl font-bold text-text-primary mb-2">AI 분석 완료</h3>
            <p className="text-sm text-text-secondary mb-4">
              자산 <strong>{selectedAsset?.name}</strong> 분석이 완료되었습니다.
            </p>
            {selectedScan.score !== null && (
              <div className="text-center mb-3 relative group">
                <div className="inline-flex items-center cursor-help">
                  <span className="text-4xl font-bold" style={{ color: selectedScan.score >= 80 ? '#22C55E' : selectedScan.score >= 60 ? '#F59E0B' : '#EF4444' }}
                    onClick={() => {
                      const el = document.getElementById('score-popover');
                      if (el) el.classList.toggle('hidden');
                    }}
                  >
                    {selectedScan.score}
                  </span>
                  <span className="text-lg text-text-secondary ml-1">/ 100</span>
                  <span className="text-[10px] text-brand-accent ml-2 cursor-pointer hover:underline">ⓘ 산출근거</span>
                </div>
                <div id="score-popover" className="hidden absolute z-50 left-1/2 -translate-x-1/2 mt-2 w-72 bg-slate-900 border border-slate-700 rounded-xl p-4 text-left shadow-xl">
                  <div className="text-[10px] font-bold text-brand-accent mb-2 uppercase tracking-wider">보안 점수 산출식</div>
                  <div className="text-xs text-text-secondary space-y-1">
                    <p>점수 = (취득점수 합계 ÷ N/A 제외 총 가중점수) × 100</p>
                    <div className="border-t border-slate-700 my-2" />
                    <p>항목별 점수 = 중요도 가중치 × 진단 결과</p>
                    <ul className="list-disc list-inside text-[10px]">
                      <li>중요도 상(3): 치명/높음 취약점</li>
                      <li>중요도 중(2): 보통 취약점</li>
                      <li>중요도 하(1): 낮음 취약점</li>
                      <li>N/A 항목: 분모/분자 모두 제외</li>
                    </ul>
                    <div className="border-t border-slate-700 my-2" />
                    <p className="text-[10px] text-text-muted">
                      양호: 가중치만큼 점수 취득<br />
                      취약: 0점<br />
                      N/A: 계산에서 제외
                    </p>
                  </div>
                </div>
              </div>
            )}
            <div className="bg-slate-800 border border-slate-700/50 rounded-xl p-4 grid grid-cols-4 gap-4 max-w-md mx-auto mb-4">
              <div className="text-center">
                <div className="text-xl font-bold text-red-400">{selectedScan.critical}</div>
                <span className="text-xs text-text-secondary">치명</span>
              </div>
              <div className="text-center">
                <div className="text-xl font-bold text-orange-400">{selectedScan.high}</div>
                <span className="text-xs text-text-secondary">높음</span>
              </div>
              <div className="text-center">
                <div className="text-xl font-bold text-blue-400">{selectedScan.medium}</div>
                <span className="text-xs text-text-secondary">보통</span>
              </div>
              <div className="text-center">
                <div className="text-xl font-bold text-green-400">{selectedScan.low}</div>
                <span className="text-xs text-text-secondary">낮음</span>
              </div>
            </div>
            <div className="flex gap-3 justify-center flex-wrap items-center">
              <Button variant="outline" onClick={resetScan}>🔄 새 진단 시작</Button>
              <Link href="/reports">
                <Button variant="primary">📊 보고서 보기</Button>
              </Link>
            </div>
            {autoPopulateMessage && (
              <div className="mt-3 text-xs text-brand-accent bg-brand-accent/10 border border-brand-accent/20 rounded-lg p-3">
                {autoPopulateMessage}
              </div>
            )}
            {checkItemResults && checkItemResults.length > 0 && (
              <div className="mt-3 text-xs text-green-400 bg-green-900/20 border border-green-900/50 rounded-lg p-3">
                ✅ {checkItemResults.filter(r => r.result === '양호').length}개 항목 양호, {checkItemResults.filter(r => r.result === '취약').length}개 항목 취약 —
                <Link href="/reports" className="text-brand-accent hover:underline ml-1">통합 보고서 확인</Link>
              </div>
            )}
            {reportGenerated && (
              <div className="mt-3 text-xs text-green-400 bg-green-900/20 border border-green-900/50 rounded-lg p-3">
                ✅ 보고서가 생성되었습니다. <Link href="/reports" className="text-brand-accent hover:underline">보고서 페이지에서 확인하세요.</Link>
              </div>
            )}
          </Card>

          {/* 점검 항목별 결과 테이블 */}
          {checkItemResults && checkItemResults.length > 0 && (
            <Card>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-bold text-text-primary flex items-center gap-2">
                  <span>📋 점검 항목별 결과</span>
                  <span className="text-[10px] bg-slate-700 text-text-secondary px-2 py-0.5 rounded-full">
                    {checkItemResults.length}개 항목
                  </span>
                </h3>
                <button
                  onClick={() => setActiveTab('security_checklist')}
                  className="text-xs text-brand-accent hover:underline"
                >
                  상세 보기 →
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-slate-800/60 text-text-secondary">
                      <th className="px-3 py-2 text-left">카테고리</th>
                      <th className="px-3 py-2 text-left">점검 항목</th>
                      <th className="px-3 py-2 text-center">중요도</th>
                      <th className="px-3 py-2 text-center">결과</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-700/50">
                    {checkItemResults.slice(0, 15).map((item, idx) => (
                      <tr key={idx} className="hover:bg-slate-700/30">
                        <td className="px-3 py-2 text-[10px] text-slate-400">{item.category}</td>
                        <td className="px-3 py-2 font-medium text-text-primary">{item.checkName}</td>
                        <td className="px-3 py-2 text-center">
                          <span className={`text-[10px] px-1.5 py-0.5 rounded ${
                            item.severity === 'critical' || item.severity === 'high' ? 'bg-red-900/30 text-red-300' :
                            item.severity === 'medium' ? 'bg-amber-900/30 text-amber-300' : 'bg-blue-900/30 text-blue-300'
                          }`}>
                            {item.severity === 'critical' || item.severity === 'high' ? '상' : item.severity === 'medium' ? '중' : '하'}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-center">
                          <span className={`text-[10px] px-2 py-0.5 rounded font-bold ${
                            item.result === '양호' ? 'bg-green-900/30 text-green-400' :
                            item.result === '취약' ? 'bg-red-900/30 text-red-400' :
                            'bg-slate-700/50 text-slate-400'
                          }`}>
                            {item.result}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {checkItemResults.length > 15 && (
                  <div className="text-center py-2 text-[10px] text-text-secondary">
                    ... 외 {checkItemResults.length - 15}개 항목
                  </div>
                )}
              </div>
            </Card>
          )}

          {/* ISMS-P 통제항목 매핑 요약 */}
          {ismsMappingResults && ismsMappingResults.length > 0 && (
            <Card>
              <h3 className="text-sm font-bold text-text-primary mb-3 flex items-center gap-2">
                <span>🔗 ISMS-P 통제항목 매핑</span>
                <span className="text-[10px] bg-slate-700 text-text-secondary px-2 py-0.5 rounded-full">
                  {ismsMappingResults.length}개 항목
                </span>
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-slate-800/60 text-text-secondary">
                      <th className="px-3 py-2 text-left">통제코드</th>
                      <th className="px-3 py-2 text-left">도메인</th>
                      <th className="px-3 py-2 text-left">통제항목</th>
                      <th className="px-3 py-2 text-center">결과</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-700/50">
                    {ismsMappingResults.slice(0, 10).map((m, idx) => (
                      <tr key={idx} className="hover:bg-slate-700/30">
                        <td className="px-3 py-2 font-mono text-[10px] text-brand-accent">{m.controlId}</td>
                        <td className="px-3 py-2 text-[10px] text-slate-400">{m.domain}</td>
                        <td className="px-3 py-2 font-medium text-text-primary">{m.title}</td>
                        <td className="px-3 py-2 text-center">
                          <span className={`text-[10px] px-2 py-0.5 rounded font-bold ${
                            m.result === '양호' ? 'bg-green-900/30 text-green-400' :
                            m.result === '취약' ? 'bg-red-900/30 text-red-400' :
                            'bg-slate-700/50 text-slate-400'
                          }`}>{m.result}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}

          {selectedScan.findings && (selectedScan.findings as Array<Record<string, unknown>>).length > 0 && (
            <Card>
              <h3 className="text-sm font-bold text-text-primary mb-3 flex items-center gap-2">
                <span>발견된 취약점</span>
                <span className="text-[10px] bg-slate-700 text-text-secondary px-2 py-0.5 rounded-full">
                  {(selectedScan.findings as Array<Record<string, unknown>>).length}건
                </span>
              </h3>
              <div className="space-y-2">
                {(selectedScan.findings as Array<{
                  title?: string;
                  description?: string;
                  severity?: string;
                  recommendation?: string;
                  evidence?: string;
                }>).map((finding, idx) => {
                  const severityColor = finding.severity === 'critical' ? 'text-red-400 bg-red-900/30 border-red-900/50'
                    : finding.severity === 'high' ? 'text-orange-400 bg-orange-900/30 border-orange-900/50'
                    : finding.severity === 'medium' ? 'text-yellow-400 bg-yellow-900/30 border-yellow-900/50'
                    : 'text-green-400 bg-green-900/30 border-green-900/50';
                  const evidenceId = `evidence-${idx}`;
                  return (
                    <div key={idx} className={`border rounded-lg p-3 ${severityColor}`}>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-[10px] font-bold uppercase">{finding.severity}</span>
                            <span className="text-xs font-bold">{finding.title || '미분류 취약점'}</span>
                          </div>
                          {finding.description && (
                            <p className="text-xs text-text-secondary">{finding.description}</p>
                          )}
                        </div>
                        <button
                          onClick={() => {
                            const el = document.getElementById(evidenceId);
                            if (el) el.classList.toggle('hidden');
                          }}
                          className="text-[10px] text-brand-accent hover:underline shrink-0"
                        >
                          근거 보기
                        </button>
                      </div>
                      <div id={evidenceId} className="hidden mt-3 bg-gray-950 rounded-lg p-3">
                        <div className="text-[10px] text-gray-400 font-mono whitespace-pre-wrap">
                          {finding.evidence || finding.recommendation || '점검 결과 정보가 없습니다.'}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          )}
        </div>
      )}

      {/* History */}
      {step === 0 && history.length > 0 && (
        <Card>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-medium text-text-primary">진단 이력</h3>
              <p className="text-xs text-text-secondary">진단 이력을 클릭하면 해당 보고서를 확인할 수 있습니다.</p>
            </div>
            <Link href="/scan/results">
              <Button variant="outline" className="text-xs py-1.5 h-auto">📋 결과 내역</Button>
            </Link>
          </div>
          <div className="space-y-2">
            {history.slice(0, 5).map((scan) => (
              <div key={scan.id} className="flex items-center p-3 border border-slate-700/50 rounded-lg transition">
                <Link href="/reports" className="flex items-center flex-1">
                  <span className="text-xl mr-3">📊</span>
                  <div className="flex-1">
                    <p className="font-medium text-sm text-text-primary">{scan.originalName}</p>
                    <p className="text-xs text-text-secondary">
                      {new Date(scan.createdAt).toLocaleDateString('ko-KR')}
                    </p>
                  </div>
                  {scan.score !== null && <span className="text-sm font-bold text-brand-primary mr-3">{scan.score}점</span>}
                  <Badge level={scan.status === 'analyzed' ? 'low' : 'medium'}>
                    {scan.status === 'analyzed' ? '분석완료' : '대기중'}
                  </Badge>
                </Link>
                <Link href="/scan/results" className="text-brand-accent text-xs hover:underline ml-2 shrink-0">결과</Link>
                <Link href="/reports" className="text-brand-accent text-xs hover:underline ml-2 shrink-0">보고서</Link>
              </div>
            ))}
          </div>
        </Card>
      )}
      <PaywallModal
        isOpen={showPaywall}
        onClose={() => setShowPaywall(false)}
        feature="취약점 스캔"
        title="진단 횟수 제한"
        description="Free 플랜은 진단 1회까지 가능합니다. Pro 플랜으로 업그레이드하여 무제한 진단을 이용하세요."
      />
    </div>
  );
}
