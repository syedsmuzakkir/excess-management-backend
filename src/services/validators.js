// Input validation and sanitization helpers
module.exports = {
  validateEmail: function(email) {
    return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email);
  },
  validatePhone: function(phone_number) {
    return /^\+?[0-9]{10,15}$/.test(phone_number);
  },
  validatePassword: function(password) {
    // At least 8 chars, 1 uppercase, 1 lowercase, 1 digit
    return /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,64}$/.test(password);
  },
  sanitizeInput: function(obj) {
    // Basic sanitization: trim strings, remove script tags
    const sanitized = {};
    for (const key in obj) {
      if (typeof obj[key] === 'string') {
        sanitized[key] = obj[key].replace(/<script.*?>.*?<\/script>/gi, '').trim();
      } else {
        sanitized[key] = obj[key];
      }
    }
    return sanitized;
  }
};
