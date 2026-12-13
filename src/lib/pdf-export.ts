import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

/**
 * DOM 요소를 A4 다중 페이지 PDF로 변환해 다운로드한다.
 * 한글 폰트 임베딩 문제를 피하기 위해 캔버스 래스터라이징을 사용한다.
 */
export async function exportElementToPdf(
  element: HTMLElement,
  filename: string,
  options?: { scale?: number; backgroundColor?: string }
): Promise<void> {
  const scale = options?.scale ?? 2;
  const canvas = await html2canvas(element, {
    scale,
    backgroundColor: options?.backgroundColor ?? 'var(--bg-surface)',
    useCORS: true,
    logging: false,
    windowWidth: element.scrollWidth,
  });

  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidthMm = pdf.internal.pageSize.getWidth();
  const pageHeightMm = pdf.internal.pageSize.getHeight();

  const imgWidthMm = pageWidthMm;
  const pxPerMm = canvas.width / imgWidthMm;
  const pageHeightPx = Math.floor(pageHeightMm * pxPerMm);

  let renderedHeightPx = 0;
  while (renderedHeightPx < canvas.height) {
    const sliceHeightPx = Math.min(pageHeightPx, canvas.height - renderedHeightPx);
    const pageCanvas = document.createElement('canvas');
    pageCanvas.width = canvas.width;
    pageCanvas.height = sliceHeightPx;
    const ctx = pageCanvas.getContext('2d');
    if (!ctx) throw new Error('PDF 생성 중 캔버스 컨텍스트를 얻지 못했습니다.');
    ctx.fillStyle = options?.backgroundColor ?? 'var(--bg-surface)';
    ctx.fillRect(0, 0, pageCanvas.width, pageCanvas.height);
    ctx.drawImage(
      canvas,
      0,
      renderedHeightPx,
      canvas.width,
      sliceHeightPx,
      0,
      0,
      canvas.width,
      sliceHeightPx
    );

    if (renderedHeightPx > 0) pdf.addPage();
    const sliceHeightMm = (sliceHeightPx * imgWidthMm) / canvas.width;
    pdf.addImage(
      pageCanvas.toDataURL('image/jpeg', 0.92),
      'JPEG',
      0,
      0,
      imgWidthMm,
      sliceHeightMm
    );
    renderedHeightPx += sliceHeightPx;
  }

  pdf.save(filename.endsWith('.pdf') ? filename : `${filename}.pdf`);
}
