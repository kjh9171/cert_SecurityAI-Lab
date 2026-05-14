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
  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr)
    return date.toLocaleDateString('ko-KR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
  }

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.title}>CERTLAB AI Inc.</Text>
          <Text style={styles.subtitle}>보안 취약점 진단 보고서</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>기본 정보</Text>
          <View style={styles.row}>
            <Text style={styles.label}>보고서 번호:</Text>
            <Text style={styles.value}>{data.reportId}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>고객명:</Text>
            <Text style={styles.value}>{data.userName}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>기업/조직:</Text>
            <Text style={styles.value}>{data.companyName}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>자산 유형:</Text>
            <Text style={styles.value}>{data.serverType}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>OS:</Text>
            <Text style={styles.value}>{data.osVersion}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>진단 일자:</Text>
            <Text style={styles.value}>{formatDate(data.uploadDate)}</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>진단 요약</Text>
          <View style={styles.summaryBox}>
            <View style={styles.summaryRow}>
              <Text>전체 취약점:</Text>
              <Text style={{ fontWeight: 'bold' }}>{data.totalVulnerabilities}건</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text>CRITICAL:</Text>
              <Text style={styles.critical}>{data.criticalCount}건</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text>HIGH:</Text>
              <Text style={styles.high}>{data.highCount}건</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text>MEDIUM:</Text>
              <Text style={styles.medium}>{data.mediumCount}건</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text>LOW:</Text>
              <Text style={styles.low}>{data.lowCount}건</Text>
            </View>
            {data.zeroDayCount && data.zeroDayCount > 0 ? (
              <View style={styles.summaryRow}>
                <Text>제로데이 취약점:</Text>
                <Text style={{ color: '#DC2626', fontWeight: 'bold' }}>{data.zeroDayCount}건</Text>
              </View>
            ) : null}
            <View style={{ marginTop: 10, borderTop: '1px solid #BFDBFE', paddingTop: 10 }}>
              <View style={styles.summaryRow}>
                <Text>위험도:</Text>
                <Text style={{ fontWeight: 'bold', color: '#0F3460' }}>{data.riskLevel || 'N/A'}</Text>
              </View>
              <View style={styles.summaryRow}>
                <Text>준수율:</Text>
                <Text style={{ fontWeight: 'bold', color: '#0F3460' }}>{data.complianceScore || data.ismsCompliance}%</Text>
              </View>
            </View>
          </View>
        </View>

        {data.recommendations && data.recommendations.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>우선 권고사항</Text>
            {data.recommendations.map((rec, idx) => (
              <View key={idx} style={[styles.remedyBox, { marginBottom: 6 }]}>
                <Text style={styles.remedyTitle}>
                  [{rec.priority || '권고'}]{rec.category ? ` ${rec.category}` : ''}
                </Text>
                <Text style={styles.remedyAction}>{rec.action}</Text>
                {rec.impact && <Text style={styles.refText}>영향: {rec.impact}</Text>}
                {rec.estimatedEffort && <Text style={styles.refText}>예상 기간: {rec.estimatedEffort}</Text>}
              </View>
            ))}
          </View>
        )}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>취약점 상세 ({data.vulnerabilities.length}건)</Text>
          {data.vulnerabilities.map((vuln, idx) => (
            <View key={idx} style={styles.vulnCard}>
              <View style={styles.vulnHeader}>
                <SeverityBadge severity={vuln.severity} />
                {vuln.cveId && <Text style={styles.cveBadge}>{vuln.cveId}</Text>}
                {vuln.category && <Text style={{ fontSize: 8, color: '#6B7280' }}>[{vuln.category}]</Text>}
              </View>
              <Text style={styles.vulnTitle}>{vuln.title}</Text>
              <Text style={styles.vulnDesc}>{vuln.description}</Text>
              {vuln.impact && <Text style={styles.refText}>영향: {vuln.impact}</Text>}
              {vuln.evidence && (
                <View style={styles.evidenceBox}>
                  <Text style={{ fontWeight: 'bold', marginBottom: 2 }}>판정 근거</Text>
                  <Text>{vuln.evidence}</Text>
                </View>
              )}
              {vuln.remediation?.action && (
                <View style={styles.remedyBox}>
                  <Text style={styles.remedyTitle}>권고 조치</Text>
                  <Text style={styles.remedyAction}>{vuln.remediation.action}</Text>
                  {vuln.remediation.steps && vuln.remediation.steps.length > 0 && (
                    <View style={{ marginTop: 3 }}>
                      <Text style={{ fontSize: 8, fontWeight: 'bold', color: '#059669', marginBottom: 2 }}>가이드</Text>
                      {vuln.remediation.steps.map((step, sIdx) => (
                        <Text key={sIdx} style={styles.stepItem}>{sIdx + 1}. {step}</Text>
                      ))}
                    </View>
                  )}
                  {vuln.remediation.estimatedTime && (
                    <Text style={styles.refText}>예상 시간: {vuln.remediation.estimatedTime}</Text>
                  )}
                  {vuln.remediation.references && vuln.remediation.references.length > 0 && (
                    <Text style={styles.refText}>참고: {vuln.remediation.references.join(', ')}</Text>
                  )}
                </View>
              )}
            </View>
          ))}
        </View>

        {data.zeroDayVulns && data.zeroDayVulns.length > 0 && (
          <View wrap={false} style={styles.section}>
            <Text style={[styles.sectionTitle, { color: '#DC2626' }]}>제로데이 취약점 ({data.zeroDayVulns.length}건)</Text>
            {data.zeroDayVulns.map((vuln, idx) => (
              <View key={idx} style={[styles.vulnCard, { borderColor: '#FCA5A5' }]}>
                <View style={styles.vulnHeader}>
                  <SeverityBadge severity={vuln.severity} />
                  <Text style={styles.zeroDayBadge}>제로데이</Text>
                  {vuln.cveId && <Text style={styles.cveBadge}>{vuln.cveId}</Text>}
                </View>
                <Text style={styles.vulnTitle}>{vuln.title}</Text>
                <Text style={styles.vulnDesc}>{vuln.description}</Text>
                {vuln.impact && <Text style={styles.refText}>영향: {vuln.impact}</Text>}
                {vuln.evidence && (
                  <View style={styles.evidenceBox}>
                    <Text style={{ fontWeight: 'bold', marginBottom: 2 }}>판정 근거</Text>
                    <Text>{vuln.evidence}</Text>
                  </View>
                )}
                {vuln.remediation?.action && (
                  <View style={styles.remedyBox}>
                    <Text style={styles.remedyTitle}>권고 조치</Text>
                    <Text style={styles.remedyAction}>{vuln.remediation.action}</Text>
                    {vuln.remediation.steps && vuln.remediation.steps.length > 0 && (
                      <View style={{ marginTop: 3 }}>
                        <Text style={{ fontSize: 8, fontWeight: 'bold', color: '#059669', marginBottom: 2 }}>가이드</Text>
                        {vuln.remediation.steps.map((step, sIdx) => (
                          <Text key={sIdx} style={styles.stepItem}>{sIdx + 1}. {step}</Text>
                        ))}
                      </View>
                    )}
                    {vuln.cvssScore && <Text style={styles.refText}>CVSS: {vuln.cvssScore}</Text>}
                    {vuln.remediation.estimatedTime && (
                      <Text style={styles.refText}>예상 시간: {vuln.remediation.estimatedTime}</Text>
                    )}
                    {vuln.remediation.references && vuln.remediation.references.length > 0 && (
                      <Text style={styles.refText}>참고: {vuln.remediation.references.join(', ')}</Text>
                    )}
                  </View>
                )}
              </View>
            ))}
          </View>
        )}

        <Text style={styles.footer}>
          본 보고서는 CERTLAB AI Inc. 보안 진단 플랫폼에서 자동으로 생성되었습니다.
          보고서 내용에 대한 법적 책임은 작성자에게 있습니다.
        </Text>
      </Page>
    </Document>
  )
}
