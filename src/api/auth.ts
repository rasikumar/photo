import express from 'express';
import { SignJWT } from 'jose';
import User from '../models/User.ts';
import cookie from 'cookie';

const router = express.Router();
const JWT_SECRET = new TextEncoder().encode(process.env.JWT_SECRET || 'your-secret-key');

router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  // For demo purposes, we'll allow any login if no users exist, 
  // or check against the database.
  // In a real app, you'd hash passwords.
  try {
    let user = await User.findOne({ email });
    
    if (!user) {
      // Create first admin if none exists
      const userCount = await User.countDocuments();
      if (userCount === 0) {
        user = new User({ email, password, role: 'admin' });
        await user.save();
      } else {
        return res.status(401).json({ message: 'Invalid credentials' });
      }
    }

    // In a real app, use bcrypt.compare(password, user.password)
    if (password !== user.password && user.password) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const token = await new SignJWT({ userId: user._id, email: user.email, role: user.role })
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuedAt()
      .setExpirationTime('24h')
      .sign(JWT_SECRET);

    res.setHeader('Set-Cookie', cookie.serialize('auth_token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 60 * 60 * 24, // 1 day
      path: '/',
    }));

    res.json({ user: { email: user.email, role: user.role } });
  } catch (error) {
    res.status(500).json({ message: 'Login error' });
  }
});

router.post('/logout', (req, res) => {
  res.setHeader('Set-Cookie', cookie.serialize('auth_token', '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: -1,
    path: '/',
  }));
  res.json({ message: 'Logged out' });
});

router.get('/me', async (req, res) => {
  // Middleware should handle this, but for now:
  const cookies = cookie.parse(req.headers.cookie || '');
  const token = cookies.auth_token;

  if (!token) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  try {
    // Verify token logic here if needed
    res.json({ authenticated: true });
  } catch (error) {
    res.status(401).json({ message: 'Invalid token' });
  }
});

export default router;
