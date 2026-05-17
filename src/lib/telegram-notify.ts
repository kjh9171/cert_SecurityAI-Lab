// ============================================================
// 텔레그램 알림 서비스 (모든 함수 포함)
// ============================================================

interface TelegramMessage {
  chat_id: string;
  text: string;
  parse_mode?: 'HTML' | 'Markdown';
}

const TELEGRAM_API_URL = 'https://api.telegram.org';

function getTelegramConfig() {
  return {
    token: process.env.telegram_token,
    chatId: process.env.telegram_Id,
  };
}

async function sendTelegramMessage(message: string): Promise<boolean> {
  const { token, chatId } = getTelegramConfig();
  
  if (!token || !chatId) return false;

  try {
    const response = await fetch(`${TELEGRAM_API_URL}/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: message,
        parse_mode: 'HTML',
      }),
    });

    return response.ok;
  } catch (error) {
    console.error('텔레그램 전송 실패:', error);
    return false;
  }
}

// PayPal 결제 알림
export async function sendPaymentNotification(
  email: string,
  amount: string,
  planType: string,
  status: string
): Promise<boolean> {
  const message = `[💳 ${planType.toUpperCase()} 결제 ${status.toUpperCase()}]\n👤 고객: ${email}\n💰 금액: ${amount}`;
  
  return sendTelegramMessage(message);
}

// 진단 완료 알림
export async function sendDiagnosisCompleteNotification(
  reportId: string, 
  totalVulns: number
): Promise<boolean> {
  const message = `🔍 <b>보안 진단 완료</b>\n⭐ 점수: ${reportId}\n⚠️ 취약점: ${totalVulns}개`;
  return sendTelegramMessage(message);
}

// 오류 알림
export async function sendErrorAlert(errorType: string, errorMessage: string): Promise<boolean> {
  const message = `⚠️ <b>시스템 오류</b>\n❌ 유형: ${errorType}\n📝 메시지: ${errorMessage}`;
  return sendTelegramMessage(message);
}

// 새 사용자 알림
export async function sendNewUserNotification(email: string, name?: string): Promise<boolean> {
  return sendTelegramMessage(`🎉 <b>새로운 회원 가입</b>\n👤 ${name || 'unknown'}\n📧 ${email}`);
}

// 문의 답장 알림
export async function sendInquiryReplyNotification(email: string, name: string, title: string, postId: string, reply: string): Promise<boolean> {
  const message = `✅ <b>문의 답변 완료</b>\n👤 ${name} (${email})\n📝 ${title}\n${reply.substring(0, 100)}`;
  return sendTelegramMessage(message);
}

export default {
  sendPaymentNotification,
  sendDiagnosisCompleteNotification,
  sendErrorAlert,
  sendNewUserNotification,
  sendInquiryReplyNotification,
};


// 스텁 함수들 (기존 호환성 유지)
export async function sendSuspiciousActivityAlert(level: string, message: string, userName?: string, ipAddress?: string, source?: string): Promise<boolean> {
  return sendTelegramMessage(`⚠️ <b>의심 활동 감지</b>\n[${level}] ${message}\n👤 ${userName || 'unknown'}\n🌐 ${ipAddress || 'unknown'}\n📝 ${source || ''}`);
}

export async function sendPaymentApprovalNotification(email: string, name: string, amount: string, planType: string, paymentId: string): Promise<boolean> {
  return sendTelegramMessage(`✅ <b>결제 승인</b>\n👤 ${name} (${email})\n💰 ${amount} (${planType})\n🆔 ${paymentId}`);
}

export async function sendPaymentRejectionNotification(email: string, name: string, amount: string, planType: string, paymentId: string): Promise<boolean> {
  return sendTelegramMessage(`❌ <b>결제 거부</b>\n👤 ${name} (${email})\n💰 ${amount} (${planType})\n🆔 ${paymentId}`);
}

export async function sendPasswordResetInquiryNotification(email: string, inquiryId: string, title: string): Promise<boolean> {
  return sendTelegramMessage(`🔑 <b>비밀번호 재설정 요청</b>\n📧 ${email}\n🆔 ${inquiryId}\n📝 ${title}`);
}

export async function sendBoardInquiryNotification(email: string, name: string, title: string, postId: string): Promise<boolean> {
  return sendTelegramMessage(`📋 <b>게시판 문의</b>\n👤 ${name} (${email})\n📝 ${title}\n🆔 ${postId}`);
}

export async function sendPublicInquiryNotification(name: string, email: string, title: string, content: string, postId: string): Promise<boolean> {
  return sendTelegramMessage(`📩 <b>공개 문의</b>\n👤 ${name}\n📧 ${email}\n📝 ${title}\n🆔 ${postId}\n${content.substring(0, 100)}`);
}

export async function sendUserRoleChangeNotification(email: string, name: string, oldRole: string, newRole: string, adminEmail: string): Promise<boolean> {
  return sendTelegramMessage(`🔄 <b>사용자 역할 변경</b>\n👤 ${name} (${email})\n${oldRole} → ${newRole}\n🔧 관리자: ${adminEmail}`);
}

export async function sendUserStatusChangeNotification(email: string, name: string, oldStatus: string, newStatus: string, adminEmail: string): Promise<boolean> {
  return sendTelegramMessage(`🔒 <b>사용자 상태 변경</b>\n👤 ${name} (${email})\n${oldStatus} → ${newStatus}\n🔧 관리자: ${adminEmail}`);
}

export async function sendUserLoginNotification(email: string): Promise<boolean> {
  return sendTelegramMessage(`🔑 <b>사용자 로그인</b>\n📧 ${email}`);
}

export async function sendUserDeleteNotification(email: string): Promise<boolean> {
  return sendTelegramMessage(`🗑️ <b>사용자 삭제</b>\n📧 ${email}`);
}

export async function sendControlItemChangeNotification(item: string): Promise<boolean> {
  return sendTelegramMessage(`📋 <b>통제항목 변경</b>\n${item}`);
}

export async function sendScriptChangeNotification(name: string): Promise<boolean> {
  return sendTelegramMessage(`📜 <b>스크립트 변경</b>\n${name}`);
}

export async function sendDatabaseCleanupNotification(status: string): Promise<boolean> {
  return sendTelegramMessage(`🧹 <b>DB 정리</b>\n${status}`);
}

export async function sendBackupStatusNotification(status: string, size?: string): Promise<boolean> {
  return sendTelegramMessage(`💾 <b>백업 ${status}</b>\n${size || ''}`);
}

export async function sendPaymentRefundNotification(email: string, amount: string): Promise<boolean> {
  return sendTelegramMessage(`💸 <b>결제 환불</b>\n📧 ${email}\n💰 ${amount}`);
}

export async function sendDailyReportSummary(summary: string): Promise<boolean> {
  return sendTelegramMessage(`📊 <b>일일 리포트</b>\n${summary}`);
}

export async function sendSystemStatus(status: string, message: string): Promise<boolean> {
  return sendTelegramMessage(`🖥️ <b>시스템 상태</b>\n${status}: ${message}`);
}
