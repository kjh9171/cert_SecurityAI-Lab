import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  const { target } = await req.json();
  if (!target) {
    return NextResponse.json({ message: '대상을 입력해주세요.' }, { status: 400 });
  }

  const scan = await prisma.scanHistory.create({
    data: {
      userId: session.user.id,
      target,
      status: 'PENDING',
    },
  });

  try {
    const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
    if (!apiKey) {
      throw new Error('API key not configured');
    }

    const prompt = `You are a security auditor. Perform a basic security assessment for the target: ${target}.
Return a JSON response with:
{
  "score": number (0-100),
  "critical": number,
  "high": number,
  "medium": number,
  "low": number,
  "findings": [{"title": string, "severity": "critical"|"high"|"medium"|"low", "description": string, "recommendation": string}]
}
Consider common vulnerabilities, misconfigurations, and security best practices. Be realistic and professional.`;

    const response = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        contents: [{
          parts: [{ text: prompt }]
        }],
        generationConfig: {
          responseMimeType: 'application/json',
        },
      }),
    });

    if (!response.ok) {
      throw new Error(`AI API error: ${response.status}`);
    }

    const aiData = await response.json();
    const aiText = aiData.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    const result = JSON.parse(aiText);

    const updatedScan = await prisma.scanHistory.update({
      where: { id: scan.id },
      data: {
        status: 'COMPLETED',
        score: result.score || 0,
        critical: result.critical || 0,
        high: result.high || 0,
        medium: result.medium || 0,
        low: result.low || 0,
        rawResult: aiText,
      },
    });

    return NextResponse.json({ scan: updatedScan, findings: result.findings || [] });
  } catch (error) {
    await prisma.scanHistory.update({
      where: { id: scan.id },
      data: { status: 'FAILED' },
    });

    return NextResponse.json({
      message: '스캔 중 오류가 발생했습니다.',
      error: error instanceof Error ? error.message : 'Unknown error',
    }, { status: 500 });
  }
}

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ message: '인증이 필요합니다.' }, { status: 401 });
  }

  const scans = await prisma.scanHistory.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: 'desc' },
    take: 20,
  });

  return NextResponse.json({ scans });
}
