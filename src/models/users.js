
// Users Model 
const pool = require('../db');


// FIND USER BY EMAIL
async function findByEmail(email) {
  const res = await pool.query(
    'SELECT * FROM users WHERE LOWER(email) = LOWER($1)',
    [email.trim()]
  );
  return res.rows[0];
}

// FIND USER BY PHONE
async function findByPhone(phone_number) {
  const res = await pool.query(
    'SELECT * FROM users WHERE phone_number = $1',
    [phone_number]
  );
  return res.rows[0];
}

// CREATE USER
async function createUser({ id, email, password_hash, phone_number, company_name, company_address, region, industry,role,agreed_terms }) {
  await pool.query(
    `INSERT INTO users 
      (id, email, password_hash, phone_number, status, company_name, company_address, region, industry, role , email_verified, phone_verified, agreed_terms, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9,$10,$11,$12 ,$13 ,NOW(), NOW())`,
    [
      id,
      email.trim().toLowerCase(),
      password_hash,
      phone_number,
      'Pending Verification',
      company_name,
      company_address,
      region,
      industry,
      role,
      false,
      false,
      agreed_terms
      
    ]
  );
}

// FIND USER BY ID
async function findById(id) {
  const res = await pool.query(
    'SELECT * FROM users WHERE id = $1',
    [id]
  );
  return res.rows[0];
}

// FINAL EXPORT BLOCK
module.exports = {
  findByEmail,
  findByPhone,
  createUser,
  findById
};
