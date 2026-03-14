const db = require('../db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'secret';

const signup = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    if (!name || !email || !password) return res.status(400).json({ error: 'All fields are required' });

    const [existing] = await db.execute('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length > 0) return res.status(400).json({ error: 'Email already registered' });

    const hashed = await bcrypt.hash(password, 10);
    const [result] = await db.execute(
      'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
      [name, email, hashed, role || 'warehouse_staff']
    );

    await db.execute('INSERT INTO activity_log (type, description, user_id) VALUES (?, ?, ?)',
      ['auth', `New user registered: ${name} (${role || 'warehouse_staff'})`, result.insertId]);

    const token = jwt.sign({ id: result.insertId, name, email, role: role || 'warehouse_staff' }, JWT_SECRET, { expiresIn: '7d' });
    res.status(201).json({ success: true, token, user: { id: result.insertId, name, email, role: role || 'warehouse_staff' } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email and password required' });

    const [users] = await db.execute('SELECT * FROM users WHERE email = ? AND is_active = 1', [email]);
    if (users.length === 0) return res.status(401).json({ error: 'Invalid email or password' });

    const user = users[0];
    const valid = await bcrypt.compare(password, user.password);
    if (!valid) return res.status(401).json({ error: 'Invalid email or password' });

    const token = jwt.sign({ id: user.id, name: user.name, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ success: true, token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    const [users] = await db.execute('SELECT id, name FROM users WHERE email = ?', [email]);
    if (users.length === 0) return res.status(404).json({ error: 'Email not found' });

    // Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expires = new Date(Date.now() + 10 * 60 * 1000); // 10 mins

    await db.execute('UPDATE users SET otp = ?, otp_expires = ? WHERE email = ?', [otp, expires, email]);

    // In production: send email. For demo, return OTP directly
    res.json({ success: true, message: 'OTP generated successfully', otp, note: 'In production this would be sent to email' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const verifyOTP = async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;
    const [users] = await db.execute('SELECT * FROM users WHERE email = ? AND otp = ?', [email, otp]);
    if (users.length === 0) return res.status(400).json({ error: 'Invalid OTP' });

    const user = users[0];
    if (new Date() > new Date(user.otp_expires)) return res.status(400).json({ error: 'OTP has expired' });

    const hashed = await bcrypt.hash(newPassword, 10);
    await db.execute('UPDATE users SET password = ?, otp = NULL, otp_expires = NULL WHERE email = ?', [hashed, email]);

    res.json({ success: true, message: 'Password reset successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const getProfile = async (req, res) => {
  try {
    const [users] = await db.execute('SELECT id, name, email, role, created_at FROM users WHERE id = ?', [req.user.id]);
    if (users.length === 0) return res.status(404).json({ error: 'User not found' });
    res.json({ success: true, data: users[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = { signup, login, forgotPassword, verifyOTP, getProfile };
