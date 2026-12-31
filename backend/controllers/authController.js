const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

function signToken(user) {
  return jwt.sign({ id: user._id.toString(), email: user.email, name: user.name }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

exports.login = async (req, res, next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required', code: 'VALIDATION' });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password', code: 'INVALID_CREDENTIALS' });
    }

    const ok = await bcrypt.compare(password, user.password);
    if (!ok) {
      return res.status(401).json({ message: 'Invalid email or password', code: 'INVALID_CREDENTIALS' });
    }

    res.json({
      token: signToken(user),
      user: { id: user._id, email: user.email, name: user.name },
    });
  } catch (err) {
    next(err);
  }
};

// PUT /api/auth/account  { email?, currentPassword, newPassword? }
// Changes the email and/or the password of the connected user. The current password is always required.
exports.updateAccount = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(401).json({ message: 'User not found', code: 'USER_NOT_FOUND' });

    const currentPassword = String(req.body.currentPassword || '');
    const newEmail = String(req.body.email === undefined ? user.email : req.body.email || '').trim().toLowerCase();
    const newPassword = String(req.body.newPassword || '');

    const emailChanged = newEmail !== user.email;
    const passwordChanged = newPassword.length > 0;

    if (!emailChanged && !passwordChanged) {
      return res.status(400).json({ message: 'Nothing to change', code: 'NO_CHANGE' });
    }
    if (!currentPassword) {
      return res.status(400).json({ message: 'Current password is required', code: 'CURRENT_PASSWORD_REQUIRED' });
    }

    const ok = await bcrypt.compare(currentPassword, user.password);
    if (!ok) {
      return res.status(401).json({ message: 'Current password is incorrect', code: 'INVALID_CURRENT_PASSWORD' });
    }

    if (emailChanged) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail)) {
        return res.status(400).json({ message: 'Email is invalid', code: 'INVALID_EMAIL' });
      }
      const other = await User.findOne({ email: newEmail, _id: { $ne: user._id } }).lean();
      if (other) {
        return res.status(409).json({ message: 'This email is already used', code: 'EMAIL_TAKEN' });
      }
      user.email = newEmail;
    }

    if (passwordChanged) {
      if (newPassword.length < 6) {
        return res.status(400).json({ message: 'Password must have at least 6 characters', code: 'PASSWORD_TOO_SHORT' });
      }
      user.password = await bcrypt.hash(newPassword, 10);
    }

    await user.save();
    res.json({
      token: signToken(user),
      user: { id: user._id, email: user.email, name: user.name },
    });
  } catch (err) {
    next(err);
  }
};

exports.me = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select('email name');
    if (!user) return res.status(401).json({ message: 'User not found' });
    res.json({ user: { id: user._id, email: user.email, name: user.name } });
  } catch (err) {
    next(err);
  }
};
