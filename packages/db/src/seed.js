// ─────────────────────────────────────────────
// CERT SecuAudit 2.0 - Database Seed Script
// PostgreSQL with NeonDB
// ─────────────────────────────────────────────
require('dotenv').config({ path: '../../.env' });
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

async function seed() {
  const client = await pool.connect();
  try {
    console.log('[Seed] Connected to database...');

    // 1. Check if data exists
    const existing = await client.query('SELECT COUNT(*) FROM users');
    if (parseInt(existing.rows[0].count) > 0) {
      console.log('[Seed] Data already exists, skipping.');
      return;
    }

    // 2. Create demo assets
    console.log('[Seed] Creating demo assets...');
    await client.query(`
      INSERT INTO assets (name, type, ip_address, os, port, status, score) VALUES
      ('prod-web-01', 'linux', '192.168.1.100', 'CentOS 7.9', 22, 'done', 58),
      ('prod-db-01', 'linux', '192.168.1.101', 'Ubuntu 22.04 LTS', 22, 'done', 72),
      ('win-ad-01', 'windows', '192.168.1.50', 'Windows Server 2019', 3389, 'pending', NULL)
    `);

    // 3. Create demo audit results
    console.log('[Seed] Creating demo audit results...');
    await client.query(`
      INSERT INTO audit_results (asset_id, score, status, critical_count, high_count, medium_count, low_count, completed_at) 
      VALUES 
        ((SELECT id FROM assets WHERE name = 'prod-web-01'), 58, 'completed', 3, 5, 8, 4, NOW() - INTERVAL '5 days'),
        ((SELECT id FROM assets WHERE name = 'prod-db-01'), 72, 'completed', 1, 3, 6, 7, NOW() - INTERVAL '6 days')
    `);

    // 4. Update gap_analysis with demo evaluations
    console.log('[Seed] Updating Gap Analysis...');
    await client.query(`
      UPDATE gap_analysis SET gap_status = 'YES', gap_finding = '정책 수립 및 이행 완료', gap_action = '현행 유지' WHERE control_id IN ('1.1.1', '1.1.2', '1.1.5', '1.2.1', '1.2.3', '2.1.1', '2.2.3', '2.4.1')
    `);
    await client.query(`
      UPDATE gap_analysis SET gap_status = 'PARTIAL', gap_finding = '일부 영역 미흡', gap_action = '추가 보완 필요' WHERE control_id IN ('1.1.4', '2.2.1')
    `);
    await client.query(`
      UPDATE gap_analysis SET gap_status = 'NO', gap_finding = '전담 조직 부재', gap_action = '연내 보안팀 신설 예정' WHERE control_id = '1.1.3'
    `);

    console.log('[Seed] ✅ Demo data seeded successfully!');
    console.log('');
    console.log('  Login Credentials:');
    console.log('  ─────────────────────────────────');
    console.log('  Email:    admin@certsecurity.co.kr');
    console.log('  Password: admin1234');
    console.log('');

  } catch (err) {
    console.error('[Seed Error]', err.message);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

seed().catch(() => process.exit(1));
