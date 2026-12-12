export const env = {
  get nodeEnv() {
    return process.env.NODE_ENV || 'development';
  },
  get isProduction() {
    return this.nodeEnv === 'production';
  },
  get isTest() {
    return this.nodeEnv === 'test';
  },
  get port() {
    return Number(process.env.PORT) || 5001;
  },
  get clientUrl() {
    return process.env.CLIENT_URL || 'http://localhost:5173';
  },
  get mongoUri() {
    return process.env.MONGODB_URI || '';
  },
  get jwtSecret() {
    return process.env.JWT_SECRET || '';
  },
  get jwtExpiresIn() {
    return process.env.JWT_EXPIRES_IN || '7d';
  },
  get bcryptSaltRounds() {
    const rounds = Number(process.env.BCRYPT_SALT_ROUNDS);
    return Number.isInteger(rounds) && rounds >= 4 && rounds <= 15 ? rounds : 12;
  },
};
