const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Job = require('../models/Job');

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

// Default jobs offered for employees. Added only when the job list is empty.
const DEFAULT_JOBS = ['Ouvrier', 'Coffreur', 'Maçon', 'Chef'];

async function ensureJobs() {
  const count = await Job.countDocuments();
  if (count > 0) return;
  await Job.insertMany(DEFAULT_JOBS.map((name, index) => ({ name, order: index + 1 })));
  console.log('Default jobs created:', DEFAULT_JOBS.join(', '));
}

module.exports = { ensureAdmin, ensureJobs };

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
