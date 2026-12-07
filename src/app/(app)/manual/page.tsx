'use client';
import { useState, useEffect, useMemo, useCallback } from 'react';
import { Card } from '@/app/(app)/ui/Card';
import { Button } from '@/app/(app)/ui/Button';
import { Badge } from '@/app/(app)/ui/Badge';
import { ProgressBar } from '@/app/(app)/ui/ProgressBar';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, Legend, LineChart, Line } from 'recharts';

interface ControlItem {
  code: string;
  domain: string;
  area: string;
  title: string;
  objective: string;
  requirement: string;
  keyChecks: string[];
}

const DOMAINS = [
  '관리체계 수립', '보안운영 관리', '접근통제 관리', '정보보호 교육',
  '보안점검 관리', '물리적 보안', '기술적 보안', '개인정보 보호',
  '업무연속성 관리', '공급망 보안', '클라우드 보안', '개발보안'
];

const CONTROL_ITEMS_101: ControlItem[] = [
  { code: 'ISMS-P-001', domain: '관리체계 수립', area: '정보보호 방침', title: '정보보호 방침 수립 및 시행', objective: '조직의 정보보호 방향성과 원칙을 정의', requirement: '최고경영자가 정보보호 방침을 수립·시행', keyChecks: ['정보보호 방침 문서 존재', '최고경영자 결재', '전사 공지'] },
  { code: 'ISMS-P-002', domain: '관리체계 수립', area: '정보보호 조직', title: '정보보호 전담조직 구성', objective: '정보보호 업무 전담 조직 운영', requirement: '정보보호 전담조직을 공식적으로 구성·운영', keyChecks: ['전담조직 구성 문서', '조직도 반영', '전담인력 배치'] },
  { code: 'ISMS-P-003', domain: '관리체계 수립', area: '정보보호 조직', title: '정보보호 책임자 지정', objective: '정보보호 총괄 책임자 지정', requirement: '임원급 정보보호 책임자를 지정', keyChecks: ['책임자 임명장', '임원급 여부', '권한 위임'] },
  { code: 'ISMS-P-004', domain: '보안운영 관리', area: '자산관리', title: '정보자산 목록 관리', objective: '조직의 정보자산을 체계적으로 관리', requirement: '정보자산 목록을 작성·유지', keyChecks: ['자산목록 문서', '정기적 갱신', '책임자 지정'] },
  { code: 'ISMS-P-005', domain: '보안운영 관리', area: '자산관리', title: '정보자산 분류 및 평가', objective: '정보자산의 중요도 분류', requirement: '정보자산을 기밀성·무결성·가용성 기준으로 분류', keyChecks: ['분류기준 문서', '분류 결과', '라벨링 적용'] },
  { code: 'ISMS-P-006', domain: '보안운영 관리', area: '위험관리', title: '정보보호 위험분석', objective: '정보보호 위험을 체계적으로 분석', requirement: '정기적으로 위험분석 실시', keyChecks: ['위험분석 절차', '분석 주기', '분석 결과 문서'] },
  { code: 'ISMS-P-007', domain: '보안운영 관리', area: '위험관리', title: '정보보호 위험처리', objective: '분석된 위험을 적절히 처리', requirement: '위험처리 계획을 수립·이행', keyChecks: ['위험처리 계획', '이행 현황', '잔여위험 관리'] },
  { code: 'ISMS-P-008', domain: '접근통제 관리', area: '사용자 접근관리', title: '사용자 등록 및 해지', objective: '시스템 사용자 접근권한 lifecycle 관리', requirement: '사용자 등록·변경·해지 절차 마련', keyChecks: ['등록/해지 절차', '승인 프로세스', '즉시 반영'] },
  { code: 'ISMS-P-009', domain: '접근통제 관리', area: '사용자 접근관리', title: '접근권한 정기 검토', objective: '접근권한 적정성 정기 점검', requirement: '분기별 이상 접근권한 검토', keyChecks: ['검토 주기', '검토 결과', '조정 이력'] },
  { code: 'ISMS-P-010', domain: '접근통제 관리', area: '시스템 접근통제', title: '시스템 접근 제한', objective: '인가된 사용자만 시스템 접근 허용', requirement: '접근통제 메커니즘 구현', keyChecks: ['인증機制', '권한 분리', '접근로그'] },
  { code: 'ISMS-P-011', domain: '접근통제 관리', area: '시스템 접근통제', title: '고유식별정보 접근통제', objective: '고유식별정보 접근 엄격 통제', requirement: '주민번호 등 고유식별정보 접근 제한', keyChecks: ['접근차단', '암호화', '접근이력'] },
  { code: 'ISMS-P-012', domain: '정보보호 교육', area: '보안 인식제고', title: '임직원 정보보호 교육', objective: '전 임직원 보안 인식 제고', requirement: '연 1회 이상 정보보호 교육 실시', keyChecks: ['교육 계획', '교육 실적', '평가 결과'] },
  { code: 'ISMS-P-013', domain: '정보보호 교육', area: '전문가 양성', title: '정보보호 전문가 양성', objective: '전문 보안인력 양성', requirement: '정보보호 전문인력 양성 계획 수립', keyChecks: ['전문인력 현황', '양성 계획', '자격 취득'] },
  { code: 'ISMS-P-014', domain: '보안점검 관리', area: '자체점검', title: '정보보호 자체점검', objective: '정보보호 수준 자체 진단', requirement: '연 1회 이상 자체점검 실시', keyChecks: ['점검 계획', '점검 결과', '개선조치'] },
  { code: 'ISMS-P-015', domain: '보안점검 관리', area: '모의해킹', title: '모의해킹 실시', objective: '외부 공격 관점 보안 취약점 진단', requirement: '연 1회 이상 모의해킹 실시', keyChecks: ['모의해킹 업체', '진단 범위', '결과 보고서'] },
  { code: 'ISMS-P-016', domain: '보안점검 관리', area: '취약점 분석', title: '보안취약점 분석·평가', objective: '시스템 취약점 정기 분석', requirement: '분기별 취약점 스캔 실시', keyChecks: ['스캔 도구', '스캔 주기', '패치 이력'] },
  { code: 'ISMS-P-017', domain: '물리적 보안', area: '물리적 접근통제', title: '보안구역 설정 및 관리', objective: '중요 시설 물리적 보호', requirement: '보안구역 설정 및 접근통제', keyChecks: ['보안구역 지정', '출입통제', '방문자 관리'] },
  { code: 'ISMS-P-018', domain: '물리적 보안', area: '물리적 접근통제', title: '출입통제 시스템 운영', objective: '보안구역 출입 엄격 통제', requirement: '출입카드, 생체인증 등 출입통제 시스템 운영', keyChecks: ['출입시스템', '권한관리', '출입기록'] },
  { code: 'ISMS-P-019', domain: '물리적 보안', area: '시설 보안', title: '전기·냉방 시설 관리', objective: '서버실 전기·냉방 안정적 운영', requirement: 'UPS, 항온항습기 등 시설 관리', keyChecks: ['UPS 점검', '냉방시설', '이중화'] },
  { code: 'ISMS-P-020', domain: '물리적 보안', area: '시설 보안', title: '소방 시설 관리', objective: '화재 예방 및 진압 시설 운영', requirement: '소방시설 정기 점검', keyChecks: ['소화설비', '감지기', '점검이력'] },
  { code: 'ISMS-P-021', domain: '기술적 보안', area: '악성코드 방지', title: '악성코드 방지 조치', objective: '악성코드로부터 시스템 보호', requirement: '백신 프로그램 설치·운영', keyChecks: ['백신 설치', '업데이트', '정기검사'] },
  { code: 'ISMS-P-022', domain: '기술적 보안', area: '백업관리', title: '정보시스템 백업', objective: '시스템 및 데이터 백업', requirement: '중요 정보 정기 백업', keyChecks: ['백업 주기', '백업 범위', '백업介质'] },
  { code: 'ISMS-P-023', domain: '기술적 보안', area: '백업관리', title: '백업 복구 테스트', objective: '백업 데이터 복구 가능성 검증', requirement: '반기 1회 이상 복구 테스트', keyChecks: ['테스트 계획', '테스트 결과', '개선조치'] },
  { code: 'ISMS-P-024', domain: '기술적 보안', area: '로그관리', title: '접속로그 기록 및 관리', objective: '시스템 접속이력 기록', requirement: '접속로그를 6개월 이상 보관', keyChecks: ['로그수집', '보관기간', '무결성'] },
  { code: 'ISMS-P-025', domain: '기술적 보안', area: '로그관리', title: '접속로그 분석 및 점검', objective: '로그 기반 이상징후 탐지', requirement: '정기적으로 로그 분석', keyChecks: ['분석주기', '분석도구', '이상징후'] },
  { code: 'ISMS-P-026', domain: '기술적 보안', area: '암호화', title: '중요정보 암호화 저장', objective: '저장된 중요정보 암호화', requirement: '개인정보 등 중요정보 암호화 저장', keyChecks: ['암호화대상', '암호화알고리즘', '키관리'] },
  { code: 'ISMS-P-027', domain: '기술적 보안', area: '암호화', title: '중요정보 암호화 전송', objective: '전송 중 중요정보 암호화', requirement: '개인정보 등 중요정보 암호화 전송', keyChecks: ['SSL/TLS', '암호화프로토콜', '인증서'] },
  { code: 'ISMS-P-028', domain: '기술적 보안', area: '네트워크 보안', title: '방화벽 설치·운영', objective: '네트워크 경계 방어', requirement: '방화벽 설치·운영', keyChecks: ['방화벽정책', '정책검토', '로그관리'] },
  { code: 'ISMS-P-029', domain: '기술적 보안', area: '네트워크 보안', title: '침입탐지/방지 시스템', objective: '네트워크 침입 탐지 및 차단', requirement: 'IDS/IPS 설치·운영', keyChecks: ['IDS/IPS운영', '시그니처', '알림체계'] },
  { code: 'ISMS-P-030', domain: '기술적 보안', area: '네트워크 보안', title: 'DDoS 방어 조치', objective: 'DDoS 공격으로부터 서비스 보호', requirement: 'DDoS 방어체계 구축', keyChecks: ['DDoS장비', '트래픽분석', '대응절차'] },
  { code: 'ISMS-P-031', domain: '개인정보 보호', area: '개인정보 처리', title: '개인정보 처리방침 공개', objective: '개인정보 처리방침 투명성 확보', requirement: '개인정보 처리방침 공개', keyChecks: ['처리방침', '공개여부', '내용적정성'] },
  { code: 'ISMS-P-032', domain: '개인정보 보호', area: '개인정보 처리', title: '개인정보 수집·이용 동의', objective: '개인정보 수집·이용 적법성 확보', requirement: '정보주체 동의 획득', keyChecks: ['동의서', '동의항목', '철회절차'] },
  { code: 'ISMS-P-033', domain: '개인정보 보호', area: '개인정보 파기', title: '개인정보 파기 절차', objective: '보유기간 경과 개인정보 파기', requirement: '파기절차 및 방법 마련', keyChecks: ['파기절차', '파기주기', '파기기록'] },
  { code: 'ISMS-P-034', domain: '개인정보 보호', area: '개인정보 파기', title: '개인정보 파기 방법', objective: '복구 불가능한 방식으로 파기', requirement: '물리적·기술적 파기 방법 적용', keyChecks: ['파기방법', '복구불가', '입회파기'] },
  { code: 'ISMS-P-035', domain: '업무연속성 관리', area: '비상대응', title: '보안사고 대응 절차', objective: '보안사고 발생 시 신속 대응', requirement: '보안사고 대응절차 마련', keyChecks: ['대응절차', '담당자', '보고체계'] },
  { code: 'ISMS-P-036', domain: '업무연속성 관리', area: '비상대응', title: '보안사고 보고 체계', objective: '보안사고 적시 보고', requirement: '보안사고 보고체계 구축', keyChecks: ['보고경로', '보고시기', '대외보고'] },
  { code: 'ISMS-P-037', domain: '업무연속성 관리', area: '재해복구', title: '재해복구 계획 수립', objective: '재해 발생 시 업무복구', requirement: '재해복구계획 수립', keyChecks: ['재해복구계획', 'RTO/RPO', '복구절차'] },
  { code: 'ISMS-P-038', domain: '업무연속성 관리', area: '재해복구', title: '재해복구 훈련 실시', objective: '재해복구계획 유효성 검증', requirement: '연 1회 이상 재해복구 훈련', keyChecks: ['훈련계획', '훈련결과', '개선조치'] },
  { code: 'ISMS-P-039', domain: '공급망 보안', area: '외부위탁 관리', title: '보안업무 외부위탁 관리', objective: '외부위탁 보안관리', requirement: '외부위탁 시 보안요건 명시', keyChecks: ['위탁계약서', '보안조항', '점검권'] },
  { code: 'ISMS-P-040', domain: '공급망 보안', area: '외부위탁 관리', title: '위탁업체 보안점검', objective: '위탁업체 보안수준 관리', requirement: '위탁업체 정기 보안점검', keyChecks: ['점검주기', '점검항목', '시정조치'] },
  { code: 'ISMS-P-041', domain: '클라우드 보안', area: '클라우드 서비스', title: '클라우드 서비스 보안기준', objective: '클라우드 서비스 안전성 확보', requirement: '클라우드 서비스 보안기준 마련', keyChecks: ['보안기준', '서비스평가', '모니터링'] },
  { code: 'ISMS-P-042', domain: '클라우드 보안', area: '클라우드 서비스', title: '클라우드 데이터 보호', objective: '클라우드 환경 데이터 보호', requirement: '클라우드 저장 데이터 암호화', keyChecks: ['암호화', '접근통제', '백업'] },
  { code: 'ISMS-P-043', domain: '개발보안', area: '보안개발 lifecycle', title: '보안개발절차 수립', objective: '개발과정 보안활동 내재화', requirement: '보안개발절차 수립·시행', keyChecks: ['보안개발절차', '보안활동', '검증'] },
  { code: 'ISMS-P-044', domain: '개발보안', area: '보안개발 lifecycle', title: '소스코드 보안검토', objective: '소스코드 내 보안취약점 제거', requirement: '소스코드 보안검토 실시', keyChecks: ['코드검토', '보안도구', '수정이력'] },
  { code: 'ISMS-P-045', domain: '개발보안', area: '보안테스트', title: '보안테스트 실시', objective: '개발완료 시스템 보안테스트', requirement: '서비스 전 보안테스트 실시', keyChecks: ['보안테스트', '테스트도구', '결과보고서'] },
  { code: 'ISMS-P-046', domain: '관리체계 수립', area: '문서관리', title: '정보보호 문서 관리', objective: '정보보호 문서 체계적 관리', requirement: '정보보호 문서 관리절차 마련', keyChecks: ['문서관리절차', '버전관리', '배포통제'] },
  { code: 'ISMS-P-047', domain: '관리체계 수립', area: '문서관리', title: '기록 관리', objective: '정보보호 기록 보존', requirement: '정보보호 기록 관리절차 마련', keyChecks: ['기록관리', '보존기간', '폐기절차'] },
  { code: 'ISMS-P-048', domain: '관리체계 수립', area: '내부심사', title: '정보보호 내부심사', objective: 'ISMS 운영 적정성 내부심사', requirement: '연 1회 이상 내부심사 실시', keyChecks: ['내부심사계획', '심사결과', '시정조치'] },
  { code: 'ISMS-P-049', domain: '관리체계 수립', area: '경영검토', title: '정보보호 경영검토', objective: '최고경영자 정보보호 성과 검토', requirement: '최고경영자 정기 경영검토', keyChecks: ['경영검토', '검토항목', '의사결정'] },
  { code: 'ISMS-P-050', domain: '보안운영 관리', area: '변경관리', title: '시스템 변경 관리', objective: '시스템 변경 시 보안영향 관리', requirement: '변경관리 절차 마련', keyChecks: ['변경신청', '영향분석', '승인'] },
  { code: 'ISMS-P-051', domain: '보안운영 관리', area: '패치관리', title: '보안패치 관리', objective: '보안패치 적기 적용', requirement: '보안패치 관리절차 마련', keyChecks: ['패치확인', '테스트', '적용'] },
  { code: 'ISMS-P-052', domain: '보안운영 관리', area: '미디어보안', title: '저장매체 보안 관리', objective: '이동식 저장매체 보안관리', requirement: '저장매체 반출입 관리', keyChecks: ['반출입절차', '암호화', '폐기'] },
  { code: 'ISMS-P-053', domain: '접근통제 관리', area: '원격접속', title: '원격접속 보안', objective: '원격접속 보안성 확보', requirement: '원격접속 시 보안조치 적용', keyChecks: ['VPN', '이중인증', '접속로그'] },
  { code: 'ISMS-P-054', domain: '접근통제 관리', area: '원격접속', title: '재택근무 보안', objective: '재택근무 환경 보안관리', requirement: '재택근무 보안기준 마련', keyChecks: ['보안기준', '단말보안', '접근통제'] },
  { code: 'ISMS-P-055', domain: '기술적 보안', area: '웹보안', title: '웹 애플리케이션 보안', objective: '웹 애플리케이션 보안 취약점 제거', requirement: '웹방화벽(WAF) 설치·운영', keyChecks: ['WAF설치', '정책', '로그'] },
  { code: 'ISMS-P-056', domain: '기술적 보안', area: '웹보안', title: '웹 취약점 점검', objective: '웹 애플리케이션 취약점 정기 점검', requirement: '분기별 웹 취약점 점검', keyChecks: ['점검도구', '점검항목', '수정이력'] },
  { code: 'ISMS-P-057', domain: '기술적 보안', area: '메일보안', title: '이메일 보안 조치', objective: '이메일 보안 위협으로부터 보호', requirement: '이메일 보안솔루션 운영', keyChecks: ['스팸필터', '악성코드', '암호메일'] },
  { code: 'ISMS-P-058', domain: '기술적 보안', area: '엔드포인트', title: 'endpoint 보안 관리', objective: '엔드포인트 단말 보안관리', requirement: '보안프로그램 설치·운영', keyChecks: ['보안프로그램', '정책', '모니터링'] },
  { code: 'ISMS-P-059', domain: '기술적 보안', area: '엔드포인트', title: 'USB 저장매체 통제', objective: 'USB 저장매체 사용 통제', requirement: 'USB 사용 통제정책 적용', keyChecks: ['USB차단', '예외승인', '로그'] },
  { code: 'ISMS-P-060', domain: '개인정보 보호', area: '개인정보 안전성', title: '개인정보 안전성 확보', objective: '개인정보 안전성 확보조치', requirement: '기술적·관리적·물리적 조치', keyChecks: ['접근통제', '암호화', '교육'] },
  { code: 'ISMS-P-061', domain: '개인정보 보호', area: '개인정보 안전성', title: '개인정보 접근기록 관리', objective: '개인정보 접근이력 관리', requirement: '개인정보처리시스템 접근기록 보관', keyChecks: ['접근기록', '보관기간', '분석'] },
  { code: 'ISMS-P-062', domain: '개인정보 보호', area: '개인정보 위탁', title: '개인정보 처리 위탁 관리', objective: '개인정보 위탁 시 안전성 확보', requirement: '위탁 시 보안요건 명시', keyChecks: ['위탁계약', '보안조항', '감독'] },
  { code: 'ISMS-P-063', domain: '개인정보 보호', area: '개인정보 영향평가', title: '개인정보 영향평가', objective: '개인정보 처리 전 영향평가', requirement: '개인정보 영향평가 실시', keyChecks: ['평가절차', '평가결과', '개선조치'] },
  { code: 'ISMS-P-064', domain: '업무연속성 관리', area: '백업센터', title: '백업센터 운영', objective: '재해 시 업무 연속성 확보', requirement: '백업센터 구축·운영', keyChecks: ['백업센터', '동기화', '전환훈련'] },
  { code: 'ISMS-P-065', domain: '공급망 보안', area: '공급망 위험', title: '공급망 보안위험 관리', objective: '공급망 보안위험 관리', requirement: '공급망 보안위험 분석·관리', keyChecks: ['위험분석', '관리계획', '모니터링'] },
  { code: 'ISMS-P-066', domain: '클라우드 보안', area: '클라우드 모니터링', title: '클라우드 보안 모니터링', objective: '클라우드 환경 보안 모니터링', requirement: '클라우드 보안 모니터링 체계 구축', keyChecks: ['모니터링', '알림', '대응'] },
  { code: 'ISMS-P-067', domain: '개발보안', area: '오픈소스', title: '오픈소스 보안 관리', objective: '오픈소스 보안위험 관리', requirement: '오픈소스 보안관리 절차 마련', keyChecks: ['오픈소스목록', '취약점확인', '패치'] },
  { code: 'ISMS-P-068', domain: '개발보안', area: 'API 보안', title: 'API 보안 관리', objective: 'API 보안성 확보', requirement: 'API 보안관리 절차 마련', keyChecks: ['인증', '인가', '속도제한'] },
  { code: 'ISMS-P-069', domain: '관리체계 수립', area: '법규준수', title: '관련 법규 준수', objective: '정보보호 관련 법규 준수', requirement: '적용 법규 파악·준수', keyChecks: ['법규목록', '준수여부', '점검'] },
  { code: 'ISMS-P-070', domain: '보안운영 관리', area: '구성관리', title: '시스템 구성 관리', objective: '시스템 보안구성 관리', requirement: '보안구성기준 마련·준수', keyChecks: ['구성기준', '설정관리', '검증'] },
  { code: 'ISMS-P-071', domain: '보안운영 관리', area: '용량관리', title: '시스템 용량 관리', objective: '시스템 자원 용량 관리', requirement: '시스템 용량 모니터링', keyChecks: ['모니터링', '임계치', '확장계획'] },
  { code: 'ISMS-P-072', domain: '접근통제 관리', area: 'Privileged Access', title: '관리자 계정 관리', objective: '관리자 계정 보안관리', requirement: '관리자 계정 분리·관리', keyChecks: ['계정분리', '승인', '모니터링'] },
  { code: 'ISMS-P-073', domain: '접근통제 관리', area: 'Privileged Access', title: '특권접근 세션 관리', objective: '특권접근 세션 기록·관리', requirement: '특권접근 세션 관리솔루션 운영', keyChecks: ['세션기록', '실시간모니터링', '감사'] },
  { code: 'ISMS-P-074', domain: '기술적 보안', area: '인증관리', title: '다중인증(MFA) 적용', objective: '중요 시스템 다중인증 적용', requirement: '관리자·원격접속 시 MFA 적용', keyChecks: ['MFA적용', '인증수단', '예외관리'] },
  { code: 'ISMS-P-075', domain: '기술적 보안', area: '인증관리', title: '패스워드 정책 관리', objective: '강력한 패스워드 정책 적용', requirement: '패스워드 복잡성·주기 변경 정책', keyChecks: ['복잡성', '변경주기', '최신화'] },
  { code: 'ISMS-P-076', domain: '기술적 보안', area: '데이터 유출방지', title: 'DLP 시스템 운영', objective: '중요정보 유출 방지', requirement: 'DLP 솔루션 설치·운영', keyChecks: ['DLP설치', '정책', '알림'] },
  { code: 'ISMS-P-077', domain: '기술적 보안', area: '데이터 유출방지', title: '중요정보 반출 통제', objective: '중요정보 반출 통제', requirement: '중요정보 반출 승인절차', keyChecks: ['반출절차', '승인', '로그'] },
  { code: 'ISMS-P-078', domain: '개인정보 보호', area: '개인정보 권리', title: '개인정보主体 권리 보장', objective: '정보주체 권리 보장', requirement: '열람·정정·삭제·처리정지 절차', keyChecks: ['절차마련', '처리기한', '거부사유'] },
  { code: 'ISMS-P-079', domain: '개인정보 보호', area: '개인정보 권리', title: '개인정보 열람·정정·삭제', objective: '정보주체 요청 적기 처리', requirement: '정보주체 요청 시 조치', keyChecks: ['요청접수', '처리', '결과통지'] },
  { code: 'ISMS-P-080', domain: '업무연속성 관리', area: 'BCP', title: '업무연속성계획 수립', objective: '업무연속성 확보', requirement: '업무연속성계획(BCP) 수립', keyChecks: ['BCP문서', '핵심업무', '복구전략'] },
  { code: 'ISMS-P-081', domain: '공급망 보안', area: '계약보안', title: '보안계약서 관리', objective: '계약 시 보안요건 반영', requirement: '보안계약서 표준양식 마련', keyChecks: ['표준양식', '보안조항', '검토'] },
  { code: 'ISMS-P-082', domain: '클라우드 보안', area: '클라우드 거버넌스', title: '클라우드 보안 거버넌스', objective: '클라우드 사용 보안거버넌스', requirement: '클라우드 보안정책 마련', keyChecks: ['보안정책', '승인절차', '모니터링'] },
  { code: 'ISMS-P-083', domain: '개발보안', area: 'CI/CD 보안', title: 'CI/CD 파이프라인 보안', objective: 'CI/CD 파이프라인 보안성 확보', requirement: 'CI/CD 보안관리 절차 마련', keyChecks: ['보안검증', '시크릿관리', '감사'] },
  { code: 'ISMS-P-084', domain: '관리체계 수립', area: 'KPI 관리', title: '정보보호 KPI 관리', objective: '정보보호 성과 측정', requirement: '정보보호 KPI 설정·관리', keyChecks: ['KPI설정', '측정', '보고'] },
  { code: 'ISMS-P-085', domain: '보안운영 관리', area: '모바일 보안', title: '모바일 기기 보안관리', objective: '모바일 기기 보안관리', requirement: '모바일 기기 보안정책 마련', keyChecks: ['보안정책', 'MDM', '분실대응'] },
  { code: 'ISMS-P-086', domain: '보안운영 관리', area: '모바일 보안', title: 'BYOD 보안정책', objective: 'BYOD 환경 보안관리', requirement: 'BYOD 보안정책 마련', keyChecks: ['BYOD정책', '분리', '초기화'] },
  { code: 'ISMS-P-087', domain: '접근통제 관리', area: 'Zero Trust', title: 'Zero Trust 아키텍처', objective: 'Zero Trust 보안모델 적용', requirement: 'Zero Trust 아키텍처 도입 검토', keyChecks: ['검토결과', '도입계획', '시범운영'] },
  { code: 'ISMS-P-088', domain: '기술적 보안', area: 'SIEM', title: '보안관제센터(SOC) 운영', objective: '24/7 보안관제 운영', requirement: 'SOC 운영 또는 외부 위탁', keyChecks: ['SOC운영', '관제항목', '대응절차'] },
  { code: 'ISMS-P-089', domain: '기술적 보안', area: 'SIEM', title: '보안이벤트 상관분석', objective: '보안이벤트 통합 분석', requirement: 'SIEM 솔루션 운영', keyChecks: ['SIEM운영', '상관분석', '알림'] },
  { code: 'ISMS-P-090', domain: '개인정보 보호', area: '가명정보', title: '가명정보 처리 관리', objective: '가명정보 처리 적법성 확보', requirement: '가명정보 처리절차 마련', keyChecks: ['가명절차', '재결합방지', '안전조치'] },
  { code: 'ISMS-P-091', domain: '개인정보 보호', area: '국외이전', title: '개인정보 국외이전 관리', objective: '개인정보 국외이전 적법성 확보', requirement: '국외이전 시 정보주체 동의', keyChecks: ['동의획득', '이전국가', '보호조치'] },
  { code: 'ISMS-P-092', domain: '업무연속성 관리', area: 'RTO/RPO', title: '복구목표설정 및 관리', objective: '재해복구 목표설정', requirement: 'RTO/RPO 설정·관리', keyChecks: ['RTO설정', 'RPO설정', '달성여부'] },
  { code: 'ISMS-P-093', domain: '공급망 보안', area: 'Third-party', title: '제3자 보안평가', objective: '제3자 보안수준 평가', requirement: '제3자 보안평가 실시', keyChecks: ['평가절차', '평가항목', '결과관리'] },
  { code: 'ISMS-P-094', domain: '클라우드 보안', area: 'CSP 평가', title: '클라우드 서비스 공급자 평가', objective: 'CSP 보안수준 평가', requirement: 'CSP 선정 시 보안평가', keyChecks: ['보안평가', '인증확인', '계약조항'] },
  { code: 'ISMS-P-095', domain: '개발보안', area: 'SAST/DAST', title: '정적/동적 보안테스트', objective: '개발단계 보안테스트', requirement: 'SAST/DAST 도구 활용', keyChecks: ['SAST도구', 'DAST도구', '결과관리'] },
  { code: 'ISMS-P-096', domain: '관리체계 수립', area: 'ISMS-P 인증', title: 'ISMS-P 인증 유지관리', objective: 'ISMS-P 인증 유지', requirement: '인증기관 심사 대응', keyChecks: ['심사대응', '시정조치', '지속적개선'] },
  { code: 'ISMS-P-097', domain: '보안운영 관리', area: 'threat intelligence', title: '위협인텔리전스 활용', objective: '보안 위협정보 수집·활용', requirement: '위협인텔리전스 수집·분석', keyChecks: ['정보수집', '분석', '대응'] },
  { code: 'ISMS-P-098', domain: '기술적 보안', area: 'EDR/XDR', title: 'EDR/XDR 솔루션 운영', objective: '엔드포인트 위협 탐지·대응', requirement: 'EDR/XDR 솔루션 설치·운영', keyChecks: ['솔루션운영', '탐지율', '대응절차'] },
  { code: 'ISMS-P-099', domain: '개인정보 보호', area: 'Privacy by Design', title: 'Privacy by Design 적용', objective: '시스템 개발 시 개인정보보호 내재화', requirement: 'Privacy by Design 원칙 적용', keyChecks: ['설계검토', '최소수집', '기본설정'] },
  { code: 'ISMS-P-100', domain: '업무연속성 관리', area: 'Cyber Insurance', title: '사이버보험 가입 관리', objective: '사이버 사고 재정적 대비', requirement: '사이버보험 가입 검토', keyChecks: ['보험가입', '보장범위', '청구절차'] },
  { code: 'ISMS-P-101', domain: '관리체계 수립', area: 'Continuous Improvement', title: '지속적 개선 활동', objective: 'ISMS 지속적 개선', requirement: 'PDCA 사이클 운영', keyChecks: ['Plan', 'Do', 'Check', 'Act'] },
];

export default function OperationManual() {
  const [loading, setLoading] = useState(true);
  const [selectedDomain, setSelectedDomain] = useState('all');
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'control'>('dashboard');
  const [expandedItems, setExpandedItems] = useState<Record<string, boolean>>({});
  const [controlStatus, setControlStatus] = useState<Record<string, string>>({});
  const [controlItemIdMap, setControlItemIdMap] = useState<Record<string, string>>({});
  const [year, setYear] = useState(new Date().getFullYear());
  const [availableYears, setAvailableYears] = useState<number[]>([new Date().getFullYear()]);
  const [editingCode, setEditingCode] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({ status: 'Y', operationStatus: '', certType: '', operationDetail: '', relatedDocs: '', evidenceRecords: '', evidence: '', assessment: '', remediation: '', managerName: '' });
  const [showFinalizeModal, setShowFinalizeModal] = useState(false);
  const [finalization, setFinalization] = useState<{ id?: string; status: string; approvedBy?: string | null; approvedAt?: string | null; approverComment?: string | null } | null>(null);
  const [finalizeForm, setFinalizeForm] = useState({ approverName: '', approverComment: '' });
  const [savingFinalize, setSavingFinalize] = useState(false);
  const [finalizeStats, setFinalizeStats] = useState<{ total: number; assessed: number; compliant: number; partial: number; nonCompliant: number; notAssessed: number; complianceRate: number } | null>(null);
  interface ChangeRecord {
    id: string;
    code: string;
    title: string;
    previousStatus: string;
    newStatus: string;
    changedAt: Date;
  }
  const [changeHistory, setChangeHistory] = useState<ChangeRecord[]>([]);
  const [showChangeHistory, setShowChangeHistory] = useState(false);

  const loadYears = useCallback(async () => {
    try {
      const res = await fetch('/api/gap/summary');
      if (res.ok) {
        const data = await res.json();
        if (data.years?.length > 0) {
          setAvailableYears(data.years);
        }
      }
    } catch { /* ignore */ }
  }, []);

  const loadFinalization = useCallback(async () => {
    try {
      const res = await fetch(`/api/manual/finalize?year=${year}`);
      if (res.ok) {
        const data = await res.json();
        if (data.finalization) setFinalization(data.finalization);
        if (data.stats) setFinalizeStats(data.stats);
      }
    } catch { /* ignore */ }
  }, [year]);

  const loadControlStatus = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/gap?year=${year}`);
      if (res.ok) {
        const data = await res.json();
        const statusMap: Record<string, string> = {};
        const idMap: Record<string, string> = {};
        data.items?.forEach((item: { id: string; code: string; gap: { status?: string } | null }) => {
          idMap[item.code] = item.id;
          if (item.gap?.status) {
            statusMap[item.code] = item.gap.status;
          }
        });
        setControlStatus(statusMap);
        setControlItemIdMap(idMap);
      }
    } catch { /* ignore */ }
    setLoading(false);
  }, [year]);

  useEffect(() => {
    loadControlStatus();
    loadYears();
    loadFinalization();
  }, [loadControlStatus, loadYears, loadFinalization]);

  useEffect(() => {
    loadControlStatus();
  }, [year, loadControlStatus]);

  const getControlStatusBadge = (s: string) => {
    switch (s) {
      case 'Y': return <Badge variant="low">이행</Badge>;
      case 'P': return <Badge variant="medium">부분이행</Badge>;
      case 'N': return <Badge variant="critical">미이행</Badge>;
      case 'NA': return <Badge variant="neutral">해당없음</Badge>;
      default: return <Badge variant="neutral">미평가</Badge>;
    }
  };

  const filteredControls = useMemo(() => {
    if (selectedDomain === 'all') return CONTROL_ITEMS_101;
    return CONTROL_ITEMS_101.filter(c => c.domain === selectedDomain);
  }, [selectedDomain]);

  const groupedByDomain = useMemo(() => {
    const groups: Record<string, Record<string, typeof CONTROL_ITEMS_101>> = {};
    filteredControls.forEach(item => {
      if (!groups[item.domain]) groups[item.domain] = {};
      if (!groups[item.domain][item.area]) groups[item.domain][item.area] = [];
      groups[item.domain][item.area].push(item);
    });
    return groups;
  }, [filteredControls]);

  const stats = useMemo(() => {
    const total = CONTROL_ITEMS_101.length;
    const compliant = Object.values(controlStatus).filter(s => s === 'Y').length;
    const partial = Object.values(controlStatus).filter(s => s === 'P').length;
    const nonCompliant = Object.values(controlStatus).filter(s => s === 'N').length;
    const notAssessed = total - compliant - partial - nonCompliant;
    const rate = total > 0 ? Math.round((compliant / total) * 100) : 0;
    return { total, compliant, partial, nonCompliant, notAssessed, rate };
  }, [controlStatus]);

  const domainStats = useMemo(() => {
    const domainData: { name: string; compliant: number; partial: number; nonCompliant: number; notAssessed: number; score: number }[] = [];
    DOMAINS.forEach(domain => {
      const domainItems = CONTROL_ITEMS_101.filter(c => c.domain === domain);
      const compliant = domainItems.filter(c => controlStatus[c.code] === 'Y').length;
      const partial = domainItems.filter(c => controlStatus[c.code] === 'P').length;
      const nonCompliant = domainItems.filter(c => controlStatus[c.code] === 'N').length;
      const notAssessed = domainItems.length - compliant - partial - nonCompliant;
      const score = domainItems.length > 0 ? Math.round(((compliant + partial * 0.5) / domainItems.length) * 100) : 0;
      domainData.push({ name: domain.substring(0, 6), compliant, partial, nonCompliant, notAssessed, score });
    });
    return domainData;
  }, [controlStatus]);

  const radarData = useMemo(() => {
    return DOMAINS.map(domain => {
      const domainItems = CONTROL_ITEMS_101.filter(c => c.domain === domain);
      const compliant = domainItems.filter(c => controlStatus[c.code] === 'Y').length;
      const partial = domainItems.filter(c => controlStatus[c.code] === 'P').length;
      const score = domainItems.length > 0 ? Math.round(((compliant + partial * 0.5) / domainItems.length) * 100) : 0;
      return { domain: domain.substring(0, 5), score };
    });
  }, [controlStatus]);

  const chartData = [
    { name: '이행', value: stats.compliant, color: '#22C55E' },
    { name: '부분이행', value: stats.partial, color: '#EAB308' },
    { name: '미이행', value: stats.nonCompliant, color: '#DC2626' },
    { name: '미평가', value: stats.notAssessed, color: '#9CA3AF' },
  ].filter(d => d.value > 0);

  const trendData = [
    { month: '1월', score: 45 },
    { month: '2월', score: 52 },
    { month: '3월', score: 58 },
    { month: '4월', score: 61 },
    { month: '5월', score: stats.rate },
  ];

  const handleEditControl = async (item: ControlItem) => {
    setEditingCode(item.code);
    try {
      const res = await fetch(`/api/gap?year=${year}`);
      if (res.ok) {
        const data = await res.json();
        const existing = data.items?.find((it: { code: string; gap?: { status?: string; operationStatus?: string; certType?: string; operationDetail?: string; relatedDocs?: string; evidenceRecords?: string; evidence?: string; assessment?: string; remediation?: string; managerName?: string } }) => it.code === item.code && it.gap);
        if (existing?.gap) {
          const g = existing.gap;
          setEditForm({
            status: g.status || 'Y',
            operationStatus: g.operationStatus || '',
            certType: g.certType || '',
            operationDetail: g.operationDetail || '',
            relatedDocs: g.relatedDocs || '',
            evidenceRecords: g.evidenceRecords || '',
            evidence: g.evidence || '',
            assessment: g.assessment || '',
            remediation: g.remediation || '',
            managerName: g.managerName || '',
          });
          return;
        }
      }
    } catch { /* ignore */ }
    setEditForm({
      status: 'Y',
      operationStatus: '',
      certType: '',
      operationDetail: '',
      relatedDocs: '',
      evidenceRecords: '',
      evidence: '',
      assessment: '',
      remediation: '',
      managerName: '',
    });
  };

    const handleSaveFinalization = async (status: 'in_progress' | 'completed' | 'approved') => {
    setSavingFinalize(true);
    try {
      const res = await fetch('/api/manual/finalize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          year,
          status,
          approvedBy: status === 'approved' ? finalizeForm.approverName : undefined,
          approverComment: status === 'approved' ? finalizeForm.approverComment : undefined,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setFinalization(data.finalization);
        setShowFinalizeModal(false);
        alert(status === 'approved' ? '최종결제가 완료되었습니다.' : '상태가 변경되었습니다.');
      }
    } catch { /* ignore */ }
    setSavingFinalize(false);
  };

  const handleSaveControl = async (item: ControlItem) => {
    const dbId = controlItemIdMap[item.code];
    if (!dbId) {
      alert('통제항목 ID를 찾을 수 없습니다. 데이터를 다시 로드해주세요.');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/gap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          complianceItemId: dbId,
          year,
          status: editForm.status,
          operationStatus: editForm.operationStatus || null,
          certType: editForm.certType || null,
          operationDetail: editForm.operationDetail || null,
          relatedDocs: editForm.relatedDocs || null,
          evidenceRecords: editForm.evidenceRecords || null,
          evidence: editForm.evidence || null,
          assessment: editForm.assessment || null,
          remediation: editForm.remediation || null,
          managerName: editForm.managerName || null,
        }),
      });
      if (res.ok) {
        setEditingCode(null);
        setChangeHistory(prev => [{
          id: crypto.randomUUID?.() || `${Date.now()}-${Math.random()}`,
          code: item.code,
          title: item.title,
          previousStatus: controlStatus[item.code] || '-',
          newStatus: editForm.status,
          changedAt: new Date(),
        }, ...prev]);
        loadControlStatus();
      }
    } catch { /* ignore */ }
    setSaving(false);
  };

  const handleCreateYear = async () => {
    const nextYear = new Date().getFullYear() + 1;
    const targetYear = window.prompt(`추가할 연도를 입력하세요 (최대: ${nextYear}년)`, String(nextYear));
    if (!targetYear) return;
    const yearNum = parseInt(targetYear);
    if (isNaN(yearNum) || yearNum < 2020 || yearNum > nextYear) {
      alert(`${2020} ~ ${nextYear} 사이의 연도를 입력해주세요.`);
      return;
    }
    try {
      const res = await fetch('/api/gap/create-year', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ year: yearNum }),
      });
      if (res.ok) {
        alert(`${yearNum}년이 생성되었습니다.`);
        setYear(yearNum);
        loadControlStatus();
        loadYears();
      } else {
        const data = await res.json();
        alert(data.message || '연도 생성에 실패했습니다.');
      }
    } catch {
      alert('연도 생성 중 오류가 발생했습니다.');
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-white/30">로딩 중...</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 break-keep">
      <div className="flex flex-col justify-between gap-4 border-b border-white/[0.08] pb-4 md:flex-row md:items-end">
        <div>
          <p className="mb-2 flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-white/40">
            <span aria-hidden className="inline-block h-[3px] w-[3px] bg-white/50" />
            ISMS-P MANUAL
          </p>
          <h1 className="text-[1.35rem] font-semibold leading-tight tracking-[-0.02em] text-white/85">운영명세서</h1>
          <p className="mt-1 text-[11px] text-white/35">ISMS-P 101개 통제항목 준수 현황 및 운영명세를 관리합니다.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex border border-white/[0.08] bg-[#111114] p-1">
            <button onClick={() => setActiveTab('dashboard')} className={`px-4 py-2 text-[11px] font-medium transition-colors duration-300 ${activeTab === 'dashboard' ? 'bg-white/[0.08] text-white' : 'text-white/35 hover:text-white/70'}`}>대시보드</button>
            <button onClick={() => setActiveTab('control')} className={`px-4 py-2 text-[11px] font-medium transition-colors duration-300 ${activeTab === 'control' ? 'bg-white/[0.08] text-white' : 'text-white/35 hover:text-white/70'}`}>통제항목 평가</button>
          </div>
          {changeHistory.length > 0 && activeTab === 'dashboard' && (
            <button
              onClick={() => setShowChangeHistory(true)}
              className="flex items-center gap-1.5 border border-white/[0.12] px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.08em] text-white/50 transition-colors duration-300 hover:border-white/35 hover:text-white"
            >
              변경 이력 ({changeHistory.length})
            </button>
          )}
        </div>
      </div>

      {activeTab === 'dashboard' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
            <Card className="text-center">
              <p className="mb-1 font-mono text-[10px] uppercase tracking-[0.1em] text-white/30">전체 항목</p>
              <p className="text-2xl font-semibold tabular-nums text-white/85">{stats.total}</p>
            </Card>
            <Card className="text-center">
              <p className="mb-1 font-mono text-[10px] uppercase tracking-[0.1em] text-white/30">이행</p>
              <p className="text-2xl font-semibold tabular-nums text-emerald-400">{stats.compliant}</p>
            </Card>
            <Card className="text-center">
              <p className="mb-1 font-mono text-[10px] uppercase tracking-[0.1em] text-white/30">부분이행</p>
              <p className="text-2xl font-semibold tabular-nums text-amber-400">{stats.partial}</p>
            </Card>
            <Card className="text-center">
              <p className="mb-1 font-mono text-[10px] uppercase tracking-[0.1em] text-white/30">미이행</p>
              <p className="text-2xl font-semibold tabular-nums text-red-400">{stats.nonCompliant}</p>
            </Card>
            <Card className="text-center">
              <p className="mb-1 font-mono text-[10px] uppercase tracking-[0.1em] text-white/30">준수율</p>
              <p className="text-2xl font-semibold tabular-nums text-white/85">{stats.rate}%</p>
            </Card>
          </div>

          <Card>
            <div className="mb-4 flex items-center justify-between gap-3">
              <h3 className="font-mono text-[10px] uppercase tracking-[0.14em] text-white/35">전체 인증 준비도</h3>
              <span className="text-xl font-semibold tabular-nums text-white/85">{stats.rate}%</span>
            </div>
            <ProgressBar progress={stats.rate} label="충족률" />
            <p className="mt-2 text-[11px] text-white/35">
              {stats.rate >= 80 ? '인증 심사 준비 완료 단계입니다.' : stats.rate >= 60 ? '추가 보완이 필요한 항목이 있습니다.' : '대부분의 통제항목에 대한 보완이 필요합니다.'}
            </p>
          </Card>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            <Card>
              <h3 className="mb-4 font-mono text-[10px] uppercase tracking-[0.14em] text-white/35">통제항목 상태 분포</h3>
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie data={chartData} cx="50%" cy="50%" innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value">
                    {chartData.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.color} />)}
                  </Pie>
                  <Tooltip contentStyle={{ backgroundColor: '#111114', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '2px', color: '#ededef', fontSize: '11px' }} />
                </PieChart>
              </ResponsiveContainer>
            </Card>
            <Card>
              <h3 className="mb-4 font-mono text-[10px] uppercase tracking-[0.14em] text-white/35">도메인별 준수 현황</h3>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={domainStats}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                  <XAxis dataKey="name" fontSize={10} tick={{ fill: 'rgba(255,255,255,0.45)' }} axisLine={{ stroke: 'rgba(255,255,255,0.08)' }} tickLine={false} />
                  <YAxis tick={{ fill: 'rgba(255,255,255,0.45)' }} axisLine={{ stroke: 'rgba(255,255,255,0.08)' }} tickLine={false} />
                  <Tooltip contentStyle={{ backgroundColor: '#111114', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '2px', color: '#ededef', fontSize: '11px' }} />
                  <Bar dataKey="compliant" stackId="a" fill="#10B981" name="이행" />
                  <Bar dataKey="partial" stackId="a" fill="#F59E0B" name="부분이행" />
                  <Bar dataKey="nonCompliant" stackId="a" fill="#EF4444" name="미이행" />
                </BarChart>
              </ResponsiveContainer>
            </Card>
            <Card>
              <h3 className="mb-4 font-mono text-[10px] uppercase tracking-[0.14em] text-white/35">준수율 추이</h3>
              <ResponsiveContainer width="100%" height={250}>
                <LineChart data={trendData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                  <XAxis dataKey="month" fontSize={10} tick={{ fill: 'rgba(255,255,255,0.45)' }} axisLine={{ stroke: 'rgba(255,255,255,0.08)' }} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fill: 'rgba(255,255,255,0.45)' }} axisLine={{ stroke: 'rgba(255,255,255,0.08)' }} tickLine={false} />
                  <Tooltip contentStyle={{ backgroundColor: '#111114', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '2px', color: '#ededef', fontSize: '11px' }} />
                  <Line type="monotone" dataKey="score" stroke="#EDEDEF" strokeWidth={1.5} dot={{ fill: '#EDEDEF', r: 2 }} name="준수율" />
                </LineChart>
              </ResponsiveContainer>
            </Card>
          </div>

          <Card>
            <h3 className="mb-4 font-mono text-[10px] uppercase tracking-[0.14em] text-white/35">도메인별 준수율 레이더 분석</h3>
            <ResponsiveContainer width="100%" height={300}>
              <RadarChart data={radarData}>
                <PolarGrid stroke="rgba(255,255,255,0.08)" />
                <PolarAngleAxis dataKey="domain" fontSize={10} tick={{ fill: 'rgba(255,255,255,0.45)' }} />
                <PolarRadiusAxis domain={[0, 100]} tick={{ fill: 'rgba(255,255,255,0.3)' }} axisLine={false} />
                <Radar name="준수율" dataKey="score" stroke="#EDEDEF" fill="#EDEDEF" fillOpacity={0.15} />
                <Legend wrapperStyle={{ fontSize: '11px', color: 'rgba(255,255,255,0.45)' }} />
              </RadarChart>
            </ResponsiveContainer>
          </Card>

          <Card>
            <h3 className="mb-4 font-mono text-[10px] uppercase tracking-[0.14em] text-white/35">운영명세서 종합 보고</h3>
            <div className="space-y-3 text-[11px]">
              <div className="border border-white/[0.08] bg-white/[0.02] p-4">
                <p className="mb-2 font-semibold text-white/70">인증 준비 현황</p>
                <p className="leading-relaxed text-white/45">전체 {stats.total}개 통제항목 중 {stats.compliant}개 항목이 이행되었으며, 준수율은 {stats.rate}%입니다. {stats.nonCompliant}개 항목에 대한 보완이 시급합니다.</p>
              </div>
              <div className="border border-amber-500/20 bg-amber-500/[0.04] p-4">
                <p className="mb-2 font-semibold text-amber-400">우선 보완 항목</p>
                <p className="leading-relaxed text-white/45">미이행({stats.nonCompliant}개) 및 부분이행({stats.partial}개) 항목에 대한 개선조치가 필요합니다. 특히 치명적 취약점이 있는 항목은 즉시 조치해야 합니다.</p>
              </div>
              <div className="border border-emerald-500/20 bg-emerald-500/[0.04] p-4">
                <p className="mb-2 font-semibold text-emerald-400">권장 사항</p>
                <p className="leading-relaxed text-white/45">준수율 80% 이상 달성을 목표로 하며, 분기별 자체점검을 통해 지속적으로 개선하시기 바랍니다. Gap 분석 페이지에서 각 항목을 평가할 수 있습니다.</p>
              </div>
            </div>
          </Card>
        </div>
      )}

      {activeTab === 'control' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center gap-3">
            <label className="font-mono text-[10px] uppercase tracking-[0.1em] text-white/30">연도</label>
            <select
              value={year}
              onChange={(e) => { setYear(parseInt(e.target.value)); setEditingCode(null); setChangeHistory([]); }}
              className="border border-white/[0.12] bg-transparent px-3 py-1.5 text-[11px] font-medium text-white/70 outline-none transition-colors focus:border-white [&>option]:bg-[#111114]"
            >
              {availableYears.map((y) => (
                <option key={y} value={y}>{y}년</option>
              ))}
              {!availableYears.includes(year) && (
                <option value={year}>{year}년</option>
              )}
            </select>
            <button
              onClick={handleCreateYear}
              className="border border-white/[0.12] px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.08em] text-white/50 transition-colors duration-300 hover:border-white/35 hover:text-white"
            >
              + 연도 추가
            </button>
            <div className="ml-auto flex items-center gap-2">
              {changeHistory.length > 0 && (
                <button
                  onClick={() => setShowChangeHistory(true)}
                  className="flex items-center gap-1.5 border border-white/[0.12] px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.08em] text-white/50 transition-colors duration-300 hover:border-white/35 hover:text-white"
                >
                  <span>변경 이력</span>
                  <span className="border border-white/15 px-1.5 py-0.5 text-[9px]">{changeHistory.length}</span>
                </button>
              )}
              <Button
                variant="primary"
                className="text-xs"
                onClick={() => {
                  setFinalizeForm({ approverName: finalization?.approvedBy || '', approverComment: finalization?.approverComment || '' });
                  setShowFinalizeModal(true);
                }}
              >
                {finalization?.status === 'approved' ? '최종결제 완료됨' : '최종결제'}
              </Button>
            </div>
          </div>

          <Card>
            <div className="flex flex-col items-start gap-4 md:flex-row md:items-center">
              <div className="grid flex-1 grid-cols-2 gap-3 md:grid-cols-5">
                <div className="text-center">
                  <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-white/30">전체</p>
                  <p className="text-lg font-semibold tabular-nums text-white/85">{CONTROL_ITEMS_101.length}</p>
                </div>
                <div className="text-center">
                  <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-emerald-400/80">이행</p>
                  <p className="text-lg font-semibold tabular-nums text-emerald-400">{stats.compliant}</p>
                </div>
                <div className="text-center">
                  <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-amber-400/80">부분이행</p>
                  <p className="text-lg font-semibold tabular-nums text-amber-400">{stats.partial}</p>
                </div>
                <div className="text-center">
                  <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-red-400/80">미이행</p>
                  <p className="text-lg font-semibold tabular-nums text-red-400">{stats.nonCompliant}</p>
                </div>
                <div className="text-center">
                  <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-white/30">미평가</p>
                  <p className="text-lg font-semibold tabular-nums text-white/30">{stats.notAssessed}</p>
                </div>
              </div>
              <div className="w-full md:w-48">
                <ProgressBar progress={stats.rate} label="준수율" />
                <p className="mt-1 text-center text-[11px] font-semibold tabular-nums text-white/60">{stats.rate}%</p>
              </div>
              {finalization?.status === 'approved' && (
                <div className="border border-emerald-500/30 bg-emerald-500/[0.04] p-3 text-[11px]">
                  <p className="font-semibold text-emerald-400">최종결제 완료</p>
                  <p className="mt-0.5 text-emerald-300/60">승인: {finalization.approvedBy} · {finalization.approvedAt ? new Date(finalization.approvedAt).toLocaleDateString('ko-KR') : '-'}</p>
                  {finalization.approverComment && <p className="mt-0.5 text-emerald-300/50">{finalization.approverComment}</p>}
                </div>
              )}
            </div>
          </Card>

          <div className="flex gap-2 flex-wrap">
            <Button variant={selectedDomain === 'all' ? 'primary' : 'outline'} onClick={() => setSelectedDomain('all')} className="text-xs">전체 ({CONTROL_ITEMS_101.length})</Button>
            {DOMAINS.map(d => {
              const count = CONTROL_ITEMS_101.filter(c => c.domain === d).length;
              return (
                <Button key={d} variant={selectedDomain === d ? 'primary' : 'outline'} onClick={() => setSelectedDomain(d)} className="text-xs">{d} ({count})</Button>
              );
            })}
          </div>

          {Object.entries(groupedByDomain).map(([domain, areas]) => (
            <div key={domain} className="overflow-hidden border border-white/[0.08] bg-[#111114]">
              <div className="border-b border-white/[0.08] px-5 py-3.5 font-mono text-[10px] uppercase tracking-[0.14em] text-white/35">{domain}</div>
              {Object.entries(areas).map(([area, areaItems]) => {
                const areaCompliant = areaItems.filter(c => controlStatus[c.code] === 'Y').length;
                const areaTotal = areaItems.length;
                return (
                  <div key={area} className="divide-y divide-white/[0.08]">
                    <div className="flex justify-between bg-white/[0.02] px-5 py-2 font-mono text-[10px] uppercase tracking-[0.12em] text-white/25">
                      <span>{area}</span>
                      <span>{areaCompliant}/{areaTotal} 이행</span>
                    </div>
                    {areaItems.map((item) => {
                      const isExp = expandedItems[item.code];
                      const cStatus = controlStatus[item.code] || '';
                      const isEditing = editingCode === item.code;
                      return (
                        <div key={item.code}>
                          <div
                            onClick={() => { if (!isEditing) setExpandedItems({ ...expandedItems, [item.code]: !isExp }); }}
                            className="flex cursor-pointer items-center justify-between gap-4 px-5 py-3.5 text-[11px] transition-colors hover:bg-white/[0.02]"
                          >
                            <div className="flex min-w-0 items-start gap-3">
                              <span className="w-24 shrink-0 font-mono font-semibold text-white/30">{item.code}</span>
                              <div className="min-w-0">
                                <span className="font-medium text-white/85">{item.title}</span>
                                <p className="mt-0.5 truncate text-[10px] text-white/30">{item.objective}</p>
                              </div>
                            </div>
                            <div className="flex shrink-0 items-center gap-2">
                              {getControlStatusBadge(cStatus)}
                              <span className="font-mono text-[10px] text-white/25">{isExp ? '▲' : '▼'}</span>
                            </div>
                          </div>
                          {isExp && (
                            <div className="space-y-4 border-t border-white/[0.08] bg-white/[0.01] px-5 pb-5 pt-2 text-[11px]">
                              {isEditing ? (
                                <>
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className="font-semibold text-white/30">평가:</span>
                                    {[
                                      { value: 'Y', label: '이행(Y)', cls: 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300' },
                                      { value: 'P', label: '부분이행(P)', cls: 'border-amber-500/50 bg-amber-500/10 text-amber-300' },
                                      { value: 'N', label: '미이행(N)', cls: 'border-red-500/50 bg-red-500/10 text-red-300' },
                                      { value: 'NA', label: '해당없음', cls: 'border-white/20 bg-white/[0.06] text-white/60' },
                                    ].map((opt) => (
                                      <button
                                        key={opt.value}
                                        onClick={() => setEditForm({ ...editForm, status: opt.value })}
                                        className={`px-3 py-1.5 rounded-lg text-[10px] font-bold transition ${editForm.status === opt.value ? opt.cls : 'bg-white/[0.03] text-white/45 border border-white/[0.08]'
                                          }`}
                                      >
                                        {opt.label}
                                      </button>
                                    ))}
                                  </div>

                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                      <span className="block text-[10px] font-bold text-white/30 mb-1">운영여부</span>
                                      <select
                                        value={editForm.operationStatus}
                                        onChange={(e) => setEditForm({ ...editForm, operationStatus: e.target.value })}
                                        className="w-full border border-white/[0.12] bg-transparent text-white/85 p-2.5 text-xs outline-none focus:border-white"
                                      >
                                        <option value="" className="bg-[#111114]">선택</option>
                                        <option value="운영중" className="bg-[#111114]">운영중</option>
                                        <option value="중단" className="bg-[#111114]">중단</option>
                                        <option value="계획없음" className="bg-[#111114]">계획없음</option>
                                        <option value="해당없음" className="bg-[#111114]">해당없음</option>
                                      </select>
                                    </div>
                                    <div>
                                      <span className="block text-[10px] font-bold text-white/30 mb-1">인증구분</span>
                                      <input
                                        type="text"
                                        value={editForm.certType}
                                        onChange={(e) => setEditForm({ ...editForm, certType: e.target.value })}
                                        className="w-full border border-white/[0.12] bg-transparent text-white/85 p-2.5 text-xs outline-none focus:border-white"
                                        placeholder="ISMS-P,ISO27001,GDPR"
                                      />
                                    </div>
                                  </div>

                                  <div>
                                    <span className="block text-[10px] font-bold text-white/30 mb-1">운영현황</span>
                                    <textarea
                                      value={editForm.operationDetail}
                                      onChange={(e) => setEditForm({ ...editForm, operationDetail: e.target.value })}
                                      className="w-full p-2.5 border border-white/[0.12] bg-transparent text-white/85 outline-none focus:border-white"
                                      rows={2} placeholder="운영 현황을 상세히 기재하세요."
                                    />
                                  </div>

                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                      <span className="block text-[10px] font-bold text-white/30 mb-1">관련문서</span>
                                      <textarea
                                        value={editForm.relatedDocs}
                                        onChange={(e) => setEditForm({ ...editForm, relatedDocs: e.target.value })}
                                        className="w-full p-2.5 border border-white/[0.12] bg-transparent text-white/85 outline-none focus:border-white font-mono text-[10px]"
                                        rows={3} placeholder='[{"name":"정책서", "url":"/docs/policy.pdf"}]'
                                      />
                                    </div>
                                    <div>
                                      <span className="block text-[10px] font-bold text-white/30 mb-1">기록/증적자료</span>
                                      <textarea
                                        value={editForm.evidenceRecords}
                                        onChange={(e) => setEditForm({ ...editForm, evidenceRecords: e.target.value })}
                                        className="w-full p-2.5 border border-white/[0.12] bg-transparent text-white/85 outline-none focus:border-white font-mono text-[10px]"
                                        rows={3} placeholder='[{"name":"회의록", "desc":"위원회", "date":"2024-03-15"}]'
                                      />
                                    </div>
                                  </div>

                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                      <span className="block text-[10px] font-bold text-white/30 mb-1">담당자</span>
                                      <input
                                        type="text"
                                        value={editForm.managerName}
                                        onChange={(e) => setEditForm({ ...editForm, managerName: e.target.value })}
                                        className="w-full border border-white/[0.12] bg-transparent text-white/85 p-2.5 text-xs outline-none focus:border-white"
                                        placeholder="담당자 이름"
                                      />
                                    </div>
                                    <div>
                                      <span className="block text-[10px] font-bold text-white/30 mb-1">현황 및 문제점</span>
                                      <textarea
                                        value={editForm.evidence}
                                        onChange={(e) => setEditForm({ ...editForm, evidence: e.target.value })}
                                        className="w-full p-2.5 border border-white/[0.12] bg-transparent text-white/85 outline-none focus:border-white"
                                        rows={2} placeholder="현황 및 문제점"
                                      />
                                    </div>
                                  </div>

                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                      <span className="block text-[10px] font-bold text-white/30 mb-1">개선방안</span>
                                      <textarea
                                        value={editForm.remediation}
                                        onChange={(e) => setEditForm({ ...editForm, remediation: e.target.value })}
                                        className="w-full p-2.5 border border-white/[0.12] bg-transparent text-white/85 outline-none focus:border-white"
                                        rows={2} placeholder="개선 방안"
                                      />
                                    </div>
                                    <div>
                                      <span className="block text-[10px] font-bold text-white/30 mb-1">평가</span>
                                      <textarea
                                        value={editForm.assessment}
                                        onChange={(e) => setEditForm({ ...editForm, assessment: e.target.value })}
                                        className="w-full p-2.5 border border-white/[0.12] bg-transparent text-white/85 outline-none focus:border-white"
                                        rows={2} placeholder="종합 평가"
                                      />
                                    </div>
                                  </div>

                                  <div className="flex justify-end gap-2">
                                    <Button variant="outline" className="text-xs py-1 h-auto" onClick={() => setEditingCode(null)}>취소</Button>
                                    <Button variant="primary" className="text-xs py-1 h-auto" isLoading={saving} onClick={() => handleSaveControl(item)}>저장</Button>
                                  </div>
                                </>
                              ) : (
                                <>
                                  <div className="p-3 border border-white/[0.08] bg-white/[0.02]">
                                    <span className="block text-[10px] font-bold text-white/30 mb-1">통제목적</span>
                                    <p className="text-white/45">{item.objective}</p>
                                  </div>
                                  <div className="p-3 border border-white/[0.08] bg-white/[0.02]">
                                    <span className="block text-[10px] font-bold text-white/30 mb-1">요구사항</span>
                                    <p className="text-white/45">{item.requirement}</p>
                                  </div>
                                  <div className="p-3 border border-white/[0.08] bg-white/[0.02]">
                                    <span className="block text-[10px] font-bold text-white/30 mb-1">주요 확인사항</span>
                                    <div className="space-y-1 mt-1">
                                      {item.keyChecks.map((check, idx) => (
                                        <p key={idx} className="text-white/45">{idx + 1}. {check}</p>
                                      ))}
                                    </div>
                                  </div>
                                  <div className="flex justify-end">
                                    <Button variant="outline" className="text-xs py-1 h-auto" onClick={() => handleEditControl(item)}>운영 현황 입력</Button>
                                  </div>
                                </>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      )}

      {showChangeHistory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm" onClick={() => setShowChangeHistory(false)}>
          <div className="flex max-h-[80vh] w-full max-w-2xl flex-col border border-white/[0.08] bg-[#111114]" onClick={e => e.stopPropagation()}>
            <div className="flex shrink-0 items-center justify-between border-b border-white/[0.08] p-4">
              <h3 className="flex items-center gap-2 text-[13px] font-semibold text-white/85">변경 이력 ({changeHistory.length}건)</h3>
              <button onClick={() => setShowChangeHistory(false)} className="text-xl text-white/35 transition-colors hover:text-white">&times;</button>
            </div>
            <div className="space-y-2 overflow-y-auto p-4">
              {changeHistory.length === 0 ? (
                <p className="py-8 text-center text-[11px] text-white/35">변경 이력이 없습니다.</p>
              ) : (
                changeHistory.map((rec) => (
                  <div key={rec.id} className="flex items-start gap-3 border border-white/[0.08] bg-white/[0.02] p-3 text-[11px]">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/[0.08] font-mono font-semibold text-white/50">
                      {rec.newStatus}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-semibold text-white/85">{rec.code}</span>
                        <span className="truncate text-white/45">{rec.title}</span>
                      </div>
                      <div className="mt-1 flex items-center gap-2 text-white/30">
                        <span>{rec.previousStatus === '-' ? '신규' : `"${rec.previousStatus}"`}</span>
                        <span>→</span>
                        <span className="font-semibold text-white/60">&quot;{rec.newStatus}&quot;</span>
                      </div>
                      <p className="mt-0.5 font-mono text-[10px] text-white/25">{rec.changedAt.toLocaleString('ko-KR')}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
            <div className="flex shrink-0 justify-end border-t border-white/[0.08] p-3">
              <button onClick={() => { setShowChangeHistory(false); }} className="border border-white/[0.12] px-4 py-1.5 text-[11px] font-medium text-white/50 transition-colors duration-300 hover:border-white/35 hover:text-white">닫기</button>
            </div>
          </div>
        </div>
      )}

      {showFinalizeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm" onClick={() => setShowFinalizeModal(false)}>
          <div className="w-full max-w-md border border-white/[0.08] bg-[#111114]" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-white/[0.08] p-4">
              <h3 className="text-[13px] font-semibold text-white/85">최종결제</h3>
              <button onClick={() => setShowFinalizeModal(false)} className="text-xl text-white/35 transition-colors hover:text-white">&times;</button>
            </div>
            <div className="space-y-4 p-5">
              <div className="space-y-1 border border-white/[0.08] bg-white/[0.02] p-3 text-[11px]">
                <div className="flex justify-between"><span className="text-white/30">평가 완료</span><span className="font-semibold tabular-nums text-white/85">{stats.compliant + stats.partial + stats.nonCompliant}/{CONTROL_ITEMS_101.length}</span></div>
                <div className="flex justify-between"><span className="text-white/30">준수율</span><span className="font-semibold tabular-nums text-white/85">{stats.rate}%</span></div>
              </div>
              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.1em] text-white/35">책임자 이름</label>
                <input
                  type="text"
                  value={finalizeForm.approverName}
                  onChange={e => setFinalizeForm({ ...finalizeForm, approverName: e.target.value })}
                  className="w-full border border-white/[0.12] bg-transparent p-2.5 text-[13px] text-white/85 outline-none transition-colors placeholder:text-white/20 focus:border-white"
                  placeholder="책임자 이름을 입력하세요"
                />
              </div>
              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.1em] text-white/35">코멘트</label>
                <textarea
                  value={finalizeForm.approverComment}
                  onChange={e => setFinalizeForm({ ...finalizeForm, approverComment: e.target.value })}
                  className="w-full border border-white/[0.12] bg-transparent p-2.5 text-[13px] text-white/85 outline-none transition-colors placeholder:text-white/20 focus:border-white"
                  rows={3}
                  placeholder="검토 의견을 입력하세요"
                />
              </div>
              {finalizeStats && (
                <div className="grid grid-cols-3 gap-2 text-center font-mono text-[10px]">
                  <div className="border border-emerald-500/25 bg-emerald-500/[0.06] p-2"><span className="font-semibold text-emerald-400">{finalizeStats.compliant}건 이행</span></div>
                  <div className="border border-amber-500/25 bg-amber-500/[0.06] p-2"><span className="font-semibold text-amber-400">{finalizeStats.partial}건 부분이행</span></div>
                  <div className="border border-red-500/25 bg-red-500/[0.06] p-2"><span className="font-semibold text-red-400">{finalizeStats.nonCompliant}건 미이행</span></div>
                </div>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" className="text-xs" onClick={() => setShowFinalizeModal(false)}>취소</Button>
                <Button variant="primary" className="text-xs" isLoading={savingFinalize} onClick={() => handleSaveFinalization('approved')}>최종결제 완료</Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}