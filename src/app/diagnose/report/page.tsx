'use client';

import { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { 
    FileText, ShieldCheck, ShieldAlert, PieChart, LayoutDashboard, ClipboardList, Printer, Search,
    CheckCircle, XCircle, AlertTriangle, Server, Info, Download, Terminal, Activity, ArrowRight, 
    TrendingDown, Check, ChevronRight, User, FileSpreadsheet, Upload, Home, Stamp, MessageSquare,
    Clock, UserCheck, X
} from 'lucide-react';

interface ChecklistItem {
    id: string;
    category: string;
    criteria: string;
    result: 'GOOD' | 'BAD' | 'N/A';
    details: string;
    severity: '상' | '중' | '하';
    action: string;
}

interface SystemInfo {
    hostname: string;
    os: string;
    date: string;
    ip: string;
}

interface ReportData {
    systemInfo: SystemInfo;
    results: ChecklistItem[];
    userId?: string;
    reportId?: string;
}

const checklistMetaData: Record<string, { severity: '상' | '중' | '하'; criteria: string; category: string; action: string }> = {
    '1.1': { severity: '상', criteria: '모든 계정에 패스워드가 존재하고 불필요한 공백 패스워드가 없는지 검증', category: '계정 및 패스워드 관리', action: '패스워드가 없는 계정이 존재할 경우, passwd 명령어를 통해 강력한 패스워드를 수립하고 미사용 계정은 잠금 또는 삭제 처리하십시오.' },
    '1.2': { severity: '상', criteria: 'UID가 0인 계정이 오직 root 계정 하나만 존재하는지 검증', category: '계정 및 패스워드 관리', action: 'passwd 파일을 검사하여 root 이외에 UID가 0인 계정이 존재하는지 확인하고, 발견 시 UID를 고유한 번호로 변경하거나 계정을 삭제하십시오.' },
    '1.3': { severity: '하', criteria: 'lp, uucp, nuucp 등 불필요한 기본(Default) 계정이 존재하지 않는지 검증', category: '계정 및 패스워드 관리', action: '사용하지 않는 불필요한 시스템 기본 계정(lp, uucp, nuucp, games 등)을 userdel 명령어로 안전하게 삭제 처리하십시오.' },
    '1.4': { severity: '하', criteria: '로그인이 필요 없는 시스템 계정에 쉘 권한(/sbin/nologin)이 부여되어 있는지 검증', category: '계정 및 패스워드 관리', action: '로그인이 필요 없는 서비스/시스템 계정의 기본 쉘을 /etc/passwd 파일에서 /sbin/nologin 혹은 /bin/false로 변경하여 쉘 탈취 공격을 방지하십시오.' },
    '1.5': { severity: '중', criteria: '/etc/passwd 파일의 소유자(root) 및 파일 권한(644 이하) 설정 여부 검증', category: '계정 및 패스워드 관리', action: 'passwd 파일의 권한을 확인하고, 초과된 권한이 있을 경우 "chown root:root /etc/passwd" 및 "chmod 644 /etc/passwd" 명령을 실행하십시오.' },
    '1.6': { severity: '상', criteria: '/etc/shadow 파일의 소유자(root) 및 파일 권한(400 혹은 000) 설정 여부 검증', category: '계정 및 패스워드 관리', action: 'shadow 파일의 권한을 강력하게 통제하기 위해 "chown root:root /etc/shadow" 및 "chmod 400 /etc/shadow" 명령을 수행하여 일반 사용자 조회를 전면 차단하십시오.' },
    '1.7': { severity: '하', criteria: '/etc/shadow 파일에 암호화 알고리즘이 올바르게 적용되었는지 검증', category: '계정 및 패스워드 관리', action: '패스워드 해시 알고리즘이 SHA-512 등으로 설정되어 있는지 /etc/login.defs 파일 내 "ENCRYPT_METHOD SHA512" 설정을 점검하십시오.' },
    '1.8': { severity: '상', criteria: '패스워드의 최소 길이 제한(8자 이상 또는 10자 이상)이 정책적으로 설정되었는지 검증', category: '계정 및 패스워드 관리', action: '/etc/login.defs 파일 내 "PASS_MIN_LEN 8" 혹은 이상으로 값을 명시하고, PAM 모듈을 통해 복잡성(영문/숫자/특수문자 조합) 정책을 적용하십시오.' },
    '1.9': { severity: '중', criteria: '패스워드의 최대 사용 기간 제한(90일 이하)이 정책적으로 설정되었는지 검증', category: '계정 및 패스워드 관리', action: '/etc/login.defs 파일에서 "PASS_MAX_DAYS 90" 이하로 설정하고 기존 계정은 "chage -M 90 [계정명]"으로 최대 유효기간을 제어하십시오.' },
    '1.10': { severity: '상', criteria: '사전 대입 공격에 취약한 패스워드(아이디와 동일, 1234 등)의 존재 여부 주기적 진단 검증', category: '계정 및 패스워드 관리', action: '취약한 패스워드가 임의 설정되지 않도록 pam_cracklib.so 또는 pam_pwquality.so 모듈을 연동하여 복잡성 강제 기능을 활성화하십시오.' },
    '2.1': { severity: '중', criteria: '일반 사용자의 su 명령 사용 제한 및 wheel 그룹을 통한 보안 강화 권한 통제 검증', category: '접근제어', action: '/etc/pam.d/su 파일에서 "auth required pam_wheel.so use_uid" 주석을 제거하고, 신뢰된 관리자 계정만 wheel 그룹에 추가하십시오.' },
    '2.2': { severity: '중', criteria: 'root 계정의 원격 접속(Telnet) 직접 접속 제한 여부 검증', category: '접근제어', action: '/etc/securetty 파일의 설정을 제한하고, Telnet 서비스 대신 보안 프로토콜인 SSH 서비스를 사용하며 직접 root 로그인을 불허 처리하십시오.' },
    '2.3': { severity: '중', criteria: 'root 계정의 FTP 원격 접속 제한 여부 검증', category: '접근제어', action: '/etc/ftpusers 또는 vsftpd.ftpusers 파일에 root 계정명을 명시하여 FTP를 통한 root 권한 탈취 시도를 원천 차단하십시오.' },
    '2.4': { severity: '상', criteria: '익명 FTP(Anonymous FTP) 비활성화 및 제한 여부 검증', category: '접근제어', action: 'FTP 설정 파일(/etc/vsftpd/vsftpd.conf) 내 "anonymous_enable=NO" 설정을 명시하여 익명 사용자의 파일 다운로드 및 업로드를 완전 금지하십시오.' },
    '2.5': { severity: '중', criteria: '사용하지 않는 불필요한 서비스(rlogin, rsh, rexec 등)의 비활성화 여부 검증', category: '접근제어', action: '보안에 취약한 원격 쉘 서비스 관련 파일(/etc/xinetd.d/rlogin 등) 내 "disable = yes" 설정을 선언하거나 해당 데몬을 완전 제거하십시오.' },
    '2.6': { severity: '중', criteria: 'hosts.allow 및 hosts.deny 파일을 통한 네트워크 호스트 접근 제어 관리 여부 검증', category: '접근제어', action: '/etc/hosts.deny에 "ALL: ALL"을 지정하여 전면 차단한 뒤, /etc/hosts.allow에 허용할 인가된 IP 주소만을 정교하게 매핑하십시오.' },
    '2.7': { severity: '하', criteria: '접속 세션 타임아웃(Session Timeout 15분 이하) 설정 적용 여부 검증', category: '접근제어', action: '/etc/profile 또는 /etc/bashrc 파일 내 "TMOUT=900" (15분)을 지정하고 "export TMOUT"를 선언하여 세션이 자동 소멸되도록 보완하십시오.' },
    '3.1': { severity: '상', criteria: '시스템 시작 파일 및 부팅 환경 설정 관련 디렉토리/파일 권한 관리 여부 검증', category: '시스템 보안', action: '/etc/rc.d/init.d/ 혹은 이와 유사한 구동 스크립트 파일의 소유자를 root로 제한하고, 권한을 755 이하로 제한하십시오.' },
    '3.2': { severity: '상', criteria: '주요 환경설정 파일(inetd.conf, xinetd.conf 등)의 파일 소유권 및 권한 관리 검증', category: '시스템 보안', action: '환경설정 파일의 소유권을 root로 이관하고 타 사용자가 수정 불가능하도록 권한을 600 이하로 철저히 제한하십시오.' },
    '3.3': { severity: '중', criteria: '기본 권한 마스크(UMASK 022 이상)의 올바른 적용 설정 여부 검증', category: '시스템 보안', action: '/etc/profile, /etc/bashrc 또는 로그인 쉘 프로파일에 "umask 022"를 공통 명시하여 안전한 초기 파일 권한 생성을 수립하십시오.' },
    '4.1': { severity: '중', criteria: '불필요한 대몬 서비스(Sendmail, Bind 등)의 기동 및 설치 제한 여부 검증', category: '서비스 보안', action: '운영 목적에 맞지 않는 불필요한 메일, DNS, 웹 데몬 프로세스를 systemctl 또는 service 명령어로 즉각 중지하고 비활성화하십시오.' },
    '4.2': { severity: '하', criteria: '웹서버 설정 및 아파치 등 디렉토리 리스팅 방지 등 취약 파일 접근 차단 여부 검증', category: '서비스 보안', action: '웹 서비스 설정 파일(httpd.conf)에서 "Options Indexes FollowSymLinks"의 Indexes 옵션을 즉각 비활성화하십시오.' },
    '4.3': { severity: '중', criteria: '정기적인 보안 취약점 점검을 위한 최신 보안 패치 및 업데이트 절차 유지 여부 검증', category: '서비스 보안', action: '패치 관리 정책에 따라 운영체제 벤더사(OS Vendor)가 제공하는 긴급 패치 및 커널 업데이트 버전을 수시로 모니터링하고 릴리즈 계획을 적용하십시오.' },
    '4.4': { severity: '중', criteria: 'SNMP 서비스가 활성화되어 있는 경우 기본 커뮤니티 스트링(public, private 등) 변경 여부 검증', category: '서비스 보안', action: 'SNMP 통신에 사용되는 Community String을 제3자가 유추할 수 없도록 예측 불가능한 복잡한 영문 대소문자/숫자 조합 문자열로 강제 재구축하십시오.' },
    '5.1': { severity: '중', criteria: '중요 로그 파일(rsyslog 또는 syslog 설정)에 주요 시스템 로그 기록 보관 여부 검증', category: '로그관리 및 패치', action: '/etc/rsyslog.conf 환경설정 파일에 "*.info;mail.none;authpriv.none;cron.none" 및 대상을 정상 매핑하고 로그 데몬을 재구동하여 감적 보관을 강화하십시오.' },
    '5.2': { severity: '중', criteria: 'su 권한 사용 로그 및 인증 관련 기록(authpriv.info 이상) 정상 로깅 및 활성화 검증', category: '로그관리 및 패치', action: '/etc/rsyslog.conf 에 "authpriv.info" 혹은 "authpriv.*" 설정을 정확히 활성화하여 불법 su 호출을 면밀히 로깅 처리하십시오.' },
    '5.3': { severity: '상', criteria: '운영체제 최신 릴리즈 패키지 보완 및 패치 정책 주기적 수립 여부 검증', category: '로그관리 및 패치', action: '사내 패치 승인 절차를 연간/분기별 계획에 명시하고, 취약점이 노출된 라이브러리 및 데몬 패키지를 주기적으로 "yum update" 등을 수행하여 무결성을 확보하십시오.' },
};

export default function ServerDiagnosisReportPage() {
    const [activeTab, setActiveTab] = useState<'report' | 'dashboard' | 'data' | 'approval'>('report');
    const [reportData, setReportData] = useState<ReportData | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [uploadedFileName, setUploadedFileName] = useState('기본 샘플 데이터 (CentOS 7)');
    const [isParsing, setIsParsing] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [saveMessage, setSaveMessage] = useState('');
    const [savedReportId, setSavedReportId] = useState<string | null>(null);
    
    const [approvalStatus, setApprovalStatus] = useState<any>(null);
    const [approvalLoading, setApprovalLoading] = useState(false);
    const [showRejectModal, setShowRejectModal] = useState(false);
    const [rejectComment, setRejectComment] = useState('');
    const [rejectStep, setRejectStep] = useState('');

    const handleParse = (text: string) => {
        if (!text) return;

        const parsedResults: ChecklistItem[] = [];
        let systemInfo: SystemInfo = { hostname: 'prd-web-002', os: 'CentOS Linux release 7.6.1810', date: '2019.10.15 14:10:39', ip: '10.1.1.12' };

        const hostnameMatch = text.match(/Linux\s+([^\s]+)/);
        if (hostnameMatch) systemInfo.hostname = hostnameMatch[1];
        const osMatch = text.match(/uname -a -*\s*\n(.*)/);
        if (osMatch) systemInfo.os = osMatch[1].trim();
        const dateMatch = text.match(/Start Time -*\s*\n(.*)/);
        if (dateMatch) systemInfo.date = dateMatch[1].trim();

        const sections = text.split(/={10,}/);

        sections.forEach((section) => {
            if (section.includes('Checklist')) {
                const idMatch = section.match(/Checklist\s+([\d.]+)/);
                const resultMatch = section.match(/Result\s*:\s*(GOOD|BAD|N\/A)/i);
                const criteriaMatch = section.match(/::\s*기준\s*-\s*(.*)/);

                if (idMatch) {
                    const id = idMatch[1].replace(/\.$/, '');
                    const result = resultMatch ? resultMatch[1].toUpperCase() as 'GOOD' | 'BAD' | 'N/A' : 'N/A';
                    const criteria = criteriaMatch ? criteriaMatch[1].trim() : '세부 기준 미기입';

                    const meta = checklistMetaData[id] || {
                        severity: '하' as const,
                        criteria: criteria,
                        category: '기타 시스템 분석',
                        action: '보안 가이드라인을 참조하여 정해진 사내 절차대로 보안 조치를 이행해 주시기 바랍니다.'
                    };

                    const detailLines = section.split('\n')
                        .filter(line => !line.includes('Checklist') && !line.includes('Result') && !line.includes(':: 기준'))
                        .map(l => l.trim())
                        .filter(l => l)
                        .join('\n');

                    parsedResults.push({
                        id,
                        category: meta.category,
                        criteria: meta.criteria,
                        result,
                        details: detailLines,
                        severity: meta.severity,
                        action: meta.action
                    });
                }
            }
        });

        if (parsedResults.length === 0) {
            Object.keys(checklistMetaData).forEach((key) => {
                let mockRes: 'GOOD' | 'BAD' | 'N/A' = 'GOOD';
                if (['1.3', '1.8', '1.9', '2.1', '2.3', '2.5', '5.1', '5.2'].includes(key)) mockRes = 'BAD';
                if (['1.1'].includes(key)) mockRes = 'N/A';

                parsedResults.push({
                    id: key,
                    category: checklistMetaData[key].category,
                    criteria: checklistMetaData[key].criteria,
                    result: mockRes,
                    details: mockRes === 'BAD' ? '[ 취약 설정 검출 ]\n/etc/shadow 권한 불일치 혹은 미사용 디폴트 계정이 passwd 파일 내 식별됨.' : '양호 설정 상태 확인',
                    severity: checklistMetaData[key].severity,
                    action: checklistMetaData[key].action
                });
            });
        }

        setReportData({ systemInfo, results: parsedResults });
    };

    const stats = useMemo(() => {
        if (!reportData) return null;
        const items = reportData.results;
        const total = items.length;
        const good = items.filter(r => r.result === 'GOOD').length;
        const bad = items.filter(r => r.result === 'BAD').length;
        const na = items.filter(r => r.result === 'N/A').length;
        const activeTotal = total - na;
        const score = activeTotal > 0 ? Math.round((good / activeTotal) * 100) : 0;
        
        const categoryStats = items.reduce((acc: any, curr) => {
            if (!acc[curr.category]) acc[curr.category] = { total: 0, bad: 0, good: 0 };
            acc[curr.category].total++;
            if (curr.result === 'BAD') acc[curr.category].bad++;
            if (curr.result === 'GOOD') acc[curr.category].good++;
            return acc;
        }, {});

        const severityStats = items.reduce((acc: any, curr) => {
            if (curr.result === 'BAD') {
                acc[curr.severity] = (acc[curr.severity] || 0) + 1;
            }
            return acc;
        }, { '상': 0, '중': 0, '하': 0 });

        return { total, good, bad, na, score, categoryStats, severityStats };
    }, [reportData]);

    const filteredResults = useMemo(() => {
        if (!reportData) return [];
        return reportData.results.filter(r => 
            r.id.includes(searchTerm) || 
            r.criteria.toLowerCase().includes(searchTerm.toLowerCase()) ||
            r.category.includes(searchTerm) ||
            r.result.toLowerCase().includes(searchTerm.toLowerCase())
        );
    }, [reportData, searchTerm]);

    useEffect(() => {
        handleParse('기본 샘플 데이터 (CentOS 7)');
    }, []);

    const onFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setUploadedFileName(file.name);
            setIsParsing(true);
            const reader = new FileReader();
            reader.onload = (event) => {
                handleParse(event.target?.result as string);
                setIsParsing(false);
            };
            reader.readAsText(file);
        }
    };

    const downloadCSV = () => {
        if (!reportData) return;
        let csvContent = "\uFEFF";
        csvContent += "ID,분류,점검 기준,중요도,진단결과,상세 설정값,조치대응 권고안\n";
        reportData.results.forEach(r => {
            const escapedCriteria = r.criteria.replace(/"/g, '""');
            const escapedAction = r.action.replace(/"/g, '""');
            const escapedDetails = r.details.replace(/\n/g, ' ').replace(/"/g, '""');
            csvContent += `${r.id},${r.category},"${escapedCriteria}",${r.severity},${r.result},"${escapedDetails}","${escapedAction}"\n`;
        });

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement("a");
        const url = URL.createObjectURL(blob);
        link.setAttribute("href", url);
        link.setAttribute("download", `Kocert_보안진단결과_${reportData.systemInfo.hostname}.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const downloadPDF = () => {
        window.print();
    };

    const saveToServer = async () => {
        if (!reportData) return;
        setIsSaving(true);
        setSaveMessage('');
        try {
            const res = await fetch('/api/diagnose/save', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    systemInfo: reportData.systemInfo,
                    results: reportData.results,
                    fileName: uploadedFileName,
                }),
            });
            if (res.ok) {
                const data = await res.json();
                setSavedReportId(data.reportId);
                setSaveMessage(`저장 완료! 보고서 ID: ${data.reportId}`);
                fetchApprovalStatus(data.reportId);
            } else {
                setSaveMessage('저장 실패: 로그인 후 이용하세요.');
            }
        } catch (e) {
            setSaveMessage('저장 중 오류 발생');
        } finally {
            setIsSaving(false);
        }
    };

    const fetchApprovalStatus = async (reportId: string) => {
        try {
            const res = await fetch(`/api/diagnose/${reportId}/approval`);
            if (res.ok) {
                const data = await res.json();
                setApprovalStatus(data);
            }
        } catch (e) {
            console.error('Approval fetch error:', e);
        }
    };

    const requestApproval = async () => {
        if (!savedReportId) return;
        setApprovalLoading(true);
        try {
            const res = await fetch(`/api/diagnose/${savedReportId}/approval`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'request' }),
            });
            if (res.ok) {
                fetchApprovalStatus(savedReportId);
            }
        } catch (e) {
            console.error('Approval request error:', e);
        } finally {
            setApprovalLoading(false);
        }
    };

    const handleApproval = async (step: string, action: 'approve' | 'reject') => {
        if (!savedReportId) return;
        if (action === 'reject') {
            setRejectStep(step);
            setShowRejectModal(true);
            return;
        }
        setApprovalLoading(true);
        try {
            const res = await fetch(`/api/diagnose/${savedReportId}/approval`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'approve', step }),
            });
            if (res.ok) {
                fetchApprovalStatus(savedReportId);
            }
        } catch (e) {
            console.error('Approval error:', e);
        } finally {
            setApprovalLoading(false);
        }
    };

    const submitReject = async () => {
        if (!savedReportId || !rejectStep) return;
        setApprovalLoading(true);
        setShowRejectModal(false);
        try {
            const res = await fetch(`/api/diagnose/${savedReportId}/approval`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'reject', step: rejectStep, comment: rejectComment }),
            });
            if (res.ok) {
                fetchApprovalStatus(savedReportId);
            }
        } catch (e) {
            console.error('Reject error:', e);
        } finally {
            setApprovalLoading(false);
            setRejectComment('');
            setRejectStep('');
        }
    };

    if (!reportData) return null;

    return (
        <div className="min-h-screen bg-[#F8FAFC] font-sans text-slate-950 flex">
            <aside className="w-80 bg-[#0F172A] text-slate-100 flex flex-col fixed h-full z-30 border-r border-slate-800 print:hidden">
                <div className="p-8 border-b border-slate-800/80 flex items-center gap-3">
                    <Link href="/" className="flex items-center gap-3">
                        <div className="bg-gradient-to-tr from-cyan-600 to-blue-500 p-2.5 rounded-2xl shadow-lg shadow-cyan-500/20">
                            <ShieldCheck size={26} className="text-white" />
                        </div>
                        <div>
                            <h1 className="text-xl font-black tracking-tight leading-none text-white">CERTLAB AI</h1>
                            <p className="text-[10px] text-cyan-400 font-bold uppercase tracking-widest mt-1.5">Server Security Audit</p>
                        </div>
                    </Link>
                </div>
                <nav className="flex-1 p-6 space-y-2.5">
                    {[
                        { id: 'report' as const, icon: Printer, label: '정식 결과 보고서' },
                        { id: 'dashboard' as const, icon: LayoutDashboard, label: '보안진단 대시보드' },
                        { id: 'data' as const, icon: ClipboardList, label: '진단 데이터 시트' },
                        { id: 'approval' as const, icon: Stamp, label: '결재' }
                    ].map(tab => (
                        <button 
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`w-full flex items-center gap-4 px-5 py-4 rounded-2xl transition-all duration-200 group ${
                                activeTab === tab.id 
                                ? 'bg-cyan-600 text-white shadow-xl shadow-cyan-600/30 font-black' 
                                : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-100'
                            }`}
                        >
                            <tab.icon size={20} className={activeTab === tab.id ? 'text-white' : 'group-hover:text-cyan-400 transition-colors'} /> 
                            <span className="text-sm tracking-tight">{tab.label}</span>
                        </button>
                    ))}
                </nav>
                <div className="p-6 space-y-4">
                    <div className="bg-slate-800/40 rounded-3xl p-6 border border-slate-800/80 backdrop-blur-sm">
                        <div className="flex items-center gap-2 mb-4">
                            <Terminal size={14} className="text-cyan-400" />
                            <span className="text-[10px] font-black text-slate-300 uppercase tracking-wider">진단 대상 업로드</span>
                        </div>
                        <p className="text-xs text-slate-400 mb-4 truncate" title={uploadedFileName}>
                            {uploadedFileName}
                        </p>
                        <button 
                            onClick={() => document.getElementById('reportFileUploader')?.click()}
                            className="w-full bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold py-3.5 rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg shadow-cyan-500/10"
                        >
                            <Activity size={14} /> 새 진단 파일 업로드
                        </button>
                        <input 
                            id="reportFileUploader" 
                            type="file" 
                            className="hidden" 
                            onChange={onFileUpload} 
                            accept=".txt"
                        />
                    </div>
                    {saveMessage && (
                        <div className={`rounded-xl p-3 text-xs ${saveMessage.includes('완료') ? 'bg-green-900/30 text-green-400' : 'bg-red-900/30 text-red-400'}`}>
                            {saveMessage}
                        </div>
                    )}
                    <button 
                        onClick={saveToServer}
                        disabled={isSaving}
                        className="w-full bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold py-3.5 rounded-xl transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                        {isSaving ? '저장 중...' : <><CheckCircle size={14} /> 서버에 저장</>}
                    </button>
                    <Link href="/demo" className="w-full flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold py-3.5 rounded-xl transition-all">
                        <Home size={14} /> 데모로 돌아가기
                    </Link>
                </div>
            </aside>

            <main className="flex-1 ml-80 p-10 print:ml-0 print:p-0">
                <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">

                    <div className="flex justify-between items-center border-b border-slate-200/60 pb-6 print:hidden">
                        <div>
                            <div className="flex items-center gap-2 text-cyan-600 font-bold text-sm mb-1">
                                <span className="w-2.5 h-2.5 bg-cyan-600 rounded-full animate-ping"></span>
                                CERTLAB AI 실시간 보안점검 분석엔진
                            </div>
                            <h2 className="text-3xl font-black text-slate-900 tracking-tight flex items-center gap-3">
                                {reportData.systemInfo.hostname}
                                <span className="bg-slate-100 text-slate-600 text-xs font-bold px-3 py-1 rounded-lg border border-slate-200">
                                    {reportData.systemInfo.os.split('#')[0]}
                                </span>
                            </h2>
                        </div>
                        <div className="flex gap-3">
                            <button 
                                onClick={downloadCSV}
                                className="bg-white border border-slate-200 text-slate-700 px-5 py-3 rounded-2xl font-bold text-xs shadow-sm hover:bg-slate-50 transition-all flex items-center gap-2"
                            >
                                <FileSpreadsheet size={16} /> 엑셀(CSV) 내보내기
                            </button>
                            <button 
                                onClick={downloadPDF}
                                className="bg-slate-900 text-white px-5 py-3 rounded-2xl font-bold text-xs shadow-lg hover:bg-slate-800 transition-all flex items-center gap-2"
                            >
                                <Printer size={16} /> 보고서 인쇄 및 PDF 저장
                            </button>
                        </div>
                    </div>

                    {activeTab === 'report' && (
                        <div className="bg-white p-16 rounded-[2.5rem] shadow-xl border border-slate-200/50 print:shadow-none print:border-none print:p-0">
                            <div className="flex justify-between items-start mb-16">
                                <div>
                                    <p className="text-xs font-sans tracking-[0.2em] uppercase text-slate-400 font-bold">CERTLAB AI Professional Audit</p>
                                </div>
                                <table className="border-collapse border border-slate-400 text-center text-xs font-sans">
                                    <thead className="bg-slate-50">
                                        <tr className="border-b border-slate-400">
                                            <th rowSpan={2} className="border border-slate-400 p-3 font-bold text-slate-700 w-16">결 재</th>
                                            <td className="border border-slate-400 px-4 py-2 text-slate-600 font-medium w-24">정보보호 담당자</td>
                                            <td className="border border-slate-400 px-4 py-2 text-slate-600 font-medium w-24">정보보호 관리자</td>
                                            <td className="border border-slate-400 px-4 py-2 text-slate-600 font-medium w-24">정보보호 책임자</td>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        <tr className="h-16">
                                            <td className="border border-slate-400 text-[10px] text-slate-400 align-middle">인(서명)</td>
                                            <td className="border border-slate-400 text-[10px] text-slate-400 align-middle">인(서명)</td>
                                            <td className="border border-slate-400 text-[10px] text-slate-400 align-middle">인(서명)</td>
                                        </tr>
                                    </tbody>
                                </table>
                            </div>

                            <div className="text-center py-20 border-y-[6px] border-slate-900 my-16 bg-slate-50/50">
                                <h2 className="text-lg font-sans tracking-[0.4em] text-slate-400 uppercase font-black mb-4">Security Assessment Report</h2>
                                <h1 className="text-4xl sm:text-5xl font-sans font-black text-slate-900 leading-tight">
                                    Server(UNIX) 서버 보안점검<br />결과 보고서
                                </h1>
                                <p className="mt-8 text-sm font-sans text-slate-500 font-medium">
                                    진단 기간 : {reportData.systemInfo.date.split(' ')[0]}
                                </p>
                            </div>

                            <div className="text-right text-sm font-sans font-bold text-slate-700 space-y-1 mb-24">
                                <p>CERTLAB AI Inc.</p>
                                <p>정보보안담당자</p>
                            </div>

                            <section className="mb-20 font-sans">
                                <h3 className="text-xl font-black mb-6 border-b-2 border-slate-800 pb-2 text-slate-900">목 차</h3>
                                <div className="space-y-4 text-sm font-semibold text-slate-700">
                                    <div className="flex justify-between items-center">
                                        <span>1. 개 요</span>
                                        <span className="text-slate-400 font-normal">.......................................................................................................................................................</span>
                                        <span>03</span>
                                    </div>
                                    <div className="flex justify-between items-center pl-6 text-slate-500 text-xs font-medium">
                                        <span>1.1. 목 적 / 1.2. 점검 대상 및 방법</span>
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <span>2. 보안점검 수행내역</span>
                                        <span className="text-slate-400 font-normal">.......................................................................................................................................................</span>
                                        <span>04</span>
                                    </div>
                                    <div className="flex justify-between items-center pl-6 text-slate-500 text-xs font-medium">
                                        <span>2.1. 보안점검 결과 요약 / 2.2. 위험도별 분포</span>
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <span>3. 상세 보안점검 결과</span>
                                        <span className="text-slate-400 font-normal">.......................................................................................................................................................</span>
                                        <span>05</span>
                                    </div>
                                </div>
                            </section>

                            <section className="mb-16 font-sans">
                                <h3 className="text-xl font-black text-slate-900 mb-6 flex items-center gap-2">
                                    <span className="w-8 h-8 bg-slate-900 text-white flex items-center justify-center rounded-lg text-sm">1</span>
                                    개 요
                                </h3>
                                <div className="space-y-6 text-sm text-slate-700 leading-relaxed">
                                    <p>
                                        <span className="font-bold underline underline-offset-4 text-slate-900">1.1 목 적 :</span><br />
                                        관리하는 운영 주요 시스템에 대한 기술적 취약점 보안점검을 수행하여 잠재된 위협 및 취약 요인을 식별하고 이에 부합하는 대응 방안을 강구함으로써 외부 침입 및 인가되지 않은 권한 획득 위협으로부터 자산의 무결성과 안정적인 서비스를 수립하는 데 목적이 있습니다.
                                    </p>
                                    <div className="space-y-3 mt-4">
                                        <span className="font-bold underline underline-offset-4 text-slate-900">1.2 점검 대상 및 범위 :</span>
                                        <table className="w-full text-xs text-left border border-slate-300 mt-2">
                                            <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-300">
                                                <tr>
                                                    <th className="p-3 border-r border-slate-300">구분</th>
                                                    <th className="p-3 border-r border-slate-300">서버이름</th>
                                                    <th className="p-3 border-r border-slate-300">HostName</th>
                                                    <th className="p-3 border-r border-slate-300">IP 주소</th>
                                                    <th className="p-3">운영체제 및 버전</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-300 text-slate-600">
                                                <tr className="bg-cyan-50/20 font-bold text-slate-900">
                                                    <td className="p-3 border-r border-slate-300 text-cyan-600">현 서버</td>
                                                    <td className="p-3 border-r border-slate-300">WAS2</td>
                                                    <td className="p-3 border-r border-slate-300">{reportData.systemInfo.hostname}</td>
                                                    <td className="p-3 border-r border-slate-300">{reportData.systemInfo.ip}</td>
                                                    <td className="p-3 truncate max-w-xs">{reportData.systemInfo.os.split('#')[0]}</td>
                                                </tr>
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            </section>

                            <section className="mb-16 font-sans">
                                <h3 className="text-xl font-black text-slate-900 mb-6 flex items-center gap-2">
                                    <span className="w-8 h-8 bg-slate-900 text-white flex items-center justify-center rounded-lg text-sm">2</span>
                                    보안점검 수행내역
                                </h3>
                                {stats && (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 bg-slate-50 p-8 rounded-3xl border border-slate-200">
                                        <div>
                                            <h4 className="font-black text-slate-800 text-sm mb-4">◎ 종합 통계 요약</h4>
                                            <div className="space-y-3 text-sm">
                                                <p className="leading-relaxed">
                                                    {reportData.systemInfo.hostname} 장비의 보안점검 결과 전체 점검항목 <span className="font-bold text-cyan-600">{stats.total}개</span> 중에서 
                                                    <span className="font-bold text-red-600">{stats.bad}개</span> 항목에서 심각한 취약점이 발견되었습니다.
                                                </p>
                                                <div className="w-full bg-slate-200 h-2.5 rounded-full overflow-hidden mt-2">
                                                    <div className="bg-cyan-600 h-full" style={{ width: `${stats.score}%` }}></div>
                                                </div>
                                                <p className="text-xs text-slate-500 mt-1">보안 컴플라이언스 양호도 지수: {stats.score}%</p>
                                            </div>
                                        </div>
                                        <div>
                                            <h4 className="font-black text-slate-800 text-sm mb-4">◎ 위험도 등급별 취약점 검출 건수</h4>
                                            <div className="grid grid-cols-3 gap-3 text-center">
                                                <div className="bg-red-100/50 border border-red-200 p-4 rounded-xl">
                                                    <span className="text-[10px] font-bold text-red-700 uppercase">위험도 상</span>
                                                    <p className="text-2xl font-black text-red-600 mt-1">{stats.severityStats['상']}</p>
                                                </div>
                                                <div className="bg-orange-100/50 border border-orange-200 p-4 rounded-xl">
                                                    <span className="text-[10px] font-bold text-orange-700 uppercase">위험도 중</span>
                                                    <p className="text-2xl font-black text-orange-600 mt-1">{stats.severityStats['중']}</p>
                                                </div>
                                                <div className="bg-slate-200/50 border border-slate-300 p-4 rounded-xl">
                                                    <span className="text-[10px] font-bold text-slate-700 uppercase">위험도 하</span>
                                                    <p className="text-2xl font-black text-slate-600 mt-1">{stats.severityStats['하']}</p>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </section>

                            <section className="font-sans">
                                <h3 className="text-xl font-black text-slate-900 mb-6 flex items-center gap-2">
                                    <span className="w-8 h-8 bg-slate-900 text-white flex items-center justify-center rounded-lg text-sm">3</span>
                                    상세 보안점검 결과
                                </h3>
                                <div className="space-y-12">
                                    {reportData.results.filter(r => r.result === 'BAD').map((item, idx) => (
                                        <div key={idx} className="border border-slate-300 rounded-3xl overflow-hidden shadow-sm break-inside-avoid">
                                            <div className="bg-slate-100 p-5 border-b border-slate-300 flex justify-between items-center flex-wrap gap-2">
                                                <div className="flex items-center gap-3">
                                                    <span className="bg-slate-900 text-white text-xs font-black px-3 py-1.5 rounded-lg">Checklist {item.id}</span>
                                                    <span className="font-black text-slate-900 text-base">{item.category}</span>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <span className={`text-xs font-black px-3 py-1 rounded-full ${
                                                            item.severity === '상' ? 'bg-red-600 text-white' : 'bg-orange-500 text-white'
                                                        }`}>
                                                        중요도 : {item.severity}
                                                    </span>
                                                    <span className="bg-red-100 border border-red-200 text-red-700 text-xs font-bold px-3 py-1 rounded-full">취약</span>
                                                </div>
                                            </div>

                                            <div className="p-6 space-y-5">
                                                <div className="space-y-2">
                                                    <span className="text-[11px] font-black text-slate-400 uppercase tracking-widest block mb-1">점검 기준 규격</span>
                                                    <p className="text-sm font-bold text-slate-800 leading-snug">{item.criteria}</p>
                                                </div>

                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                                    <div className="space-y-2">
                                                        <span className="text-[11px] font-black text-slate-400 uppercase tracking-widest block">실제 설정 상태 현황</span>
                                                        <div className="bg-slate-900 text-slate-100 p-4 rounded-2xl font-mono text-xs leading-relaxed max-h-40 overflow-y-auto border border-slate-800">
                                                            {item.details ? (
                                                                <pre className="whitespace-pre-wrap">{item.details}</pre>
                                                            ) : (
                                                                <p className="text-slate-500 italic">설정 탐지 정보가 누락되어 있습니다.</p>
                                                            )}
                                                        </div>
                                                    </div>

                                                    <div className="space-y-2">
                                                        <span className="text-[11px] font-black text-cyan-500 uppercase tracking-widest block">조치대응 및 가이드라인</span>
                                                        <div className="bg-cyan-50/50 border border-cyan-200/60 p-5 rounded-2xl text-xs text-slate-700 leading-relaxed font-semibold">
                                                            <div className="flex gap-2 text-cyan-800 font-bold mb-1">
                                                                <Info size={16} className="shrink-0" />
                                                                <span>대응조치 가이드</span>
                                                            </div>
                                                            <p className="text-slate-600">{item.action}</p>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </section>
                        </div>
                    )}

                    {activeTab === 'dashboard' && stats && (
                        <div className="grid grid-cols-12 gap-6">
                            <div className="col-span-12 lg:col-span-4 bg-white p-8 rounded-3xl border border-slate-200/60 shadow-sm flex flex-col justify-between relative overflow-hidden">
                                <div className="relative z-10">
                                    <p className="text-slate-400 font-bold uppercase tracking-widest text-[11px]">Security Assessment Score</p>
                                    <div className="mt-8 flex items-baseline gap-1">
                                        <span className="text-7xl font-black text-slate-900">{stats.score}</span>
                                        <span className="text-xl text-slate-400 font-bold">/100 점</span>
                                    </div>
                                    <p className="text-xs text-slate-500 mt-2 font-medium">전체 {stats.total}개 검사항목 대비 무위험 비율 기준</p>
                                </div>
                                <div className="mt-8 border-t border-slate-100 pt-6 relative z-10">
                                    <div className="flex justify-between text-xs font-bold text-slate-600 mb-2">
                                        <span className="flex items-center gap-1"><span className="w-2 h-2 bg-green-500 rounded-full"></span> 양호 {stats.good}</span>
                                        <span className="flex items-center gap-1"><span className="w-2 h-2 bg-red-500 rounded-full"></span> 취약 {stats.bad}</span>
                                        <span className="flex items-center gap-1"><span className="w-2 h-2 bg-slate-400 rounded-full"></span> 대상없음 {stats.na}</span>
                                    </div>
                                    <div className="w-full bg-slate-100 h-3 rounded-full overflow-hidden">
                                        <div className="h-full bg-gradient-to-r from-cyan-600 to-blue-500 transition-all duration-1000" style={{ width: `${stats.score}%` }}></div>
                                    </div>
                                </div>
                            </div>

                            <div className="col-span-12 lg:col-span-8 grid grid-cols-1 md:grid-cols-3 gap-6">
                                <div className="bg-white p-6 rounded-3xl border border-slate-200/60 shadow-sm flex flex-col justify-between">
                                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">심각 등급(상) 취약점</span>
                                    <div className="flex items-baseline justify-between mt-6">
                                        <span className="text-4xl font-black text-red-600">{stats.severityStats['상']} <span className="text-sm font-bold text-slate-400">건</span></span>
                                        <span className="px-2.5 py-1 text-[10px] font-bold rounded-lg bg-red-100 text-red-700">지표관리</span>
                                    </div>
                                </div>
                                <div className="bg-white p-6 rounded-3xl border border-slate-200/60 shadow-sm flex flex-col justify-between">
                                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">경고 등급(중) 취약점</span>
                                    <div className="flex items-baseline justify-between mt-6">
                                        <span className="text-4xl font-black text-orange-600">{stats.severityStats['중']} <span className="text-sm font-bold text-slate-400">건</span></span>
                                        <span className="px-2.5 py-1 text-[10px] font-bold rounded-lg bg-orange-100 text-orange-700">지표관리</span>
                                    </div>
                                </div>
                                <div className="bg-white p-6 rounded-3xl border border-slate-200/60 shadow-sm flex flex-col justify-between">
                                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">일반 등급(하) 취약점</span>
                                    <div className="flex items-baseline justify-between mt-6">
                                        <span className="text-4xl font-black text-slate-600">{stats.severityStats['하']} <span className="text-sm font-bold text-slate-400">건</span></span>
                                        <span className="px-2.5 py-1 text-[10px] font-bold rounded-lg bg-slate-100 text-slate-600">지표관리</span>
                                    </div>
                                </div>
                            </div>

                            <div className="col-span-12 bg-white p-8 rounded-3xl border border-slate-200/60 shadow-sm">
                                <h4 className="text-lg font-bold mb-6 flex items-center gap-2">
                                    <PieChart size={20} className="text-cyan-600" />
                                    카테고리별 취약점 발생 카운트
                                </h4>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-6">
                                    {Object.entries(stats.categoryStats).map(([catName, val]: [string, any]) => (
                                        <div key={catName} className="space-y-1">
                                            <div className="flex justify-between text-xs font-bold text-slate-700">
                                                <span>{catName}</span>
                                                <span className={val.bad > 0 ? 'text-red-600 font-extrabold' : 'text-green-600'}>
                                                    {val.bad}건 취약 / {val.total}건
                                                </span>
                                            </div>
                                            <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                                                <div className={`h-full ${val.bad > 0 ? 'bg-red-500' : 'bg-green-500'}`} style={{ width: `${(val.good / val.total) * 100}%` }}></div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}

                    {activeTab === 'data' && (
                        <div className="bg-white rounded-3xl shadow-sm border border-slate-200/60 overflow-hidden">
                            <div className="p-8 border-b border-slate-100 flex items-center justify-between">
                                <div>
                                    <h3 className="text-xl font-bold">진단 데이터 시트</h3>
                                    <p className="text-sm text-slate-400 mt-1">서버에서 파싱된 모든 체크리스트 데이터를 표 형태로 검색합니다.</p>
                                </div>
                                <div className="relative">
                                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                                    <input 
                                        type="text" 
                                        placeholder="항목ID, 분류, 점검기준 키워드 검색..."
                                        className="pl-12 pr-6 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm w-80 focus:outline-none focus:ring-2 focus:ring-cyan-500 transition-all"
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                    />
                                </div>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full text-left">
                                    <thead className="bg-slate-50/50 border-b border-slate-100">
                                        <tr>
                                            <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">번호</th>
                                            <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">중요도</th>
                                            <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">분류구분</th>
                                            <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">상세 점검 기준</th>
                                            <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">진단결과</th>
                                            <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">설정 정보</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 text-sm">
                                        {filteredResults.map((item, idx) => (
                                            <tr key={idx} className="hover:bg-slate-50/50 transition-colors">
                                                <td className="px-8 py-6 font-black text-slate-900">{item.id}</td>
                                                <td className="px-8 py-6">
                                                    <span className={`text-[10px] font-black px-2.5 py-1 rounded-lg ${
                                                        item.severity === '상' ? 'bg-red-100 text-red-700' :
                                                        item.severity === '중' ? 'bg-orange-100 text-orange-700' : 'bg-slate-100 text-slate-600'
                                                    }`}>
                                                        {item.severity}
                                                    </span>
                                                </td>
                                                <td className="px-8 py-6 text-slate-500 font-medium text-xs">{item.category}</td>
                                                <td className="px-8 py-6 font-bold text-slate-800 max-w-sm">{item.criteria}</td>
                                                <td className="px-8 py-6 text-center">
                                                    <span className={`inline-block w-20 py-1.5 rounded-full text-[10px] font-black tracking-wider uppercase text-center ${
                                                        item.result === 'GOOD' ? 'bg-green-100 text-green-700' :
                                                        item.result === 'BAD' ? 'bg-red-600 text-white shadow-md shadow-red-200' : 'bg-slate-100 text-slate-500'
                                                    }`}>
                                                        {item.result}
                                                    </span>
                                                </td>
                                                <td className="px-8 py-6">
                                                    {item.details ? (
                                                        <details className="cursor-pointer">
                                                            <summary className="text-[10px] text-cyan-600 font-bold hover:underline">RAW 데이터 보기</summary>
                                                            <pre className="mt-2 p-3 bg-slate-900 text-cyan-300 rounded-xl text-[10px] font-mono leading-relaxed max-h-32 overflow-y-auto">
                                                                {item.details}
                                                            </pre>
                                                        </details>
                                                    ) : '-'}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {activeTab === 'approval' && (
                        <div className="space-y-6">
                            <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-200/60">
                                <div className="flex items-center justify-between mb-6">
                                    <div>
                                        <h3 className="text-xl font-bold flex items-center gap-2">
                                            <Stamp className="h-6 w-6 text-cyan-600" />
                                            진단보고서 결재
                                        </h3>
                                        <p className="text-sm text-slate-400 mt-1">
                                            {savedReportId ? `보고서 ID: ${savedReportId}` : '먼저 보고서를 서버에 저장하세요.'}
                                        </p>
                                    </div>
                                    {!savedReportId ? (
                                        <button
                                            onClick={saveToServer}
                                            disabled={isSaving}
                                            className="flex items-center gap-2 bg-cyan-600 hover:bg-cyan-500 text-white px-4 py-2 rounded-lg text-sm font-medium disabled:opacity-50"
                                        >
                                            {isSaving ? '저장 중...' : <><CheckCircle size={16} /> 저장 후 결재 요청</>}
                                        </button>
                                    ) : approvalStatus?.overallStatus === 'NOT_REQUESTED' ? (
                                        <button
                                            onClick={requestApproval}
                                            disabled={approvalLoading}
                                            className="flex items-center gap-2 bg-cyan-600 hover:bg-cyan-500 text-white px-4 py-2 rounded-lg text-sm font-medium disabled:opacity-50"
                                        >
                                            {approvalLoading ? '요청 중...' : <><Stamp size={16} /> 결재 요청</>}
                                        </button>
                                    ) : (
                                        <span className={`px-3 py-1.5 rounded-lg text-sm font-bold ${
                                            approvalStatus?.overallStatus === 'COMPLETED' ? 'bg-green-100 text-green-700' :
                                            approvalStatus?.overallStatus === 'REJECTED' ? 'bg-red-100 text-red-700' :
                                            'bg-yellow-100 text-yellow-700'
                                        }`}>
                                            {approvalStatus?.overallStatus === 'COMPLETED' ? '결재 완료' :
                                             approvalStatus?.overallStatus === 'REJECTED' ? '반려됨' :
                                             '결재 진행 중'}
                                        </span>
                                    )}
                                </div>

                                {approvalStatus?.approvals && (
                                    <div className="space-y-4">
                                        {Object.values(approvalStatus.approvals).map((step: any, idx: number) => (
                                            <div key={step.step} className="flex items-center gap-4">
                                                <div className="flex flex-col items-center">
                                                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                                                        step.status === 'APPROVED' ? 'bg-green-100 text-green-600' :
                                                        step.status === 'REJECTED' ? 'bg-red-100 text-red-600' :
                                                        'bg-slate-100 text-slate-400'
                                                    }`}>
                                                        {step.status === 'APPROVED' ? <CheckCircle size={20} /> :
                                                         step.status === 'REJECTED' ? <XCircle size={20} /> :
                                                         <Clock size={20} />}
                                                    </div>
                                                    <span className="text-[10px] font-bold text-slate-500 mt-1">Step {step.stepOrder}</span>
                                                </div>
                                                <div className="flex-1 bg-slate-50 rounded-xl p-4 border border-slate-200">
                                                    <div className="flex items-center justify-between">
                                                        <div>
                                                            <p className="font-bold text-slate-900">{step.label}</p>
                                                            <p className="text-xs text-slate-500">
                                                                {step.approverName ? `결재자: ${step.approverName}` : '결재자 대기 중'}
                                                                {step.approvedAt && ` | ${new Date(step.approvedAt).toLocaleDateString('ko-KR')}`}
                                                            </p>
                                                        </div>
                                                        <div className="flex items-center gap-2">
                                                            <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                                                                step.status === 'APPROVED' ? 'bg-green-100 text-green-700' :
                                                                step.status === 'REJECTED' ? 'bg-red-100 text-red-700' :
                                                                'bg-slate-200 text-slate-500'
                                                            }`}>
                                                                {step.status === 'APPROVED' ? '승인' :
                                                                 step.status === 'REJECTED' ? '반려' : '대기'}
                                                            </span>
                                                        </div>
                                                    </div>
                                                    {step.comment && (
                                                        <div className="mt-2 bg-white rounded-lg p-3 border border-slate-200">
                                                            <p className="text-xs text-slate-600 flex items-center gap-1">
                                                                <MessageSquare size={12} />
                                                                {step.comment}
                                                            </p>
                                                        </div>
                                                    )}
                                                </div>
                                                {idx < 3 && (
                                                    <div className="w-8 h-0.5 bg-slate-300"></div>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {approvalStatus?.overallStatus && !['NOT_REQUESTED', 'COMPLETED', 'REJECTED'].includes(approvalStatus.overallStatus) && (
                                <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200/60">
                                    <h4 className="font-bold text-slate-900 mb-4">결재 처리</h4>
                                    <div className="flex flex-wrap gap-3">
                                        {Object.values(approvalStatus.approvals).map((step: any) => (
                                            step.status === 'PENDING' && (
                                                <div key={step.step} className="flex items-center gap-2 bg-slate-50 rounded-xl p-4 border border-slate-200 flex-1 min-w-[200px]">
                                                    <div className="flex-1">
                                                        <p className="text-sm font-bold text-slate-900">{step.label}</p>
                                                        <p className="text-xs text-slate-500">현재 결재 대기 중</p>
                                                    </div>
                                                    <div className="flex gap-2">
                                                        <button
                                                            onClick={() => handleApproval(step.step, 'approve')}
                                                            disabled={approvalLoading}
                                                            className="flex items-center gap-1 bg-green-600 hover:bg-green-500 text-white px-3 py-2 rounded-lg text-xs font-medium disabled:opacity-50"
                                                        >
                                                            <Check size={14} /> 승인
                                                        </button>
                                                        <button
                                                            onClick={() => handleApproval(step.step, 'reject')}
                                                            disabled={approvalLoading}
                                                            className="flex items-center gap-1 bg-red-600 hover:bg-red-500 text-white px-3 py-2 rounded-lg text-xs font-medium disabled:opacity-50"
                                                        >
                                                            <X size={14} /> 반려
                                                        </button>
                                                    </div>
                                                </div>
                                            )
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </main>

            {showRejectModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
                    <div className="w-full max-w-md rounded-xl border border-slate-700 bg-slate-900 p-6">
                        <h3 className="text-lg font-bold text-white mb-4">결재 반려 사유</h3>
                        <textarea
                            value={rejectComment}
                            onChange={(e) => setRejectComment(e.target.value)}
                            className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none h-32 resize-none"
                            placeholder="반려 사유를 입력하세요..."
                        />
                        <div className="flex justify-end gap-3 mt-4">
                            <button
                                onClick={() => { setShowRejectModal(false); setRejectComment(''); }}
                                className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-400 hover:text-white"
                            >
                                취소
                            </button>
                            <button
                                onClick={submitReject}
                                disabled={!rejectComment.trim()}
                                className="flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-500 disabled:opacity-50"
                            >
                                <X size={14} /> 반려 제출
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <style>{`
                @import url('https://fonts.googleapis.com/css2?family=Noto+Serif+KR:wght@400;700;900&family=Inter:wght@400;700;900&display=swap');
                .font-sans { font-family: 'Inter', 'Noto Sans KR', sans-serif; }
                .font-serif { font-family: 'Noto Serif KR', serif; }

                @media print {
                    aside { display: none !important; }
                    main { margin-left: 0 !important; padding: 0 !important; background: white !important; }
                    .print\\:hidden { display: none !important; }
                    body { background: white !important; }
                    .break-inside-avoid { break-inside: avoid; }
                }
            `}</style>
        </div>
    );
}
