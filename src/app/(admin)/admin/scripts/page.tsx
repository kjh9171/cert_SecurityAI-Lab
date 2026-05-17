'use client';

import { useEffect, useState, useCallback } from 'react';
import { Search, Plus, Play, Pause, Edit, Trash2, Code, Terminal, AlertTriangle, Loader2, History, Check, RefreshCw, Wand2, Eye, X } from 'lucide-react';

const DEFAULT_SCRIPTS = [
  {
    name: 'UNIX/Linux 서버 보안 진단 스크립트',
    description: 'Linux/AIX/HP-UX/Solaris 서버의 기본 보안 설정 및 취약점 진단',
    category: 'SERVER_UNIX',
    osType: 'LINUX',
    content: `#!/bin/bash
# Unix/Linux 서버 보안 진단 스크립트
# 대상: RHEL, Ubuntu, CentOS, AIX, HP-UX, Solaris

echo "=== Unix/Linux 보안 진단 시작 ==="
echo "진단 시간: $(date)"

# 1. OS 정보 수집
echo -e "\\n[1] OS 정보"
uname -a
cat /etc/os-release 2>/dev/null | head -5

# 2. 사용자 계정 정보
echo -e "\\n[2] 사용자 계정 (/etc/passwd)"
awk -F: '($3 >= 1000 && $3 != 65534) {print $1, $6, $7}' /etc/passwd

# 3. sudoers 권한 확인
echo -e "\\n[3] sudo 권한 보유 사용자"
getent sudo 2>/dev/null || grep -E '^sudo:' /etc/group

# 4. 네트워크 설정
echo -e "\\n[4] 네트워크 인터페이스"
ip addr show 2>/dev/null || ifconfig -a

echo -e "\\n[5] Listening Port"
netstat -tuln 2>/dev/null || ss -tuln

# 5. 서비스 상태
echo -e "\\n[6] 실행 중인 서비스"
systemctl list-units --type=service --state=running 2>/dev/null | head -20

# 6. SSH 설정
echo -e "\\n[7] SSH 설정 (/etc/ssh/sshd_config)"
grep -E "^(PermitRootLogin|PasswordAuthentication|PubkeyAuthentication)" /etc/ssh/sshd_config 2>/dev/null

# 7. 방화벽 상태
echo -e "\\n[8] 방화벽 상태"
systemctl status firewalld 2>/dev/null || systemctl status ufw 2>/dev/null || iptables -L 2>/dev/null

# 8. 로그인 실패 기록
echo -e "\\n[9] 최근 로그인 실패 (/var/log/secure)"
tail -20 /var/log/secure 2>/dev/null || tail -20 /var/log/auth.log 2>/dev/null

# 9. crontab 확인
echo -e "\\n[10] 사용자 crontab"
for user in $(awk -F: '($3 >= 1000) {print $1}' /etc/passwd); do
  echo "=== $user crontab ==="
  crontab -l -u $user 2>/dev/null
done

# 10. SUID/SGID 파일
echo -e "\\n[11] SUID 파일"
find / -perm -4000 -type f 2>/dev/null | head -20

echo -e "\\n=== 진단 완료 ==="
`,
  },
  {
    name: 'Windows Server 보안 진단 스크립트',
    description: 'Windows Server 2016/2019/2022 보안 설정 진단',
    category: 'SERVER_WINDOWS',
    osType: 'WINDOWS_SERVER_2022',
    content: `@echo off
REM Windows Server 보안 진단 스크립트
REM 대상: Windows Server 2016/2019/2022

echo ====================================
echo Windows Server 보안 진단
echo ====================================
echo.

REM 1. OS 정보
echo [1] OS 정보
systeminfo | findstr /B /C:"OS Name" /C:"OS Version" /C:"System Type"

REM 2. 사용자 계정
echo.
echo [2] 로컬 사용자 계정
net user

REM 3. Administrators 그룹
echo.
echo [3] Administrators 그룹 멤버
net localgroup Administrators

REM 4. 실행 중인 서비스
echo.
echo [4] 실행 중인 서비스
sc query state= all | findstr "SERVICE_NAME STATE"

REM 5.开机启动项
echo.
echo [5]开机启动项
wmic startup list brief

REM 6. 네트워크 상태
echo.
echo [6] 네트워크 설정
ipconfig /all

REM 7. открытые порты
echo.
echo [7] Listening Port
netstat -ano | findstr "LISTENING"

REM 8. 방화벽 설정
echo.
echo [8] 방화벽 상태
netsh advfirewall show allprofiles

REM 9. 최근 보안 이벤트
echo.
echo [9] 보안 로그 (최근 10개)
wevtutil qe Security /c:10 /rd:true /f:text 2>nul

echo.
echo ====================================
echo 진단 완료
echo ====================================
pause
`,
  },
  {
    name: 'PC/워크스테이션 보안 진단 스크립트',
    description: 'Windows 10/11 企业용 PC 보안 설정 진단',
    category: 'WORKSTATION',
    osType: 'WINDOWS_11',
    content: `@echo off
REM PC/워크스테이션 보안 진단 스크립트
REM 대상: Windows 10/11

echo ====================================
echo PC 보안 진단
echo ====================================
echo.

REM 1. OS 정보
echo [1] OS 정보
systeminfo | findstr /B /C:"OS Name" /C:"OS Version"

REM 2. 사용자 계정
echo.
echo [2] 현재 사용자
whoami /all

REM 3. Windows 업데이트 상태
echo.
echo [3] Windows 업데이트
powershell -Command "Get-HotFix | sort -Property InstalledOn -Descending | select -First 5"

REM 4. 방화벽 상태
echo.
echo [4] 방화벽 상태
netsh advfirewall show allprofiles

REM 5. 안티바이러스 상태
echo.
echo [5] Windows Defender 상태
powershell -Command "Get-MpComputerStatus" | findstr /C:"AntivirusEnabled" /C:"RealTimeProtectionEnabled" /C:"AntispywareEnabled"

REM 6. 네트워크 연결
echo.
echo [6] 네트워크 연결
ipconfig /all

echo.
echo ====================================
echo 진단 완료
echo ====================================
`,
  },
  {
    name: '네트워크 장비 보안 진단 스크립트',
    description: 'Cisco, Huawei, Juniper 등 네트워크 장비 설정 진단',
    category: 'NETWORK_DEVICE',
    osType: 'CISCO_IOS',
    content: `! 네트워크 장비 보안 진단 스크립트
! 대상: Cisco IOS/IOS-XE, Huawei VRP, Juniper Junos

! Cisco IOS용 진단 스크립트 예시

! 1. 기본 정보
show version
show running-config | include version

! 2. 사용자 계정
show running-config | include username
show line

! 3. SSH 설정
show running-config | include ip ssh

! 4. 방화벽/ACL 설정
show access-lists
show ip interface | include access list

! 5. 포트 보안
show port-security
show logging

! 6. VLAN 정보
show vlan brief
show interfaces switchport

! 7. 스위치포트 상태
show interface status

! 8. MAC 주소 테이블
show mac address-table

! 9. 생성된 로그 확인
show log

! 10. STP 상태
show spanning-tree
`,
  },
  {
    name: '보안장비 보안 진단 스크립트',
    description: 'FortiGate, Palo Alto, Cisco ASA 등 보안장비 설정 진단',
    category: 'SECURITY_DEVICE',
    osType: 'FORTIGATE',
    content: `! FortiGate 보안 진단 스크립트
! 대상: Fortinet FortiGate

! 1. 시스템 정보
get system status
get system performance status

! 2. 정책 설정
get firewall policy
show firewall policy

! 3. 사용자/인증
get user list
get fsso user

! 4. 네트워크 설정
get interface
get firewall address

! 5. 방화벽 로그
execute log filter category traffic
execute log display | head 50

! 6. 보안 프로파일
get antivirus profile
get webfilter profile
get ips sensor

! 7. VPN 설정
get vpn ipsec tunnel summary
get vpn ssl list

! 8. HA 상태
get system ha status

! 9. 시스템 로그
execute log filter category event
execute log display | head 30

! 10. FortiGuard 상태
get system fortiguard
`,
  },
  {
    name: 'AWS 클라우드 보안 진단 스크립트',
    description: 'AWS EC2, S3, RDS, IAM 보안 설정 진단',
    category: 'CLOUD_AWS',
    osType: 'AWS_CLOUD',
    content: `#!/bin/bash
# AWS 클라우드 보안 진단 스크립트
# AWS CLI 필요

echo "=== AWS 보안 진단 시작 ==="
echo "진단 시간: $(date)"
echo.

# AWS 계정 ID 확인
echo "[1] AWS 계정 정보"
aws sts get-caller-identity
echo.

# 2. IAM 사용자/역할 확인
echo "[2] IAM 사용자"
aws iam list-users --query 'Users[].UserName' --output table 2>/dev/null || echo "IAM 접근 불가"

echo.
echo "[3] IAM 역할"
aws iam list-roles --query 'Roles[].RoleName' --output table 2>/dev/null | head -20

# 3. S3 버킷 확인
echo.
echo "[4] S3 버킷"
aws s3api list-buckets --query 'Buckets[].Name' --output table 2>/dev/null

# 4. EC2 보안 그룹
echo.
echo "[5] EC2 보안 그룹"
aws ec2 describe-security-groups --query 'SecurityGroups[].{Name:GroupName,GroupId:GroupId}' --output table 2>/dev/null

# 5. RDS 데이터베이스
echo.
echo "[6] RDS 인스턴스"
aws rds describe-db-instances --query 'DBInstances[].{Name:DBInstanceIdentifier,Encrypted:StorageEncrypted,Public:PubliclyAccessible}' --output table 2>/dev/null

# 6. CloudTrail 상태
echo.
echo "[7] CloudTrail 상태"
aws cloudtrail describe-trails --query 'TrailList[].{Name:Name,Status:IsMultiRegionTrail}' --output table 2>/dev/null

# 7. Lambda 함수
echo.
echo "[8] Lambda 함수"
aws lambda list-functions --query 'Functions[].FunctionName' --output table 2>/dev/null | head -15

# 8. VPC 서브넷
echo.
echo "[9] VPC 및 서브넷"
aws ec2 describe-vpcs --query 'Vpcs[].{VpcId:VpcId,CidrBlock:CidrBlock}' --output table 2>/dev/null

echo.
echo "=== AWS 보안 진단 완료 ==="
`,
  },
  {
    name: 'Azure 클라우드 보안 진단 스크립트',
    description: 'Azure VM, Storage, SQL 보안 설정 진단',
    category: 'CLOUD_AZURE',
    osType: 'AZURE_CLOUD',
    content: `#!/bin/bash
# Azure 클라우드 보안 진단 스크립트
# Azure CLI 필요

echo "=== Azure 보안 진단 시작 ==="
echo "진단 시간: $(date)"
echo.

# 구독 정보
echo "[1] 구독 정보"
az account show --query '{Name:name,ID:id}' --output table 2>/dev/null || echo "Azure 접근 불가"

# 2. 리소스 그룹
echo.
echo "[2] 리소스 그룹"
az group list --query '[].name' --output table 2>/dev/null

# 3. VM 상태
echo.
echo "[3] 가상머신 상태"
az vm list --query '[].{Name:name,Status:provisioningState}' --output table 2>/dev/null

# 4. NSG (네트워크 보안 그룹)
echo.
echo "[4] 네트워크 보안 그룹"
az network nsg list --query '[].name' --output table 2>/dev/null

# 5. Storage 계정
echo.
echo "[5] Storage 계정"
az storage account list --query '[].name' --output table 2>/dev/null

# 6. SQL 데이터베이스
echo.
echo "[6] SQL 데이터베이스"
az sql server list --query '[].name' --output table 2>/dev/null

# 7. 사용자 정의 역할
echo.
echo "[7] 사용자 정의 역할"
az role definition list --query '[?roleType=="CustomRole"].roleName' --output table 2>/dev/null

# 8. 진단 로그 설정
echo.
echo "[8] 진단 설정"
az monitor diagnostic-settings list --query '[].name' --output table 2>/dev/null

echo.
echo "=== Azure 보안 진단 완료 ==="
`,
  },
  {
    name: 'GCP 클라우드 보안 진단 스크립트',
    description: 'GCP Compute, Storage, SQL 보안 설정 진단',
    category: 'CLOUD_GCP',
    osType: 'GCP_CLOUD',
    content: `#!/bin/bash
# GCP 클라우드 보안 진단 스크립트
# gcloud CLI 필요

echo "=== GCP 보안 진단 시작 ==="
echo "진단 시간: $(date)"
echo.

# 프로젝트 정보
echo "[1] 프로젝트 정보"
gcloud projects describe $(gcloud config get-value project 2>/dev/null) --format="table(projectId,createTime,lifecycleState)" 2>/dev/null || echo "GCP 접근 불가"

# 2. Compute Engine VM
echo.
echo "[2] Compute Engine VM"
gcloud compute instances list --format="table(name,zone,status,machineType)" 2>/dev/null

# 3. 방화벽 규칙
echo.
echo "[3] 방화벽 규칙"
gcloud compute firewall-rules list --format="table(name,network,allowed[].IPProtocol,allowed[].ports,sourceRanges[])" 2>/dev/null | head -15

# 4. Storage 버킷
echo.
echo "[4] Storage 버킷"
gsutil ls -L 2>/dev/null | head -20

# 5. IAM 정책
echo.
echo "[5] IAM 정책 (프로젝트 레벨)"
gcloud projects get-iam-policy $(gcloud config get-value project 2>/dev/null) --format="table(bindings.role,bindings.members[])" 2>/dev/null | head -20

# 6. SQL 인스턴스
echo.
echo "[6] Cloud SQL 인스턴스"
gcloud sql instances list --format="table(name,databaseVersion,state,region)" 2>/dev/null

# 7. VPC 네트워크
echo.
echo "[7] VPC 네트워크"
gcloud compute networks list --format="table(name,mode,routingMode)" 2>/dev/null

# 8. 서비스 계정
echo.
echo "[8] 서비스 계정"
gcloud iam service-accounts list --format="table(email,disabled)" 2>/dev/null | head -15

echo.
echo "=== GCP 보안 진단 완료 ==="
`,
  },
];

interface Script {
  id: string;
  name: string;
  description: string | null;
  category: string | null;
  osType: string | null;
  content: string;
  isActive: boolean;
  vulnerabilityCount: number;
  versionCount: number;
  createdAt: string;
  updatedAt: string;
}

interface ScriptVersion {
  id: string;
  version: number;
  content: string;
  changeNote: string | null;
  createdBy: string | null;
  createdAt: string;
}

const CATEGORY_OPTIONS = [
  { value: 'SERVER_UNIX', label: 'Unix 서버' },
  { value: 'SERVER_WINDOWS', label: 'Windows 서버' },
  { value: 'WORKSTATION', label: 'PC/워크스테이션' },
  { value: 'NETWORK_DEVICE', label: '네트워크 장비' },
  { value: 'SECURITY_DEVICE', label: '보안장비' },
  { value: 'CLOUD_AWS', label: 'AWS' },
  { value: 'CLOUD_AZURE', label: 'Azure' },
  { value: 'CLOUD_GCP', label: 'GCP' },
];

const OS_OPTIONS = [
  { value: 'LINUX', label: 'Linux' },
  { value: 'RHEL', label: 'RHEL' },
  { value: 'UBUNTU', label: 'Ubuntu' },
  { value: 'CENTOS', label: 'CentOS' },
  { value: 'AIX', label: 'AIX' },
  { value: 'HP_UX', label: 'HP-UX' },
  { value: 'SOLARIS', label: 'Solaris' },
  { value: 'WINDOWS_SERVER_2022', label: 'Windows Server 2022' },
  { value: 'WINDOWS_SERVER_2019', label: 'Windows Server 2019' },
  { value: 'WINDOWS_SERVER_2016', label: 'Windows Server 2016' },
  { value: 'CISCO_IOS', label: 'Cisco IOS' },
  { value: 'FORTIGATE', label: 'FortiGate' },
];

const getCategoryLabel = (cat: string | null) => {
  return CATEGORY_OPTIONS.find(o => o.value === cat)?.label || cat || '기타';
};

const getCategoryColor = (category: string | null) => {
  const map: Record<string, string> = {
    SERVER_UNIX: 'bg-cyan-900/30 text-cyan-400',
    SERVER_WINDOWS: 'bg-blue-900/30 text-blue-400',
    WORKSTATION: 'bg-green-900/30 text-green-400',
    NETWORK_DEVICE: 'bg-purple-900/30 text-purple-400',
    SECURITY_DEVICE: 'bg-red-900/30 text-red-400',
    CLOUD_AWS: 'bg-yellow-900/30 text-yellow-400',
    CLOUD_AZURE: 'bg-orange-900/30 text-orange-400',
    CLOUD_GCP: 'bg-indigo-900/30 text-indigo-400',
  };
  return map[category || ''] || 'bg-slate-700 text-slate-300';
};

export default function ScriptsPage() {
  const [scripts, setScripts] = useState<Script[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [showModal, setShowModal] = useState(false);
  const [editingScript, setEditingScript] = useState<Script | null>(null);
  const [form, setForm] = useState({
    name: '',
    description: '',
    category: 'SERVER_UNIX',
    osType: 'LINUX',
    content: '',
    changeNote: '업데이트',
  });

  const [versions, setVersions] = useState<ScriptVersion[]>([]);
  const [showVersionModal, setShowVersionModal] = useState(false);
  const [selectedScriptForVersion, setSelectedScriptForVersion] = useState<Script | null>(null);
  const [fetchingVersions, setFetchingVersions] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [viewingScript, setViewingScript] = useState<Script | null>(null);

  useEffect(() => { fetchScripts(); }, []);

  const generateDefaultScripts = async () => {
    if (!confirm('자산 유형별 기본 스크립트를 생성하시겠습니까? (8개)')) return;
    
    setGenerating(true);
    let successCount = 0;
    let failCount = 0;
    
    for (const script of DEFAULT_SCRIPTS) {
      try {
        const res = await fetch('/api/admin/scripts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: script.name,
            description: script.description,
            category: script.category,
            osType: script.osType,
            content: script.content,
          }),
        });
        if (res.ok) {
          successCount++;
        } else {
          failCount++;
        }
      } catch (err) {
        failCount++;
      }
    }
    
    await fetchScripts();
    setGenerating(false);
    alert(`스크립트 생성 완료: ${successCount}개 성공, ${failCount}개 실패`);
  };

  const fetchScripts = async () => {
    try {
      const res = await fetch('/api/admin/scripts');
      if (res.ok) {
        const data = await res.json();
        setScripts(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error('Failed to fetch scripts:', err);
    } finally {
      setLoading(false);
    }
  };

  const openCreate = () => {
    setEditingScript(null);
    setForm({ name: '', description: '', category: 'SERVER_UNIX', osType: 'LINUX', content: '', changeNote: '최초 등록' });
    setShowModal(true);
  };

  const openEdit = (script: Script) => {
    setEditingScript(script);
    setForm({
      name: script.name,
      description: script.description || '',
      category: script.category || 'SERVER_UNIX',
      osType: script.osType || 'LINUX',
      content: script.content,
      changeNote: '',
    });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.name || !form.content) return;
    setSaving(true);
    try {
      if (editingScript) {
        const res = await fetch(`/api/admin/scripts/${editingScript.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(form),
        });
        if (res.ok) await fetchScripts();
      } else {
        const res = await fetch('/api/admin/scripts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(form),
        });
        if (res.ok) await fetchScripts();
      }
      setShowModal(false);
    } catch (err) {
      console.error('Failed to save script:', err);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (scriptId: string) => {
    if (!confirm('이 스크립트를 삭제하시겠습니까?')) return;
    try {
      const res = await fetch(`/api/admin/scripts/${scriptId}`, { method: 'DELETE' });
      if (res.ok) setScripts(prev => prev.filter(s => s.id !== scriptId));
    } catch (err) {
      console.error('Failed to delete script:', err);
    }
  };

  const handleToggleActive = async (scriptId: string, current: boolean) => {
    try {
      const res = await fetch(`/api/admin/scripts/${scriptId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !current }),
      });
      if (res.ok) {
        setScripts(prev => prev.map(s => s.id === scriptId ? { ...s, isActive: !current } : s));
      }
    } catch (err) {
      console.error('Failed to toggle script:', err);
    }
  };

  const openVersionHistory = async (script: Script) => {
    setSelectedScriptForVersion(script);
    setFetchingVersions(true);
    setShowVersionModal(true);
    try {
      const res = await fetch(`/api/admin/scripts/${script.id}/versions`);
      if (res.ok) {
        const data = await res.json();
        setVersions(data);
      }
    } catch (err) {
      console.error('Failed to fetch versions:', err);
    } finally {
      setFetchingVersions(false);
    }
  };

  const handleRollback = async (version: ScriptVersion) => {
    if (!selectedScriptForVersion || !confirm(`버전 ${version.version}으로 복구하시겠습니까?`)) return;
    try {
      const res = await fetch(`/api/admin/scripts/${selectedScriptForVersion.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: version.content,
          name: selectedScriptForVersion.name,
        }),
      });
      if (res.ok) {
        alert('복구되었습니다.');
        setShowVersionModal(false);
        await fetchScripts();
      }
    } catch (err) {
      console.error('Rollback failed:', err);
    }
  };

  const filteredScripts = scripts.filter(script => {
    const matchesSearch = script.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      script.description?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = categoryFilter === 'all' || script.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 animate-pulse rounded bg-slate-800" />
        <div className="h-96 animate-pulse rounded-xl bg-slate-800" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">스크립트 관리</h1>
          <p className="mt-1 text-slate-400">보안 진단 스크립트를 관리합니다</p>
        </div>
        <div className="flex items-center gap-2">
          <button 
            onClick={generateDefaultScripts} 
            disabled={generating}
            className="flex items-center gap-2 rounded-lg bg-purple-600 px-4 py-2 text-sm font-medium text-white hover:bg-purple-500 disabled:opacity-50"
          >
            {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
            기본 스크립트 생성
          </button>
          <button onClick={openCreate} className="flex items-center gap-2 rounded-lg bg-cyan-600 px-4 py-2 text-sm font-medium text-white hover:bg-cyan-500">
            <Plus className="h-4 w-4" /> 새 스크립트 추가
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-4 rounded-xl border border-slate-800 bg-slate-900/50 p-4">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input type="text" placeholder="스크립트 이름 또는 설명 검색..." value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-800 py-2 pl-10 pr-4 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none" />
        </div>
        <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none">
          <option value="all">전체 카테고리</option>
          {CATEGORY_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filteredScripts.map((script) => (
          <div key={script.id} className={`rounded-xl border bg-slate-900/50 p-5 transition-all hover:border-cyan-500 ${!script.isActive ? 'opacity-60' : ''}`}>
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-800">
                  <Code className="h-5 w-5 text-cyan-400" />
                </div>
                <div>
                  <h3 className="font-semibold text-white">{script.name}</h3>
                  <p className="text-xs text-slate-500">{script.osType}</p>
                </div>
              </div>
              <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${getCategoryColor(script.category)}`}>
                {getCategoryLabel(script.category)}
              </span>
            </div>
            <p className="text-sm text-slate-400 mb-4 line-clamp-2">{script.description}</p>
            <div className="flex items-center justify-between text-xs text-slate-500 mb-4">
              <span className="flex items-center gap-1"><Terminal className="h-3 w-3" /> {script.osType}</span>
              <span className="flex items-center gap-1"><History className="h-3 w-3" /> v{script.versionCount || 1}</span>
              <span className="flex items-center gap-1"><AlertTriangle className="h-3 w-3" /> {script.vulnerabilityCount || 0}개 취약점</span>
            </div>
            <div className="flex items-center gap-2 pt-3 border-t border-slate-800">
              <button onClick={() => {
                setViewingScript(script);
                setShowViewModal(true);
              }}
                className="flex-1 flex items-center justify-center gap-2 rounded-lg py-2 text-sm font-medium bg-cyan-900/30 text-cyan-400 hover:bg-cyan-900/50 transition-colors">
                <Eye className="h-4 w-4" /> 보기
              </button>
              <button onClick={() => handleToggleActive(script.id, script.isActive)}
                className={`rounded-lg p-2 transition-colors ${
                  script.isActive ? 'bg-yellow-900/30 text-yellow-400 hover:bg-yellow-900/50' : 'bg-green-900/30 text-green-400 hover:bg-green-900/50'
                }`} title={script.isActive ? '비활성화' : '활성화'}>
                {script.isActive ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              </button>
              <button onClick={() => openEdit(script)}
                className="rounded-lg bg-slate-800 p-2 text-slate-400 hover:text-white hover:bg-slate-700">
                <Edit className="h-4 w-4" />
              </button>
               <button onClick={() => handleDelete(script.id)}
                className="rounded-lg bg-slate-800 p-2 text-slate-400 hover:text-red-400 hover:bg-red-900/20">
                <Trash2 className="h-4 w-4" />
              </button>
              <button onClick={() => openVersionHistory(script)}
                className="rounded-lg bg-slate-800 p-2 text-slate-400 hover:text-cyan-400 hover:bg-cyan-900/20" title="버전 기록">
                <History className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {filteredScripts.length === 0 && (
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-12 text-center text-slate-500">검색 결과가 없습니다</div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="w-full max-w-2xl rounded-xl border border-slate-700 bg-slate-900 p-6 max-h-[90vh] overflow-y-auto">
            <h2 className="mb-4 text-xl font-bold text-white">{editingScript ? '스크립트 편집' : '새 스크립트 추가'}</h2>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-slate-400 mb-1">스크립트 이름</label>
                  <input type="text" value={form.name}
                    onChange={(e) => setForm(p => ({ ...p, name: e.target.value }))}
                    className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none" placeholder="스크립트 이름" />
                </div>
                <div>
                  <label className="block text-sm text-slate-400 mb-1">카테고리</label>
                  <select value={form.category}
                    onChange={(e) => setForm(p => ({ ...p, category: e.target.value }))}
                    className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none">
                    {CATEGORY_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm text-slate-400 mb-1">설명</label>
                <input type="text" value={form.description}
                  onChange={(e) => setForm(p => ({ ...p, description: e.target.value }))}
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none" placeholder="스크립트 설명" />
              </div>
              <div>
                <label className="block text-sm text-slate-400 mb-1">대상 OS</label>
                <select value={form.osType}
                  onChange={(e) => setForm(p => ({ ...p, osType: e.target.value }))}
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none">
                  {OS_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm text-slate-400 mb-1">스크립트 내용</label>
                <textarea value={form.content}
                  onChange={(e) => setForm(p => ({ ...p, content: e.target.value }))} rows={10}
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white font-mono focus:border-cyan-500 focus:outline-none"
                  placeholder="#!/bin/bash&#10;# 보안 진단 스크립트..." />
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button onClick={() => setShowModal(false)}
                className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-400 hover:text-white">취소</button>
              <button onClick={handleSave} disabled={saving || !form.name || !form.content}
                className="flex items-center gap-2 rounded-lg bg-cyan-600 px-4 py-2 text-sm font-medium text-white hover:bg-cyan-500 disabled:opacity-50">
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                저장
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 버전 히스토리 모달 */}
      {showVersionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="w-full max-w-2xl rounded-xl border border-slate-700 bg-slate-900 p-6 max-h-[80vh] flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-white">버전 히스토리: {selectedScriptForVersion?.name}</h2>
              <button onClick={() => setShowVersionModal(false)} className="text-slate-400 hover:text-white">닫기</button>
            </div>
            <div className="flex-1 overflow-y-auto space-y-3 pr-2">
              {fetchingVersions ? (
                <div className="flex items-center justify-center py-12"><Loader2 className="animate-spin h-8 w-8 text-cyan-500" /></div>
              ) : versions.map((v) => (
                <div key={v.id} className="rounded-lg border border-slate-800 bg-slate-900 p-4 flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-sm font-bold text-cyan-400">Version {v.version}</span>
                      <span className="text-xs text-slate-500">{new Date(v.createdAt).toLocaleString()}</span>
                    </div>
                    <p className="text-sm text-slate-300">{v.changeNote || '변경사항 없음'}</p>
                    <p className="text-xs text-slate-500 mt-1">작성자: {v.createdBy}</p>
                  </div>
                  <button onClick={() => handleRollback(v)} className="flex items-center gap-1 rounded-lg border border-slate-700 px-3 py-1 text-xs text-slate-400 hover:text-white hover:border-cyan-500 transition-colors">
                    <RefreshCw className="h-3 w-3" /> 이 버전으로 복구
                  </button>
                </div>
              ))}
              {versions.length === 0 && !fetchingVersions && <p className="text-center text-slate-500 py-12">버전 기록이 없습니다.</p>}
            </div>
          </div>
        </div>
      )}

      {showViewModal && viewingScript && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="w-full max-w-4xl rounded-xl border border-slate-700 bg-slate-900 max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between p-4 border-b border-slate-700">
              <div>
                <h2 className="text-xl font-bold text-white">{viewingScript.name}</h2>
                <p className="text-sm text-slate-400">{getCategoryLabel(viewingScript.category)} | {viewingScript.osType}</p>
              </div>
              <button onClick={() => setShowViewModal(false)} className="text-slate-400 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-hidden p-4">
              <pre className="h-[500px] overflow-auto rounded-lg bg-slate-950 p-4 text-sm font-mono text-slate-300 whitespace-pre-wrap">
                {viewingScript.content}
              </pre>
            </div>
            <div className="flex justify-end gap-3 p-4 border-t border-slate-700">
              <button onClick={() => setShowViewModal(false)} className="px-4 py-2 rounded-lg border border-slate-700 text-sm text-slate-400 hover:text-white">
                닫기
              </button>
              <button onClick={() => {
                setShowViewModal(false);
                openEdit(viewingScript);
              }} className="px-4 py-2 rounded-lg bg-cyan-600 text-sm text-white hover:bg-cyan-500">
                편집하기
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
