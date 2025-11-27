// Migration: Create refresh_tokens table
module.exports = {
  up: async (pool) => {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS refresh_tokens (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        token_hash TEXT NOT NULL,
        device_info JSONB,
        ip_address INET,
        is_revoked BOOLEAN DEFAULT false,
        expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
        revoked_at TIMESTAMP WITH TIME ZONE,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );

      CREATE INDEX idx_refresh_tokens_user_id ON refresh_tokens(user_id);
      CREATE INDEX idx_refresh_tokens_is_revoked ON refresh_tokens(is_revoked);
      CREATE INDEX idx_refresh_tokens_expires_at ON refresh_tokens(expires_at);
    `);
  },

  down: async (pool) => {
    await pool.query('DROP TABLE IF EXISTS refresh_tokens CASCADE;');
  }
};
