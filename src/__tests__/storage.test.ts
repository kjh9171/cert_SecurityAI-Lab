/**
 * S3 스토리지 서비스 테스트
 */

jest.mock('@aws-sdk/client-s3', () => ({
  S3Client: jest.fn().mockImplementation(() => ({})),
  PutObjectCommand: jest.fn(),
  DeleteObjectCommand: jest.fn(),
}));

jest.mock('@aws-sdk/s3-request-presigner', () => ({
  getSignedUrl: jest.fn().mockResolvedValue('https://signed-url.example.com'),
}));

describe('S3 Storage Service', () => {
  test('generateFileKey should create unique file keys', () => {
    const { generateFileKey } = require('../lib/storage/s3');
    
    const key1 = generateFileKey('user1', 'test.pdf');
    const key2 = generateFileKey('user1', 'test.pdf');
    
    expect(key1).toContain('evidence');
    expect(key1).toContain('user1');
    expect(key1).toContain('.pdf');
    expect(key2).toContain('evidence');
    expect(key2).toContain('user1');
    expect(key2).toContain('.pdf');
    expect(key1).not.toBe(key2);
  });

  test('generateFileKey should include timestamp', () => {
    const { generateFileKey } = require('../lib/storage/s3');
    
    const key = generateFileKey('user1', 'document.pdf');
    
    expect(key).toMatch(/evidence\/user1\/\d+-/);
  });
});
