'use client';

import {
  Server, Monitor, Network, Shield, Cloud, FileCode,
  CheckCircle, AlertTriangle, FileText, ChevronRight,
} from 'lucide-react';
import { ASSETS_DATA, scoreColor } from '@/data/mock-data';
import type { AssetType, AssetTypeOption, PastReport } from '@/types/diagnose';

interface StepAssetSelectionProps {
  selectedAssetType: AssetType;
  pastReports: PastReport[];
  loadingPast: boolean;
  reportsError: boolean;
  onAssetSelect: (assetId: string) => void;
  onTypeSelect: (type: AssetType) => void;
  onDownloadPdf: (reportId: string) => void;
}

const ASSET_TYPES: AssetTypeOption[] = [
  {
    value: 'SERVER_UNIX', label: 'UNIX 서버', icon: <Server className="h-5 w-5" />,
    description: 'Linux, AIX, HP-UX, Solaris 서버',
    osOptions: [
      { value: 'RHEL', label: 'RHEL (Red Hat Enterprise Linux)', extensions: ['.txt', '.log', '.sh', '.result'] },
      { value: 'UBUNTU', label: 'Ubuntu Server', extensions: ['.txt', '.log', '.sh', '.result'] },
      { value: 'CENTOS', label: 'CentOS', extensions: ['.txt', '.log', '.sh', '.result'] },
      { value: 'AIX', label: 'IBM AIX', extensions: ['.txt', '.log'] },
      { value: 'HP_UX', label: 'HP-UX', extensions: ['.txt', '.log'] },
      { value: 'SOLARIS', label: 'Oracle Solaris', extensions: ['.txt', '.log'] },
    ],
    scriptType: 'linux',
  },
  {
    value: 'SERVER_WINDOWS', label: 'Windows 서버', icon: <Server className="h-5 w-5" />,
    description: 'Windows Server 2016/2019/2022',
    osOptions: [
      { value: 'WINDOWS_SERVER_2016', label: 'Windows Server 2016', extensions: ['.txt', '.log', '.csv'] },
      { value: 'WINDOWS_SERVER_2019', label: 'Windows Server 2019', extensions: ['.txt', '.log', '.csv'] },
      { value: 'WINDOWS_SERVER_2022', label: 'Windows Server 2022', extensions: ['.txt', '.log', '.csv'] },
    ],
    scriptType: 'windows',
  },
  {
    value: 'WORKSTATION', label: 'PC/워크스테이션', icon: <Monitor className="h-5 w-5" />,
    description: 'Windows 10/11 기업용 PC',
    osOptions: [
      { value: 'WINDOWS_10', label: 'Windows 10', extensions: ['.txt', '.log', '.csv'] },
      { value: 'WINDOWS_11', label: 'Windows 11', extensions: ['.txt', '.log', '.csv'] },
    ],
    scriptType: 'windows',
  },
  {
    value: 'NETWORK_DEVICE', label: '네트워크 장비', icon: <Network className="h-5 w-5" />,
    description: '스위치, 라우터, 방화벽 설정',
    osOptions: [
      { value: 'CISCO_IOS', label: 'Cisco IOS/IOS-XE', extensions: ['.txt', '.conf', '.cfg'] },
      { value: 'HUAWEI_VRP', label: 'Huawei VRP', extensions: ['.txt', '.conf'] },
      { value: 'JUNIPER_JUNOS', label: 'Juniper Junos', extensions: ['.txt', '.conf'] },
    ],
    scriptType: 'network',
  },
  {
    value: 'SECURITY_DEVICE', label: '보안장비', icon: <Shield className="h-5 w-5" />,
    description: 'IPS, IDS, WAF, 방화벽',
    osOptions: [
      { value: 'FORTIGATE', label: 'Fortinet FortiGate', extensions: ['.txt', '.conf'] },
      { value: 'PALO_ALTO', label: 'Palo Alto Networks', extensions: ['.txt', '.conf'] },
      { value: 'CISCO_ASA', label: 'Cisco ASA', extensions: ['.txt', '.conf'] },
    ],
    scriptType: 'network',
  },
  {
    value: 'CLOUD_AWS', label: 'AWS 클라우드', icon: <Cloud className="h-5 w-5" />,
    description: 'EC2, S3, RDS, IAM 보안 설정',
    osOptions: [{ value: 'AWS_CLOUD', label: 'AWS 공통', extensions: ['.json', '.tf', '.txt'] }],
    scriptType: 'linux',
  },
  {
    value: 'CLOUD_AZURE', label: 'Azure 클라우드', icon: <Cloud className="h-5 w-5" />,
    description: 'VM, Storage, SQL 보안 설정',
    osOptions: [{ value: 'AZURE_CLOUD', label: 'Azure 공통', extensions: ['.json', '.tf', '.txt'] }],
    scriptType: 'windows',
  },
  {
    value: 'CLOUD_GCP', label: 'GCP 클라우드', icon: <Cloud className="h-5 w-5" />,
    description: 'Compute, Storage, SQL 보안 설정',
    osOptions: [{ value: 'GCP_CLOUD', label: 'GCP 공통', extensions: ['.json', '.tf', '.txt'] }],
    scriptType: 'linux',
  },
  {
    value: 'WEB_LOG', label: '웹 로그 분석', icon: <FileCode className="h-5 w-5" />,
    description: 'Nginx, Apache 액세스 로그 분석',
    osOptions: [
      { value: 'NGINX', label: 'Nginx Access Log', extensions: ['.log', '.txt', '.gz'] },
      { value: 'APACHE', label: 'Apache Access Log', extensions: ['.log', '.txt', '.gz'] },
    ],
    scriptType: 'linux',
  },
];

export { ASSET_TYPES };

export default function StepAssetSelection({
  selectedAssetType,
  pastReports,
  loadingPast,
  reportsError,
  onAssetSelect,
  onTypeSelect,
  onDownloadPdf,
}: StepAssetSelectionProps) {
  return (
    <>
      {loadingPast ? (
          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
            <div className="text-center py-8 text-slate-500">진단 내역을 불러오는 중...</div>
          </div>
        ) : pastReports.length > 0 ? (
          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
            <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <FileText className="h-5 w-5 text-cyan-400" /> 이전 진단 결과
            </h2>
            <div className="space-y-3">
              {pastReports.map((report) => (
                <div key={report.id} className="flex items-center justify-between rounded-lg border border-slate-700 bg-slate-800/30 p-4 hover:border-cyan-700 transition-colors">
                  <div className="flex items-center gap-4 flex-1 text-left">
                    <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${
                      report.riskLevel === 'CRITICAL' || report.riskLevel === 'HIGH' ? 'bg-red-900/30' : 'bg-green-900/30'
                    }`}>
                      {report.riskLevel === 'CRITICAL' || report.riskLevel === 'HIGH' ? (
                        <AlertTriangle className="h-5 w-5 text-red-400" />
                      ) : (
                        <CheckCircle className="h-5 w-5 text-green-400" />
                      )}
                    </div>
                    <div>
                      <p className="font-medium text-white">{report.title}</p>
                      <p className="text-sm text-slate-500">
                        {new Date(report.createdAt).toLocaleDateString('ko-KR')} · 점수: {report.score}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => onDownloadPdf(report.id)}
                    className="flex items-center gap-2 rounded-lg border border-slate-600 hover:border-cyan-500 px-3 py-2 text-sm text-slate-300 hover:text-white transition-colors"
                  >
                    <FileText className="h-4 w-4" /> PDF
                  </button>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
            <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <FileText className="h-5 w-5 text-cyan-400" /> 이전 진단 결과
            </h2>
            <div className="text-center py-8 text-slate-500">
              {reportsError ? '진단 내역 로드 실패' : '진단 내역이 없습니다'}
            </div>
          </div>
      )}

      <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
        <h2 className="text-lg font-semibold text-white mb-4">진단 대상 자산 선택</h2>
        <p className="text-sm text-slate-400 mb-6">
          진단할 서버를 선택하세요. 자산 유형에 맞는 스크립트를 자동으로 안내합니다.
        </p>

        <div className="space-y-3 mb-6">
          {ASSETS_DATA.map((a) => {
            const typeStyle = {
              linux:   { bg: 'bg-emerald-900/30', color: 'text-emerald-400', label: 'Linux' },
              windows: { bg: 'bg-blue-900/30', color: 'text-blue-400', label: 'Windows' },
              network: { bg: 'bg-amber-900/30', color: 'text-amber-400', label: 'Network' },
            }[a.type];
            return (
              <button
                key={a.id}
                onClick={() => onAssetSelect(a.id)}
                className="w-full flex items-center gap-4 p-4 rounded-lg border border-slate-700 bg-slate-800/30 hover:border-cyan-700 transition-colors text-left"
              >
                <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${typeStyle.bg}`}>
                  <Server className={`h-5 w-5 ${typeStyle.color}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <p className="font-medium text-white">{a.name}</p>
                    <span className={`px-2 py-0.5 rounded text-xs font-medium ${typeStyle.bg} ${typeStyle.color}`}>
                      {typeStyle.label}
                    </span>
                  </div>
                  <p className="text-sm text-slate-500">{a.os} · {a.ip}</p>
                </div>
                {a.status === 'done' ? (
                  <div className="text-right">
                    <span className="text-xs px-2 py-1 rounded bg-slate-700 text-slate-400">
                      최근: {new Date(a.lastScan!).toLocaleDateString('ko-KR')}
                    </span>
                    <p className="text-sm font-medium mt-1" style={{ color: scoreColor(a.score) }}>{a.score}점</p>
                  </div>
                ) : (
                  <span className="text-xs px-2 py-1 rounded bg-red-900/50 text-red-400">미진단</span>
                )}
                <ChevronRight className="h-5 w-5 text-slate-500" />
              </button>
            );
          })}
        </div>

        <div className="border-t border-slate-800 pt-6">
          <h3 className="text-sm font-medium text-slate-400 mb-4">또는 자산 유형을 직접 선택하세요</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {ASSET_TYPES.map((asset) => (
              <button
                key={asset.value}
                onClick={() => onTypeSelect(asset.value)}
                className={`flex flex-col items-center p-4 rounded-lg border transition-all ${
                  selectedAssetType === asset.value
                    ? 'border-cyan-500 bg-cyan-950/30 text-cyan-400'
                    : 'border-slate-700 bg-slate-800/30 text-slate-400 hover:border-slate-600 hover:text-white'
                }`}
              >
                <div className="mb-2">{asset.icon}</div>
                <span className="font-medium text-sm">{asset.label}</span>
                <span className="text-xs text-slate-500 mt-1 text-center line-clamp-1">{asset.description}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
