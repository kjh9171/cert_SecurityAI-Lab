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
  table: {
    marginTop: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#F3F4F6',
    padding: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  tableHeaderCell: {
    fontSize: 9,
    fontWeight: 'bold',
    color: '#374151',
  },
  tableRow: {
    flexDirection: 'row',
    padding: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  tableCell: {
    fontSize: 9,
    color: '#1F2937',
  },
  col1: { width: 80 },
  col2: { width: 150 },
  col3: { width: 70 },
  col4: { width: 60 },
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

interface Vulnerability {
  id: string
  title: string
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW'
  description: string
  recommendation: string
  ismsControl: string
  isoControl: string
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
  ismsCompliance: number
  isoCompliance: number
  vulnerabilities: Vulnerability[]
  aiAnalysis?: string
}

interface AuditReportPDFProps {
  data: ReportData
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

  const getSeverityStyle = (severity: string) => {
    switch (severity) {
      case 'CRITICAL': return styles.critical
      case 'HIGH': return styles.high
      case 'MEDIUM': return styles.medium
      case 'LOW': return styles.low
      default: return {}
    }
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
            <Text style={styles.label}>서버 유형:</Text>
            <Text style={styles.value}>{data.serverType}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>OS 버전:</Text>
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
              <Text>🔴 CRITICAL:</Text>
              <Text style={styles.critical}>{data.criticalCount}건</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text>🟠 HIGH:</Text>
              <Text style={styles.high}>{data.highCount}건</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text>🟡 MEDIUM:</Text>
              <Text style={styles.medium}>{data.mediumCount}건</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text>🟢 LOW:</Text>
              <Text style={styles.low}>{data.lowCount}건</Text>
            </View>
            <View style={{ marginTop: 10, borderTop: '1px solid #BFDBFE', paddingTop: 10 }}>
              <View style={styles.summaryRow}>
                <Text>ISMS-P 준수율:</Text>
                <Text style={{ fontWeight: 'bold', color: '#0F3460' }}>{data.ismsCompliance}%</Text>
              </View>
              <View style={styles.summaryRow}>
                <Text>ISO 27001 준수율:</Text>
                <Text style={{ fontWeight: 'bold', color: '#0F3460' }}>{data.isoCompliance}%</Text>
              </View>
            </View>
          </View>
        </View>

        {data.aiAnalysis && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>AI 분석 결과</Text>
            <Text style={{ color: '#1F2937', lineHeight: 1.6 }}>{data.aiAnalysis}</Text>
          </View>
        )}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>취약점 상세</Text>
          <View style={styles.table}>
            <View style={styles.tableHeader}>
              <Text style={[styles.tableHeaderCell, styles.col1]}>심각도</Text>
              <Text style={[styles.tableHeaderCell, styles.col2]}>취약점명</Text>
              <Text style={[styles.tableHeaderCell, styles.col3]}>ISMS-P</Text>
              <Text style={[styles.tableHeaderCell, styles.col4]}>ISO</Text>
            </View>
            {data.vulnerabilities.map((vuln, index) => (
              <View key={index} style={styles.tableRow}>
                <Text style={[styles.tableCell, styles.col1, getSeverityStyle(vuln.severity)]}>
                  {vuln.severity}
                </Text>
                <Text style={[styles.tableCell, styles.col2]}>{vuln.title}</Text>
                <Text style={[styles.tableCell, styles.col3]}>{vuln.ismsControl}</Text>
                <Text style={[styles.tableCell, styles.col4]}>{vuln.isoControl}</Text>
              </View>
            ))}
          </View>
        </View>

        <Text style={styles.footer}>
          본 보고서는 CERTLAB AI Inc. 보안 진단 플랫폼에서 자동으로 생성되었습니다.
          보고서 내용에 대한 법적 책임은 작성자에게 있습니다.
        </Text>
      </Page>
    </Document>
  )
}