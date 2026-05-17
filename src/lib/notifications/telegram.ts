/**
 * 텔레그램 알림 서비스
 * 관리자 및 담당자에게 Gap Analysis 관련 알림 전송
 */

const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || '';
const TELEGRAM_ADMIN_CHAT_ID = process.env.TELEGRAM_ADMIN_CHAT_ID || '';
const TELEGRAM_USER_CHAT_IDS = process.env.TELEGRAM_USER_CHAT_IDS || '';

/**
 * 텔레그램 메시지 전송
 */
async function sendTelegramMessage(chatId: string, message: string): Promise<boolean> {
  if (!TELEGRAM_BOT_TOKEN) {
    console.warn('텔레그램 봇 토큰이 설정되지 않았습니다.');
    return false;
  }

  try {
    const url = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`;
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: message,
        parse_mode: 'HTML',
      }),
    });

    const data = await response.json();
    return data.ok;
  } catch (error) {
    console.error('텔레그램 메시지 전송 오류:', error);
    return false;
  }
}

/**
 * 관리자에게 알림 전송
 */
export async function notifyAdmin(message: string): Promise<boolean> {
  if (!TELEGRAM_ADMIN_CHAT_ID) {
    console.warn('관리자 채팅 ID 가 설정되지 않았습니다.');
    return false;
  }

  return sendTelegramMessage(TELEGRAM_ADMIN_CHAT_ID, message);
}

/**
 * 담당자에게 알림 전송
 */
export async function notifyAssignee(assignee: string, message: string): Promise<boolean> {
  // 담당자별 채팅 ID 매핑 (실제 사용 시 DB 에서 조회)
  const userChatIds = TELEGRAM_USER_CHAT_IDS.split(',').filter(Boolean);
  
  if (userChatIds.length === 0) {
    console.warn('사용자 채팅 ID 가 설정되지 않았습니다.');
    return false;
  }

  // 모든 담당자에게 알림 전송 (또는 담당자별 매핑 가능)
  const results = await Promise.all(
    userChatIds.map(chatId => sendTelegramMessage(chatId, message))
  );

  return results.some(result => result);
}

/**
 * Gap Analysis 완료 알림
 */
export async function notifyGapAnalysisComplete(
  reportId: string,
  summary: {
    compliantCount: number;
    nonCompliantCount: number;
    totalGapCount: number;
    totalActions: number;
  }
): Promise<void> {
  const adminMessage = `
📊 <b>Gap Analysis 완료</b>

🔖 보고서 ID: <code>${reportId}</code>

✅ 준수 항목: ${summary.compliantCount}개
❌ 비준수 항목: ${summary.nonCompliantCount}개
⚠️ 총 Gap: ${summary.totalGapCount}개
📝 개선 조치: ${summary.totalActions}개

🔗 <a href="https://audit2microsaas.com/gap-analysis">결과 보기</a>
  `.trim();

  await notifyAdmin(adminMessage);
}

/**
 * Action Plan 할당 알림
 */
export async function notifyActionPlanAssigned(
  assignee: string,
  actionItem: {
    title: string;
    dueDate: string;
    priority: string;
  }
): Promise<void> {
  const userMessage = `
📋 <b>새로운 개선 계획 할당</b>

👤 담당자: ${assignee}
📌 항목: ${actionItem.title}
📅 기한: ${actionItem.dueDate}
🔴 우선순위: ${actionItem.priority}

🔗 <a href="https://audit2microsaas.com/gap-analysis/action-plan">자세히 보기</a>
  `.trim();

  await notifyAssignee(assignee, userMessage);
}

/**
 * Action Plan 상태 변경 알림
 */
export async function notifyActionPlanStatusChanged(
  assignee: string,
  actionItem: {
    title: string;
    status: string;
  }
): Promise<void> {
  const statusEmoji = actionItem.status === 'completed' ? '✅' : 
                      actionItem.status === 'in-progress' ? '🔄' : '⏳';

  const userMessage = `
${statusEmoji} <b>개선 계획 상태 변경</b>

📌 항목: ${actionItem.title}
📊 상태: ${actionItem.status}

🔗 <a href="https://audit2microsaas.com/gap-analysis/action-plan">자세히 보기</a>
  `.trim();

  await notifyAssignee(assignee, userMessage);
}

/**
 * 증적자료 업로드 알림
 */
export async function notifyEvidenceUploaded(
  reportId: string,
  fileName: string,
  uploadedBy: string
): Promise<void> {
  const adminMessage = `
📁 <b>증적자료 업로드</b>

🔖 보고서 ID: <code>${reportId}</code>
📄 파일명: ${fileName}
👤 업로더: ${uploadedBy}

🔗 <a href="https://audit2microsaas.com/gap-analysis/evidence">결과 보기</a>
  `.trim();

  await notifyAdmin(adminMessage);
}

