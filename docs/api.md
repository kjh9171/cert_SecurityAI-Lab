# CERT SecuAudit 2.0 - API Documentation

## Overview

CERT SecuAudit 2.0은 다음 RESTful API 를 제공합니다.

### Base URL
```
https://api.secuaudit.com/v1
```

### Authentication
모든 API 는 Bearer 토큰을 사용합니다.

```
Authorization: Bearer <access_token>
```

---

## Endpoints

### Auth

#### POST /auth/login
사용자 로그인

**Response:**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "name": "홍길동"
  }
}
```

#### POST /auth/onboarding
조직 온보딩

**Request Body:**
```json
{
  "industry": "software",
  "employee_count": 35,
  "settings": {
    "two_factor_enabled": false
  }
}
```

---

### Organizations

#### GET /organizations
조직 목록 조회 (Admin/Analyst 역할만 가능)

**Response:**
```json
[
  {
    "id": "uuid",
    "name": "ACME Corp",
    "industry": "software",
    "employee_count": 35,
    "plan": "pro"
  }
]
```

#### GET /organizations/{id}
조직 상세 조회

**Response:**
```json
{
  "id": "uuid",
  "name": "ACME Corp",
  "industry": "software",
  "employee_count": 35,
  "plan": "pro",
  "settings": {
    "two_factor_enabled": false,
    "ip_whitelist": []
  }
}
```

---

### Assets

#### POST /assets
자산 등록 (IP/도메인/URL)

**Request Body:**
```json
{
  "type": "ip",
  "value": "192.168.1.100"
}
```

**Response:**
```json
{
  "id": "uuid",
  "type": "ip",
  "value": "192.168.1.100",
  "status": "active"
}
```

#### GET /assets
자산 목록 조회

**Response:**
```json
[
  {
    "id": "uuid",
    "type": "ip",
    "value": "192.168.1.100",
    "status": "active",
    "last_scanned_at": "2024-05-20T10:00:00Z"
  }
]
```

---

### Scans

#### POST /scans
새 스캔 시작

**Request Body:**
```json
{
  "asset_id": "uuid",
  "scan_type": "agentless" | "agent"
}
```

**Response:**
```json
{
  "id": "uuid",
  "status": "running",
  "progress": 0
}
```

#### GET /scans/{id}
스캔 결과 조회

**Response:**
```json
{
  "id": "uuid",
  "asset_id": "uuid",
  "scan_status": "completed",
  "total_vulnerabilities": 15,
  "critical_count": 0,
  "high_count": 2,
  "medium_count": 8,
  "low_count": 5,
  "progress": 100,
  "results": [
    {
      "id": "uuid",
      "cve_id": "CVE-2024-1234",
      "title": "SQL Injection Vulnerability",
      "severity": "high",
      "cvss_score": 8.5,
      "status": "new"
    }
  ]
}
```

---

### Audits

#### POST /audits
새 진단 감사 생성

**Request Body:**
```json
{
  "asset_ids": ["uuid1", "uuid2"],
  "checklist_results": {
    "access_control": {"score": 85},
    "vulnerability_mgmt": {"score": 90}
  }
}
```

**Response:**
```json
{
  "id": "uuid",
  "status": "in_progress",
  "checklist_score": null
}
```

#### GET /audits/{id}
감사 결과 조회

**Response:**
```json
{
  "id": "uuid",
  "status": "completed",
  "checklist_score": 78,
  "gap_analysis_results": [
    {
      "control_id": "ISMS.P.5.1",
      "name": "정보보호 정책 수립",
      "status": "compliant"
    }
  ]
}
```

---

### Reports

#### POST /reports
리포트 생성

**Request Body:**
```json
{
  "audit_id": "uuid",
  "type": "executive_summary" | "technical_detail",
  "format": "pdf" | "docx"
}
```

**Response:**
```json
{
  "id": "uuid",
  "status": "preview",
  "share_url": "https://reports.secuaudit.com/share/abc123"
}
```

---

## Error Responses

### 400 Bad Request
```json
{
  "error": "Validation failed",
  "message": "Invalid input parameters"
}
```

### 401 Unauthorized
```json
{
  "error": "Unauthorized",
  "message": "Invalid or expired token"
}
```

### 403 Forbidden
```json
{
  "error": "Forbidden",
  "message": "Insufficient permissions"
}
```

### 404 Not Found
```json
{
  "error": "Not Found",
  "message": "Resource not found"
}
```

### 500 Internal Server Error
```json
{
  "error": "Internal Server Error",
  "message": "An unexpected error occurred"
}
```
