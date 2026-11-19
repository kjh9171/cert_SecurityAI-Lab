import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const complianceItems = [
  // 1. 관리체계 수립 및 운영
  { code: '1.1.1', domain: '1. 관리체계 수립 및 운영', area: '1.1. 관리체계 기반 마련', title: '경영진의 참여', objective: '최고경영자의 정보보호 관리체계 참여', description: '최고경영자는 정보보호 및 개인정보보호 관리체계의 수립과 운영활동 전반에 경영진의 참여와 의사결정을 통하여 그 활동을 이행하고, 독려할 수 있도록 적극적으로 참여하여야 한다.', requirement: '경영진 참여 증적(회의록, 결재문서 등) 보관', keyChecks: '정보보호위원회 개최, 경영진 결재문서, 예산승인', order: 1 },
  { code: '1.1.2', domain: '1. 관리체계 수립 및 운영', area: '1.1. 관리체계 기반 마련', title: '최고책임자의 지정', objective: '정보보호·개인정보보호 최고책임자 지정', description: '최고경영자는 정보보호 업무를 총괄하는 정보보호 최고책임자와 개인정보보호 업무를 총괄하는 개인정보보호 최고책임자를 예산·인력 등 자원을 할당할 수 있는 임원급으로 지정하여야 한다.', requirement: 'CISO, CPO 지정 공문', keyChecks: '임원급 지정, 자원 할당 권한', order: 2 },
  { code: '1.1.3', domain: '1. 관리체계 수립 및 운영', area: '1.1. 관리체계 기반 마련', title: '조직 구성', objective: '정보보호 실무조직 및 협의체 구성', description: '최고경영자는 정보보호와 개인정보보호의 효과적 구현을 위한 실무조직, 조직 전반에 걸친 정보보호와 개인정보보호 관련 의사소통 및 효율적 추진을 위한 협의체 등을 구성하고 운영하여야 한다.', requirement: '정보보호 조직도, 협의체 구성 문서', keyChecks: '실무조직, 협의체, R&R 정의', order: 3 },
  { code: '1.1.4', domain: '1. 관리체계 수립 및 운영', area: '1.1. 관리체계 기반 마련', title: '범위 설정', objective: '관리체계 범위 문서화', description: '조직의 핵심 서비스와 개인정보 처리 현황 등을 고려하여 관리체계 범위를 설정하고, 관련된 서비스를 비롯하여 개인정보 처리 업무와 조직, 자산, 물리적 위치 등을 문서화하여야 한다.', requirement: '관리범위 정의서', keyChecks: '핵심서비스, 개인정보처리업무, 자산, 물리적위치', order: 4 },
  { code: '1.1.5', domain: '1. 관리체계 수립 및 운영', area: '1.1. 관리체계 기반 마련', title: '정책 수립', objective: '정보보호·개인정보보호 정책 수립', description: '정보보호와 개인정보보호 정책 및 시행문서를 수립·정비하고, 이때 조직의 정보보호와 개인정보보호 활동 전반을 위한 방향과 목적을 제시하여야 한다.', requirement: '정보보호 정책서, 개인정보처리방침', keyChecks: '정책 방향, 목적, 전사 공유', order: 5 },
  { code: '1.1.6', domain: '1. 관리체계 수립 및 운영', area: '1.1. 관리체계 기반 마련', title: '자원 할당', objective: '정보보호 인력·예산 확보', description: '최고경영자는 정보보호와 개인정보보호 분야별 전문성을 갖춘 인력을 확보하고, 관련 예산 확보 및 효과적 집행을 위하여 최소 필요한 자원을 할당하여야 한다.', requirement: '예산배정 문서, 인력현황', keyChecks: '전문인력, 예산확보, 집행현황', order: 6 },

  { code: '1.2.1', domain: '1. 관리체계 수립 및 운영', area: '1.2. 위험 관리', title: '정보자산 식별', objective: '정보자산 분류 및 중요도 산정', description: '조직의 업무특성에 따라 정보자산 분류기준을 수립하여 관리체계 범위 내 모든 정보자산을 식별·분류하고, 중요도를 산정한 후 그 목록을 최신으로 관리하여야 한다.', requirement: '정보자산 목록, 분류기준', keyChecks: '자산식별, 분류, 중요도, 최신관리', order: 10 },
  { code: '1.2.2', domain: '1. 관리체계 수립 및 운영', area: '1.2. 위험 관리', title: '현황 및 흐름분석', objective: '정보서비스 및 개인정보 처리 현황 분석', description: '관리체계 전 영역에 대한 정보서비스 및 개인정보 처리 현황을 분석하고 업무 절차와 흐름을 파악하여 문서화하여야 한다.', requirement: '현황분석 보고서, 업무흐름도', keyChecks: '정보서비스현황, 개인정보처리현황, 업무절차', order: 11 },
  { code: '1.2.3', domain: '1. 관리체계 수립 및 운영', area: '1.2. 위험 관리', title: '위험 평가', objective: '주기적 위험 평가 수행', description: '조직의 대내외 환경분석을 통해 유형별 위험분석을 수집하고 조직에 적합한 위험 평가 방법을 선정하여 관리체계 전 영역에 대한 위험을 주기적으로 평가하여야 한다.', requirement: '위험평가 보고서, 평가방법론', keyChecks: '환경분석, 위험분석, 평가방법, 주기적평가', order: 12 },
  { code: '1.2.4', domain: '1. 관리체계 수립 및 운영', area: '1.2. 위험 관리', title: '보호대책 선정', objective: '위험처리 보호대책 선정 및 이행계획', description: '위험 평가 결과에 따라 식별된 위험을 처리하기 위하여 조직에 적합한 보호대책을 선정하고, 보호대책의 우선순위와 일정·담당자 등을 포함한 이행계획을 수립하여야 한다.', requirement: '보호대책 선정서, 이행계획서', keyChecks: '우선순위, 일정, 담당자, 이행계획', order: 13 },

  { code: '1.3.1', domain: '1. 관리체계 수립 및 운영', area: '1.3. 관리체계 운영', title: '보호대책 구현', objective: '보호대책 효과적 구현', description: '선정한 보호대책은 이행계획에 따라 효과적으로 구현하고, 경영진은 이행결과의 정확성과 효과성 여부를 확인하여야 한다.', requirement: '구현 증적, 경영진 확인서', keyChecks: '이행계획 준수, 정확성, 효과성', order: 20 },
  { code: '1.3.2', domain: '1. 관리체계 수립 및 운영', area: '1.3. 관리체계 운영', title: '보호대책 공유', objective: '보호대책 관련 부서 공유·교육', description: '보호대책의 실제 운영 또는 시행할 부서 및 담당자를 파악하여 관련 내용을 공유하고 교육하여야 한다.', requirement: '교육 이력, 공유 문서', keyChecks: '부서파악, 내용공유, 교육실시', order: 21 },
  { code: '1.3.3', domain: '1. 관리체계 수립 및 운영', area: '1.3. 관리체계 운영', title: '운영현황 관리', objective: '관리체계 운영활동 일정 관리', description: '조직이 수립한 관리체계에 따라 상시적 또는 정기적으로 수행하여야 하는 운영활동 및 수행 주기·담당자 등을 파악하여 일정별로 관리하여야 한다.', requirement: '운영일정표, 담당자 지정', keyChecks: '수행주기, 담당자, 일정관리', order: 22 },

  { code: '1.4.1', domain: '1. 관리체계 수립 및 운영', area: '1.4. 관리체계 점검 및 개선', title: '법적 요구사항 준수 검토', objective: '법적 요구사항 파악 및 준수 검토', description: '조직이 준수하여야 할 정보보호 및 개인정보보호 관련 법적 요구사항을 주기적으로 파악하여 규정에 반영하고, 준수 여부를 지속적으로 검토하여야 한다.', requirement: '법적요구사항 목록, 준수검토 보고서', keyChecks: '주기적파악, 규정반영, 준수검토', order: 30 },
  { code: '1.4.2', domain: '1. 관리체계 수립 및 운영', area: '1.4. 관리체계 점검 및 개선', title: '관리체계 점검', objective: '독립적 정기적 관리체계 점검', description: '관리체계가 내부 정책 및 법적 요구사항에 따라 효과적으로 운영되고 있는지 독립된 부서 또는 외부 전문가에 의한 정기적 점검을 수행하여야 한다.', requirement: '점검 보고서, 외부전문가 참여', keyChecks: '독립부서, 외부전문가, 정기점검', order: 31 },
  { code: '1.4.3', domain: '1. 관리체계 수립 및 운영', area: '1.4. 관리체계 점검 및 개선', title: '관리체계 개선', objective: '점검 결과 기반 관리체계 개선', description: '법적 요구사항 준수도 및 관리체계 점검을 통해 식별된 관리체계상의 문제점에 대한 근본적인 원인을 분석하고 재발 방지 대책을 수립·이행하여야 한다.', requirement: '원인분석 보고서, 개선이행 증적', keyChecks: '근본원인분석, 재발방지, 개선이행', order: 32 },
  { code: '1.4.4', domain: '1. 관리체계 수립 및 운영', area: '1.4. 관리체계 점검 및 개선', title: '보호대책 효과성 평가', objective: '보호대책의 효과성 측정 및 평가', description: '조직이 수립·이행하고 있는 보호대책이 실제로 정보보호 및 개인정보보호 목표를 달성하고 있는지 효과성을 정기적으로 평가하여야 한다.', requirement: '효과성 평가 보고서', keyChecks: '정기평가, 측정기준, 개선조치', order: 33 },
  { code: '1.4.5', domain: '1. 관리체계 수립 및 운영', area: '1.4. 관리체계 점검 및 개선', title: '내부감사', objective: '정보보호·개인정보보호 내부감사 수행', description: '정보보호와 개인정보보호 활동이 정책, 절차, 법적 요구사항에 적합하게 수행되는지 독립적인 내부감사를 연 1회 이상 실시하여야 한다.', requirement: '내부감사 계획, 감사 보고서', keyChecks: '연1회, 독립성, 부적합사항조치', order: 34 },

  // 2. 보호대책 요구사항
  { code: '2.1.1', domain: '2. 보호대책 요구사항', area: '2.1. 정책, 조직, 자산 관리', title: '정책의 유지관리', objective: '정보보호 정책 주기적 검토·개정', description: '정보보호 및 개인정보보호 관련 정책과 시행문서는 법령 및 규제, 상위 조직 및 관련 기관 정책과의 연계성을 고려하여 주기적으로 검토하고 필요시 개정하여야 한다.', requirement: '정책 검토 이력, 개정 문서', keyChecks: '법령연계, 주기적검토, 개정', order: 40 },
  { code: '2.1.2', domain: '2. 보호대책 요구사항', area: '2.1. 정책, 조직, 자산 관리', title: '조직의 유지관리', objective: '정보보호 역할·책임 할당 및 평가', description: '조직의 각 구성원에게 정보보호 및 개인정보보호 관련 역할 및 책임을 할당하고, 그 활동을 평가할 수 있는 체계를 마련하여야 한다.', requirement: 'R&R 정의서, 평가체계', keyChecks: '역할할당, 책임정의, 평가체계', order: 41 },
  { code: '2.1.3', domain: '2. 보호대책 요구사항', area: '2.1. 정책, 조직, 자산 관리', title: '정보자산 관리', objective: '정보자산 취급 절차 및 보호대책', description: '정보자산의 용도와 중요도에 따른 취급 절차 및 보호대책을 수립·이행하고, 자산별 책임소재를 명확히 정의하여야 한다.', requirement: '자산취급절차, 책임자 지정', keyChecks: '용도별취급, 중요도별보호, 책임소재', order: 42 },

  { code: '2.2.1', domain: '2. 보호대책 요구사항', area: '2.2. 인적 보안', title: '주요 직무자 지정 및 관리', objective: '주요 직무자 최소 권한 부여', description: '개인정보 및 중요정보의 취급이나 주요 시스템 접근 등 주요 직무의 기준과 관련 직무자를 지정하여 최소한의 접근 권한만을 부여하고 별도로 관리하여야 한다.', requirement: '주요직무자 목록, 권한부여 증적', keyChecks: '직무기준, 직무자지정, 최소권한', order: 50 },
  { code: '2.2.2', domain: '2. 보호대책 요구사항', area: '2.2. 인적 보안', title: '직무 분리', objective: '권한 오남용 방지를 위한 직무 분리', description: '권한 오남용 등으로 인한 잠재적인 피해 예방을 위하여 직무 분리 기준을 수립하고 적용하여야 한다.', requirement: '직무분리기준, 적용 증적', keyChecks: '직무분리기준, 상충업무분리', order: 51 },
  { code: '2.2.3', domain: '2. 보호대책 요구사항', area: '2.2. 인적 보안', title: '보안 서약', objective: '임직원·외부자 보안 서약 이행', description: '정보자산을 취급하거나 접근권한이 부여된 임직원·임시직원·외부자 등이 내부 보안정책 준수 및 적절한 정보자산 보호를 위한 서약을 이행하여야 한다.', requirement: '보안서약서 징구 목록', keyChecks: '임직원서약, 임시직원서약, 외부자서약', order: 52 },
  { code: '2.2.4', domain: '2. 보호대책 요구사항', area: '2.2. 인적 보안', title: '인식제고 및 교육훈련', objective: '연간 정보보호 교육 실시', description: '임직원 및 외부자가 조직의 관리체계 정책을 이해하고 준수할 수 있도록 연간 인식 제고 및 교육훈련 계획을 수립하고 교육을 실시하여야 한다.', requirement: '교육계획, 교육이력', keyChecks: '연간계획, 인식제고, 교육실시', order: 53 },
  { code: '2.2.5', domain: '2. 보호대책 요구사항', area: '2.2. 인적 보안', title: '퇴직 및 직무변경 관리', objective: '퇴직·직무변경 시 접근권한 회수', description: '퇴직 및 직무변경 시 이사·정보보호·개인정보보호·IT 등 관련 부서별 이해관계자가 참여하는 절차를 수립하여 접근권한 회수, 계정 삭제, 보안 서약서 징구 등을 이행하여야 한다.', requirement: '퇴직절차서, 권한회수 증적', keyChecks: '권한회수, 계정삭제, 보안서약서', order: 54 },
  { code: '2.2.6', domain: '2. 보호대책 요구사항', area: '2.2. 인적 보안', title: '보안 위반 시 조치', objective: '보안 위반 행위 발견 시 징계·재발방지', description: '보안정책 위반 행위 발견 시 징계 및 재발 방지 대책을 수립·이행하고, 위반 사항을 기록하여 관리하여야 한다.', requirement: '위반조치 내역, 재발방지 대책', keyChecks: '징계절차, 재발방지, 기록관리', order: 55 },

  { code: '2.3.1', domain: '2. 보호대책 요구사항', area: '2.3. 외부자 보안', title: '외부자 현황 관리', objective: '외부 위탁 현황 파악 및 위험 평가', description: '업무의 일부 또는 전부를 외부에 위탁하거나 외부 시설 및 서비스를 이용하는 경우 그 현황을 파악하고 위탁 업무의 성격에 따른 보안 위험을 평가하여야 한다.', requirement: '외부자현황 목록, 위험평가서', keyChecks: '위탁현황, 외부시설이용, 위험평가', order: 60 },
  { code: '2.3.2', domain: '2. 보호대책 요구사항', area: '2.3. 외부자 보안', title: '외부자 계약 시 보안', objective: '외부자 계약서 보안 요구사항 반영', description: '외부 서비스를 이용하거나 외부자에게 업무를 위탁하는 경우 정보보호 및 개인정보보호 요구사항을 계약서에 반영하고 이행 여부를 확인하여야 한다.', requirement: '계약서 보안조항, 이행확인서', keyChecks: '보안요구사항, 계약서반영, 이행확인', order: 61 },
  { code: '2.3.3', domain: '2. 보호대책 요구사항', area: '2.3. 외부자 보안', title: '외부자 보안 이행 관리', objective: '외부자 보안 요구사항 주기적 점검', description: '외부자가 계약서에서 요구한 보안 요구사항에 따라 업무를 수행하는지 여부를 주기적으로 점검하고 미흡한 사항은 개선을 요구하여야 한다.', requirement: '점검 보고서, 개선요구서', keyChecks: '주기적점검, 미흡사항개선', order: 62 },
  { code: '2.3.4', domain: '2. 보호대책 요구사항', area: '2.3. 외부자 보안', title: '외부자 계약 변경 및 만료', objective: '계약 변경·만료 시 자산·계정 회수', description: '외부자 업무 범위의 변경, 계약 만료 및 그에 따른 담당자 변경 시 정보 유출 또는 침해 사고를 예방할 수 있도록 관련 자산 및 계정 정보 등을 회수·삭제하여야 한다.', requirement: '회수·삭제 증적', keyChecks: '자산회수, 계정삭제, 정보유출방지', order: 63 },

  { code: '2.4.1', domain: '2. 보호대책 요구사항', area: '2.4. 물리 보안', title: '보호구역 지정', objective: '물리적 보호구역 지정 및 보안 수준 설정', description: '물리적 보호가 필요한 전산실, 통신실, 보안구역 등을 보호구역으로 지정하고 중요도와 특성을 고려하여 보호구역의 범위와 보안 수준을 설정하여야 한다.', requirement: '보호구역 지정 문서, 보안수준', keyChecks: '전산실, 통신실, 보안구역, 보안수준', order: 70 },
  { code: '2.4.2', domain: '2. 보호대책 요구사항', area: '2.4. 물리 보안', title: '출입통제', objective: '보호구역 출입통제 및 이력 검토', description: '보호구역은 인가된 사람만이 출입할 수 있도록 출입통제 절차를 수립하고 출입 이력을 주기적으로 검토하여야 한다.', requirement: '출입통제 절차, 출입이력 검토', keyChecks: '인가자출입, 출입이력, 주기적검토', order: 71 },
  { code: '2.4.3', domain: '2. 보호대책 요구사항', area: '2.4. 물리 보안', title: '정보시스템 보호', objective: '정보시스템 물리적 보호대책', description: '정보시스템은 환경적 위협과 유해요소, 비인가 접근 등으로부터 보호하기 위하여 물리적 보호대책을 마련하여야 한다.', requirement: '물리적 보호대책 증적', keyChecks: '환경적위협, 유해요소, 비인가접근', order: 72 },
  { code: '2.4.4', domain: '2. 보호대책 요구사항', area: '2.4. 물리 보안', title: '출입통제장비 관리', objective: '출입통제장비 설치 및 이력관리', description: '출입통제장비(출입카드, 생체인식, CCTV 등)를 보호구역 특성에 맞게 설치하고, 장비 이상 여부 및 출입이력을 주기적으로 점검하여야 한다.', requirement: '출입통제장비 목록, 점검 이력', keyChecks: '장비설치, 주기점검, 출입이력보관', order: 73 },
  { code: '2.4.5', domain: '2. 보호대책 요구사항', area: '2.4. 물리 보안', title: '보호구역 내 작업관리', objective: '보호구역 내 작업 승인 및 통제', description: '보호구역 내에서 수행되는 유지보수, 설치, 수리 등 작업에 대한 승인 절차를 수립하고, 작업자에 대한 통제 및 감독을 실시하여야 한다.', requirement: '작업승인 증적, 작업일지', keyChecks: '작업승인, 작업자통제, 감독', order: 74 },
  { code: '2.4.6', domain: '2. 보호대책 요구사항', area: '2.4. 물리 보안', title: '중요자산 반출입 통제', objective: '정보자산 반출입 승인 및 통제', description: '정보자산(정보처리장비, 저장매체 등)의 보호구역 반출입에 대한 승인 절차와 통제 조치를 마련하여야 한다.', requirement: '반출입 승인 절차, 승인 증적', keyChecks: '반출입승인, 저장매체통제, 자산관리', order: 75 },
  { code: '2.4.7', domain: '2. 보호대책 요구사항', area: '2.4. 물리 보안', title: '업무용 단말기 보안', objective: '업무용 단말기 물리적 보안조치', description: '업무용 단말기(PC, 노트북 등)는 분실·도난 방지 및 비인가 사용 차단을 위한 물리적 보안조치를 적용하여야 한다.', requirement: '단말기 보안조치 증적', keyChecks: '분실방지, 도난방지, 비인가차단, 화면잠금', order: 76 },

  { code: '2.5.1', domain: '2. 보호대책 요구사항', area: '2.5. 인증 및 권한 관리', title: '사용자 식별 및 인증', objective: '고유 식별자 및 인증 절차', description: '모든 사용자는 고유한 식별자를 가져야 하며, 시스템 접근 시 적절한 인증 절차를 거쳐야 한다.', requirement: '사용자 계정 관리 절차', keyChecks: '고유식별자, 인증절차, 비밀번호정책', order: 80 },
  { code: '2.5.2', domain: '2. 보호대책 요구사항', area: '2.5. 인증 및 권한 관리', title: '접근 권한 관리', objective: '최소 권한 원칙 적용', description: '사용자에게 업무 수행에 필요한 최소한의 접근 권한만을 부여하고, 권한 변경 시 승인 절차를 따라야 한다.', requirement: '권한부여 절차, 승인 증적', keyChecks: '최소권한, 승인절차, 권한변경', order: 81 },
  { code: '2.5.3', domain: '2. 보호대책 요구사항', area: '2.5. 인증 및 권한 관리', title: '특수 권한 관리', objective: '관리자 권한 최소화 및 모니터링', description: '시스템 관리자 등 특수 권한은 최소 인원에 부여하고, 사용 이력을 기록·모니터링하여야 한다.', requirement: '특수권한자 목록, 사용이력', keyChecks: '최소인원, 사용이력, 모니터링', order: 82 },
  { code: '2.5.4', domain: '2. 보호대책 요구사항', area: '2.5. 인증 및 권한 관리', title: '원격접속 보안', objective: '원격접근 시 보안조치', description: '원격으로 시스템에 접근하는 경우 VPN, MFA 등 안전한 수단을 사용하고 접속 이력을 기록해야 한다.', requirement: '원격접속 절차, 접속이력', keyChecks: 'VPN, MFA, 접속기록', order: 83 },
  { code: '2.5.5', domain: '2. 보호대책 요구사항', area: '2.5. 인증 및 권한 관리', title: '세션 관리', objective: '세션 타임아웃 및 동시세션 제한', description: '일정 시간 미사용 시 세션을 자동 종료하고, 동시 접속 세션을 제한하여야 한다.', requirement: '세션관리 설정', keyChecks: '타임아웃, 동시세션제한, 자동종료', order: 84 },
  { code: '2.5.6', domain: '2. 보호대책 요구사항', area: '2.5. 인증 및 권한 관리', title: '접근권한 검토', objective: '사용자 접근권한 주기적 검토·조정', description: '모든 사용자의 접근권한을 주기적으로 검토하고, 직무변경 및 퇴직 등에 따라 권한을 적시에 조정하여야 한다.', requirement: '권한 검토 보고서, 조정 증적', keyChecks: '주기적 검토, 권한 조정, 이상권한 식별', order: 85 },

  { code: '2.6.1', domain: '2. 보호대책 요구사항', area: '2.6. 접근 통제', title: '네트워크 접근 통제', objective: '방화벽 및 네트워크 접근 제한', description: '내·외부 네트워크 간 접근을 방화벽 등으로 통제하고, 불필요한 서비스 및 포트는 차단하여야 한다.', requirement: '방화벽 설정, 포트차단 증적', keyChecks: '방화벽운영, 포트차단, 서비스제한', order: 90 },
  { code: '2.6.2', domain: '2. 보호대책 요구사항', area: '2.6. 접근 통제', title: '시스템 접근 통제', objective: 'OS·DB·애플리케이션 접근통제', description: '운영체제, 데이터베이스, 애플리케이션 등 시스템별 접근통제 조치를 구현하여야 한다.', requirement: '시스템별 접근통제 설정', keyChecks: 'OS접근통제, DB접근통제, 앱접근통제', order: 91 },
  { code: '2.6.3', domain: '2. 보호대책 요구사항', area: '2.6. 접근 통제', title: '응용프로그램 접근 통제', objective: '웹·애플리케이션 인가 통제', description: '웹 애플리케이션 등 응용프로그램은 기능별 접근 권한을 분리하고, 인가되지 않은 접근을 차단하여야 한다.', requirement: '애플리케이션 권한설정', keyChecks: '기능별권한, 인가차단, URL접근통제', order: 92 },
  { code: '2.6.4', domain: '2. 보호대책 요구사항', area: '2.6. 접근 통제', title: '데이터 접근 통제', objective: '데이터베이스 레코드 수준 접근통제', description: '데이터베이스는 테이블·레코드 수준에서 접근 권한을 분리하고, 중요 데이터는 추가 접근통제를 적용하여야 한다.', requirement: 'DB 접근권한 설정', keyChecks: '테이블권한, 레코드권한, 중요데이터', order: 93 },
  { code: '2.6.5', domain: '2. 보호대책 요구사항', area: '2.6. 접근 통제', title: '무선 네트워크 접근 통제', objective: '무선 네트워크 인증 및 암호화', description: '무선 네트워크는 안전한 인증 및 암호화 방식을 적용하고, 비인가 무선AP 및 불법 무선공유기 사용을 차단하여야 한다.', requirement: '무선 네트워크 보안 설정 증적', keyChecks: '인증방식, 암호화설정, 무선AP차단', order: 94 },
  { code: '2.6.6', domain: '2. 보호대책 요구사항', area: '2.6. 접근 통제', title: '원격접근 통제', objective: '원격 접속 보안 통제', description: '원격에서 정보시스템에 접속 시 VPN, 인증서, OTP 등 안전한 인증 수단을 사용하고 접속 이력을 기록·관리하여야 한다.', requirement: '원격접속 보안 정책, 접속이력', keyChecks: 'VPN, 이중인증, 접속이력, 비인가차단', order: 95 },
  { code: '2.6.7', domain: '2. 보호대책 요구사항', area: '2.6. 접근 통제', title: '인터넷 접속 통제', objective: '인터넷 접근 허용 범위 통제', description: '내부 정보시스템의 인터넷 접속을 업무 목적에 따라 차단 또는 제한하고, 인터넷 접속 로그를 기록·관리하여야 한다.', requirement: '인터넷 접속 통제 정책, 접속이력', keyChecks: '허용사이트, 차단사이트, 접속로그', order: 96 },

  { code: '2.7.1', domain: '2. 보호대책 요구사항', area: '2.7. 암호화 적용', title: '저장 데이터 암호화', objective: '중요 저장 데이터 암호화', description: '개인정보, 비밀번호, 중요정보 등 저장 데이터는 암호화하여 보관하여야 한다.', requirement: '암호화 적용 증적', keyChecks: '개인정보암호화, 비밀번호암호화, 중요정보', order: 100 },
  { code: '2.7.2', domain: '2. 보호대책 요구사항', area: '2.7. 암호화 적용', title: '전송 데이터 암호화', objective: '데이터 전송 시 암호화', description: '중요 데이터를 네트워크로 전송하는 경우 TLS 등 암호화 통신을 사용하여야 한다.', requirement: 'TLS 설정, 암호화통신 증적', keyChecks: 'TLS적용, 암호화통신, 전송구간', order: 101 },
  { code: '2.7.3', domain: '2. 보호대책 요구사항', area: '2.7. 암호화 적용', title: '암호키 관리', objective: '암호키 생성·저장·교체·폐기 관리', description: '암호키는 안전하게 생성·저장하고, 주기적으로 교체하며, 폐기 시 완전히 삭제하여야 한다.', requirement: '암호키 관리 절차', keyChecks: '키생성, 키저장, 키교체, 키폐기', order: 102 },

  { code: '2.8.1', domain: '2. 보호대책 요구사항', area: '2.8. 정보시스템 도입 및 개발 보안', title: '보안 요구사항 정의', objective: '시스템 개발 시 보안요구사항 정의', description: '정보시스템을 도입·개발하는 경우 보안 요구사항을 정의하고, 개발 과정에 반영하여야 한다.', requirement: '보안요구사항 정의서', keyChecks: '보안요구사항, 개발반영, 검토', order: 110 },
  { code: '2.8.2', domain: '2. 보호대책 요구사항', area: '2.8. 정보시스템 도입 및 개발 보안', title: '개발환경 보안', objective: '개발·테스트·운영 환경 분리', description: '개발환경, 테스트환경, 운영환경을 분리하고, 소스코드 접근을 통제하여야 한다.', requirement: '환경분리 증적, 소스코드 접근통제', keyChecks: '환경분리, 소스코드통제, 운영데이터사용금지', order: 111 },
  { code: '2.8.3', domain: '2. 보호대책 요구사항', area: '2.8. 정보시스템 도입 및 개발 보안', title: '보안 테스트', objective: '개발 완료 후 보안 테스트', description: '정보시스템 개발 완료 후 취약점 분석, 코드 리뷰, 침투테스트 등 보안 테스트를 실시하여야 한다.', requirement: '보안테스트 보고서', keyChecks: '취약점분석, 코드리뷰, 침투테스트', order: 112 },
  { code: '2.8.4', domain: '2. 보호대책 요구사항', area: '2.8. 정보시스템 도입 및 개발 보안', title: '변경 관리', objective: '시스템 변경 시 승인·테스트·적용', description: '운영 중인 시스템 변경 시 변경 요청·승인·테스트·적용·검토 절차를 따라야 한다.', requirement: '변경관리 절차서, 변경이력', keyChecks: '변경요청, 승인, 테스트, 적용, 검토', order: 113 },
  { code: '2.8.5', domain: '2. 보호대책 요구사항', area: '2.8. 정보시스템 도입 및 개발 보안', title: '시험데이터 보안', objective: '운영데이터의 테스트 환경 사용 통제', description: '운영 중인 실제 데이터를 테스트 및 개발 목적으로 사용하지 않도록 통제하고, 불가피한 경우 데이터 마스킹 등 보호조치를 적용하여야 한다.', requirement: '테스트데이터 보호 절차', keyChecks: '운영데이터사용금지, 데이터마스킹, 테스트종료시삭제', order: 114 },
  { code: '2.8.6', domain: '2. 보호대책 요구사항', area: '2.8. 정보시스템 도입 및 개발 보안', title: '소프트웨어 정합성 및 라이선스 관리', objective: '소프트웨어 라이선스 및 무결성 확인', description: '정보시스템에 설치되는 소프트웨어는 정합성과 라이선스를 확인하고, 불법 소프트웨어 설치를 방지하여야 한다.', requirement: '라이선스 관리 대장, 소프트웨어 인벤토리', keyChecks: '라이선스확인, 정합성검증, 불법SW차단', order: 115 },

  { code: '2.9.1', domain: '2. 보호대책 요구사항', area: '2.9. 시스템 및 서비스 운영 관리', title: '운영 절차', objective: '시스템 운영 절차 수립·이행', description: '정보시스템의 일상 운영, 정기 유지보수, 비상 대응 절차를 수립하고 이행하여야 한다.', requirement: '운영절차서, 운영이력', keyChecks: '일상운영, 정기유지보수, 비상대응', order: 120 },
  { code: '2.9.2', domain: '2. 보호대책 요구사항', area: '2.9. 시스템 및 서비스 운영 관리', title: '백업 관리', objective: '중요 데이터 정기 백업 및 복구 테스트', description: '중요 데이터는 정기적으로 백업하고, 백업 데이터의 복구 가능성을 확인하기 위하여 복구 테스트를 실시하여야 한다.', requirement: '백업이력, 복구테스트 보고서', keyChecks: '정기백업, 복구테스트, 보관기간', order: 121 },
  { code: '2.9.3', domain: '2. 보호대책 요구사항', area: '2.9. 시스템 및 서비스 운영 관리', title: '용량 및 성능 관리', objective: '시스템 용량·성능 모니터링', description: 'CPU, 메모리, 저장공간 등 시스템 용량과 성능을 모니터링하고, 임계치 도달 시 조치하여야 한다.', requirement: '모니터링 설정, 용량계획', keyChecks: '용량모니터링, 성능모니터링, 임계치조치', order: 122 },
  { code: '2.9.4', domain: '2. 보호대책 요구사항', area: '2.9. 시스템 및 서비스 운영 관리', title: '악성코드 방어', objective: '백신 설치 및 업데이트', description: '모든 시스템에 백신 프로그램을 설치하고, 정기적으로 업데이트하며 실시간 감시를 해야 한다.', requirement: '백신 설치·업데이트 증적', keyChecks: '백신설치, 정기업데이트, 실시간감시', order: 123 },
  { code: '2.9.5', domain: '2. 보호대책 요구사항', area: '2.9. 시스템 및 서비스 운영 관리', title: '패치 관리', objective: '보안 패치 적용', description: '운영체제, 미들웨어, 애플리케이션 등 보안 패치를 적기에 적용하여야 한다.', requirement: '패치 적용 이력', keyChecks: '보안패치, 적기적용, 테스트후적용', order: 124 },
  { code: '2.9.6', domain: '2. 보호대책 요구사항', area: '2.9. 시스템 및 서비스 운영 관리', title: '로그 저장 및 백업', objective: '로그 데이터 정기 백업 및 보관', description: '보안감사 로그, 시스템 로그 등 중요 로그 데이터를 정기적으로 백업하고, 백업 데이터의 가용성을 주기적으로 확인하여야 한다.', requirement: '로그 백업 정책, 백업 이력', keyChecks: '정기백업, 보관기간, 복구테스트', order: 125 },
  { code: '2.9.7', domain: '2. 보호대책 요구사항', area: '2.9. 시스템 및 서비스 운영 관리', title: '시간 동기화', objective: '시스템 간 시간 동기화', description: '정보시스템 간 정확한 시간 동기화를 위하여 NTP 등 시간 동기화 프로토콜을 사용하고, 동기화 상태를 주기적으로 점검하여야 한다.', requirement: 'NTP 설정, 동기화 점검 이력', keyChecks: 'NTP서버설정, 정기동기화, 시간차이점검', order: 126 },

  { code: '2.10.1', domain: '2. 보호대책 요구사항', area: '2.10. 시스템 및 서비스 보안 관리', title: '취약점 관리', objective: '정기적 취약점 스캔 및 조치', description: '시스템·애플리케이션 취약점을 정기적으로 스캔하고, 발견된 취약점을 조치하여야 한다.', requirement: '취약점 스캔 보고서, 조치 증적', keyChecks: '정기스캔, 조치, 재발방지', order: 130 },
  { code: '2.10.2', domain: '2. 보호대책 요구사항', area: '2.10. 시스템 및 서비스 보안 관리', title: '보안감사 로그', objective: '보안 이벤트 로그 생성·보관', description: '접근, 변경, 오류 등 보안 이벤트를 로그로 기록하고 1년 이상 보관하여야 한다.', requirement: '로그 설정, 보관 증적', keyChecks: '로그생성, 1년보관, 위변조방지', order: 131 },
  { code: '2.10.3', domain: '2. 보호대책 요구사항', area: '2.10. 시스템 및 서비스 보안 관리', title: '로그 모니터링', objective: '로그 분석 및 이상 징후 탐지', description: '보안감사 로그를 정기적으로 분석하고, 이상 징후를 탐지·대응하여야 한다.', requirement: '로그 분석 이력, 대응 증적', keyChecks: '정기분석, 이상탐지, 대응', order: 132 },
  { code: '2.10.4', domain: '2. 보호대책 요구사항', area: '2.10. 시스템 및 서비스 보안 관리', title: '클라이언트 단말 보안', objective: '단말 보안조치', description: '클라이언트 단말에 백신, 패치, 디바이스 제어 등 보안조치를 해야 한다.', requirement: '단말 보안 설정', keyChecks: '백신, 패치, 디바이스제어, USB통제', order: 133 },
  { code: '2.10.5', domain: '2. 보호대책 요구사항', area: '2.10. 시스템 및 서비스 보안 관리', title: '시스템 보안 설정', objective: 'OS·서버 보안 설정 강화', description: '서버 및 시스템의 보안 설정(불필요 서비스 제거, 커널 파라미터 조정 등)을 표준화된 기준에 따라 적용하여야 한다.', requirement: '시스템 보안 설정 기준, 적용 증적', keyChecks: '불필요서비스제거, 커널보안, 시스템파라미터', order: 134 },
  { code: '2.10.6', domain: '2. 보호대책 요구사항', area: '2.10. 시스템 및 서비스 보안 관리', title: 'DNS 보안', objective: 'DNS 서비스 보안 설정', description: 'DNS 서비스는 Zone Transfer 제한, DNSSEC 적용, 캐시 포이즈닝 방지 등 보안 설정을 적용하여야 한다.', requirement: 'DNS 보안 설정 증적', keyChecks: 'ZoneTransfer제한, DNSSEC, 캐시보호', order: 135 },
  { code: '2.10.7', domain: '2. 보호대책 요구사항', area: '2.10. 시스템 및 서비스 보안 관리', title: '이메일 보안', objective: '이메일 서비스 보안설정 및 스팸차단', description: '이메일 서비스는 SPF, DKIM 등 발송자 인증을 적용하고, 피싱 및 스팸메일 차단 조치를 하여야 한다.', requirement: '이메일 보안 설정 증적', keyChecks: 'SPF, DKIM, DMARC, 스팸필터', order: 136 },
  { code: '2.10.8', domain: '2. 보호대책 요구사항', area: '2.10. 시스템 및 서비스 보안 관리', title: '웹/애플리케이션 보안', objective: '웹 취약점 차단 및 보안 설정', description: '웹 서버 및 애플리케이션은 SQL Injection, XSS 등 주요 웹 취약점 차단을 위한 보안 설정을 적용하여야 한다.', requirement: '웹 보안 설정, WAF 적용 증적', keyChecks: 'SQL인젝션차단, XSS차단, WAF, 웹취약점점검', order: 137 },
  { code: '2.10.9', domain: '2. 보호대책 요구사항', area: '2.10. 시스템 및 서비스 보안 관리', title: '데이터베이스 보안', objective: '데이터베이스 접근 통제 및 감사', description: '데이터베이스는 접근 통제, 패치 관리, 감사 로그 활성화 등 보안 설정을 적용하고 정기적으로 점검하여야 한다.', requirement: 'DB 보안 설정, 감사로그 증적', keyChecks: 'DB접근통제, DB패치, 감사로그, 암호화', order: 138 },

  { code: '2.11.1', domain: '2. 보호대책 요구사항', area: '2.11. 사고예방 및 대응', title: '침해사고 대응 계획', objective: '침해사고 대응 체계 구축', description: '침해사고 대응 계획, 조직, 절차를 수립하고 정기적으로 훈련해야 한다.', requirement: '대응계획서, 훈련이력', keyChecks: '대응계획, 조직, 절차, 훈련', order: 140 },
  { code: '2.11.2', domain: '2. 보호대책 요구사항', area: '2.11. 사고예방 및 대응', title: '사고 보고', objective: '보안 사고 내부·외부 보고', description: '사고 발생 시 내부 보고 절차에 따라 보고하고, 관할기관 및 이용자에게 신고해야 한다.', requirement: '보고 이력, 신고 증적', keyChecks: '내부보고, 외부신고, 이용자통지', order: 141 },
  { code: '2.11.3', domain: '2. 보호대책 요구사항', area: '2.11. 사고예방 및 대응', title: '사고 조사', objective: '사고 원인 및 영향 조사', description: '사고 원인, 영향 범위, 재발 방지 대책을 조사하고 기록해야 한다.', requirement: '사고조사 보고서', keyChecks: '원인조사, 영향범위, 재발방지', order: 142 },
  { code: '2.11.4', domain: '2. 보호대책 요구사항', area: '2.11. 사고예방 및 대응', title: '사고 복구', objective: '사고 후 정상화 조치', description: '정상화 조치, 데이터 복구, 서비스 재개 절차를 따라야 한다.', requirement: '복구 이력, 서비스재개 증적', keyChecks: '정상화, 데이터복구, 서비스재개', order: 143 },
  { code: '2.11.5', domain: '2. 보호대책 요구사항', area: '2.11. 사고예방 및 대응', title: '모의훈련', objective: '연 1회 이상 침해사고 모의훈련 실시', description: '침해사고 대응 절차의 실효성 확인을 위하여 연 1회 이상 모의훈련을 실시하고 결과를 기록·분석하여 개선하여야 한다.', requirement: '모의훈련 계획, 결과 보고서', keyChecks: '연1회훈련, 시나리오다양화, 결과분석', order: 144 },

  { code: '2.12.1', domain: '2. 보호대책 요구사항', area: '2.12. 재해복구', title: '재해복구 계획', objective: '재해복구 계획 수립', description: 'RTO, RPO를 정의하고 재해복구 계획을 수립해야 한다.', requirement: '재해복구계획서, RTO/RPO 정의', keyChecks: 'RTO, RPO, 재해복구절차', order: 150 },
  { code: '2.12.2', domain: '2. 보호대책 요구사항', area: '2.12. 재해복구', title: '재해복구 테스트', objective: '연 1회 이상 재해복구 테스트', description: '연 1회 이상 재해복구 테스트를 실시하고 결과를 기록해야 한다.', requirement: '재해복구테스트 보고서', keyChecks: '연1회테스트, 결과기록, 개선조치', order: 151 },
  { code: '2.12.3', domain: '2. 보호대책 요구사항', area: '2.12. 재해복구', title: '가용성 및 중복성', objective: '중요 시스템 이중화', description: '중요 시스템은 이중화, 클러스터링 등 중복성 조치를 해야 한다.', requirement: '이중화 구성도, 테스트 증적', keyChecks: '이중화, 클러스터링, 로드밸런싱', order: 152 },
];

async function main() {
  console.log('🌱 ISMS-P 통제항목 Seed 시작 (비파괴 upsert)...');

  // 비파괴 모드: 기존 통제항목은 code 기준으로 갱신, 없으면 삽입한다.
  // 사용자 데이터(GapAnalysis 등 연관 레코드)는 절대 삭제하지 않는다.
  let upserted = 0;
  for (const item of complianceItems) {
    await prisma.iSMSControl.upsert({
      where: { code: item.code },
      create: item,
      update: {
        domain: item.domain,
        area: item.area,
        title: item.title,
        objective: item.objective,
        description: item.description,
        requirement: item.requirement,
        keyChecks: item.keyChecks,
        order: item.order,
      },
    });
    upserted += 1;
  }

  console.log(`✅ ${upserted}개 통제항목 upsert 완료`);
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
