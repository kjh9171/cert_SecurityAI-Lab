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
}