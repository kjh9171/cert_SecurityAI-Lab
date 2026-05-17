/**
 * 파일 스토리지 서비스
 * NeonDB 직접 저장 방식 (Base64 인코딩)
 * AWS S3 대신 데이터베이스에 파일 내용 저장
 */

/**
 * 파일을 Base64로 인코딩하여 DB 저장용으로 변환
 */
export function encodeFileForDB(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = reader.result as string;
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

/**
 * 파일 키 생성 (고유한 파일명)
 */
export function generateFileKey(userId: string, originalName: string): string {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 8);
  const ext = originalName.split('.').pop();
  return `evidence/${userId}/${timestamp}-${random}.${ext}`;
}

/**
 * 파일 메타데이터 생성
 */
export function createFileMetadata(userId: string, fileName: string, fileSize: number, mimeType: string) {
  return {
    userId,
    fileName,
    fileSize,
    mimeType,
    fileKey: generateFileKey(userId, fileName),
    uploadedAt: new Date().toISOString(),
  };
}

