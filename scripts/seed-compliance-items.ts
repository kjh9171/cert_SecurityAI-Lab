import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// ISMS-P 102개 통제항목 (관리체계 16, 보호대책 64, 개인정보 22)
const complianceItems = [
  // HO: 관리체계 수립 (16개)
  { code: 'HO-1', category: 'HO', title: '정보보호 관리체계 수립', description: '조직의 정보보호 관리체계를 수립·운영해야 한다.', requirement: '정보보호 방침, 목표, 조직, 책임, 절차 등을 문서화하여 관리체계를 수립하고 운영해야 한다.', order: 1 },
  { code: 'HO-2', category: 'HO', title: '정보보호 조직 운영', description: '정보보호 전담조직을 구성·운영해야 한다.', requirement: '정보보호 책임자와 전담조직을 지정하고, 역할과 책임을 명확히 해야 한다.', order: 2 },
  { code: 'HO-3', category: 'HO', title: '정보보호 예산 확보', description: '정보보호 활동에 필요한 예산을 확보해야 한다.', requirement: '정보보호 투자 계획을 수립하고 필요한 예산을 확보해야 한다.', order: 3 },
  { code: 'HO-4', category: 'HO', title: '정보보호 교육', description: '임직원을 대상으로 정보보호 교육을 실시해야 한다.', requirement: '연 1회 이상 전 직원을 대상으로 정보보호 교육을 실시하고 기록을 유지해야 한다.', order: 4 },
  { code: 'HO-5', category: 'HO', title: '정보보호 위험관리', description: '정보보호 위험을 식별·평가·처리해야 한다.', requirement: '정보보호 위험평가 방법론을 수립하고, 정기적으로 위험을 식별·평가·처리해야 한다.', order: 5 },
  { code: 'HO-6', category: 'HO', title: '정보보호 점검·개선', description: '정보보호 관리체계를 정기적으로 점검하고 개선해야 한다.', requirement: '내부심사, 관리체계 검토 등을 통해 정보보호 관리체계의 적합성·적절성·유효성을 평가하고 개선해야 한다.', order: 6 },
  { code: 'HO-7', category: 'HO', title: '정보보호 문서화', description: '정보보호 관련 문서를 체계적으로 관리해야 한다.', requirement: '정보보호 방침, 절차, 지침, 기록 등을 문서화하고 버전 관리를 해야 한다.', order: 7 },
  { code: 'HO-8', category: 'HO', title: '자산관리', description: '정보자산을 식별·분류·관리해야 한다.', requirement: '모든 정보자산을 식별하고, 중요도에 따라 분류하여 관리해야 한다.', order: 8 },
  { code: 'HO-9', category: 'HO', title: '법적·규제 요구사항 관리', description: '관련 법령 및 규제 요구사항을 준수해야 한다.', requirement: '적용 가능한 법령, 규제, 계약상의 요구사항을 식별하고 준수해야 한다.', order: 9 },
  { code: 'HO-10', category: 'HO', title: '내부통제', description: '정보보호 내부통제 활동을 수행해야 한다.', requirement: '정보보호 관련 내부통제 절차를 수립하고 이행 상황을 모니터링해야 한다.', order: 10 },
  { code: 'HO-11', category: 'HO', title: '외부위탁 관리', description: '정보보호 업무를 외부에 위탁할 때 관리해야 한다.', requirement: '외부 위탁 시 보안 요구사항을 계약에 명시하고, 위탁업체의 보안 수준을 관리해야 한다.', order: 11 },
  { code: 'HO-12', category: 'HO', title: '공급망 보안관리', description: '공급망의 정보보호 위험을 관리해야 한다.', requirement: '공급업체의 보안 수준을 평가하고, 계약상 보안 요구사항을 관리해야 한다.', order: 12 },
  { code: 'HO-13', category: 'HO', title: '비즈니스 연속성 관리', description: '중단 사건 발생 시 비즈니스 연속성을 보장해야 한다.', requirement: '비즈니스 연속성 계획(BCP)을 수립하고 정기적으로 테스트해야 한다.', order: 13 },
  { code: 'HO-14', category: 'HO', title: '정보보호 거버넌스', description: '최고경영층의 정보보호 리더십을 확보해야 한다.', requirement: '최고경영층이 정보보호 방침을 수립하고, 책임과 권한을 부여해야 한다.', order: 14 },
  { code: 'HO-15', category: 'HO', title: '성과 측정·평가', description: '정보보호 성과를 측정하고 평가해야 한다.', requirement: '정보보호 목표 달성도를 측정하고, 지표를 통해 성과를 평가해야 한다.', order: 15 },
  { code: 'HO-16', category: 'HO', title: '내부심사', description: '정보보호 관리체계에 대한 내부심사를 실시해야 한다.', requirement: '연 1회 이상 내부심사를 실시하고, 부적합 사항에 대한 시정조치를 해야 한다.', order: 16 },

  // PH: 보호대책 (64개)
  { code: 'PH-1', category: 'PH', title: '접근통제 정책', description: '접근통제 정책을 수립·시행해야 한다.', requirement: '정보자산 접근 권한 부여·변경·삭제 절차를 문서화하고 시행해야 한다.', order: 1 },
  { code: 'PH-2', category: 'PH', title: '사용자 접근 관리', description: '사용자 계정 생성·변경·삭제를 관리해야 한다.', requirement: '사용자 계정 lifecycle을 관리하고, 정기적으로 권한을 검토해야 한다.', order: 2 },
  { code: 'PH-3', category: 'PH', title: '특수권한 관리', description: '관리자 권한 등 특수권한을 관리해야 한다.', requirement: '관리자 계정을 최소화하고, 사용 이력을 기록·모니터링해야 한다.', order: 3 },
  { code: 'PH-4', category: 'PH', title: '사용자 비밀인증관리', description: '비밀번호 등 인증정보를 안전하게 관리해야 한다.', requirement: '비밀번호 길이, 복잡성, 주기적 변경 정책을 수립하고 시행해야 한다.', order: 4 },
  { code: 'PH-5', category: 'PH', title: '원격접속 보안', description: '원격접속 시 보안조치를 해야 한다.', requirement: 'VPN, MFA 등 안전한 원격접속 수단을 사용하고, 접속을 기록해야 한다.', order: 5 },
  { code: 'PH-6', category: 'PH', title: '시스템 접근 통제', description: '시스템 접근을 통제해야 한다.', requirement: 'OS, DB, 애플리케이션 등 시스템별 접근통제 조치를 해야 한다.', order: 6 },
  { code: 'PH-7', category: 'PH', title: '네트워크 접근 통제', description: '네트워크 접근을 통제해야 한다.', requirement: '방화벽, IDS/IPS 등 네트워크 접근통제 장비를 운영해야 한다.', order: 7 },
  { code: 'PH-8', category: 'PH', title: '응용프로그램 접근 통제', description: '응용프로그램 접근을 통제해야 한다.', requirement: '웹/어플리케이션 접근 시 인증·인가 절차를 구현해야 한다.', order: 8 },
  { code: 'PH-9', category: 'PH', title: '권한 분리', description: '중요 업무를 권한 분리해야 한다.', requirement: '개발/운영, 요청/승인 등 상충되는 업무를 분리해야 한다.', order: 9 },
  { code: 'PH-10', category: 'PH', title: '보안감사 로그', description: '보안감사 로그를 생성·보관해야 한다.', requirement: '접근, 변경, 오류 등 보안 이벤트를 로그로 기록하고 1년 이상 보관해야 한다.', order: 10 },
  { code: 'PH-11', category: 'PH', title: '로그 모니터링', description: '로그를 정기적으로 모니터링해야 한다.', requirement: '이상 징후를 탐지하고 대응할 수 있도록 로그를 분석·모니터링해야 한다.', order: 11 },
  { code: 'PH-12', category: 'PH', title: '클라이언트 단말 보안', description: '클라이언트 단말의 보안을 관리해야 한다.', requirement: '백신, 패치, 디바이스 제어 등 단말 보안조치를 해야 한다.', order: 12 },
  { code: 'PH-13', category: 'PH', title: '서버 보안', description: '서버의 보안을 관리해야 한다.', requirement: '서버 hardened, 패치관리, 불필요 서비스 차단 등 보안조치를 해야 한다.', order: 13 },
  { code: 'PH-14', category: 'PH', title: '네트워크 보안', description: '네트워크의 보안을 관리해야 한다.', requirement: '네트워크 구간 분리, 암호화, 침입탐지 등 보안조치를 해야 한다.', order: 14 },
  { code: 'PH-15', category: 'PH', title: '데이터베이스 보안', description: '데이터베이스의 보안을 관리해야 한다.', requirement: 'DB 접근통제, 암호화, 감사로그 등 보안조치를 해야 한다.', order: 15 },
  { code: 'PH-16', category: 'PH', title: '웹 애플리케이션 보안', description: '웹 애플리케이션의 보안을 관리해야 한다.', requirement: '입력값 검증, 세션관리, SQL Injection/XSS 방지 등 보안조치를 해야 한다.', order: 16 },
  { code: 'PH-17', category: 'PH', title: '암호화 적용', description: '중요 데이터를 암호화해야 한다.', requirement: '저장 데이터, 전송 데이터에 대해 암호화 조치를 해야 한다.', order: 17 },
  { code: 'PH-18', category: 'PH', title: '키 관리', description: '암호키를 안전하게 관리해야 한다.', requirement: '암호키 생성, 저장, 배포, 교체, 폐기 절차를 관리해야 한다.', order: 18 },
  { code: 'PH-19', category: 'PH', title: '백업', description: '중요 데이터를 정기적으로 백업해야 한다.', requirement: '백업 주기, 보관 기간, 복구 테스트 절차를 수립하고 시행해야 한다.', order: 19 },
  { code: 'PH-20', category: 'PH', title: '복구 관리', description: '백업 데이터의 복구 가능성을 확인해야 한다.', requirement: '정기적으로 복구 테스트를 실시하고 결과를 기록해야 한다.', order: 20 },
  { code: 'PH-21', category: 'PH', title: '악성코드 방어', description: '악성코드로부터 시스템을 보호해야 한다.', requirement: '백신 프로그램 설치, 정기적 업데이트, 실시간 감시를 해야 한다.', order: 21 },
  { code: 'PH-22', category: 'PH', title: '패치 관리', description: '시스템·소프트웨어 패치를 관리해야 한다.', requirement: '보안 패치 적용 절차를 수립하고, 중요 패치는 즉시 적용해야 한다.', order: 22 },
  { code: 'PH-23', category: 'PH', title: '취약점 관리', description: '시스템·애플리케이션 취약점을 관리해야 한다.', requirement: '정기적으로 취약점 스캔을 실시하고, 발견된 취약점을 조치해야 한다.', order: 23 },
  { code: 'PH-24', category: 'PH', title: '보안 테스트', description: '개발·변경 시 보안 테스트를 해야 한다.', requirement: '코드 리뷰, 정적/동적 분석, 침투테스트 등 보안 테스트를 실시해야 한다.', order: 24 },
  { code: 'PH-25', category: 'PH', title: '개발 보안', description: '보안 coding 관행을 적용해야 한다.', requirement: '보안 coding 표준을 수립하고, 개발자에게 교육을 실시해야 한다.', order: 25 },
  { code: 'PH-26', category: 'PH', title: '변경 관리', description: '시스템 변경을 관리해야 한다.', requirement: '변경 요청·승인·테스트·적용·검토 절차를 수립해야 한다.', order: 26 },
  { code: 'PH-27', category: 'PH', title: '설정 관리', description: '시스템 설정을 관리해야 한다.', requirement: 'baseline 설정을 수립하고, 변경 이력을 관리해야 한다.', order: 27 },
  { code: 'PH-28', category: 'PH', title: '모바일 보안', description: '모바일 기기의 보안을 관리해야 한다.', requirement: '모바일 기기 사용 정책, MDM, 데이터 암호화 등 보안조치를 해야 한다.', order: 28 },
  { code: 'PH-29', category: 'PH', title: '클라우드 보안', description: '클라우드 서비스의 보안을 관리해야 한다.', requirement: '클라우드 서비스 사용 정책, 책임 분담, 보안 모니터링을 해야 한다.', order: 29 },
  { code: 'PH-30', category: 'PH', title: '물리적 접근 통제', description: '물리적 접근을 통제해야 한다.', requirement: '출입통제, 방문자 관리, 보안구역 설정 등 물리적 보안조치를 해야 한다.', order: 30 },
  { code: 'PH-31', category: 'PH', title: '물리적 보안 장비', description: '물리적 보안 장비를 운영해야 한다.', requirement: 'CCTV, 출입카드, 경보시스템 등 물리적 보안 장비를 설치·운영해야 한다.', order: 31 },
  { code: 'PH-32', category: 'PH', title: '시설 보안', description: '시설의 안전을 확보해야 한다.', requirement: '화재, 홍수, 정전 등 재해로부터 시설을 보호해야 한다.', order: 32 },
  { code: 'PH-33', category: 'PH', title: '전원·공조', description: '전원·공조 설비를 관리해야 한다.', requirement: 'UPS, 발전기, 공조설비를 설치하고 정기적으로 점검해야 한다.', order: 33 },
  { code: 'PH-34', category: 'PH', title: '케이블 보안', description: '통신 케이블의 보안을 관리해야 한다.', requirement: '케이블 배선, 보호, 라벨링을 관리해야 한다.', order: 34 },
  { code: 'PH-35', category: 'PH', title: '장비 보안', description: '정보장비의 보안을 관리해야 한다.', requirement: '장비 반입·반출, 이동, 폐기 절차를 관리해야 한다.', order: 35 },
  { code: 'PH-36', category: 'PH', title: '지원 서비스 보안', description: '지원 서비스의 보안을 관리해야 한다.', requirement: '전기, 통신, 급배수 등 지원 서비스의 가용성을 확보해야 한다.', order: 36 },
  { code: 'PH-37', category: 'PH', title: '운영 문서화', description: '운영 관련 문서를 관리해야 한다.', requirement: '운영 절차, 매뉴얼, 기록 등을 문서화하고 관리해야 한다.', order: 37 },
  { code: 'PH-38', category: 'PH', title: '작업 절차', description: '정보처리 시설의 운영 절차를 관리해야 한다.', requirement: '일상 운영, 정기 유지보수, 비상 대응 절차를 수립해야 한다.', order: 38 },
  { code: 'PH-39', category: 'PH', title: '용량 관리', description: '시스템 용량을 관리해야 한다.', requirement: 'CPU, 메모리, 저장공간 등 용량을 모니터링하고 계획해야 한다.', order: 39 },
  { code: 'PH-40', category: 'PH', title: '성능 모니터링', description: '시스템 성능을 모니터링해야 한다.', requirement: '성능 지표를 정의하고, 지속적으로 모니터링해야 한다.', order: 40 },
  { code: 'PH-41', category: 'PH', title: '미디어 관리', description: '저장미디어를 관리해야 한다.', requirement: 'USB, 테이프, CD 등 저장미디어의 사용·보관·폐기를 관리해야 한다.', order: 41 },
  { code: 'PH-42', category: 'PH', title: '정보 교환', description: '정보 교환 시 보안을 관리해야 한다.', requirement: '정보 교환 정책, 암호화, 무결성 확인 절차를 수립해야 한다.', order: 42 },
  { code: 'PH-43', category: 'PH', title: '전자메일 보안', description: '전자메일의 보안을 관리해야 한다.', requirement: '스팸 필터링, 첨부파일 검사, 암호화 등 이메일 보안조치를 해야 한다.', order: 43 },
  { code: 'PH-44', category: 'PH', title: '보안 이벤트 관리', description: '보안 이벤트를 관리해야 한다.', requirement: '보안 이벤트 식별, 기록, 분석, 대응 절차를 수립해야 한다.', order: 44 },
  { code: 'PH-45', category: 'PH', title: '보안 취약점 정보 수집', description: '보안 취약점 정보를 수집해야 한다.', requirement: 'CVE, 벤더 보안公告, KISA 등 취약점 정보를 정기적으로 수집해야 한다.', order: 45 },
  { code: 'PH-46', category: 'PH', title: '침해사고 대응', description: '침해사고 대응 체계를 구축해야 한다.', requirement: '침해사고 대응 계획, 조직, 절차를 수립하고 훈련해야 한다.', order: 46 },
  { code: 'PH-47', category: 'PH', title: '사고 보고', description: '보안 사고를 보고해야 한다.', requirement: '사고 발생 시 내부 보고, 외부 보고(관할기관, 이용자) 절차를 따라야 한다.', order: 47 },
  { code: 'PH-48', category: 'PH', title: '사고 조사', description: '보안 사고를 조사해야 한다.', requirement: '사고 원인, 영향 범위, 재발 방지 대책을 조사하고 기록해야 한다.', order: 48 },
  { code: 'PH-49', category: 'PH', title: '사고 복구', description: '보안 사고 후 복구해야 한다.', requirement: '정상화 조치, 데이터 복구, 서비스 재개 절차를 따라야 한다.', order: 49 },
  { code: 'PH-50', category: 'PH', title: '사고 기록 보관', description: '사고 관련 기록을 보관해야 한다.', requirement: '사고 보고서, 조사 기록, 조치 내역을 3년 이상 보관해야 한다.', order: 50 },
  { code: 'PH-51', category: 'PH', title: '재해복구 계획', description: '재해복구 계획을 수립해야 한다.', requirement: 'RTO, RPO를 정의하고 재해복구 계획을 수립해야 한다.', order: 51 },
  { code: 'PH-52', category: 'PH', title: '재해복구 테스트', description: '재해복구 계획을 테스트해야 한다.', requirement: '연 1회 이상 재해복구 테스트를 실시하고 결과를 기록해야 한다.', order: 52 },
  { code: 'PH-53', category: 'PH', title: '가용성 관리', description: '서비스 가용성을 관리해야 한다.', requirement: '가용성 목표를 설정하고, 모니터링·개선해야 한다.', order: 53 },
  { code: 'PH-54', category: 'PH', title: '중복성', description: '중요 시스템에 중복성을 확보해야 한다.', requirement: '이중화, 클러스터링, 로드밸런싱 등 중복성 조치를 해야 한다.', order: 54 },
  { code: 'PH-55', category: 'PH', title: '네트워크 이중화', description: '네트워크 경로를 이중화해야 한다.', requirement: '회선, 장비, 라우팅 등 네트워크 이중화 조치를 해야 한다.', order: 55 },
  { code: 'PH-56', category: 'PH', title: '데이터 이중화', description: '중요 데이터를 이중화해야 한다.', requirement: '실시간 복제, 미러링, 분산 저장 등 데이터 이중화 조치를 해야 한다.', order: 56 },
  { code: 'PH-57', category: 'PH', title: '보안 아키텍처', description: '보안 아키텍처를 설계·관리해야 한다.', requirement: '보안 요구사항을 반영한 아키텍처를 수립하고 관리해야 한다.', order: 57 },
  { code: 'PH-58', category: 'PH', title: '망분리', description: '내부망과 외부망을 분리해야 한다.', requirement: '업무망과 인터넷망을 물리적/논리적으로 분리해야 한다.', order: 58 },
  { code: 'PH-59', category: 'PH', title: '보안구역 설정', description: '보안구역을 설정해야 한다.', requirement: '중요 정보자산이 위치한 구역을 보안구역으로 지정하고 통제해야 한다.', order: 59 },
  { code: 'PH-60', category: 'PH', title: '무선네트워크 보안', description: '무선네트워크의 보안을 관리해야 한다.', requirement: '무선 AP 접근통제, 암호화, 인증 등 보안조치를 해야 한다.', order: 60 },
  { code: 'PH-61', category: 'PH', title: '원격작업 보안', description: '원격작업의 보안을 관리해야 한다.', requirement: '원격작업 승인, 모니터링, 기록 등 보안조치를 해야 한다.', order: 61 },
  { code: 'PH-62', category: 'PH', title: '개발환경 보안', description: '개발환경의 보안을 관리해야 한다.', requirement: '개발/테스트/운영환경을 분리하고, 소스코드 접근을 통제해야 한다.', order: 62 },
  { code: 'PH-63', category: 'PH', title: '외부서비스 보안', description: '외부 서비스의 보안을 관리해야 한다.', requirement: '외부 서비스 사용 시 보안 요구사항을 확인하고 관리해야 한다.', order: 63 },
  { code: 'PH-64', category: 'PH', title: '보안설정 기준', description: '보안설정 기준을 수립해야 한다.', requirement: 'OS, DB, 애플리케이션 등 시스템별 보안설정 기준을 수립해야 한다.', order: 64 },

  // PI: 개인정보 보호 (22개)
  { code: 'PI-1', category: 'PI', title: '개인정보 처리방침', description: '개인정보 처리방침을 수립·공개해야 한다.', requirement: '개인정보 처리 목적, 항목, 보유기간, 파기절차 등을 명시한 처리방침을 수립·공개해야 한다.', order: 1 },
  { code: 'PI-2', category: 'PI', title: '개인정보 처리 제한', description: '개인정보 처리를 최소한으로 제한해야 한다.', requirement: '처리 목적에 필요한 최소한의 개인정보만 수집·처리해야 한다.', order: 2 },
  { code: 'PI-3', category: 'PI', title: '개인정보 수집·이용 동의', description: '개인정보 수집·이용 시 동의를 받아야 한다.', requirement: '정보주체에게 수집·이용 목적, 항목, 보유기간 등을 고지하고 동의를 받아야 한다.', order: 3 },
  { code: 'PI-4', category: 'PI', title: '개인정보 제공 동의', description: '개인정보 제공 시 동의를 받아야 한다.', requirement: '제3자 제공 시 제공받는 자, 목적, 항목, 보유기간 등을 고지하고 동의를 받아야 한다.', order: 4 },
  { code: 'PI-5', category: 'PI', title: '개인정보 국외 이전', description: '개인정보 국외 이전 시 조치를 해야 한다.', requirement: '국외 이전 시 정보주체에게 고지하고, 이전받는 자의 보안조치를 확인해야 한다.', order: 5 },
  { code: 'PI-6', category: 'PI', title: '개인정보 처리 위탁', description: '개인정보 처리 위탁 시 관리해야 한다.', requirement: '위탁 시 계약서에 보안조치를 명시하고, 수탁자를 감독해야 한다.', order: 6 },
  { code: 'PI-7', category: 'PI', title: '개인정보 열람·정정', description: '정보주체의 열람·정청 요구에 응해야 한다.', requirement: '정보주체가 개인정보 열람·정정·삭제를 요구하면 지체 없이 조치해야 한다.', order: 7 },
  { code: 'PI-8', category: 'PI', title: '개인정보 처리 정지', description: '정보주체의 처리정지 요구에 응해야 한다.', requirement: '정보주체가 처리정지를 요구하면 정당한 사유가 없는 한 정지해야 한다.', order: 8 },
  { code: 'PI-9', category: 'PI', title: '개인정보 파기', description: '개인정보를 안전하게 파기해야 한다.', requirement: '보유기간 경과 또는 처리목적 달성 시 지체 없이 파기해야 한다.', order: 9 },
  { code: 'PI-10', category: 'PI', title: '개인정보 안전성 확보', description: '개인정보의 안전성을 확보해야 한다.', requirement: '접근통제, 암호화, 보안프로그램 설치 등 기술적·관리적 조치를 해야 한다.', order: 10 },
  { code: 'PI-11', category: 'PI', title: '개인정보 보호 교육', description: '개인정보 처리자에 대한 교육을 실시해야 한다.', requirement: '연 1회 이상 개인정보 처리자를 대상으로 보호 교육을 실시해야 한다.', order: 11 },
  { code: 'PI-12', category: 'PI', title: '개인정보 보호책임자', description: '개인정보 보호책임자를 지정해야 한다.', requirement: '개인정보 보호책임자를 지정하고, 연락처를 공개해야 한다.', order: 12 },
  { code: 'PI-13', category: 'PI', title: '개인정보 영향평가', description: '개인정보 영향평가를 실시해야 한다.', requirement: '신규 시스템 구축 시 개인정보 영향평가를 실시해야 한다.', order: 13 },
  { code: 'PI-14', category: 'PI', title: '개인정보 유출 통지', description: '개인정보 유출 시 통지해야 한다.', requirement: '유출 발생 시 지체 없이 정보주체에게 통지하고, 관할기관에 신고해야 한다.', order: 14 },
  { code: 'PI-15', category: 'PI', title: '개인정보 처리기록', description: '개인정보 처리기록을 작성·보관해야 한다.', requirement: '수집, 이용, 제공, 파기 등 처리 이력을 기록하고 2년 이상 보관해야 한다.', order: 15 },
  { code: 'PI-16', category: 'PI', title: '개인정보 파일 등록', description: '개인정보 파일을 등록·공개해야 한다.', requirement: '개인정보보호 종합지원 포털에 개인정보 파일을 등록하고 공개해야 한다.', order: 16 },
  { code: 'PI-17', category: 'PI', title: '가명정보 처리', description: '가명정보 처리 시 조치를 해야 한다.', requirement: '가명처리 기준을 수립하고, 가명정보의 안전한 처리 조치를 해야 한다.', order: 17 },
  { code: 'PI-18', category: 'PI', title: '민감정보 처리', description: '민감정보 처리 시 특별조치를 해야 한다.', requirement: '민감정보 처리 시 별도 동의를 받고, 강화된 보안조치를 해야 한다.', order: 18 },
  { code: 'PI-19', category: 'PI', title: '고유식별정보 처리', description: '고유식별정보 처리 시 조치를 해야 한다.', requirement: '주민등록번호 등 고유식별정보 처리 시 법령 근거를 확인하고 보안조치를 해야 한다.', order: 19 },
  { code: 'PI-20', category: 'PI', title: '영상정보처리기기 관리', description: 'CCTV 등 영상정보처리기기를 관리해야 한다.', requirement: 'CCTV 설치·운영 방침을 수립하고, 촬영·보관·열람 절차를 관리해야 한다.', order: 20 },
  { code: 'PI-21', category: 'PI', title: '개인정보 자동수집장치', description: '온라인 개인정보 자동수집 시 조치를 해야 한다.', requirement: '쿠키, 웹비콘 등 자동수집장치 사용 시 고지하고 거부 방법을 제공해야 한다.', order: 21 },
  { code: 'PI-22', category: 'PI', title: '개인정보 보호점검', description: '개인정보 보호점검을 실시해야 한다.', requirement: '정기적으로 개인정보 처리 현황을 점검하고, 개선조치를 해야 한다.', order: 22 },
];

async function main() {
  console.log('🌱 ISMS-P 통제항목 Seed 시작...');

  // 기존 데이터 삭제
  await prisma.gapAnalysis.deleteMany();
  await prisma.complianceItem.deleteMany();
  console.log('🗑️  기존 데이터 삭제 완료');

  // 새 데이터 삽입
  for (const item of complianceItems) {
    await prisma.complianceItem.create({
      data: item,
    });
  }

  console.log(`✅ ${complianceItems.length}개 통제항목 삽입 완료`);
  console.log('🎉 Seed 완료!');
}

main()
  .catch((e) => {
    console.error('❌ Seed 실패:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
