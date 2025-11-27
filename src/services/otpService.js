// // OTP Service Module
// const crypto = require('crypto');

// function generateNumericOTP() {
//   return crypto.randomInt(100000, 999999).toString();
// }

// async function sendSMSViaTwilio(phone, otp) {
//   try {
//     const sid = process.env.TWILIO_ACCOUNT_SID;
//     const token = process.env.TWILIO_AUTH_TOKEN;
//     const from = process.env.TWILIO_FROM;
//     if (!sid || !token || !from) throw new Error('Twilio not configured');
//     // require dynamically so missing package doesn't break tests when not used
//     const twilio = require('twilio');
//     const client = twilio(sid, token);
//     await client.messages.create({ body: `Your verification code is ${otp}`, from, to: phone });
//     return true;
//   } catch (err) {
//     console.warn('Twilio SMS failed or not configured:', err.message);
//     throw err;
//   }
// }

// async function sendEmailViaNodemailer(email, otp) {
//   try {
//     const host = process.env.SMTP_HOST;
//     const port = process.env.SMTP_PORT ? Number(process.env.SMTP_PORT) : undefined;
//     const user = process.env.SMTP_USER;
//     const pass = process.env.SMTP_PASS;
//     const from = process.env.SMTP_FROM || process.env.SMTP_USER;

//     if (!host || !user || !pass) throw new Error('SMTP not configured');

//     // require dynamically so missing package doesn't break tests when not used
//     const nodemailer = require('nodemailer');
//     const transporter = nodemailer.createTransport({
//       host,
//       port: port || 587,
//       secure: port === 465, // true for 465, false for other ports
//       auth: { user, pass }
//     });

//     const info = await transporter.sendMail({
//       from,
//       to: email,
//       subject: 'Your verification code',
//       text: `Your verification code is ${otp}`,
//       html: `<p>Your verification code is <b>${otp}</b></p>`
//     });

//     // nodemailer returns info object; log message id for debugging
//     console.log('Nodemailer sent messageId=', info && info.messageId);
//     return true;
//   } catch (err) {
//     console.warn('Nodemailer failed or not configured:', err.message);
//     throw err;
//   }
// }

// module.exports = {
//   generateOTP: function(length = 6) {
//     return generateNumericOTP();
//   },
//   // Send OTP via SMS (mobile) — will use Twilio if configured, otherwise falls back to console
//   sendOTP: async function(phone, otp) {
//     if (!phone) throw new Error('Missing phone number');
//     if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_FROM) {
//       return sendSMSViaTwilio(phone, otp);
//     }
//     // Fallback: just log (useful for local dev)
//     console.log(`[SMS] (console fallback) Sending OTP ${otp} to mobile: ${phone}`);
//     return Promise.resolve(true);
//   },
//   // Send OTP via email — will use Nodemailer SMTP when configured, otherwise console fallback
//   sendEmailOTP: async function(email, otp) {
//     if (!email) throw new Error('Missing email');
//     if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
//       return sendEmailViaNodemailer(email, otp);
//     }
//     console.log(`[EMAIL] (console fallback) Sending OTP ${otp} to email: ${email}`);
//     return Promise.resolve(true);
//   },
//   // Send both OTPs (email and mobile)
//   sendBothOTPs: async function(email, phone, otp) {
//     try {
//       const tasks = [];
//       if (email) tasks.push(this.sendEmailOTP(email, otp));
//       if (phone) tasks.push(this.sendOTP(phone, otp));
//       await Promise.all(tasks);
//       return true;
//     } catch (err) {
//       console.error('Error sending OTPs:', err);
//       throw err;
//     }
//   }
// };



const crypto = require('crypto');
const nodemailer = require('nodemailer');
const twilio = require('twilio');

// Generate 6-digit OTP
function generateOTP() {
  return crypto.randomInt(100000, 999999).toString();
}

// --------------------------------------
// SEND OTP VIA SMS (TWILIO)
// --------------------------------------
async function sendOTP(phone, otp) {
  try {
    if (!phone) throw new Error("Missing phone number");

    const sid = process.env.TWILIO_ACCOUNT_SID;
    const token = process.env.TWILIO_AUTH_TOKEN;
    const from = process.env.TWILIO_FROM;

    if (!sid || !token || !from) {
      console.log(`[SMS fallback] OTP ${otp} → ${phone}`);
      return true;
    }

    const client = twilio(sid, token);

    await client.messages.create({
      body: `Your verification code is ${otp}`,
      from,
      to: phone,
    });

    return true;
  } catch (err) {
    console.error("SMS sending failed:", err.message);
    throw err;
  }
}

// --------------------------------------
// SEND OTP VIA EMAIL (SMTP)
// --------------------------------------
async function sendEmailOTP(email, otp) {
  try {
    if (!email) throw new Error("Missing email");

    const host = process.env.SMTP_HOST;
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;
    const from = process.env.SMTP_FROM || user;
    const port = Number(process.env.SMTP_PORT || 587);

    if (!host || !user || !pass) {
      console.log(`[EMAIL fallback] OTP ${otp} → ${email}`);
      return true;
    }

    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },
    });

    await transporter.sendMail({
      from,
      to: email,
      subject: "Your verification code",
      text: `Your verification code is ${otp}`,
      html: `<p>Your verification code is <b>${otp}</b></p>`,
    });

    return true;
  } catch (err) {
    console.error("Email sending failed:", err.message);
    throw err;
  }
}

// --------------------------------------
// SEND BOTH OTPs IN PARALLEL
// --------------------------------------
async function sendBothOTPs(email, phone, otp) {
  try {
    const tasks = [];

    if (email) tasks.push(sendEmailOTP(email, otp));
    if (phone) tasks.push(sendOTP(phone, otp));

    await Promise.all(tasks);
    return true;
  } catch (err) {
    console.error("Failed to send OTP(s):", err.message);
    throw err;
  }
}

module.exports = {
  generateOTP,
  sendOTP,
  sendEmailOTP,
  sendBothOTPs
};
