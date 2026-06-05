import { Router, type Request, type Response } from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { runQuery } from '../database.js';

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-key-change-in-production';

function authenticateToken(req: Request, res: Response, next: () => void) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) {
    res.status(401).json({ success: false, error: '未授权' });
    return;
  }
  try {
    const user = jwt.verify(token, JWT_SECRET) as any;
    (req as any).user = user;
    next();
  } catch {
    res.status(401).json({ success: false, error: 'Token无效' });
  }
}

router.post('/login', async (req: Request, res: Response): Promise<void> => {
  const { username, password } = req.body;
  if (!username || !password) {
    res.status(400).json({ success: false, error: '用户名和密码必填' });
    return;
  }

  const users = runQuery('SELECT * FROM users WHERE username = ?', [username]);
  if (users.length === 0) {
    res.status(401).json({ success: false, error: '用户名或密码错误' });
    return;
  }

  const user = users[0];
  const valid = bcrypt.compareSync(password, user.password_hash);
  if (!valid) {
    res.status(401).json({ success: false, error: '用户名或密码错误' });
    return;
  }

  const token = jwt.sign(
    { id: user.id, username: user.username, role: user.role },
    JWT_SECRET,
    { expiresIn: '7d' }
  );

  res.json({ success: true, token });
});

router.get('/me', authenticateToken, (req: Request, res: Response): void => {
  const userId = (req as any).user.id;
  const users = runQuery('SELECT id, username, display_name, role, email, phone, created_at FROM users WHERE id = ?', [userId]);
  if (users.length === 0) {
    res.status(404).json({ success: false, error: '用户不存在' });
    return;
  }
  res.json(users[0]);
});

router.post('/logout', (req: Request, res: Response): void => {
  res.json({ success: true, message: '已退出登录' });
});

export { router, authenticateToken };
