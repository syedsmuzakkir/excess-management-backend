
// Registration Controller 
const { v4: uuidv4 } = require('uuid');
const bcrypt = require('bcrypt');
const usersModel = require('../../models/users');
const otpsModel = require('../../models/otps');
const otpService = require('../../services/otpService');
const {
  validateEmail,
  validatePhone,
  validatePassword,
  sanitizeInput
} = require('../../services/validators');


// REGISTER USER

async function register(req, res) {

  console.log('Registration request received:', req.body);
  try {
    const { company_name, email, password, phone_number ,company_address, region, industry, role, agreed_terms } = sanitizeInput(req.body);

    // VALIDATION
    
    if ( !email || !password) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    if (!validateEmail(email)) {
      return res.status(400).json({ error: 'Invalid email format' });
    }

    if (phone_number && !validatePhone(phone_number)) {
      return res.status(400).json({ error: 'Invalid phone number' });
    }

    if (!validatePassword(password)) {
      return res.status(400).json({ error: 'Weak password' });
    }

    
    // CHECK DUPLICATES
    
    if (await usersModel.findByEmail(email)) {
      return res.status(409).json({ error: 'Email already exists' });
    }
    if (phone_number && await usersModel.findByPhone(phone_number)) {
      return res.status(409).json({ error: 'Phone already used' });
    }

   
    // CREATE USER
    const password_hash = await bcrypt.hash(password, 12);
    const userId = uuidv4();

    await usersModel.createUser({
      id: userId,
      email,
      password_hash,
      phone_number,
      company_name,
      company_address,
      region,
      industry,
      role,
      agreed_terms
    });

   
    // GENERATE OTP (Email mandatory, mobile optional)
    const otp = otpService.generateOTP();
    const otpExpiry = new Date(Date.now() + 10 * 60 * 1000);

    // Create email OTP record
    await otpsModel.createEmailOTP({
      id: uuidv4(),
      user_id: userId,
      otp_code: otp,
      expires_at: otpExpiry
    });

    // If phone is provided, create mobile OTP
    if (phone_number) {
      await otpsModel.createOTP({
        id: uuidv4(),
        user_id: userId,
        otp_code: otp,
        expires_at: otpExpiry
      });
    }

    
    // SEND OTPs
    
    try {
      await otpService.sendEmailOTP(email, otp);
      if (phone_number) {
        await otpService.sendOTP(phone_number, otp);
      }
    } catch (err) {
      console.error('OTP service failure:', err);
      return res.status(500).json({ error: 'OTP service failure' });
    }

    
    // RESPONSE
    const message = phone_number
      ? 'User registered, OTP sent to email and mobile'
      : 'User registered, OTP sent to email';

    return res.status(201).json({
      message,
      user_id: userId
    });

  } catch (err) {
    console.error('Registration error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}


// EXPORT BLOCK

module.exports = {
  register
};
