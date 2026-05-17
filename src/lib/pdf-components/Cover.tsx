export function Cover({ title, year }: { title: string; year: number }) {
  return (
    <div style={{ textAlign: 'center', padding: '40px' }}>
      <h1 style={{ fontSize: 32, marginBottom: 20 }}>{title}</h1>
      <p style={{ fontSize: 18, color: '#666' }}>년도: {year}</p>
      <div style={{ marginTop: 40, border: '1px solid #ccc', padding: 20 }}>
        <p><strong>범위:</strong> ISMS 인증 기준 준수성 평가</p>
        <p><strong>생성일:</strong> {new Date().toLocaleDateString()}</p>
      </div>
    </div>
  );
}
