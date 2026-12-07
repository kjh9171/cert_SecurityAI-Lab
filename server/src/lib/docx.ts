/**
 * Markdown → DOCX 변환기 (정책 문서 다운로드용)
 *
 * 지원하는 마크다운 부분집합:
 *   #/##/###/#### 제목 · '- '/'* ' 불릿 · '1. ' 번호 텍스트 · 빈 줄 · 일반 문단
 * 굵은 글씨(**텍스트**)도 Run 단위로 bold 처리한다.
 */

import { Document, Packer, Paragraph, TextRun, HeadingLevel } from 'docx';

const FONT = '맑은 고딕';
const HEADING_MAP = [
  HeadingLevel.HEADING_1,
  HeadingLevel.HEADING_2,
  HeadingLevel.HEADING_3,
  HeadingLevel.HEADING_4,
];

interface InlineRun {
  text: string;
  bold: boolean;
}

/** 굵은 글씨(**..**) 토큰 파싱 */
export function parseInline(text: string): InlineRun[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g).filter(Boolean);
  return parts.map((part) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return { text: part.slice(2, -2), bold: true };
    }
    return { text: part, bold: false };
  });
}

function headingLevel(hashes: number) {
  return HEADING_MAP[Math.min(Math.max(hashes - 1, 0), HEADING_MAP.length - 1)];
}

export function markdownToDocxDocument(title: string, markdown: string): Document {
  const children: Paragraph[] = [];
  const lines = markdown.split('\n');

  for (const rawLine of lines) {
    const line = rawLine.trimEnd();
    const trimmed = line.trim();

    if (!trimmed) continue; // 빈 줄은 문단 간격으로 처리

    const headingMatch = trimmed.match(/^(#{1,4})\s+(.*)$/);
    if (headingMatch) {
      const level = headingLevel(headingMatch[1].length);
      children.push(
        new Paragraph({
          heading: level,
          spacing: { before: 240, after: 120 },
          children: parseInline(headingMatch[2]).map((r) => new TextRun({ text: r.text, bold: true, font: FONT })),
        }),
      );
      continue;
    }

    const bulletMatch = trimmed.match(/^[-*]\s+(.*)$/);
    if (bulletMatch) {
      children.push(
        new Paragraph({
          spacing: { after: 40 },
          bullet: { level: 0 },
          children: parseInline(bulletMatch[1]).map((r) => new TextRun({ text: r.text, bold: r.bold, font: FONT })),
        }),
      );
      continue;
    }

    const orderedMatch = trimmed.match(/^(\d+)\.\s+(.*)$/);
    if (orderedMatch) {
      children.push(
        new Paragraph({
          spacing: { after: 40 },
          indent: { left: 360 },
          children: [
            new TextRun({ text: `${orderedMatch[1]}. `, bold: false, font: FONT }),
            ...parseInline(orderedMatch[2]).map((r) => new TextRun({ text: r.text, bold: r.bold, font: FONT })),
          ],
        }),
      );
    } else {
      children.push(
        new Paragraph({
          spacing: { after: 80 },
          children: parseInline(trimmed).map((r) => new TextRun({ text: r.text, bold: r.bold, font: FONT })),
        }),
      );
    }
  }

  return new Document({
    creator: 'CERT SecurityAI Lab — AI GRC',
    title,
    description: 'AI GRC 정책 초안 (AI 생성 — 담당자 검토 필요)',
    styles: {
      default: {
        document: {
          run: { font: FONT, size: 22 },
        },
      },
    },
    sections: [
      {
        children: [
          new Paragraph({
            heading: HeadingLevel.TITLE,
            spacing: { after: 240 },
            children: [new TextRun({ text: title, bold: true, font: FONT })],
          }),
          ...children,
        ],
      },
    ],
  });
}

export async function markdownToDocxBuffer(title: string, markdown: string): Promise<Buffer> {
  const doc = markdownToDocxDocument(title, markdown);
  return Packer.toBuffer(doc);
}
