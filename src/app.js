// Express app setup
require('dotenv').config();
const express = require('express');
const authRoutes = require('./routes/auth');
const { authenticateToken, optionalAuthenticateToken } = require('./middleware/authMiddleware');

const app = express();
app.use(express.json());

// Health
app.get('/', (req, res) => res.json({ message: 'Excess Management Backend Running' }));
app.get('/health', (req, res) => res.json({ status: 'ok' }));

// Mount auth routes
app.use('/api/auth', authRoutes);

// Example protected route (uncomment to use)
// app.get('/api/profile', authenticateToken, (req, res) => {
//   res.json({ message: 'Protected route', user: req.user });
// });

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Not Found' });
});

module.exports = app;
