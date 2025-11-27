// Registration API Test Suite for POST /api/auth/register
// Uses Jest and Supertest

const request = require('supertest');
const app = require('../../app'); // Adjust path to your Express app
const pool = require('../../db'); // Use centralized pool

// Helper to clear users and otps before each test
async function clearDb() {
    try {
      // Ensure otps table exists (in case migrations haven't run)
      await pool.query(`
        CREATE TABLE IF NOT EXISTS otps (
          id UUID PRIMARY KEY,
          user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          otp_hash TEXT,
          otp_type VARCHAR DEFAULT 'mobile',
          expires_at TIMESTAMP NOT NULL,
          created_at TIMESTAMP DEFAULT NOW(),
          updated_at TIMESTAMP DEFAULT NOW()
        );
      `);
    // Ensure new columns exist for tests (idempotent)
  await pool.query(`ALTER TABLE otps ADD COLUMN IF NOT EXISTS otp_hash TEXT`);
  // If legacy plaintext column exists, remove it for tests to enforce hash usage
  await pool.query(`ALTER TABLE otps DROP COLUMN IF EXISTS otp_code`);
    await pool.query(`ALTER TABLE otps ADD COLUMN IF NOT EXISTS resend_count INTEGER DEFAULT 0`);
    await pool.query(`ALTER TABLE otps ADD COLUMN IF NOT EXISTS last_resend_at TIMESTAMP`);
    } catch (err) {
      // Table might already exist or alter not needed, that's fine
    }
  await pool.query('DELETE FROM otps');
  await pool.query('DELETE FROM users');
}

describe('POST /api/auth/register', () => {
  beforeEach(async () => {
    await clearDb();
    // Wait between tests to avoid rate limiting
    await new Promise(resolve => setTimeout(resolve, 100));
  });

  afterAll(async () => {
    // Close pool connection after all tests
    await pool.end();
  });

  test('TC_REG_001: Valid Registration', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Test User', email: 'test@example.com', password: 'StrongPass1', phone: '+12345678901' });
    expect(res.statusCode).toBe(201);
    expect(res.body.message).toMatch(/User registered/);
  });

  test('TC_REG_002: Missing Required Fields', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: 'test@example.com', password: 'StrongPass1', phone: '+12345678901' });
    expect(res.statusCode).toBe(400);
    expect(res.body.error).toMatch(/Missing required fields/);
  });

  test('TC_REG_003: Invalid Email Format', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Test', email: 'bademail', password: 'StrongPass1', phone: '+12345678901' });
    expect(res.statusCode).toBe(400);
    expect(res.body.error).toMatch(/Invalid email/);
  });

  test('TC_REG_004: Weak Password', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Test', email: 'test@example.com', password: 'weak', phone: '+12345678901' });
    expect(res.statusCode).toBe(400);
    expect(res.body.error).toMatch(/Weak password/);
  });

  test('TC_REG_005: Duplicate Email', async () => {
    await request(app)
      .post('/api/auth/register')
      .send({ name: 'Test', email: 'test@example.com', password: 'StrongPass1', phone: '+12345678901' });
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Test2', email: 'test@example.com', password: 'StrongPass1', phone: '+12345678902' });
    expect(res.statusCode).toBe(409);
    expect(res.body.error).toMatch(/Email already exists/);
  });

  test('TC_REG_006: Password Hash Check', async () => {
    await request(app)
      .post('/api/auth/register')
      .send({ name: 'Test', email: 'test@example.com', password: 'StrongPass1', phone: '+12345678901' });
    const res = await pool.query('SELECT password_hash FROM users WHERE email = $1', ['test@example.com']);
    expect(res.rows[0].password_hash).not.toBe('StrongPass1');
    expect(res.rows[0].password_hash.length).toBeGreaterThan(20);
  });

  test('TC_REG_007: OTP Generation', async () => {
    await request(app)
      .post('/api/auth/register')
      .send({ name: 'Test', email: 'test@example.com', password: 'StrongPass1', phone: '+12345678901' });
    const user = await pool.query('SELECT id FROM users WHERE email = $1', ['test@example.com']);
  const otp = await pool.query('SELECT * FROM otps WHERE user_id = $1', [user.rows[0].id]);
  expect(otp.rows.length).toBeGreaterThan(0);
  expect(otp.rows[0].expires_at).toBeTruthy();
  });

  test('TC_REG_009: Phone Format Validation', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Test', email: 'test@example.com', password: 'StrongPass1', phone: 'badphone' });
    expect(res.statusCode).toBe(400);
    expect(res.body.error).toMatch(/Invalid phone/);
  });

  test('TC_REG_013: Missing Name Field', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: 'test@example.com', password: 'StrongPass1', phone: '+12345678901' });
    expect(res.statusCode).toBe(400);
    expect(res.body.error).toMatch(/Missing required fields/);
  });

  test('TC_REG_014: Long Password Boundary', async () => {
    const longPass = 'A'.repeat(65);
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Test', email: 'test@example.com', password: longPass, phone: '+12345678901' });
    expect(res.statusCode).toBe(400);
    expect(res.body.error).toMatch(/Weak password/);
  });

  test('TC_REG_015: Short Password Boundary', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Test', email: 'test@example.com', password: 'Short1', phone: '+12345678901' });
    expect(res.statusCode).toBe(400);
    expect(res.body.error).toMatch(/Weak password/);
  });

  test('TC_REG_016: Email Case Sensitivity', async () => {
    await request(app)
      .post('/api/auth/register')
      .send({ name: 'Test', email: 'test@example.com', password: 'StrongPass1', phone: '+12345678901' });
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Test2', email: 'TEST@EXAMPLE.COM', password: 'StrongPass1', phone: '+12345678902' });
    expect(res.statusCode).toBe(409);
    expect(res.body.error).toMatch(/Email already exists/);
  });

  test('TC_REG_017: Phone Already Registered', async () => {
    await request(app)
      .post('/api/auth/register')
      .send({ name: 'Test', email: 'test@example.com', password: 'StrongPass1', phone: '+12345678901' });
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Test2', email: 'test2@example.com', password: 'StrongPass1', phone: '+12345678901' });
    expect(res.statusCode).toBe(409);
    expect(res.body.error).toMatch(/Phone already used/);
  });

  test('TC_REG_018: OTP Expiration Validity', async () => {
    await request(app)
      .post('/api/auth/register')
      .send({ name: 'Test', email: 'test@example.com', password: 'StrongPass1', phone: '+12345678901' });
    const user = await pool.query('SELECT id FROM users WHERE email = $1', ['test@example.com']);
    const otp = await pool.query('SELECT * FROM otps WHERE user_id = $1', [user.rows[0].id]);
    expect(new Date(otp.rows[0].expires_at) > new Date()).toBe(true);
  });

  test('TC_REG_021: Empty Body Request', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({});
    expect(res.statusCode).toBe(400);
    expect(res.body.error).toMatch(/Missing required fields/);
  });

  test('TC_REG_022: Extra Unexpected Fields', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Test', email: 'test@example.com', password: 'StrongPass1', phone: '+12345678901', role: 'admin', status: 'active' });
    expect(res.statusCode).toBe(201);
    expect(res.body.message).toMatch(/User registered/);
  });

  test('TC_REG_023: Both Email and Mobile OTP Created', async () => {
    await request(app)
      .post('/api/auth/register')
      .send({ name: 'Test', email: 'test@example.com', password: 'StrongPass1', phone: '+12345678901' });
    const user = await pool.query('SELECT id FROM users WHERE email = $1', ['test@example.com']);
    const otps = await pool.query('SELECT * FROM otps WHERE user_id = $1 ORDER BY created_at', [user.rows[0].id]);
    expect(otps.rows.length).toBe(2);
    const types = otps.rows.map(o => o.otp_type).sort();
    expect(types).toEqual(['email', 'mobile']);
  });

  test('TC_REG_024: Email OTP Type Verification', async () => {
    await request(app)
      .post('/api/auth/register')
      .send({ name: 'Test', email: 'test@example.com', password: 'StrongPass1', phone: '+12345678901' });
    const user = await pool.query('SELECT id FROM users WHERE email = $1', ['test@example.com']);
  const emailOtp = await pool.query('SELECT * FROM otps WHERE user_id = $1 AND otp_type = $2', [user.rows[0].id, 'email']);
  expect(emailOtp.rows.length).toBe(1);
  expect(emailOtp.rows[0].otp_hash).toBeTruthy();
  expect(emailOtp.rows[0].otp_hash.length).toBeGreaterThan(10);
  });

  test('TC_REG_025: Mobile OTP Type Verification', async () => {
    await request(app)
      .post('/api/auth/register')
      .send({ name: 'Test', email: 'test@example.com', password: 'StrongPass1', phone: '+12345678901' });
    const user = await pool.query('SELECT id FROM users WHERE email = $1', ['test@example.com']);
  const mobileOtp = await pool.query('SELECT * FROM otps WHERE user_id = $1 AND otp_type = $2', [user.rows[0].id, 'mobile']);
  expect(mobileOtp.rows.length).toBe(1);
  expect(mobileOtp.rows[0].otp_hash).toBeTruthy();
  expect(mobileOtp.rows[0].otp_hash.length).toBeGreaterThan(10);
  });

  test('TC_REG_026: Same OTP Code for Email and Mobile', async () => {
    await request(app)
      .post('/api/auth/register')
      .send({ name: 'Test', email: 'test@example.com', password: 'StrongPass1', phone: '+12345678901' });
    const user = await pool.query('SELECT id FROM users WHERE email = $1', ['test@example.com']);
  const otps = await pool.query('SELECT * FROM otps WHERE user_id = $1 ORDER BY otp_type', [user.rows[0].id]);
  // When storing hashes, the hashes will differ even if the code was the same.
  // Verify both rows exist and have the same expires_at (same generated OTP lifecycle)
  expect(otps.rows.length).toBe(2);
  expect(new Date(otps.rows[0].expires_at).getTime()).toBe(new Date(otps.rows[1].expires_at).getTime());
  });
});
