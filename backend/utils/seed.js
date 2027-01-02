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

// Default jobs offered for employees, with their name in the three interface languages.
// Added only when the job list is empty.
const DEFAULT_JOBS = [
  { fr: 'Ouvrier', en: 'Worker', ro: 'Lucrător' },
  { fr: 'Coffreur', en: 'Formwork carpenter', ro: 'Dulgher cofraj' },
  { fr: 'Maçon', en: 'Mason', ro: 'Zidar' },
  { fr: 'Chef', en: 'Foreman', ro: 'Șef echipă' },
];

async function ensureJobs() {
  const count = await Job.countDocuments();
  if (count > 0) return;
  await Job.insertMany(
    DEFAULT_JOBS.map((tr, index) => ({ name: tr.fr, translations: { ...tr }, order: index + 1 }))
  );
  console.log('Default jobs created:', DEFAULT_JOBS.map((j) => j.fr).join(', '));
}

// Fixes jobs created before the three-language names existed:
// known jobs get their translation from DEFAULT_JOBS, other jobs are translated automatically
// (the French value stays the base name used by employees and reports).
async function ensureJobTranslations() {
  const { translateAll, LANGS } = require('./translate');
  const jobs = await Job.find().lean();
  for (const job of jobs) {
    const cur = job.translations || {};
    if (LANGS.every((lang) => String(cur[lang] || '').trim())) continue;

    const key = String(job.name || '').trim().toLowerCase();
    const known = DEFAULT_JOBS.find((d) => [d.fr, d.en, d.ro].some((v) => v.toLowerCase() === key));
    const tr = known ? { ...known } : await translateAll(job.name, 'fr');

    await Job.updateOne(
      { _id: job._id },
      { $set: { name: tr.fr || job.name, translations: tr } }
    );
    console.log('Job translations fixed:', job.name, '->', tr.fr, '/', tr.en, '/', tr.ro);
  }
}

module.exports = { ensureAdmin, ensureJobs, ensureJobTranslations };

// Allow running directly: `npm run seed`
if (require.main === module) {
  require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
  const connectDB = require('../config/db');
  (async () => {
    try {
      await connectDB();
      await ensureAdmin();
      await ensureJobs();
      await ensureJobTranslations();
      process.exit(0);
    } catch (err) {
      console.error(err);
      process.exit(1);
    }
  })();
}
