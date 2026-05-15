import { Document, Page, Text, View, StyleSheet, Font } from '@react-pdf/renderer';

Font.register({
  family: 'NotoSansKR',
  fontStyle: 'normal',
  fontWeight: 'normal',
  src: 'https://fonts.gstatic.com/ea/notosanskr/v2/NotoSansKR-Regular.otf',
});

Font.register({
  family: 'NotoSansKR',
  fontStyle: 'normal',
  fontWeight: 'bold',
  src: 'https://fonts.gstatic.com/ea/notosanskr/v2/NotoSansKR-Bold.otf',
});

const styles = StyleSheet.create({
  page: {
    padding: 40,
    fontFamily: 'NotoSansKR',
    fontSize: 10,
    color: '#1a1a1a',
  },
  header: {
    marginBottom: 20,
    borderBottom: '2px solid #0ea5e9',
    paddingBottom: 10,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#0ea5e9',
    marginBottom: 5,
  },
  subtitle: {
    fontSize: 10,
    color: '#64748b',
  },
  section: {
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#0ea5e9',
    marginBottom: 8,
    padding: '5px 10px',
    backgroundColor: '#0ea5e910',
    borderRadius: 4,
  },
  infoGrid: {
    display: 'flex',
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 10,
  },
  infoItem: {
    width: '50%',
    marginBottom: 5,
    display: 'flex',
    flexDirection: 'row',
  },
  infoLabel: {
    width: '30%',
    color: '#64748b',
    fontSize: 9,
  },
  infoValue: {
    width: '70%',
    fontWeight: 'bold',
    fontSize: 9,
  },
  table: {
    width: '100%',
    border: '1px solid #e2e8f0',
  },
  tableHeader: {
    display: 'flex',
    flexDirection: 'row',
    backgroundColor: '#0ea5e920',
    borderBottom: '1px solid #e2e8f0',
    padding: '6px 8px',
    fontWeight: 'bold',
    fontSize: 8,
  },
  tableRow: {
    display: 'flex',
    flexDirection: 'row',
    borderBottom: '1px solid #e2e8f0',
    padding: '6px 8px',
    fontSize: 8,
  },
  col1: { width: '25%' },
  col2: { width: '15%' },
  col3: { width: '12%' },
  col4: { width: '25%' },
  col5: { width: '23%' },
  statusBadge: {
    padding: '2px 6px',
    borderRadius: 3,
    fontSize: 7,
    fontWeight: 'bold',
  },
  footer: {
    position: 'absolute',
    bottom: 30,
    left: 40,
    right: 40,
    borderTop: '1px solid #e2e8f0',
    paddingTop: 10,
    display: 'flex',
    flexDirection: 'row',
    justifyContent: 'space-between',
    fontSize: 8,
    color: '#64748b',
  },
  summaryBox: {
    padding: 10,
    backgroundColor: '#f8fafc',
    borderRadius: 4,
    border: '1px solid #e2e8f0',
    marginBottom: 10,
  },
  summaryTitle: {
    fontSize: 10,
    fontWeight: 'bold',
    marginBottom: 5,
  },
});

interface UserStatus {
  status: string;
  evidence: string | null;
  note: string | null;
  reviewedAt: Date | string | null;
}

interface ControlItem {
  id: string;
  name: string;
  standard: string | null;
  description: string | null;
  userStatus: UserStatus | null;
}

interface Category {
  id: string;
  name: string;
  description: string | null;
  items: ControlItem[];
}

interface Props {
  categories: Category[];
  userName: string;
  userEmail: string;
  generatedAt: string;
  implRate: number;
}

const getStatusColor = (status: string) => {
  switch (status) {
    case '수립': return { bg: '#dbeafe', color: '#1d4ed8' };
    case '문서화': return { bg: '#cffafe', color: '#0891b2' };
    case '이행': return { bg: '#dcfce7', color: '#16a34a' };
    case '모니터링': return { bg: '#fef9c3', color: '#ca8a04' };
    case '개선': return { bg: '#fee2e2', color: '#dc2626' };
    default: return { bg: '#f1f5f9', color: '#64748b' };
  }
};

export const OperationStatementPDF: React.FC<Props> = ({ categories, userName, userEmail, generatedAt, implRate }) => {
  const totalItems = categories.reduce((s, c) => s + c.items.length, 0);
  const implemented = categories.reduce((s, c) =>
    s + c.items.filter(i => i.userStatus?.status === '이행' || i.userStatus?.status === '문서화').length, 0);

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>ISMS-P 운영명세서</Text>
          <Text style={styles.subtitle}>정보보호관리체계 운영 현황 및 이행 관리</Text>
        </View>

        {/* Basic Info */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>기본 정보</Text>
          <View style={styles.infoGrid}>
            <View style={styles.infoItem}>
              <Text style={styles.infoLabel}>조직/담당자</Text>
              <Text style={styles.infoValue}>{userName}</Text>
            </View>
            <View style={styles.infoItem}>
              <Text style={styles.infoLabel}>이메일</Text>
              <Text style={styles.infoValue}>{userEmail}</Text>
            </View>
            <View style={styles.infoItem}>
              <Text style={styles.infoLabel}>생성일</Text>
              <Text style={styles.infoValue}>{generatedAt}</Text>
            </View>
            <View style={styles.infoItem}>
              <Text style={styles.infoLabel}>전체 이행률</Text>
              <Text style={styles.infoValue}>{implRate}%</Text>
            </View>
          </View>
        </View>

        {/* Summary */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>종합 현황</Text>
          <View style={styles.summaryBox}>
            <Text style={styles.summaryTitle}>통제항목 현황</Text>
            <Text>전체 항목: {totalItems}건 | 이행 완료: {implemented}건 | 진행률: {implRate}%</Text>
          </View>
        </View>

        {/* Categories */}
        {categories.map((cat) => (
          <View key={cat.id} style={styles.section} wrap>
            <Text style={styles.sectionTitle}>{cat.name}</Text>
            <View style={styles.table}>
              <View style={styles.tableHeader}>
                <Text style={styles.col1}>통제항목</Text>
                <Text style={styles.col2}>기준</Text>
                <Text style={styles.col3}>상태</Text>
                <Text style={styles.col4}>증적자료</Text>
                <Text style={styles.col5}>메모</Text>
              </View>
              {cat.items.map((item) => {
                const statusColor = getStatusColor(item.userStatus?.status || '수립');
                return (
                  <View key={item.id} style={styles.tableRow}>
                    <Text style={styles.col1}>{item.name}</Text>
                    <Text style={styles.col2}>{item.standard || '-'}</Text>
                    <Text style={[styles.col3, styles.statusBadge, { backgroundColor: statusColor.bg, color: statusColor.color }]}>
                      {item.userStatus?.status || '수립'}
                    </Text>
                    <Text style={styles.col4}>{item.userStatus?.evidence || '-'}</Text>
                    <Text style={styles.col5}>{item.userStatus?.note || '-'}</Text>
                  </View>
                );
              })}
            </View>
          </View>
        ))}

        {/* Footer */}
        <View style={styles.footer}>
          <Text>본 문서는 CERTLAB AI에서 자동 생성되었습니다.</Text>
          <Text>생성일: {generatedAt}</Text>
        </View>
      </Page>
    </Document>
  );
};

export default OperationStatementPDF;
