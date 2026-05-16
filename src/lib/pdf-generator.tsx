import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  Font,
} from '@react-pdf/renderer'

Font.register({
  family: 'NanumGothic',
  src: 'https://fonts.gstatic.com/s/nanumgothic/v21/PN_3Rfi-oW3h1wQRg7SOY6w.woff2',
})

const styles = StyleSheet.create({
  page: {
    padding: 40,
    fontFamily: 'NanumGothic',
    fontSize: 10,
    lineHeight: 1.5,
  },
  header: {
    marginBottom: 20,
    borderBottom: '2px solid #0F3460',
    paddingBottom: 10,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#0F3460',
  },
  subtitle: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 5,
  },
  section: {
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#0F3460',
    marginBottom: 8,
    paddingBottom: 4,
    borderBottom: '1px solid #E5E7EB',
  },
  row: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  label: {
    width: 120,
    fontWeight: 'bold',
    color: '#374151',
  },
  value: {
    flex: 1,
    color: '#1F2937',
  },
  summaryBox: {
    backgroundColor: '#F0F9FF',
    padding: 15,
    borderRadius: 8,
    marginTop: 10,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 5,
  },
  critical: { color: '#DC2626', fontWeight: 'bold' },
  high: { color: '#EA580C', fontWeight: 'bold' },
  medium: { color: '#D97706', fontWeight: 'bold' },
  low: { color: '#059669', fontWeight: 'bold' },
  vulnCard: {
    marginBottom: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 4,
  },
  vulnHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
    gap: 6,
  },
  severityBadge: {
    padding: '2 6',
    borderRadius: 4,
    fontSize: 8,
    fontWeight: 'bold',
  },
  cveBadge: {
    padding: '2 6',
    borderRadius: 4,
    fontSize: 8,
    backgroundColor: '#F3E8FF',
    color: '#9333EA',
  },
  vulnTitle: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 4,
  },
  vulnDesc: {
    fontSize: 9,
    color: '#4B5563',
    marginBottom: 6,
  },
  evidenceBox: {
    backgroundColor: '#FEF3C7',
    padding: 8,
    borderRadius: 4,
    marginBottom: 6,
    fontSize: 8,
    color: '#92400E',
  },
  remedyBox: {
    backgroundColor: '#F0FDF4',
    padding: 8,
    borderRadius: 4,
    marginBottom: 4,
  },
  remedyTitle: {
    fontSize: 9,
    fontWeight: 'bold',
    color: '#059669',
    marginBottom: 3,
  },
  remedyAction: {
    fontSize: 9,
    color: '#1F2937',
    marginBottom: 3,
  },
  stepItem: {
    fontSize: 8,
    color: '#4B5563',
    marginLeft: 10,
    marginBottom: 1,
  },
  refText: {
    fontSize: 8,
    color: '#6B7280',
    marginTop: 3,
  },
  zeroDayBadge: {
    padding: '2 6',
    borderRadius: 4,
    fontSize: 8,
    backgroundColor: '#FEF2F2',
    color: '#DC2626',
  },
  footer: {
    position: 'absolute',
    bottom: 30,
    left: 40,
    right: 40,
    textAlign: 'center',
    color: '#9CA3AF',
    fontSize: 8,
    borderTop: '1px solid #E5E7EB',
    paddingTop: 10,
  },
  coverPage: {
    padding: 0,
    height: '100%',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0F172A',
    color: '#F8FAFC',
  },
  coverTitle: {
    fontSize: 42,
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#22D3EE',
  },
  coverSubtitle: {
    fontSize: 18,
    color: '#94A3B8',
    marginBottom: 60,
  },
  coverInfo: {
    borderTop: '1px solid #334155',
    paddingTop: 30,
    width: '60%',
  },
  coverRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  coverLabel: {
    color: '#64748B',
    fontSize: 12,
  },
  coverValue: {
    color: '#F8FAFC',
    fontSize: 12,
    fontWeight: 'bold',
  },
  executiveBox: {
    padding: 20,
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    border: '1px solid #E2E8F0',
    marginBottom: 20,
  },
  riskMeter: {
    height: 10,
    backgroundColor: '#E2E8F0',
    borderRadius: 5,
    marginTop: 10,
    overflow: 'hidden',
    flexDirection: 'row',
  },
  riskValue: {
    height: '100%',
    borderRadius: 5,
  },
})

interface VulnerabilityItem {
  id?: string
  title?: string
  severity?: string
  description?: string
  impact?: string
  evidence?: string
  affectedComponent?: string
  cveId?: string
  cvssScore?: number
  category?: string
  subCategory?: string
  remediation?: {
    priority?: string
    action?: string
    steps?: string[]
    estimatedTime?: string
    references?: string[]
  }
  complianceMapping?: {
    ismsP?: string[]
    iso27001?: string[]
  }
  falsePositiveRisk?: string
}

interface ReportData {
  reportId: string
  userName: string
  companyName: string
  serverType: string
  uploadDate: string
  osVersion: string
  totalVulnerabilities: number
  criticalCount: number
  highCount: number
  mediumCount: number
  lowCount: number
  zeroDayCount?: number
  ismsCompliance: number
  isoCompliance: number
  vulnerabilities: VulnerabilityItem[]
  zeroDayVulns?: VulnerabilityItem[]
  recommendations?: Array<{
    priority?: string
    category?: string
    action?: string
    impact?: string
    estimatedEffort?: string
  }>
  technicalDetails?: {
    scanMethod?: string
    checkPoints?: number
    executionTime?: string
    environment?: string
  }
  riskLevel?: string
  complianceScore?: number
  aiAnalysis?: string
  lang?: 'ko' | 'en'
}

const translations = {
  ko: {
    auditTitle: '보안 진단 보고서',
    executiveSummary: '경영진 요약 보고',
    overallAssessment: '종합 보안 상태 평가',
    overallRisk: '종합 위험도',
    complianceRate: '보안 준수율',
    lowRisk: '낮음',
    highRisk: '높음',
    keyFindings: '핵심 발견 사항 및 인사이트',
    basicInfo: '기본 정보',
    reportId: '보고서 번호',
    customerName: '고객명',
    company: '기업/조직',
    assetType: '자산 유형',
    scanDate: '진단 일자',
    summary: '진단 요약',
    totalVulns: '전체 취약점',
    recommendations: '우선 권고사항',
    vulnDetails: '취약점 상세',
    remedyAction: '권고 조치',
    guide: '가이드',
    impact: '영향',
    evidence: '판정 근거',
    expectedTime: '예상 시간',
    reference: '참고',
    zeroDayVulns: '제로데이 취약점',
    poweredBy: 'Powered by CERTLAB AI Security Engine',
    footer: '본 보고서는 CERTLAB AI Inc. 보안 진단 플랫폼에서 자동으로 생성되었습니다. 보고서 내용에 대한 법적 책임은 작성자에게 있습니다.',
    targetAsset: '진단 대상',
    diagnosticAsset: '진단 자산',
    riskLevels: {
      CRITICAL: '심각',
      HIGH: '높음',
      MEDIUM: '보통',
      LOW: '낮음',
      N_A: '미측정'
    }
  },
  en: {
    auditTitle: 'Security Audit Report',
    executiveSummary: 'Executive Summary',
    overallAssessment: 'Overall Security Assessment',
    overallRisk: 'Risk Level',
    complianceRate: 'Compliance Rate',
    lowRisk: 'Low Risk',
    highRisk: 'High Risk',
    keyFindings: 'Key Findings & Insights',
    basicInfo: 'Basic Information',
    reportId: 'Report ID',
    customerName: 'Customer Name',
    company: 'Company/Org',
    assetType: 'Asset Type',
    scanDate: 'Scan Date',
    summary: 'Diagnostic Summary',
    totalVulns: 'Total Vulnerabilities',
    recommendations: 'Priority Recommendations',
    vulnDetails: 'Vulnerability Details',
    remedyAction: 'Remediation Action',
    guide: 'Guide',
    impact: 'Impact',
    evidence: 'Findings Evidence',
    expectedTime: 'Estimated Effort',
    reference: 'References',
    zeroDayVulns: 'Zero-Day Vulnerabilities',
    poweredBy: 'Powered by CERTLAB AI Security Engine',
    footer: 'This report was automatically generated by CERTLAB AI Inc. security diagnostic platform. Legal responsibility for the content rests with the author.',
    targetAsset: 'Audit Target',
    diagnosticAsset: 'Audit Asset',
    riskLevels: {
      CRITICAL: 'CRITICAL',
      HIGH: 'HIGH',
      MEDIUM: 'MEDIUM',
      LOW: 'LOW',
      N_A: 'N/A'
    }
  }
}

interface AuditReportPDFProps {
  data: ReportData
}

const SeverityBadge = ({ severity }: { severity?: string }) => {
  const bgColor = severity === 'CRITICAL' ? '#FEE2E2' : severity === 'HIGH' ? '#FFEDD5' : severity === 'MEDIUM' ? '#FEF3C7' : '#F3F4F6'
  const textColor = severity === 'CRITICAL' ? '#DC2626' : severity === 'HIGH' ? '#EA580C' : severity === 'MEDIUM' ? '#D97706' : '#6B7280'
  return (
    <Text style={[styles.severityBadge, { backgroundColor: bgColor, color: textColor }]}>
      {severity}
    </Text>
  )
}

export function AuditReportPDF({ data }: AuditReportPDFProps) {
  const lang = data.lang || 'ko';
  const t = translations[lang];

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr)
    return date.toLocaleDateString(lang === 'ko' ? 'ko-KR' : 'en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
  }

  const getRiskColor = (level?: string) => {
    switch (level?.toUpperCase()) {
      case 'CRITICAL': return '#DC2626';
      case 'HIGH': return '#EA580C';
      case 'MEDIUM': return '#D97706';
      case 'LOW': return '#059669';
      default: return '#64748B';
    }
  }

  const riskScore = data.criticalCount * 25 + data.highCount * 15 + data.mediumCount * 5;
  const normalizedRisk = Math.min(100, riskScore);

  return (
    <Document>
      {/* 표지 */}
      <Page size="A4" style={styles.coverPage}>
        <View style={{ alignItems: 'center' }}>
          <Text style={styles.coverTitle}>AUDIT2MICROSAS</Text>
          <Text style={styles.coverSubtitle}>{t.auditTitle}</Text>
          
          <View style={styles.coverInfo}>
            <View style={styles.coverRow}>
              <Text style={styles.coverLabel}>{t.targetAsset}</Text>
              <Text style={styles.coverValue}>{data.companyName} / {data.userName}</Text>
            </View>
            <View style={styles.coverRow}>
              <Text style={styles.coverLabel}>{t.diagnosticAsset}</Text>
              <Text style={styles.coverValue}>{data.serverType} ({data.osVersion})</Text>
            </View>
            <View style={styles.coverRow}>
              <Text style={styles.coverLabel}>{t.reportId}</Text>
              <Text style={styles.coverValue}>{data.reportId}</Text>
            </View>
            <View style={styles.coverRow}>
              <Text style={styles.coverLabel}>{t.scanDate}</Text>
              <Text style={styles.coverValue}>{formatDate(data.uploadDate)}</Text>
            </View>
          </View>
        </View>
        <Text style={{ position: 'absolute', bottom: 40, color: '#475569', fontSize: 10 }}>
          {t.poweredBy}
        </Text>
      </Page>

      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.title}>{lang === 'ko' ? 'EXECUTIVE SUMMARY' : 'EXECUTIVE SUMMARY'}</Text>
          <Text style={styles.subtitle}>{t.executiveSummary}</Text>
        </View>

        <View style={styles.executiveBox}>
          <Text style={{ fontSize: 14, fontWeight: 'bold', color: '#1E293B', marginBottom: 15 }}>{t.overallAssessment}</Text>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View>
              <Text style={{ fontSize: 10, color: '#64748B' }}>{t.overallRisk}</Text>
              <Text style={{ fontSize: 24, fontWeight: 'bold', color: getRiskColor(data.riskLevel) }}>
                {data.riskLevel ? (t.riskLevels[data.riskLevel.toUpperCase() as keyof typeof t.riskLevels] || data.riskLevel) : t.riskLevels.N_A}
              </Text>
            </View>
            <View style={{ textAlign: 'right' }}>
              <Text style={{ fontSize: 10, color: '#64748B' }}>{t.complianceRate}</Text>
              <Text style={{ fontSize: 24, fontWeight: 'bold', color: '#0F172A' }}>
                {data.complianceScore || data.ismsCompliance}%
              </Text>
            </View>
          </View>
          
          <View style={styles.riskMeter}>
            <View style={[styles.riskValue, { width: `${normalizedRisk}%`, backgroundColor: getRiskColor(data.riskLevel) }]} />
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 5 }}>
            <Text style={{ fontSize: 8, color: '#94A3B8' }}>{t.lowRisk}</Text>
            <Text style={{ fontSize: 8, color: '#94A3B8' }}>{t.highRisk}</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t.keyFindings}</Text>
          <View style={{ backgroundColor: '#F1F5F9', padding: 15, borderRadius: 8 }}>
            <Text style={{ fontSize: 10, color: '#334155', lineHeight: 1.6 }}>
              {data.aiAnalysis || (lang === 'ko' ? '진단 결과, 주요 시스템 설정 및 접근 통제 영역에서 개선이 필요한 사항이 확인되었습니다. 특히 Critical/High 등급의 취약점은 즉각적인 조치가 권고됩니다.' : 'The audit has identified areas for improvement in key system settings and access control. Immediate remediation is recommended, particularly for Critical and High-level vulnerabilities.')}
            </Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t.basicInfo}</Text>
          <View style={styles.row}>
            <Text style={styles.label}>{t.reportId}:</Text>
            <Text style={styles.value}>{data.reportId}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>{t.customerName}:</Text>
            <Text style={styles.value}>{data.userName}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>{t.company}:</Text>
            <Text style={styles.value}>{data.companyName}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>{t.assetType}:</Text>
            <Text style={styles.value}>{data.serverType}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>OS:</Text>
            <Text style={styles.value}>{data.osVersion}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>{t.scanDate}:</Text>
            <Text style={styles.value}>{formatDate(data.uploadDate)}</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t.summary}</Text>
          <View style={styles.summaryBox}>
            <View style={styles.summaryRow}>
              <Text>{t.totalVulns}:</Text>
              <Text style={{ fontWeight: 'bold' }}>{data.totalVulnerabilities}{lang === 'ko' ? '건' : ''}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text>CRITICAL:</Text>
              <Text style={styles.critical}>{data.criticalCount}{lang === 'ko' ? '건' : ''}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text>HIGH:</Text>
              <Text style={styles.high}>{data.highCount}{lang === 'ko' ? '건' : ''}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text>MEDIUM:</Text>
              <Text style={styles.medium}>{data.mediumCount}{lang === 'ko' ? '건' : ''}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text>LOW:</Text>
              <Text style={styles.low}>{data.lowCount}{lang === 'ko' ? '건' : ''}</Text>
            </View>
            {data.zeroDayCount && data.zeroDayCount > 0 ? (
              <View style={styles.summaryRow}>
                <Text>{t.zeroDayVulns}:</Text>
                <Text style={{ color: '#DC2626', fontWeight: 'bold' }}>{data.zeroDayCount}{lang === 'ko' ? '건' : ''}</Text>
              </View>
            ) : null}
            <View style={{ marginTop: 10, borderTop: '1px solid #BFDBFE', paddingTop: 10 }}>
              <View style={styles.summaryRow}>
                <Text>{t.overallRisk}:</Text>
                <Text style={{ fontWeight: 'bold', color: '#0F3460' }}>
                  {data.riskLevel ? (t.riskLevels[data.riskLevel.toUpperCase() as keyof typeof t.riskLevels] || data.riskLevel) : t.riskLevels.N_A}
                </Text>
              </View>
              <View style={styles.summaryRow}>
                <Text>{t.complianceRate}:</Text>
                <Text style={{ fontWeight: 'bold', color: '#0F3460' }}>{data.complianceScore || data.ismsCompliance}%</Text>
              </View>
            </View>
          </View>
        </View>

        {data.recommendations && data.recommendations.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t.recommendations}</Text>
            {data.recommendations.map((rec, idx) => (
              <View key={idx} style={[styles.remedyBox, { marginBottom: 6 }]}>
                <Text style={styles.remedyTitle}>
                  [{rec.priority || (lang === 'ko' ? '권고' : 'Rec')}]{rec.category ? ` ${rec.category}` : ''}
                </Text>
                <Text style={styles.remedyAction}>{rec.action}</Text>
                {rec.impact && <Text style={styles.refText}>{t.impact}: {rec.impact}</Text>}
                {rec.estimatedEffort && <Text style={styles.refText}>{t.expectedTime}: {rec.estimatedEffort}</Text>}
              </View>
            ))}
          </View>
        )}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t.vulnDetails} ({data.vulnerabilities.length})</Text>
          {data.vulnerabilities.map((vuln, idx) => (
            <View key={idx} style={styles.vulnCard}>
              <View style={styles.vulnHeader}>
                <SeverityBadge severity={vuln.severity} />
                {vuln.cveId && <Text style={styles.cveBadge}>{vuln.cveId}</Text>}
                {vuln.category && <Text style={{ fontSize: 8, color: '#6B7280' }}>[{vuln.category}]</Text>}
              </View>
              <Text style={styles.vulnTitle}>{vuln.title}</Text>
              <Text style={styles.vulnDesc}>{vuln.description}</Text>
              {vuln.impact && <Text style={styles.refText}>{t.impact}: {vuln.impact}</Text>}
              {vuln.evidence && (
                <View style={styles.evidenceBox}>
                  <Text style={{ fontWeight: 'bold', marginBottom: 2 }}>{t.evidence}</Text>
                  <Text>{vuln.evidence}</Text>
                </View>
              )}
              {vuln.remediation?.action && (
                <View style={styles.remedyBox}>
                  <Text style={styles.remedyTitle}>{t.remedyAction}</Text>
                  <Text style={styles.remedyAction}>{vuln.remediation.action}</Text>
                  {vuln.remediation.steps && vuln.remediation.steps.length > 0 && (
                    <View style={{ marginTop: 3 }}>
                      <Text style={{ fontSize: 8, fontWeight: 'bold', color: '#059669', marginBottom: 2 }}>{t.guide}</Text>
                      {vuln.remediation.steps.map((step, sIdx) => (
                        <Text key={sIdx} style={styles.stepItem}>{sIdx + 1}. {step}</Text>
                      ))}
                    </View>
                  )}
                  {vuln.remediation.estimatedTime && (
                    <Text style={styles.refText}>{t.expectedTime}: {vuln.remediation.estimatedTime}</Text>
                  )}
                  {vuln.remediation.references && vuln.remediation.references.length > 0 && (
                    <Text style={styles.refText}>{t.reference}: {vuln.remediation.references.join(', ')}</Text>
                  )}
                </View>
              )}
            </View>
          ))}
        </View>

        {data.zeroDayVulns && data.zeroDayVulns.length > 0 && (
          <View wrap={false} style={styles.section}>
            <Text style={[styles.sectionTitle, { color: '#DC2626' }]}>{t.zeroDayVulns} ({data.zeroDayVulns.length})</Text>
            {data.zeroDayVulns.map((vuln, idx) => (
              <View key={idx} style={[styles.vulnCard, { borderColor: '#FCA5A5' }]}>
                <View style={styles.vulnHeader}>
                  <SeverityBadge severity={vuln.severity} />
                  <Text style={styles.zeroDayBadge}>{lang === 'ko' ? '제로데이' : 'Zero-Day'}</Text>
                  {vuln.cveId && <Text style={styles.cveBadge}>{vuln.cveId}</Text>}
                </View>
                <Text style={styles.vulnTitle}>{vuln.title}</Text>
                <Text style={styles.vulnDesc}>{vuln.description}</Text>
                {vuln.impact && <Text style={styles.refText}>{t.impact}: {vuln.impact}</Text>}
                {vuln.evidence && (
                  <View style={styles.evidenceBox}>
                    <Text style={{ fontWeight: 'bold', marginBottom: 2 }}>{t.evidence}</Text>
                    <Text>{vuln.evidence}</Text>
                  </View>
                )}
                {vuln.remediation?.action && (
                  <View style={styles.remedyBox}>
                    <Text style={styles.remedyTitle}>{t.remedyAction}</Text>
                    <Text style={styles.remedyAction}>{vuln.remediation.action}</Text>
                    {vuln.remediation.steps && vuln.remediation.steps.length > 0 && (
                      <View style={{ marginTop: 3 }}>
                        <Text style={{ fontSize: 8, fontWeight: 'bold', color: '#059669', marginBottom: 2 }}>{t.guide}</Text>
                        {vuln.remediation.steps.map((step, sIdx) => (
                          <Text key={sIdx} style={styles.stepItem}>{sIdx + 1}. {step}</Text>
                        ))}
                      </View>
                    )}
                    {vuln.cvssScore && <Text style={styles.refText}>CVSS: {vuln.cvssScore}</Text>}
                    {vuln.remediation.estimatedTime && (
                      <Text style={styles.refText}>{t.expectedTime}: {vuln.remediation.estimatedTime}</Text>
                    )}
                    {vuln.remediation.references && vuln.remediation.references.length > 0 && (
                      <Text style={styles.refText}>{t.reference}: {vuln.remediation.references.join(', ')}</Text>
                    )}
                  </View>
                )}
              </View>
            ))}
          </View>
        )}

        <Text style={styles.footer}>
          {t.footer}
        </Text>
      </Page>
    </Document>
  )
}

// ============================================================
// 운영명세서(OP_STATEMENT) PDF 템플릿
// ============================================================

const opStyles = StyleSheet.create({
  page: {
    padding: 40,
    fontFamily: 'NanumGothic',
    fontSize: 10,
    lineHeight: 1.5,
  },
  header: {
    marginBottom: 20,
    borderBottom: '2px solid #0F3460',
    paddingBottom: 10,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#0F3460',
  },
  subtitle: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 5,
  },
  section: {
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#0F3460',
    marginBottom: 8,
    paddingBottom: 4,
    borderBottom: '1px solid #E5E7EB',
  },
  row: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  label: {
    width: 100,
    fontWeight: 'bold',
    color: '#374151',
  },
  value: {
    flex: 1,
    color: '#1F2937',
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
    paddingVertical: 3,
    borderBottom: '1px solid #F3F4F6',
  },
  domainCard: {
    marginBottom: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 4,
    backgroundColor: '#FAFAFA',
  },
  domainHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
    paddingBottom: 4,
    borderBottom: '1px solid #E5E7EB',
  },
  domainName: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#0F3460',
  },
  domainRate: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#059669',
  },
  controlRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 3,
    paddingLeft: 8,
  },
  controlStatus: {
    padding: '2 6',
    borderRadius: 4,
    fontSize: 7,
    fontWeight: 'bold',
    marginRight: 6,
    minWidth: 40,
    textAlign: 'center',
  },
  controlName: {
    fontSize: 9,
    color: '#1F2937',
    flex: 1,
  },
  controlMeta: {
    fontSize: 8,
    color: '#9CA3AF',
  },
  badgeGreen: {
    backgroundColor: '#D1FAE5',
    color: '#065F46',
  },
  badgeYellow: {
    backgroundColor: '#FEF3C7',
    color: '#92400E',
  },
  badgeRed: {
    backgroundColor: '#FEE2E2',
    color: '#991B1B',
  },
  badgeBlue: {
    backgroundColor: '#DBEAFE',
    color: '#1E40AF',
  },
  badgeCyan: {
    backgroundColor: '#CFFAFE',
    color: '#0E7490',
  },
  footer: {
    position: 'absolute',
    bottom: 30,
    left: 40,
    right: 40,
    textAlign: 'center',
    color: '#9CA3AF',
    fontSize: 8,
    borderTop: '1px solid #E5E7EB',
    paddingTop: 10,
  },
});

interface OpStatementData {
  title: string;
  companyName: string;
  documentVersion: string;
  reviewer: string;
  auditDate: string;
  scope: string;
  overallStatus: string;
  implementationRate: number;
  totalControls: number;
  compliantControls: number;
  domains: Array<{
    domainName: string;
    implementationRate: number;
    status: string;
    totalControls: number;
    controls: Array<{
      name: string;
      standard: string;
      status: string;
      evidence: string;
      responsiblePerson: string;
      findings: Array<{ title: string; severity: string }>;
    }>;
  }>;
}

const StatusBadge = ({ status }: { status: string }) => {
  let style;
  switch (status) {
    case '이행': case '이행완료': style = opStyles.badgeGreen; break;
    case '문서화': case '수립': style = opStyles.badgeBlue; break;
    case '모니터링': style = opStyles.badgeYellow; break;
    case '개선': case '개선필요': style = opStyles.badgeRed; break;
    default: style = opStyles.badgeCyan;
  }
  return <Text style={[opStyles.controlStatus, style]}>{status}</Text>;
};

export function OpStatementPDF({ data }: { data: OpStatementData }) {
  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' });
  };

  return (
    <Document>
      <Page size="A4" style={opStyles.page}>
        <View style={opStyles.header}>
          <Text style={opStyles.title}>{data.title}</Text>
          <Text style={opStyles.subtitle}>CERTLAB AI Inc. - ISMS-P 운영 현황</Text>
        </View>

        <View style={opStyles.section}>
          <Text style={opStyles.sectionTitle}>기본 정보</Text>
          <View style={opStyles.row}><Text style={opStyles.label}>기업/조직</Text><Text style={opStyles.value}>{data.companyName}</Text></View>
          <View style={opStyles.row}><Text style={opStyles.label}>문서 버전</Text><Text style={opStyles.value}>{data.documentVersion}</Text></View>
          <View style={opStyles.row}><Text style={opStyles.label}>검토자</Text><Text style={opStyles.value}>{data.reviewer}</Text></View>
          <View style={opStyles.row}><Text style={opStyles.label}>진단 일자</Text><Text style={opStyles.value}>{formatDate(data.auditDate)}</Text></View>
          <View style={opStyles.row}><Text style={opStyles.label}>점검 범위</Text><Text style={opStyles.value}>{data.scope}</Text></View>
        </View>

        <View style={opStyles.section}>
          <Text style={opStyles.sectionTitle}>종합 현황</Text>
          <View style={{ backgroundColor: '#F0F9FF', padding: 12, borderRadius: 4, marginTop: 4 }}>
            <View style={opStyles.summaryRow}>
              <Text>전체 통제항목</Text>
              <Text style={{ fontWeight: 'bold' }}>{data.totalControls}개</Text>
            </View>
            <View style={opStyles.summaryRow}>
              <Text>준수 항목</Text>
              <Text style={{ fontWeight: 'bold', color: '#059669' }}>{data.compliantControls}개</Text>
            </View>
            <View style={opStyles.summaryRow}>
              <Text>개선 필요 항목</Text>
              <Text style={{ fontWeight: 'bold', color: '#DC2626' }}>{data.totalControls - data.compliantControls}개</Text>
            </View>
            <View style={opStyles.summaryRow}>
              <Text>전체 이행율</Text>
              <Text style={{ fontWeight: 'bold', color: '#0F3460' }}>{data.implementationRate}%</Text>
            </View>
            <View style={opStyles.summaryRow}>
              <Text>종합 평가</Text>
              <Text style={{
                fontWeight: 'bold',
                color: data.overallStatus === '양호' ? '#059669' : data.overallStatus === '보통' ? '#D97706' : '#DC2626',
              }}>{data.overallStatus}</Text>
            </View>
          </View>
        </View>

        <View style={opStyles.section}>
          <Text style={opStyles.sectionTitle}>영역별 운영 현황</Text>
          {data.domains.map((domain, idx) => (
            <View key={idx} style={opStyles.domainCard} wrap={false}>
              <View style={opStyles.domainHeader}>
                <Text style={opStyles.domainName}>{domain.domainName} ({domain.totalControls}개 항목)</Text>
                <Text style={opStyles.domainRate}>{domain.implementationRate}%</Text>
              </View>
              {domain.controls.map((ctl, cIdx) => (
                <View key={cIdx} style={opStyles.controlRow}>
                  <StatusBadge status={ctl.status} />
                  <Text style={opStyles.controlName}>{ctl.name}</Text>
                  <Text style={opStyles.controlMeta}>{ctl.responsiblePerson}</Text>
                </View>
              ))}
              {domain.controls.filter(c => c.findings.length > 0).length > 0 && (
                <View style={{ marginTop: 4, paddingLeft: 8 }}>
                  <Text style={{ fontSize: 7, color: '#DC2626', fontWeight: 'bold' }}>
                    미흡 항목: {domain.controls.filter(c => c.findings.length > 0).map(c => c.name).join(', ')}
                  </Text>
                </View>
              )}
            </View>
          ))}
        </View>

        <Text style={opStyles.footer}>
          본 운영명세서는 CERTLAB AI Inc. 보안 진단 플랫폼에서 자동으로 생성되었습니다.
          주기적인 검토 및 업데이트가 필요합니다.
        </Text>
      </Page>
    </Document>
  );
}
