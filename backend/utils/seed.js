const bcrypt = require('bcryptjs');
const User = require('../models/User');

// Creates the default admin account if it does not exist. Returns the user document.
async function ensureAdmin() {
  const email = (process.env.ADMIN_EMAIL || 'admin@gmail.com').toLowerCase();
  const password = process.env.ADMIN_PASSWORD || 'admin123';
  const name = process.env.ADMIN_NAME || 'Administrator';

  const existing = await User.findOne({ email });
  if (existing) return existing;

  const hash = await bcrypt.hash(password, 10);
  const user = await User.create({ email, password: hash, name });
  console.log('Default admin account created:', email);
  return user;
}

module.exports = { ensureAdmin };

// Allow running directly: `npm run seed`
if (require.main === module) {
  require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
  const connectDB = require('../config/db');
  (async () => {
    try {
      await connectDB();
      await ensureAdmin();
      process.exit(0);
    } catch (err) {
      console.error(err);
      process.exit(1);
    }
  })();
}
