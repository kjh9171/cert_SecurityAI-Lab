-- ============================================================================
-- CERT SecuAudit 2.0 - Database Schema
-- PostgreSQL with NeonDB Support
-- ============================================================================

-- ENUM 정의
CREATE TYPE asset_type AS ENUM ('linux', 'windows', 'network', 'unknown');

-- ===== 사용자 관련 테이블 =====
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(50) DEFAULT 'viewer' CHECK (role IN ('admin', 'organization_admin', 'security_manager', 'compliance_officer', 'viewer')),
    organization_id UUID,
    is_active BOOLEAN DEFAULT true,
    last_login_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- ===== 조직 (Organization) 테이블 =====
CREATE TABLE organizations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    industry VARCHAR(100),
    size INTEGER DEFAULT 1,
    contact_email VARCHAR(255),
    contact_phone VARCHAR(50),
    address TEXT,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- FK 추가
ALTER TABLE users ADD CONSTRAINT fk_users_organization FOREIGN KEY (organization_id) REFERENCES organizations(id);

-- ===== 자산 (Assets) 테이블 =====
CREATE TABLE assets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    type asset_type DEFAULT 'unknown',
    ip_address VARCHAR(45),
    hostname VARCHAR(255),
    os VARCHAR(100),
    port INTEGER DEFAULT 22,
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'scanning', 'done', 'failed')),
    score DECIMAL(5,2),
    last_scan_at TIMESTAMP,
    organization_id UUID REFERENCES organizations(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- ===== 진단 작업 (Audit Jobs) 테이블 =====
CREATE TABLE audit_jobs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    asset_id UUID REFERENCES assets(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id),
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'running', 'completed', 'failed')),
    script_file VARCHAR(100),
    output_file VARCHAR(100),
    started_at TIMESTAMP,
    completed_at TIMESTAMP,
    error_message TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);

-- ===== 진단 결과 (Audit Results) 테이블 =====
CREATE TABLE audit_results (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    asset_id UUID REFERENCES assets(id) ON DELETE CASCADE,
    job_id UUID REFERENCES audit_jobs(id),
    score DECIMAL(5,2),
    status VARCHAR(20) DEFAULT 'completed' CHECK (status IN ('running', 'completed', 'failed')),
    critical_count INTEGER DEFAULT 0,
    high_count INTEGER DEFAULT 0,
    medium_count INTEGER DEFAULT 0,
    low_count INTEGER DEFAULT 0,
    total_vulnerabilities INTEGER DEFAULT 0,
    scan_started_at TIMESTAMP,
    completed_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW()
);

-- ===== 취약점 (Vulnerabilities) 테이블 =====
CREATE TABLE vulnerabilities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    audit_id UUID REFERENCES audit_results(id) ON DELETE CASCADE,
    asset_id UUID REFERENCES assets(id),
    title VARCHAR(255) NOT NULL,
    description TEXT,
    severity VARCHAR(20) NOT NULL CHECK (severity IN ('critical', 'high', 'medium', 'low')),
    category VARCHAR(50),
    remediation TEXT,
    isms_control_id VARCHAR(10),
    status VARCHAR(20) DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved', 'mitigated')),
    created_at TIMESTAMP DEFAULT NOW()
);

-- ===== ISMS-P Gap 분석 테이블 =====
CREATE TABLE gap_analysis (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    control_id VARCHAR(20) UNIQUE NOT NULL,
    domain VARCHAR(100) NOT NULL,
    group_name VARCHAR(100),
    title VARCHAR(255) NOT NULL,
    detail TEXT,
    gap_status VARCHAR(20) DEFAULT 'NO' CHECK (gap_status IN ('YES', 'PARTIAL', 'NO', 'NA')),
    gap_finding TEXT,
    gap_action TEXT,
    overall_score DECIMAL(5,2),
    organization_id UUID REFERENCES organizations(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- ===== 운영명세서 (Operations) 테이블 =====
CREATE TABLE operations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    item_id UUID REFERENCES gap_analysis(id) ON DELETE CASCADE,
    status VARCHAR(20) DEFAULT 'N' CHECK (status IN ('Y', 'N', 'NA')),
    op_detail TEXT,
    rel_doc VARCHAR(500),
    evidence TEXT,
    updated_at TIMESTAMP DEFAULT NOW()
);

-- ===== 보고서 (Reports) 테이블 =====
CREATE TABLE reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    audit_id UUID REFERENCES audit_results(id),
    title VARCHAR(255) NOT NULL,
    format VARCHAR(20) DEFAULT 'pdf' CHECK (format IN ('pdf', 'html', 'json', 'xlsx')),
    file_path VARCHAR(500),
    file_size BIGINT DEFAULT 0,
    download_count INTEGER DEFAULT 0,
    organization_id UUID REFERENCES organizations(id),
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT NOW()
);

-- ===== 회원가입 승인 요청 (Signup Requests) 테이블 =====
CREATE TABLE signup_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    email VARCHAR(255) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    organization_name VARCHAR(255),
    phone VARCHAR(50),
    reason TEXT,
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    reviewed_by UUID REFERENCES users(id),
    reviewed_at TIMESTAMP,
    rejection_reason TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);

-- ===== 계정 복구 요청 (Account Recovery Requests) 테이블 =====
CREATE TABLE account_recovery_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id),
    email VARCHAR(255) NOT NULL,
    reason TEXT,
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    reviewed_by UUID REFERENCES users(id),
    reviewed_at TIMESTAMP,
    rejection_reason TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);

-- ===== 공지사항 (Notices) 테이블 =====
CREATE TABLE notices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(255) NOT NULL,
    content TEXT NOT NULL,
    category VARCHAR(50) DEFAULT 'general' CHECK (category IN ('general', 'system', 'security', 'update')),
    is_pinned BOOLEAN DEFAULT false,
    view_count INTEGER DEFAULT 0,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- ===== 문의사항 (Inquiries) 테이블 =====
CREATE TABLE inquiries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id),
    title VARCHAR(255) NOT NULL,
    content TEXT NOT NULL,
    category VARCHAR(50) DEFAULT 'general' CHECK (category IN ('general', 'technical', 'billing', 'account')),
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'answered', 'closed')),
    answer TEXT,
    answered_by UUID REFERENCES users(id),
    answered_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- ===== 결제 내역 (Payments) 테이블 =====
CREATE TABLE payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id),
    organization_id UUID REFERENCES organizations(id),
    plan_type VARCHAR(50) DEFAULT 'basic' CHECK (plan_type IN ('basic', 'pro', 'enterprise')),
    amount DECIMAL(12,2) NOT NULL,
    currency VARCHAR(3) DEFAULT 'KRW',
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'cancelled', 'refunded')),
    payment_method VARCHAR(50),
    receipt_url VARCHAR(500),
    approved_by UUID REFERENCES users(id),
    approved_at TIMESTAMP,
    period_start DATE,
    period_end DATE,
    created_at TIMESTAMP DEFAULT NOW()
);

-- ===== 관리자 설정 (Admin Settings) 테이블 =====
CREATE TABLE admin_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    setting_key VARCHAR(100) UNIQUE NOT NULL,
    setting_value TEXT,
    setting_type VARCHAR(20) DEFAULT 'string' CHECK (setting_type IN ('string', 'number', 'boolean', 'json')),
    description TEXT,
    updated_by UUID REFERENCES users(id),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- ===== 갭분석 이력 (Gap Analysis History) 테이블 =====
CREATE TABLE gap_analysis_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    gap_item_id UUID REFERENCES gap_analysis(id),
    year INTEGER NOT NULL,
    gap_status VARCHAR(20) CHECK (gap_status IN ('YES', 'PARTIAL', 'NO', 'NA')),
    gap_finding TEXT,
    gap_action TEXT,
    overall_score DECIMAL(5,2),
    created_at TIMESTAMP DEFAULT NOW()
);

-- ===== 운영명세서 이력 (Operations History) 테이블 =====
CREATE TABLE operations_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    operation_id UUID REFERENCES operations(id),
    gap_item_id UUID REFERENCES gap_analysis(id),
    year INTEGER NOT NULL,
    status VARCHAR(20) CHECK (status IN ('Y', 'N', 'NA')),
    op_detail TEXT,
    rel_doc VARCHAR(500),
    evidence TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);

-- ===== 감사 로그 (Audit Logs) 테이블 =====
CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id),
    action VARCHAR(100) NOT NULL,
    resource_type VARCHAR(50),
    resource_id UUID,
    details JSONB,
    ip_address VARCHAR(45),
    user_agent TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);

-- ===== 인덱스 생성 (성능 최적화) =====
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_organization ON users(organization_id);
CREATE INDEX idx_assets_organization ON assets(organization_id);
CREATE INDEX idx_assets_type ON assets(type);
CREATE INDEX idx_audit_results_asset ON audit_results(asset_id);
CREATE INDEX idx_vulnerabilities_audit ON vulnerabilities(audit_id);
CREATE INDEX idx_vulnerabilities_severity ON vulnerabilities(severity);
CREATE INDEX idx_gap_analysis_control ON gap_analysis(control_id);
CREATE INDEX idx_gap_analysis_domain ON gap_analysis(domain);
CREATE INDEX idx_operations_item ON operations(item_id);
CREATE INDEX idx_reports_organization ON reports(organization_id);
CREATE INDEX idx_audit_logs_user ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_action ON audit_logs(action);

-- New table indexes
CREATE INDEX idx_signup_requests_email ON signup_requests(email);
CREATE INDEX idx_signup_requests_status ON signup_requests(status);
CREATE INDEX idx_recovery_requests_email ON account_recovery_requests(email);
CREATE INDEX idx_recovery_requests_status ON account_recovery_requests(status);
CREATE INDEX idx_notices_category ON notices(category);
CREATE INDEX idx_notices_pinned ON notices(is_pinned);
CREATE INDEX idx_inquiries_user ON inquiries(user_id);
CREATE INDEX idx_inquiries_status ON inquiries(status);
CREATE INDEX idx_payments_user ON payments(user_id);
CREATE INDEX idx_payments_status ON payments(status);
CREATE INDEX idx_admin_settings_key ON admin_settings(setting_key);
CREATE INDEX idx_gap_history_year ON gap_analysis_history(year);
CREATE INDEX idx_gap_history_item ON gap_analysis_history(gap_item_id);
CREATE INDEX idx_ops_history_year ON operations_history(year);
CREATE INDEX idx_ops_history_item ON operations_history(gap_item_id);

-- Default admin settings
INSERT INTO admin_settings (setting_key, setting_value, setting_type, description) VALUES
('system_name', 'CERT SecuAudit 2.0', 'string', '시스템 이름'),
('system_version', '2.0.0', 'string', '시스템 버전'),
('max_login_attempts', '5', 'number', '최대 로그인 시도 횟수'),
('session_timeout_minutes', '1440', 'number', '세션 타임아웃(분)'),
('two_factor_auth', 'false', 'boolean', '2차 인증 사용'),
('audit_logging', 'true', 'boolean', '감사 로깅 활성화'),
('api_rate_limit', '200', 'number', 'API Rate Limit (req/15min)'),
('maintenance_mode', 'false', 'boolean', '점검 모드'),
('default_plan_type', 'basic', 'string', '기본 요금제'),
('contact_email', 'admin@certsecurity.co.kr', 'string', '담당자 이메일'),
('telegram_bot_token', '', 'string', '텔레그램 봇 토큰'),
('telegram_chat_id', '', 'string', '텔레그램 채팅 ID'),
('paypal_client_id', '', 'string', 'PayPal 클라이언트 ID'),
('paypal_mode', 'sandbox', 'string', 'PayPal 모드 (sandbox/live)'),
('enterprise_price', '499.00', 'number', 'Enterprise 요금제 가격 (USD)'),
('pro_price', '69.00', 'number', 'Pro 요금제 가격 (USD)'),
('openrouter_api_key', '', 'string', 'OpenRouter API 키'),
('google_gemini_api_key', '', 'string', 'Google Gemini API 키'),
('ai_model', 'openai/gpt-4o-mini', 'string', 'AI 분석 모델'),
('enterprise_paypal_link', 'https://www.paypal.com/ncp/payment/9CGWDTGUBXUT2', 'string', 'Enterprise PayPal 결제 링크'),
('pro_paypal_link', 'https://www.paypal.com/ncp/payment/VN5XKUZJDP9NN', 'string', 'Pro PayPal 결제 링크');

-- ===== 트리거: updated_at 자동 업데이트 =====
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$ BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END; $$ LANGUAGE plpgsql;

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_assets_updated_at BEFORE UPDATE ON assets FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_gap_analysis_updated_at BEFORE UPDATE ON gap_analysis FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ==============================================================
-- 초기 데이터: ISMS-P 통제항목 (Gap Analysis)
-- ==============================================================
INSERT INTO gap_analysis (control_id, domain, group_name, title, detail) VALUES

-- 도메인 1: 관리체계 수립 및 운영
('1.1.1', '1. 관리체계 수립 및 운영', '1.1. 관리체계 기반 마련', '경영진의 참여',
 '최고경영자는 정보보호 및 개인정보보호 관리체계의 수립과 운영활동 전반에 경영진의 참여와 의사결정을 통하여 그 활동을 이행하고, 독려할 수 있도록 적극적으로 참여하여야 한다.'),
('1.1.2', '1. 관리체계 수립 및 운영', '1.1. 관리체계 기반 마련', '최고책임자의 지정',
 '최고경영자는 정보보호 업무를 총괄하는 정보보호 최고책임자와 개인정보보호 업무를 총괄하는 개인정보보호 최고책임자를 예산·인력 등 자원을 할당할 수 있는 임원급으로 지정하여야 한다.'),
('1.1.3', '1. 관리체계 수립 및 운영', '1.1. 관리체계 기반 마련', '조직 구성',
 '최고경영자는 정보보호와 개인정보보호의 효과적 구현을 위한 실무조직, 조직 전반에 걸친 정보보호와 개인정보보호 관련 의사소통 및 효율적 추진을 위한 협의체 등을 구성하고 운영하여야 한다.'),
('1.1.4', '1. 관리체계 수립 및 운영', '1.1. 관리체계 기반 마련', '범위 설정',
 '조직의 핵심 서비스와 개인정보 처리 현황 등을 고려하여 관리체계 범위를 설정하고, 관련된 서비스를 비롯하여 개인정보 처리 업무와 조직, 자산, 물리적 위치 등을 문서화하여야 한다.'),
('1.1.5', '1. 관리체계 수립 및 운영', '1.1. 관리체계 기반 마련', '정책 수립',
 '정보보호와 개인정보보호 정책 및 시행문서를 수립·정비하고, 이때 조직의 정보보호와 개인정보보호 활동 전반을 위한 방향과 목적을 제시하여야 한다.'),
('1.1.6', '1. 관리체계 수립 및 운영', '1.1. 관리체계 기반 마련', '자원 할당',
 '최고경영자는 정보보호와 개인정보보호 분야별 전문성을 갖춘 인력을 확보하고, 관련 예산 확보 및 효과적 집행을 위하여 최소 필요한 자원을 할당하여야 한다.'),
('1.2.1', '1. 관리체계 수립 및 운영', '1.2. 위험 관리', '정보자산 식별',
 '조직의 업무특성에 따라 정보자산 분류기준을 수립하여 관리체계 범위 내 모든 정보자산을 식별·분류하고, 중요도를 산정한 후 그 목록을 최신으로 관리하여야 한다.'),
('1.2.2', '1. 관리체계 수립 및 운영', '1.2. 위험 관리', '현황 및 흐름분석',
 '관리체계 전 영역에 대한 정보서비스 및 개인정보 처리 현황을 분석하고 업무 절차와 흐름을 파악하여 문서화하여야 한다.'),
('1.2.3', '1. 관리체계 수립 및 운영', '1.2. 위험 관리', '위험 평가',
 '조직의 대내외 환경분석을 통해 유형별 위험분석을 수집하고 조직에 적합한 위험 평가 방법을 선정하여 관리체계 전 영역에 대한 위험을 주기적으로 평가하여야 한다.'),
('1.2.4', '1. 관리체계 수립 및 운영', '1.2. 위험 관리', '보호대책 선정',
 '위험 평가 결과에 따라 식별된 위험을 처리하기 위하여 조직에 적합한 보호대책을 선정하고, 보호대책의 우선순위와 일정·담당자 등을 포함한 이행계획을 수립하여야 한다.'),
('1.3.1', '1. 관리체계 수립 및 운영', '1.3. 관리체계 운영', '보호대책 구현',
 '선정한 보호대책은 이행계획에 따라 효과적으로 구현하고, 경영진은 이행결과의 정확성과 효과성 여부를 확인하여야 한다.'),
('1.3.2', '1. 관리체계 수립 및 운영', '1.3. 관리체계 운영', '보호대책 공유',
 '보호대책의 실제 운영 또는 시행할 부서 및 담당자를 파악하여 관련 내용을 공유하고 교육하여야 한다.'),
('1.3.3', '1. 관리체계 수립 및 운영', '1.3. 관리체계 운영', '운영현황 관리',
 '조직이 수립한 관리체계에 따라 상시적 또는 정기적으로 수행하여야 하는 운영활동 및 수행 주기·담당자 등을 파악하여 일정별로 관리하여야 한다.'),
('1.4.1', '1. 관리체계 수립 및 운영', '1.4. 관리체계 점검 및 개선', '법적 요구사항 준수 검토',
 '조직이 준수하여야 할 정보보호 및 개인정보보호 관련 법적 요구사항을 주기적으로 파악하여 규정에 반영하고, 준수 여부를 지속적으로 검토하여야 한다.'),
('1.4.2', '1. 관리체계 수립 및 운영', '1.4. 관리체계 점검 및 개선', '관리체계 점검',
 '관리체계가 내부 정책 및 법적 요구사항에 따라 효과적으로 운영되고 있는지 독립된 부서 또는 외부 전문가에 의한 정기적 점검을 수행하여야 한다.'),
('1.4.3', '1. 관리체계 수립 및 운영', '1.4. 관리체계 점검 및 개선', '관리체계 개선',
 '법적 요구사항 준수도 및 관리체계 점검을 통해 식별된 관리체계상의 문제점에 대한 근본적인 원인을 분석하고 재발 방지 대책을 수립·이행하여야 한다.'),

-- 도메인 2: 보호대책 요구사항
('2.1.1', '2. 보호대책 요구사항', '2.1. 정책, 조직, 자산 관리', '정책의 유지관리',
 '정보보호 및 개인정보보호 관련 정책과 시행문서는 법령 및 규제, 상위 조직 및 관련 기관 정책과의 연계성을 고려하여 주기적으로 검토하고 필요시 개정하여야 한다.'),
('2.1.2', '2. 보호대책 요구사항', '2.1. 정책, 조직, 자산 관리', '조직의 유지관리',
 '조직의 각 구성원에게 정보보호 및 개인정보보호 관련 역할 및 책임을 할당하고, 그 활동을 평가할 수 있는 체계를 마련하여야 한다.'),
('2.1.3', '2. 보호대책 요구사항', '2.1. 정책, 조직, 자산 관리', '정보자산 관리',
 '정보자산의 용도와 중요도에 따른 취급 절차 및 보호대책을 수립·이행하고, 자산별 책임소재를 명확히 정의하여야 한다.'),
('2.2.1', '2. 보호대책 요구사항', '2.2. 인적 보안', '주요 직무자 지정 및 관리',
 '개인정보 및 중요정보의 취급이나 주요 시스템 접근 등 주요 직무의 기준과 관련 직무자를 지정하여 최소한의 접근 권한만을 부여하고 별도로 관리하여야 한다.'),
('2.2.2', '2. 보호대책 요구사항', '2.2. 인적 보안', '직무 분리',
 '권한 오남용 등으로 인한 잠재적인 피해 예방을 위하여 직무 분리 기준을 수립하고 적용하여야 한다.'),
('2.2.3', '2. 보호대책 요구사항', '2.2. 인적 보안', '보안 서약',
 '정보자산을 취급하거나 접근권한이 부여된 임직원·임시직원·외부자 등이 내부 보안정책 준수 및 적절한 정보자산 보호를 위한 서약을 이행하여야 한다.'),
('2.2.4', '2. 보호대책 요구사항', '2.2. 인적 보안', '인식제고 및 교육훈련',
 '임직원 및 외부자가 조직의 관리체계 정책을 이해하고 준수할 수 있도록 연간 인식 제고 및 교육훈련 계획을 수립하고 교육을 실시하여야 한다.'),
('2.2.5', '2. 보호대책 요구사항', '2.2. 인적 보안', '퇴직 및 직무변경 관리',
 '퇴직 및 직무변경 시 이사·정보보호·개인정보보호·IT 등 관련 부서별 이해관계자가 참여하는 절차를 수립하여 접근권한 회수, 계정 삭제, 보안 서약서 징구 등을 이행하여야 한다.'),
('2.3.1', '2. 보호대책 요구사항', '2.3. 외부자 보안', '외부자 현황 관리',
 '업무의 일부 또는 전부를 외부에 위탁하거나 외부 시설 및 서비스를 이용하는 경우 그 현황을 파악하고 위탁 업무의 성격에 따른 보안 위험을 평가하여야 한다.'),
('2.3.2', '2. 보호대책 요구사항', '2.3. 외부자 보안', '외부자 계약 시 보안',
 '외부 서비스를 이용하거나 외부자에게 업무를 위탁하는 경우 정보보호 및 개인정보보호 요구사항을 계약서에 반영하고 이행 여부를 확인하여야 한다.'),
('2.3.3', '2. 보호대책 요구사항', '2.3. 외부자 보안', '외부자 보안 이행 관리',
 '외부자가 계약서에서 요구한 보안 요구사항에 따라 업무를 수행하는지 여부를 주기적으로 점검하고 미흡한 사항은 개선을 요구하여야 한다.'),
('2.3.4', '2. 보호대책 요구사항', '2.3. 외부자 보안', '외부자 계약 변경 및 만료',
 '외부자 업무 범위의 변경, 계약 만료 및 그에 따른 담당자 변경 시 정보 유출 또는 침해 사고를 예방할 수 있도록 관련 자산 및 계정 정보 등을 회수·삭제하여야 한다.'),
('2.4.1', '2. 보호대책 요구사항', '2.4. 물리 보안', '보호구역 지정',
 '물리적 보호가 필요한 전산실, 통신실, 보안구역 등을 보호구역으로 지정하고 중요도와 특성을 고려하여 보호구역의 범위와 보안 수준을 설정하여야 한다.'),
('2.4.2', '2. 보호대책 요구사항', '2.4. 물리 보안', '출입통제',
 '보호구역은 인가된 사람만이 출입할 수 있도록 출입통제 절차를 수립하고 출입 이력을 주기적으로 검토하여야 한다.'),
('2.4.3', '2. 보호대책 요구사항', '2.4. 물리 보안', '정보시스템 보호',
 '정보시스템은 환경적 위협과 유해요소, 비인가 접근 등으로부터 보호하기 위하여 물리적 보호대책을 마련하여야 한다.');
