import { basicAnalyze } from './ai';

describe('basicAnalyze function', () => {
  it('should reject a completely unrelated JSON', () => {
    const invalidJson = JSON.stringify({
      name: 'John Doe',
      age: 30,
      hobbies: ['programming', 'swimming'],
    });

    const result = basicAnalyze(invalidJson);

    expect(result.isValid).toBe(false);
    expect(result.errorCode).toBe('INVALID_FILE_TYPE');
    expect(result.summary).toBe('INVALID_FILE_TYPE');
    expect(result.findings).toHaveLength(0);
  });

  it('should successfully parse traditional scan result format', () => {
    const validJson = JSON.stringify({
      target: '192.168.1.100',
      hostname: 'test-server',
      summary: {
        score: 85,
        critical: 0,
        high: 1,
        medium: 2,
        low: 5,
        total: 8,
      },
      findings: [
        {
          title: 'Unused open port 21',
          description: 'FTP port is open but service not required.',
          severity: 'high',
          recommendation: 'Close port 21.',
        },
      ],
    });

    const result = basicAnalyze(validJson);

    expect(result.isValid).toBe(true);
    expect(result.score).toBe(85);
    expect(result.critical).toBe(0);
    expect(result.high).toBe(1);
    expect(result.findings).toHaveLength(1);
    expect(result.findings[0].title).toBe('Unused open port 21');
  });

  it('should filter PASS items and calculate correct score for dynamic script results', () => {
    const scriptResultJson = JSON.stringify({
      target: 'test-server',
      timestamp: '2026-05-26T00:00:00Z',
      assetType: 'SERVER',
      summary: {
        score: 0,
        total: 4,
        passed: 0,
        failed: 0,
        na: 0,
      },
      findings: [
        {
          code: 'SERVER-01',
          category: '계정관리',
          title: 'root 계정 원격 접속 제한',
          severity: 'high',
          command: 'grep PermitRootLogin /etc/ssh/sshd_config',
          checkResult: 'PASS',
          actualValue: 'PermitRootLogin no',
          remediation: 'no actions needed',
        },
        {
          code: 'SERVER-02',
          category: '계정관리',
          title: '패스워드 복잡도 정책 설정',
          severity: 'high',
          command: 'cat /etc/pam.d/common-password',
          checkResult: 'FAIL',
          actualValue: 'minlen=6',
          remediation: 'Set minlen=8',
        },
        {
          code: 'SERVER-03',
          category: '서비스관리',
          title: '불필요한 서비스 제거',
          severity: 'medium',
          command: 'systemctl is-active telnet',
          checkResult: 'PASS',
          actualValue: 'inactive',
          remediation: 'no actions needed',
        },
        {
          code: 'SERVER-04',
          category: '네트워크',
          title: '방화벽 실행 여부',
          severity: 'high',
          command: 'ufw status',
          checkResult: 'FAIL',
          actualValue: 'Status: inactive',
          remediation: 'ufw enable',
        },
      ],
    });

    const result = basicAnalyze(scriptResultJson);

    expect(result.isValid).toBe(true);
    // 4 items, 2 passed, 2 failed -> 50% score
    expect(result.score).toBe(50);
    expect(result.critical).toBe(0);
    // SERVER-02 (high) and SERVER-04 (high) are failed findings -> high = 2
    expect(result.high).toBe(2);
    expect(result.findings).toHaveLength(2);
    
    // Check that ONLY FAIL items are mapped as findings
    expect(result.findings[0].title).toBe('[SERVER-02] 패스워드 복잡도 정책 설정');
    expect(result.findings[0].severity).toBe('high');
    expect(result.findings[1].title).toBe('[SERVER-04] 방화벽 실행 여부');
    expect(result.findings[1].severity).toBe('high');
  });

  it('should handle JSON parse errors by returning invalid file result', () => {
    const plainText = 'This is a completely random plain text that cannot be parsed as JSON.';
    const result = basicAnalyze(plainText);

    expect(result.isValid).toBe(false);
    expect(result.errorCode).toBe('INVALID_FILE_TYPE');
    expect(result.summary).toBe('INVALID_FILE_TYPE');
  });
});
