'use client';
import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import Link from 'next/link';

interface Report {
  id: string;
  title: string;
  type: string;
  content: string;
  status: string;
  version: string;
  createdAt: string;
  asset: { name: string; type: string; address: string } | null;
}

const TYPE_LABELS: Record<string, string> = {
  summary: '요약',
  detailed: '상세',
  gap: '갭분석',
  compliance: '컴플라이언스',
};

export default function Reports() {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Report | null>(null);

  useEffect(() => { loadReports(); }, []);

  const loadReports = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/reports');
      if (res.ok) {
        const data = await res.json();
        setReports(data.reports || []);
      }
    } catch { /* ignore */ }
    setLoading(false);
  };

  if (selected) {
    let reportData: Record<string, unknown> | null = null;
    try {
      reportData = JSON.parse(selected.content);
    } catch { /* ignore */ }

    const summary = reportData?.summary as Record<string, number> | undefined;
    const totalVulns = (summary?.critical || 0) + (summary?.high || 0) + (summary?.medium || 0) + (summary?.low || 0);
    const score = summary?.score || 0;
    const scoreColor = score >= 80 ? '#22C55E' : score >= 60 ? '#F59E0B' : '#EF4444';

    const severityData = [
      { name: '치명', value: summary?.critical || 0, color: '#DC2626' },
      { name: '높음', value: summary?.high || 0, color: '#F97316' },
      { name: '보통', value: summary?.medium || 0, color: '#EAB308' },
      { name: '낮음', value: summary?.low || 0, color: '#22C55E' },
    ];

    const pieData = severityData.filter(d => d.value > 0);

    return (
      <div className="space-y-6 max-w-5xl mx-auto">
        <div className="flex justify-between items-center">
          <button onClick={() => setSelected(null)} className="text-sm text-brand-accent hover:underline">
            ← 목록으로
          </button>
          <div className="flex gap-2">
            <Button variant="outline" className="text-xs py-1.5 h-auto">📥 PDF 다운로드</Button>
            <Button variant="primary" className="text-xs py-1.5 h-auto">🖨️ 인쇄</Button>
          </div>
        </div>

        {/* 보고서 헤더 */}
        <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-4">
            <Badge level={selected.status === 'published' ? 'low' : selected.status === 'archived' ? 'neutral' : 'medium'}>
              {selected.status === 'published' ? '게시됨' : selected.status === 'archived' ? '아카이브' : '임시'}
            </Badge>
            <span className="text-xs text-neutral-textSecondary">v{selected.version}</span>
            <span className="text-xs text-neutral-textSecondary">|</span>
            <span className="text-xs text-neutral-textSecondary">{new Date(selected.createdAt).toLocaleDateString('ko-KR')}</span>
          </div>
          <h1 className="text-2xl font-bold text-brand-primary mb-2">{selected.title}</h1>
          {selected.asset && (
            <p className="text-sm text-neutral-textSecondary">
              자산: {selected.asset.name} ({selected.asset.type}) - {selected.asset.address}
            </p>
          )}
        </div>

        {/* 종합 점수 */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="flex flex-col items-center justify-center py-8">
            <h3 className="text-sm font-medium mb-4 text-neutral-textSecondary uppercase tracking-wide">보안 점수</h3>
            <div
              className="w-28 h-28 rounded-full flex flex-col items-center justify-center"
              style={{ border: `6px solid ${scoreColor}`, backgroundColor: `${scoreColor}10` }}
            >
              <span className="text-3xl font-extrabold" style={{ color: scoreColor }}>{score}</span>
              <span className="text-xs text-neutral-textSecondary">/ 100</span>
            </div>
            <p className="mt-4 text-xs text-neutral-textSecondary">
              {score >= 80 ? '양호' : score >= 60 ? '주의' : '위험'}
            </p>
          </Card>

          <Card className="col-span-2">
            <h3 className="text-sm font-medium mb-4 text-neutral-textSecondary uppercase tracking-wide">취약점 분포</h3>
            {totalVulns > 0 ? (
              <div className="grid grid-cols-4 gap-4">
                {severityData.map((d) => (
                  <div key={d.name} className="text-center p-3 rounded-lg" style={{ backgroundColor: `${d.color}10` }}>
                    <div className="text-2xl font-bold" style={{ color: d.color }}>{d.value}</div>
                    <span className="text-xs text-neutral-textSecondary">{d.name}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-neutral-textSecondary">취약점 데이터가 없습니다.</div>
            )}
          </Card>
        </div>

        {/* 차트 */}
        {pieData.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <h3 className="text-sm font-medium mb-4 text-neutral-textSecondary uppercase tracking-wide">심각도별 분포</h3>
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </Card>

            <Card>
              <h3 className="text-sm font-medium mb-4 text-neutral-textSecondary uppercase tracking-wide">취약점 비교</h3>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={severityData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                    {severityData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </Card>
          </div>
        )}

        {/* ISMS-P 매핑 */}
        <Card>
          <h3 className="text-sm font-medium mb-4 text-neutral-textSecondary uppercase tracking-wide">ISMS-P 통제항목 매핑</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-gray-50 text-neutral-textSecondary">
                  <th className="px-4 py-2 text-left">통제영역</th>
                  <th className="px-4 py-2 text-center">적합</th>
                  <th className="px-4 py-2 text-center">부분적합</th>
                  <th className="px-4 py-2 text-center">미적합</th>
                  <th className="px-4 py-2 text-center">준수율</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {[
                  { area: '물리적 보안', y: 8, p: 2, n: 1 },
                  { area: '접근통제', y: 12, p: 3, n: 2 },
                  { area: '암호화', y: 6, p: 1, n: 0 },
                  { area: '로그관리', y: 5, p: 4, n: 3 },
                  { area: '네트워크 보안', y: 10, p: 2, n: 1 },
                ].map((row) => {
                  const total = row.y + row.p + row.n;
                  const rate = total > 0 ? Math.round(((row.y + row.p * 0.5) / total) * 100) : 0;
                  return (
                    <tr key={row.area} className="hover:bg-gray-50/50">
                      <td className="px-4 py-2 font-medium">{row.area}</td>
                      <td className="px-4 py-2 text-center text-green-600 font-bold">{row.y}</td>
                      <td className="px-4 py-2 text-center text-amber-500 font-bold">{row.p}</td>
                      <td className="px-4 py-2 text-center text-red-500 font-bold">{row.n}</td>
                      <td className="px-4 py-2 text-center">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 bg-gray-100 rounded-full h-1.5">
                            <div className="h-1.5 rounded-full" style={{ width: `${rate}%`, backgroundColor: rate >= 80 ? '#22C55E' : rate >= 60 ? '#F59E0B' : '#EF4444' }} />
                          </div>
                          <span className="text-xs font-bold">{rate}%</span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>

        {/* 조치 권고사항 */}
        <Card>
          <h3 className="text-sm font-medium mb-4 text-neutral-textSecondary uppercase tracking-wide">우선 조치 권고사항</h3>
          <div className="space-y-3">
            {[
              { priority: '1', severity: 'critical', title: 'root 계정 SSH 직접 로그인 허용', desc: '/etc/ssh/sshd_config에서 PermitRootLogin no 설정 필요' },
              { priority: '2', severity: 'critical', title: '방화벽 미설정 (모든 포트 개방)', desc: 'iptables 또는 firewalld를 통한 필수 포트만 개방 설정' },
              { priority: '3', severity: 'high', title: '패스워드 정책 미적용', desc: '/etc/login.defs에서 PASS_MAX_DAYS, PASS_MIN_LEN 설정' },
              { priority: '4', severity: 'high', title: '불필요한 서비스 실행 중', desc: 'systemctl disable로 불필요 서비스 비활성화' },
              { priority: '5', severity: 'medium', title: '로그 회전 설정 미비', desc: 'logrotate 설정으로 로그 용량 관리' },
            ].map((item) => (
              <div key={item.priority} className="flex items-start gap-3 p-3 border border-gray-100 rounded-lg hover:bg-gray-50">
                <Badge level={item.severity as 'critical' | 'high' | 'medium' | 'low'}>
                  {item.severity === 'critical' ? '치명' : item.severity === 'high' ? '높음' : item.severity === 'medium' ? '보통' : '낮음'}
                </Badge>
                <div className="flex-1">
                  <p className="text-sm font-bold text-neutral-textPrimary">
                    <span className="text-neutral-textSecondary mr-2">#{item.priority}</span>
                    {item.title}
                  </p>
                  <p className="text-xs text-neutral-textSecondary mt-1">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex justify-between items-center border-b pb-4 border-gray-200">
        <div>
          <h1 className="text-2xl font-bold text-brand-primary">보고서</h1>
          <p className="text-sm text-neutral-textSecondary mt-1">AI 분석 결과를 기반으로 한 보안 진단 보고서입니다.</p>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-12 text-neutral-textSecondary">로딩 중...</div>
      ) : reports.length > 0 ? (
        <div className="space-y-3">
          {reports.map((r) => {
            let rData: Record<string, unknown> | null = null;
            try { rData = JSON.parse(r.content); } catch { /* ignore */ }
            const summary = rData?.summary as Record<string, number> | undefined;
            const score = summary?.score || 0;
            const scoreColor = score >= 80 ? '#22C55E' : score >= 60 ? '#F59E0B' : '#EF4444';

            return (
              <Card
                key={r.id}
                className="hover:shadow-md transition-shadow cursor-pointer"
                onClick={() => setSelected(r)}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-12 h-12 rounded-lg flex flex-col items-center justify-center"
                      style={{ backgroundColor: `${scoreColor}15` }}
                    >
                      <span className="text-lg font-bold" style={{ color: scoreColor }}>{score}</span>
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <Badge level={r.status === 'published' ? 'low' : 'medium'}>
                          {TYPE_LABELS[r.type] || r.type}
                        </Badge>
                        <h3 className="font-medium text-neutral-textPrimary">{r.title}</h3>
                      </div>
                      {r.asset && (
                        <p className="text-xs text-neutral-textSecondary mt-1">
                          {r.asset.name} • {r.asset.address}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-xs text-neutral-textSecondary">v{r.version}</span>
                    <span className="text-xs text-neutral-textSecondary">
                      {new Date(r.createdAt).toLocaleDateString('ko-KR')}
                    </span>
                    <span className="text-brand-accent">→</span>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card className="text-center py-12">
          <div className="text-4xl mb-4">📄</div>
          <h3 className="text-lg font-medium text-neutral-textPrimary mb-2">보고서가 없습니다</h3>
          <p className="text-sm text-neutral-textSecondary mb-6">서버진단 후 AI 분석을 실행하면 보고서가 자동 생성됩니다.</p>
          <Link href="/scan">
            <Button variant="primary">서버진단 하러가기</Button>
          </Link>
        </Card>
      )}
    </div>
  );
}
