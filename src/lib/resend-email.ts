// ============================================================
// Resend 이메일 서비스
// 기능: 회원가입 확인 이메일, 비밀번호 재설정 이메일 발송
// ============================================================

import { Resend } from 'resend'

const resend = new Resend(process.env.RESEND_API_KEY)

interface EmailOptions {
  from: string
  to: string[]
  subject: string
  html: string
  text: string
}

// 회원가입 완료 이메일 발송
export async function sendVerificationEmail(to: string, verificationToken: string): Promise<boolean> {
  const verificationLink = `${process.env.NEXT_PUBLIC_APP_URL}/verify?token=${verificationToken}`

  const emailOptions: EmailOptions = {
    from: 'CERTLAB AI Inc. <noreply@certlab.ai>',
    to: [to],
    subject: 'CERTLAB AI Inc. - 이메일 인증 완료',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h1>환영합니다! 🎉</h1>
        <p>CERTLAB AI Inc. 회원가입을 완료해 주셔서 감사합니다.</p>
        <p>계정을 활성화하려면 아래 버튼을 클릭하여 이메일 인증을 완료해주세요:</p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${verificationLink}" 
             style="background-color: #0F3460; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; display: inline-block;">
            이메일 인증하기
          </a>
        </div>
        <p>또는 아래 링크를 브라우저에서 열어주세요:</p>
        <p style="word-break: break-all;">${verificationLink}</p>
        <hr />
        <p style="color: #6B7280; font-size: 14px;">
          이 이메일은 자동으로 발송되었습니다. 본인이 회원가입을 요청하지 않았다면 무시하셔도 됩니다.
        </p>
      </div>
    `,
    text: `CERTLAB AI Inc.에 오신 것을 환영합니다! 다음 링크에서 이메일 인증을 완료해주세요: ${verificationLink}`,
  }

  try {
    await resend.emails.send(emailOptions)
    console.log('✅ 인증 이메일 발송 성공:', to)
    return true
  } catch (error) {
    console.error('❌ 인증 이메일 발송 실패:', error)
    return false
  }
}

// 비밀번호 재설정 이메일 발송
export async function sendPasswordResetEmail(to: string, resetToken: string): Promise<boolean> {
  const resetLink = `${process.env.NEXT_PUBLIC_APP_URL}/reset-password?token=${resetToken}`

  const emailOptions: EmailOptions = {
    from: 'CERTLAB AI Inc. <noreply@certlab.ai>',
    to: [to],
    subject: 'CERTLAB AI Inc. - 비밀번호 재설정',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h1>비밀번호 재설정 🔄</h1>
        <p>계정의 비밀번호를 재설정하려면 아래 링크를 클릭해주세요:</p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${resetLink}" 
             style="background-color: #EF4444; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; display: inline-block;">
            비밀번호 재설정하기
          </a>
        </div>
        <p>또는 아래 링크를 브라우저에서 열어주세요:</p>
        <p style="word-break: break-all;">${resetLink}</p>
        <hr />
        <p style="color: #6B7280; font-size: 14px;">
          ⚠️ 이 링크는 24시간 후에만 사용이 가능합니다.<br/>
          본인이 비밀번호 재설정을 요청하지 않았다면 무시하셔도 됩니다.
        </p>
      </div>
    `,
    text: `비밀번호 재설정 링크: ${resetLink}`,
  }

  try {
    await resend.emails.send(emailOptions)
    console.log('✅ 비밀번호 재설정 이메일 발송 성공:', to)
    return true
  } catch (error) {
    console.error('❌ 비밀번호 재설정 이메일 발송 실패:', error)
    return false
  }
}

// 진단 완료 알림 이메일 발송
export async function sendReportCompleteEmail(to: string, reportUrl: string): Promise<boolean> {
  const emailOptions: EmailOptions = {
    from: 'CERTLAB AI Inc. <noreply@certlab.ai>',
    to: [to],
    subject: 'CERTLAB AI Inc. - 보안 진단 보고서가 준비되었습니다',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h1>진단 완료 📊</h1>
        <p>보안 진단 결과가 준비되었습니다.</p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${reportUrl}" 
             style="background-color: #10B981; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; display: inline-block;">
            보고서 보기
          </a>
        </div>
        <p>또는 아래 링크를 브라우저에서 열어주세요:</p>
        <p style="word-break: break-all;">${reportUrl}</p>
        <hr />
        <p style="color: #6B7280; font-size: 14px;">
          감사합니다! CERTLAB AI Inc. 팀 드림.
        </p>
      </div>
    `,
    text: `보안 진단 결과가 준비되었습니다. 다음 링크에서 확인하세요: ${reportUrl}`,
  }

  try {
    await resend.emails.send(emailOptions)
    console.log('✅ 진단 완료 이메일 발송 성공:', to)
    return true
  } catch (error) {
    console.error('❌ 진단 완료 이메일 발송 실패:', error)
    return false
  }
}
