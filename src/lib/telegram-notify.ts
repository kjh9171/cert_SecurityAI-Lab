// ============================================================
// 텔레그램 알림 서비스
// 기능: 진단 완료, 결제 알림, 시스템 이벤트 알림
// ============================================================

interface TelegramMessage {
  chat_id: string
  text: string
  parse_mode?: 'HTML' | 'Markdown'
  disable_web_page_preview?: boolean
}

interface TelegramResponse {
  ok: boolean
  result?: unknown
  description?: string
}

const TELEGRAM_API_URL = 'https://api.telegram.org'

function getTelegramConfig() {
  return {
    token: process.env.telegram_token,
    chatId: process.env.telegram_Id,
  }
}

async function sendTelegramMessage(message: string, parseMode: 'HTML' | 'Markdown' = 'HTML'): Promise<boolean> {
  const { token, chatId } = getTelegramConfig()

  if (!token || !chatId) {
    console.warn('⚠️ 텔레그램 설정이 없습니다. 알림 건너뜀.')
    return false
  }

  const payload: TelegramMessage = {
    chat_id: chatId,
    text: message,
    parse_mode: parseMode,
    disable_web_page_preview: true,
  }

  try {
    const response = await fetch(`${TELEGRAM_API_URL}/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })

    const data: TelegramResponse = await response.json()

    if (data.ok) {
      console.log('✅ 텔레그램 알림 발송 성공')
      return true
    } else {
      console.error('❌ 텔레그램 알림 발송 실패:', data.description)
      return false
    }
  } catch (error) {
    console.error('❌ 텔레그램 API 오류:', error)
    return false
  }
}

function formatDate(date: Date): string {
  return date.toLocaleString('ko-KR', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

// ===== 알림 함수들 =====

export async function sendNewUserNotification(
  email: string,
  name?: string
): Promise<boolean> {
  const message = `
🆕 <b>새 회원 가입</b>

📧 이메일: ${email}
👤 이름: ${name || '미지정'}
⏰ 시간: ${formatDate(new Date())}
  `.trim()

  return sendTelegramMessage(message)
}

export async function sendDiagnosisCompleteNotification(
  email: string,
  reportId: string,
  vulnCount: number,
  severityCounts: { critical: number; high: number; medium: number; low: number }
): Promise<boolean> {
  const severityEmoji = {
    critical: '🔴',
    high: '🟠',
    medium: '🟡',
    low: '🟢',
  }

  const message = `
🔍 <b>보안 진단 완료</b>

📧 사용자: ${email}
📋 보고서 ID: ${reportId}
⏰ 시간: ${formatDate(new Date())}

📊 <b>취약점 현황</b>
전체: ${vulnCount}건
${severityEmoji.critical} CRITICAL: ${severityCounts.critical}건
${severityEmoji.high} HIGH: ${severityCounts.high}건
${severityEmoji.medium} MEDIUM: ${severityCounts.medium}건
${severityEmoji.low} LOW: ${severityCounts.low}건
  `.trim()

  return sendTelegramMessage(message)
}

export async function sendPaymentNotification(
  email: string,
  amount: string,
  plan: string,
  status: 'pending' | 'approved' | 'rejected' | 'refunded' | 'failed'
): Promise<boolean> {
  const statusEmoji: Record<string, string> = {
    pending: '⏳',
    approved: '✅',
    rejected: '❌',
    refunded: '💸',
    failed: '⚠️',
  }

  const statusText: Record<string, string> = {
    pending: '대기중',
    approved: '승인됨',
    rejected: '거절됨',
    refunded: '환불됨',
    failed: '실패',
  }

  const message = `
💳 <b>결제 알림</b>

📧 사용자: ${email}
💰 금액: ${amount}
📦 플랜: ${plan}
${statusEmoji[status]} 상태: ${statusText[status]}
⏰ 시간: ${formatDate(new Date())}
  `.trim()

  return sendTelegramMessage(message)
}

export async function sendErrorAlert(
  errorType: string,
  errorMessage: string,
  endpoint?: string
): Promise<boolean> {
  const message = `
⚠️ <b>시스템 오류 발생</b>

❌ 유형: ${errorType}
📝 메시지: ${errorMessage}
${endpoint ? `🔗 엔드포인트: ${endpoint}` : ''}
⏰ 시간: ${formatDate(new Date())}
  `.trim()

  return sendTelegramMessage(message)
}

export async function sendSystemStatus(
  status: 'startup' | 'shutdown' | 'health_check'
): Promise<boolean> {
  const statusEmoji = {
    startup: '🚀',
    shutdown: '🛑',
    health_check: '💚',
  }

  const statusText = {
    startup: '서버 시작',
    shutdown: '서버 종료',
    health_check: '상태 확인',
  }

  const message = `
${statusEmoji[status]} <b>시스템 알림</b>

📌 상태: ${statusText[status]}
⏰ 시간: ${formatDate(new Date())}
  `.trim()

  return sendTelegramMessage(message)
}

// 리포트 요약 전송 (관리자용)
export async function sendPasswordResetInquiryNotification(
  email: string,
  inquiryId: string,
  inquiryTitle: string
): Promise<boolean> {
  const message = `
🔑 <b>비밀번호 초기화 문의</b>

📧 사용자 이메일: ${email}
📋 문의 제목: ${inquiryTitle}
🆔 문의 ID: ${inquiryId}
⏰ 시간: ${formatDate(new Date())}

👉 관리자 페이지에서 확인 후 초기화를 진행해주세요.
  `.trim()

  return sendTelegramMessage(message)
}

export async function sendDailyReportSummary(
  totalUsers: number,
  newUsersToday: number,
  totalDiagnoses: number,
  diagnosesToday: number,
  pendingPayments: number
): Promise<boolean> {
  const message = `
📊 <b>일일 리포트 요약</b>

👥 <b>회원</b>
전체: ${totalUsers}명
오늘 신규: +${newUsersToday}명

🔍 <b>진단</b>
전체: ${totalDiagnoses}건
오늘: +${diagnosesToday}건

💳 <b>결제</b>
대기중: ${pendingPayments}건
  `.trim()

  return sendTelegramMessage(message)
}

export async function sendSuspiciousActivityAlert(
  activityType: string,
  description: string,
  userEmail?: string,
  ipAddress?: string,
  details?: string
): Promise<boolean> {
  const message = `
🚨 <b>이상 활동 감지</b>

🔍 유형: ${activityType}
📝 내용: ${description}
${userEmail ? `👤 사용자: ${userEmail}` : ''}
${ipAddress ? `🌐 IP: ${ipAddress}` : ''}
${details ? `📋 상세: ${details}` : ''}
⏰ 시간: ${formatDate(new Date())}
  `.trim()

  return sendTelegramMessage(message)
}

export async function sendBoardInquiryNotification(
  email: string,
  name: string,
  title: string,
  inquiryId: string
): Promise<boolean> {
  const message = `
📬 <b>새로운 문의사항 등록</b>

👤 이름: ${name}
📧 이메일: ${email}
📋 제목: ${title}
🆔 문의 ID: ${inquiryId}
⏰ 시간: ${formatDate(new Date())}

👉 관리자 페이지에서 확인 후 답변해주세요.
  `.trim()

  return sendTelegramMessage(message)
}

export async function sendPublicInquiryNotification(
  email: string,
  name: string,
  title: string,
  content: string,
  inquiryId: string
): Promise<boolean> {
  const message = `
📬 <b>새로운 1:1 문의 (비회원)</b>

👤 이름: ${name}
📧 이메일: ${email}
📋 제목: ${title}
📝 내용: ${content.substring(0, 200)}${content.length > 200 ? '...' : ''}
🆔 문의 ID: ${inquiryId}
⏰ 시간: ${formatDate(new Date())}

👉 관리자 페이지에서 확인 후 답변해주세요.
  `.trim()

  return sendTelegramMessage(message)
}

// ===== 추가 알림 함수들 =====

export async function sendInquiryReplyNotification(
  userEmail: string,
  userName: string,
  inquiryTitle: string,
  inquiryId: string,
  replyContent: string
): Promise<boolean> {
  const message = `
💬 <b>문의 답변 완료</b>

👤 사용자: ${userName}
📧 이메일: ${userEmail}
📋 문의 제목: ${inquiryTitle}
🆔 문의 ID: ${inquiryId}
📝 답변: ${replyContent.substring(0, 150)}${replyContent.length > 150 ? '...' : ''}
⏰ 시간: ${formatDate(new Date())}

👉 사용자에게 답변이 전송되었습니다.
  `.trim()

  return sendTelegramMessage(message)
}

export async function sendPaymentApprovalNotification(
  email: string,
  name: string,
  amount: string,
  plan: string,
  paymentId: string
): Promise<boolean> {
  const message = `
✅ <b>결제 승인 완료</b>

👤 사용자: ${name}
📧 이메일: ${email}
💰 금액: ${amount}
📦 플랜: ${plan}
🆔 결제 ID: ${paymentId}
⏰ 시간: ${formatDate(new Date())}

👉 사용자 플랜이 ${plan}(으)로 업그레이드되었습니다.
  `.trim()

  return sendTelegramMessage(message)
}

export async function sendPaymentRejectionNotification(
  email: string,
  name: string,
  amount: string,
  plan: string,
  paymentId: string
): Promise<boolean> {
  const message = `
❌ <b>결제 거절</b>

👤 사용자: ${name}
📧 이메일: ${email}
💰 금액: ${amount}
📦 플랜: ${plan}
🆔 결제 ID: ${paymentId}
⏰ 시간: ${formatDate(new Date())}

👉 관리자가 결제를 거절했습니다.
  `.trim()

  return sendTelegramMessage(message)
}

export async function sendPaymentRefundNotification(
  email: string,
  name: string,
  amount: string,
  plan: string,
  paymentId: string
): Promise<boolean> {
  const message = `
💸 <b>결제 환불 처리</b>

👤 사용자: ${name}
📧 이메일: ${email}
💰 금액: ${amount}
📦 플랜: ${plan}
🆔 결제 ID: ${paymentId}
⏰ 시간: ${formatDate(new Date())}

👉 환불이 완료되었습니다.
  `.trim()

  return sendTelegramMessage(message)
}

export async function sendUserLoginNotification(
  email: string,
  name: string,
  role: string,
  ipAddress?: string
): Promise<boolean> {
  const message = `
🔐 <b>사용자 로그인</b>

👤 이름: ${name}
📧 이메일: ${email}
👑 역할: ${role}
${ipAddress ? `🌐 IP: ${ipAddress}` : ''}
⏰ 시간: ${formatDate(new Date())}
  `.trim()

  return sendTelegramMessage(message)
}

export async function sendUserStatusChangeNotification(
  email: string,
  name: string,
  oldStatus: string,
  newStatus: string,
  changedBy: string
): Promise<boolean> {
  const statusText: Record<string, string> = {
    ACTIVE: '활성',
    INACTIVE: '비활성',
    SUSPENDED: '정지',
    PENDING_VERIFICATION: '인증대기',
  };

  const message = `
🔄 <b>사용자 상태 변경</b>

👤 이름: ${name}
📧 이메일: ${email}
📊 변경: ${statusText[oldStatus] || oldStatus} → ${statusText[newStatus] || newStatus}
👤 변경자: ${changedBy}
⏰ 시간: ${formatDate(new Date())}
  `.trim()

  return sendTelegramMessage(message)
}

export async function sendUserRoleChangeNotification(
  email: string,
  name: string,
  oldRole: string,
  newRole: string,
  changedBy: string
): Promise<boolean> {
  const roleText: Record<string, string> = {
    USER: '일반사용자',
    ADMIN: '관리자',
    SUPER_ADMIN: '슈퍼관리자',
  };

  const message = `
👑 <b>사용자 역할 변경</b>

👤 이름: ${name}
📧 이메일: ${email}
🔄 변경: ${roleText[oldRole] || oldRole} → ${roleText[newRole] || newRole}
👤 변경자: ${changedBy}
⏰ 시간: ${formatDate(new Date())}
  `.trim()

  return sendTelegramMessage(message)
}

export async function sendUserDeleteNotification(
  email: string,
  name: string,
  deletedBy: string
): Promise<boolean> {
  const message = `
🗑️ <b>사용자 삭제</b>

👤 이름: ${name}
📧 이메일: ${email}
👤 삭제자: ${deletedBy}
⏰ 시간: ${formatDate(new Date())}
  `.trim()

  return sendTelegramMessage(message)
}

export async function sendControlItemChangeNotification(
  action: 'create' | 'update' | 'delete',
  itemName: string,
  category: string,
  changedBy: string
): Promise<boolean> {
  const actionText: Record<string, string> = {
    create: '생성',
    update: '수정',
    delete: '삭제',
  };
  const actionEmoji: Record<string, string> = {
    create: '➕',
    update: '✏️',
    delete: '🗑️',
  };

  const message = `
${actionEmoji[action]} <b>통제항목 ${actionText[action]}</b>

📋 항목: ${itemName}
📁 카테고리: ${category}
👤 변경자: ${changedBy}
⏰ 시간: ${formatDate(new Date())}
  `.trim()

  return sendTelegramMessage(message)
}

export async function sendScriptChangeNotification(
  action: 'create' | 'update' | 'delete',
  scriptName: string,
  category: string,
  changedBy: string
): Promise<boolean> {
  const actionText: Record<string, string> = {
    create: '생성',
    update: '수정',
    delete: '삭제',
  };
  const actionEmoji: Record<string, string> = {
    create: '➕',
    update: '✏️',
    delete: '🗑️',
  };

  const message = `
${actionEmoji[action]} <b>스크립트 ${actionText[action]}</b>

📋 스크립트: ${scriptName}
📁 카테고리: ${category}
👤 변경자: ${changedBy}
⏰ 시간: ${formatDate(new Date())}
  `.trim()

  return sendTelegramMessage(message)
}

export async function sendDatabaseCleanupNotification(
  cleanedType: string,
  cleanedCount: number,
  details?: string
): Promise<boolean> {
  const message = `
🧹 <b>데이터베이스 정리</b>

📦 유형: ${cleanedType}
🔢 개수: ${cleanedCount}건
${details ? `📝 상세: ${details}` : ''}
⏰ 시간: ${formatDate(new Date())}
  `.trim()

  return sendTelegramMessage(message)
}

export async function sendBackupStatusNotification(
  status: 'success' | 'failed',
  size?: string,
  errorMessage?: string
): Promise<boolean> {
  const emoji = status === 'success' ? '✅' : '❌';
  const statusText = status === 'success' ? '백업 완료' : '백업 실패';

  const message = `
${emoji} <b>데이터베이스 ${statusText}</b>

${status === 'success' ? `📦 크기: ${size}` : `📝 오류: ${errorMessage}`}
⏰ 시간: ${formatDate(new Date())}
  `.trim()

  return sendTelegramMessage(message)
}

export default {
  sendNewUserNotification,
  sendDiagnosisCompleteNotification,
  sendPaymentNotification,
  sendErrorAlert,
  sendSystemStatus,
  sendDailyReportSummary,
  sendPasswordResetInquiryNotification,
  sendSuspiciousActivityAlert,
  sendBoardInquiryNotification,
  sendPublicInquiryNotification,
  sendInquiryReplyNotification,
  sendPaymentApprovalNotification,
  sendPaymentRejectionNotification,
  sendPaymentRefundNotification,
  sendUserLoginNotification,
  sendUserStatusChangeNotification,
  sendUserRoleChangeNotification,
  sendUserDeleteNotification,
  sendControlItemChangeNotification,
  sendScriptChangeNotification,
  sendDatabaseCleanupNotification,
  sendBackupStatusNotification,
}