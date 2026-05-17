/**
 * 갭분석 결과 전용 PDF 컴포넌트
 * @react-pdf/renderer 기반
 */

import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  Font,
} from '@react-pdf/renderer';

Font.register({
  family: 'NanumGothic',
  src: 'https://fonts.gstatic.com/s/nanumgothic/v21/PN_3Rfi-oW3h1wQRg7SOY6w.woff2',
});

const styles = StyleSheet.create({
  page: { padding: 40, fontFamily: 'NanumGothic', fontSize: 10, lineHeight: 1.5 },
  header: { marginBottom: 20, borderBottom: '2px solid #0F3460', paddingBottom: 10 },
  title: { fontSize: 20, fontWeight: 'bold', color: '#0F3460' },
  subtitle: { fontSize: 12, color: '#6B7280', marginTop: 5 },
  section: { marginBottom: 15 },
  sectionTitle: { fontSize: 14, fontWeight: 'bold', color: '#0F3460', marginBottom: 8, paddingBottom: 4, borderBottom: '1px solid #E5E7EB' },
  row: { flexDirection: 'row', marginBottom: 4 },
  label: { width: 120, fontWeight: 'bold', color: '#374151' },
  value: { flex: 1, color: '#1F2937' },
  footer: { position: 'absolute', bottom: 30, left: 40, right: 40, textAlign: 'center', color: '#9CA3AF', fontSize: 8, borderTop: '1px solid #E5E7EB', paddingTop: 10 },
  summaryBox: { backgroundColor: '#F0F9FF', padding: 15, borderRadius: 8, marginTop: 10 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 5 },
  critical: { color: '#DC2626', fontWeight: 'bold' },
  high: { color: '#EA580C', fontWeight: 'bold' },
  medium: { color: '#D97706', fontWeight: 'bold' },
  low: { color: '#059669', fontWeight: 'bold' },
  card: { marginBottom: 10, padding: 10, borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 4 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 6, gap: 6 },
  badge: { padding: '2 6', borderRadius: 4, fontSize: 8, fontWeight: 'bold' },
  badgeRed: { backgroundColor: '#FEE2E2', color: '#DC2626' },
  badgeOrange: { backgroundColor: '#FFEDD5', color: '#EA580C' },
  badgeYellow: { backgroundColor: '#FEF3C7', color: '#D97706' },
  badgeGreen: { backgroundColor: '#D1FAE5', color: '#059669' },
  badgeBlue: { backgroundColor: '#DBEAFE', color: '#1E40AF' },
  badgeCyan: { backgroundColor: '#CFFAFE', color: '#0E7490' },
  cardTitle: { fontSize: 11, fontWeight: 'bold', color: '#1F2937', marginBottom: 4 },
  cardDesc: { fontSize: 9, color: '#4B5563', marginBottom: 6 },
  textBox: { backgroundColor: '#FEF3C7', padding: 8, borderRadius: 4, marginBottom: 6, fontSize: 8, color: '#92400E' },
  actionBox: { backgroundColor: '#F0FDF4', padding: 8, borderRadius: 4, marginBottom: 4 },
  actionTitle: { fontSize: 9, fontWeight: 'bold', color: '#059669', marginBottom: 3 },
  actionText: { fontSize: 9, color: '#1F2937', marginBottom: 3 },
  coverPage: { padding: 0, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', backgroundColor: '#0F172A', color: '#F8FAFC' },
  coverTitle: { fontSize: 42, fontWeight: 'bold', marginBottom: 10, color: '#22D3EE' },
  coverSubtitle: { fontSize: 18, color: '#94A3B8', marginBottom: 60 },
  coverInfo: { borderTop: '1px solid #334155', paddingTop: 30, width: '60%' },
  coverRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  coverLabel: { color: '#64748B', fontSize: 12 },
  coverValue: { color: '#F8FAFC', fontSize: 12, fontWeight: 'bold' },
  riskMeter: { height: 10, backgroundColor: '#E2E8F0', borderRadius: 5, marginTop: 10, overflow: 'hidden', flexDirection: 'row' },
  riskValue: { height: '100%', borderRadius: 5 },
  executiveBox: { padding: 20, backgroundColor: '#F8FAFC', borderRadius: 12, border: '1px solid #E2E8F0', marginBottom: 20 },
  table: { width: '100%', borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 4, marginBottom: 10 },
  tableHeader: { flexDirection: 'row', backgroundColor: '#F1F5F9', padding: 6, borderBottomWidth: 1, borderBottomColor: '#E5E7EB' },
  tableRow: { flexDirection: 'row', padding: 6, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  th: { fontSize: 8, fontWeight: 'bold', color: '#374151', flex: 1 },
  td: { fontSize: 8, color: '#1F2937', flex: 1 },
});

interface GapAnalysisPDFData {
  companyName: string;
  reportDate: string;
  year: number;
  summary: {
    totalControls: number;
    compliantCount: number;
    partialCount: number;
    nonCompliantCount: number;
    nACount: number;
    implementationRate: number;
    overallRiskLevel: string;
    criticalGaps: number;
    highGaps: number;
    mediumGaps: number;
    lowGaps: number;
  };
  complianceMatrix: Array<{
    itemId: string;
    field: string;
    item: string;
    detail: string;
    description: string;
    currentStatus: string;
    assessment: string;
    operationDetail?: string;
    nonSelectReason?: string;
    relatedDocs?: string;
  }>;
  riskAssessments: Array<{
    gapId: string;
    controlItem: string;
    requirement: string;
    likelihood: string;
    impact: string;
    riskScore: number;
    category: string;
    notes?: string;
  }>;
  actionItems: Array<{
    id: string;
    controlItem: string;
    category: string;
    type: string;
    title: string;
    description: string;
    assignedTo: string;
    dueDate: string;
    priority: number;
    riskCategory: string;
    evidenceRequired: string[];
  }>;
  aiAnalysis?: string;
}

const getBadgeStyle = (category: string) => {
  switch (category) {
    case 'CRITICAL': return [styles.badge, styles.badgeRed];
    case 'HIGH': return [styles.badge, styles.badgeOrange];
    case 'MEDIUM': return [styles.badge, styles.badgeYellow];
    case 'LOW': return [styles.badge, styles.badgeGreen];
    case 'Compliant': return [styles.badge, styles.badgeGreen];
    case 'Partial': return [styles.badge, styles.badgeYellow];
    case 'Non-Compliant': return [styles.badge, styles.badgeRed];
    case 'N/A': return [styles.badge, styles.badgeCyan];
    default: return [styles.badge, styles.badgeBlue];
  }
};

const getRiskColor = (level: string) => {
  switch (level) {
    case 'CRITICAL': return '#DC2626';
    case 'HIGH': return '#EA580C';
    case 'MEDIUM': return '#D97706';
    case 'LOW': return '#059669';
    default: return '#64748B';
  }
};

export function GapAnalysisPDF({ data }: { data: GapAnalysisPDFData }) {
  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' });
  };

  const riskScore = data.summary.criticalGaps * 25 + data.summary.highGaps * 15 + data.summary.mediumGaps * 5;
  const normalizedRisk = Math.min(100, riskScore);

  return (
    <Document>
      {/* 표지 */}
      <Page size="A4" style={styles.coverPage}>
        <View style={{ alignItems: 'center' }}>
          <Text style={styles.coverTitle}>CERTLAB AI</Text>
          <Text style={styles.coverSubtitle}>ISMS-P Gap Analysis Report</Text>
          <View style={styles.coverInfo}>
            <View style={styles.coverRow}>
              <Text style={styles.coverLabel}>기업/조직</Text>
              <Text style={styles.coverValue}>{data.companyName}</Text>
            </View>
            <View style={styles.coverRow}>
              <Text style={styles.coverLabel}>진단 연도</Text>
              <Text style={styles.coverValue}>{data.year}</Text>
            </View>
            <View style={styles.coverRow}>
              <Text style={styles.coverLabel}>진단 일자</Text>
              <Text style={styles.coverValue}>{formatDate(data.reportDate)}</Text>
            </View>
            <View style={styles.coverRow}>
              <Text style={styles.coverLabel}>이행율</Text>
              <Text style={styles.coverValue}>{data.summary.implementationRate}%</Text>
            </View>
          </View>
        </View>
        <Text style={{ position: 'absolute', bottom: 40, color: '#475569', fontSize: 10 }}>
          Powered by CERTLAB AI Security Engine
        </Text>
      </Page>

      {/* 경영진 요약 */}
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.title}>EXECUTIVE SUMMARY</Text>
          <Text style={styles.subtitle}>경영진 요약 보고</Text>
        </View>

        <View style={styles.executiveBox}>
          <Text style={{ fontSize: 14, fontWeight: 'bold', color: '#1E293B', marginBottom: 15 }}>종합 보안 상태 평가</Text>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View>
              <Text style={{ fontSize: 10, color: '#64748B' }}>종합 위험도</Text>
              <Text style={{ fontSize: 24, fontWeight: 'bold', color: getRiskColor(data.summary.overallRiskLevel) }}>
                {data.summary.overallRiskLevel}
              </Text>
            </View>
            <View style={{ textAlign: 'right' }}>
              <Text style={{ fontSize: 10, color: '#64748B' }}>이행율</Text>
              <Text style={{ fontSize: 24, fontWeight: 'bold', color: '#0F172A' }}>
                {data.summary.implementationRate}%
              </Text>
            </View>
          </View>
          <View style={styles.riskMeter}>
            <View style={[styles.riskValue, { width: `${normalizedRisk}%`, backgroundColor: getRiskColor(data.summary.overallRiskLevel) }]} />
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 5 }}>
            <Text style={{ fontSize: 8, color: '#94A3B8' }}>낮음</Text>
            <Text style={{ fontSize: 8, color: '#94A3B8' }}>높음</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>진단 요약</Text>
          <View style={styles.summaryBox}>
            <View style={styles.summaryRow}>
              <Text>전체 통제항목:</Text>
              <Text style={{ fontWeight: 'bold' }}>{data.summary.totalControls}개</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text>준수 (Compliant):</Text>
              <Text style={styles.low}>{data.summary.compliantCount}개</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text>부분 준수 (Partial):</Text>
              <Text style={styles.medium}>{data.summary.partialCount}개</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text>미준수 (Non-Compliant):</Text>
              <Text style={styles.critical}>{data.summary.nonCompliantCount}개</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text>해당없음 (N/A):</Text>
              <Text style={{ color: '#64748B', fontWeight: 'bold' }}>{data.summary.nACount}개</Text>
            </View>
            <View style={{ marginTop: 10, borderTop: '1px solid #BFDBFE', paddingTop: 10 }}>
              <View style={styles.summaryRow}>
                <Text>CRITICAL Gap:</Text>
                <Text style={styles.critical}>{data.summary.criticalGaps}개</Text>
              </View>
              <View style={styles.summaryRow}>
                <Text>HIGH Gap:</Text>
                <Text style={styles.high}>{data.summary.highGaps}개</Text>
              </View>
              <View style={styles.summaryRow}>
                <Text>MEDIUM Gap:</Text>
                <Text style={styles.medium}>{data.summary.mediumGaps}개</Text>
              </View>
            </View>
          </View>
        </View>

        {data.aiAnalysis && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>AI 분석 결과</Text>
            <View style={{ backgroundColor: '#F1F5F9', padding: 15, borderRadius: 8 }}>
              <Text style={{ fontSize: 10, color: '#334155', lineHeight: 1.6 }}>
                {data.aiAnalysis}
              </Text>
            </View>
          </View>
        )}

        <Text style={styles.footer}>
          본 보고서는 CERTLAB AI Inc. 보안 진단 플랫폼에서 자동으로 생성되었습니다.
          보고서 내용에 대한 법적 책임은 작성자에게 있습니다.
        </Text>
      </Page>

      {/* 준수 현황 상세 */}
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.title}>Part 1: 준수 현황 상세</Text>
          <Text style={styles.subtitle}>인증 기준 대비 진단 결과</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>통제항목별 평가</Text>
          {data.complianceMatrix.map((item, idx) => (
            <View key={idx} style={styles.card} wrap={false}>
              <View style={styles.cardHeader}>
                <View style={getBadgeStyle(item.assessment)}>
                  <Text>{item.assessment}</Text>
                </View>
                <Text style={{ fontSize: 8, color: '#6B7280' }}>[{item.field}]</Text>
              </View>
              <Text style={styles.cardTitle}>{item.item} - {item.detail}</Text>
              <Text style={styles.cardDesc}>{item.description}</Text>
              <View style={{ flexDirection: 'row', gap: 10, fontSize: 8 }}>
                <Text style={{ color: '#6B7280' }}>운영여부: {item.currentStatus}</Text>
                {item.operationDetail && <Text style={{ color: '#059669' }}>운영현황: {item.operationDetail}</Text>}
              </View>
              {item.nonSelectReason && (
                <View style={[styles.textBox, { marginTop: 4 }]}>
                  <Text>미선택 사유: {item.nonSelectReason}</Text>
                </View>
              )}
              {item.relatedDocs && (
                <Text style={{ fontSize: 8, color: '#6B7280', marginTop: 3 }}>관련문서: {item.relatedDocs}</Text>
              )}
            </View>
          ))}
        </View>

        <Text style={styles.footer}>
          본 보고서는 CERTLAB AI Inc. 보안 진단 플랫폼에서 자동으로 생성되었습니다.
        </Text>
      </Page>

      {/* 위험 평가 */}
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.title}>Part 2: 위험 평가</Text>
          <Text style={styles.subtitle}>Gap 항목별 위험도 분석 (Likelihood × Impact)</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>위험 항목 목록</Text>
          {data.riskAssessments.map((risk, idx) => (
            <View key={idx} style={styles.card} wrap={false}>
              <View style={styles.cardHeader}>
                <View style={getBadgeStyle(risk.category)}>
                  <Text>{risk.category}</Text>
                </View>
                <Text style={{ fontSize: 8, color: '#6B7280' }}>{risk.gapId}</Text>
                <Text style={{ fontSize: 8, color: '#DC2626', fontWeight: 'bold' }}>Risk Score: {risk.riskScore}</Text>
              </View>
              <Text style={styles.cardTitle}>{risk.controlItem}</Text>
              <Text style={styles.cardDesc}>{risk.requirement}</Text>
              <View style={{ flexDirection: 'row', gap: 10, fontSize: 8 }}>
                <Text style={{ color: '#6B7280' }}>발생가능성: {risk.likelihood}</Text>
                <Text style={{ color: '#6B7280' }}>영향도: {risk.impact}</Text>
              </View>
              {risk.notes && (
                <View style={[styles.textBox, { marginTop: 4 }]}>
                  <Text>비고: {risk.notes}</Text>
                </View>
              )}
            </View>
          ))}
        </View>

        <Text style={styles.footer}>
          본 보고서는 CERTLAB AI Inc. 보안 진단 플랫폼에서 자동으로 생성되었습니다.
        </Text>
      </Page>

      {/* 개선 계획 */}
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.title}>Part 3: 개선 계획</Text>
          <Text style={styles.subtitle}>위험 항목별 개선 조치 계획</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>개선 조치 목록</Text>
          {data.actionItems.map((action, idx) => (
            <View key={idx} style={styles.card} wrap={false}>
              <View style={styles.cardHeader}>
                <View style={getBadgeStyle(action.riskCategory)}>
                  <Text>{action.riskCategory}</Text>
                </View>
                <Text style={{ fontSize: 8, color: '#6B7280' }}>우선순위: {action.priority}</Text>
                <Text style={{ fontSize: 8, color: '#6B7280' }}>{action.id}</Text>
              </View>
              <Text style={styles.cardTitle}>{action.title}</Text>
              <Text style={styles.cardDesc}>{action.description}</Text>
              <View style={{ flexDirection: 'row', gap: 10, fontSize: 8, marginBottom: 4 }}>
                <Text style={{ color: '#6B7280' }}>담당: {action.assignedTo}</Text>
                <Text style={{ color: '#6B7280' }}>기한: {action.dueDate}</Text>
              </View>
              <View style={{ flexDirection: 'row', gap: 10, fontSize: 8 }}>
                <Text style={{ color: '#6B7280' }}>카테고리: {action.category}</Text>
                <Text style={{ color: '#6B7280' }}>유형: {action.type}</Text>
              </View>
              {action.evidenceRequired.length > 0 && (
                <View style={[styles.actionBox, { marginTop: 4 }]}>
                  <Text style={styles.actionTitle}>필요 증적자료</Text>
                  {action.evidenceRequired.map((ev, eIdx) => (
                    <Text key={eIdx} style={styles.actionText}>• {ev}</Text>
                  ))}
                </View>
              )}
            </View>
          ))}
        </View>

        <Text style={styles.footer}>
          본 보고서는 CERTLAB AI Inc. 보안 진단 플랫폼에서 자동으로 생성되었습니다.
        </Text>
      </Page>
    </Document>
  );
}
