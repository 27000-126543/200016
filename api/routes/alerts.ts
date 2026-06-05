import { Router, type Request, type Response } from 'express';
import { runQuery, runExec } from '../database.js';
import { authenticateToken } from './auth.js';

const router = Router();

function getAccessibleProjects(userId: number, userRole: string): { sql: string; params: any[] } {
  if (userRole === 'admin') {
    return { sql: '1=1', params: [] };
  }
  if (userRole === 'project_manager') {
    return {
      sql: '(p.project_manager_id = ? OR EXISTS (SELECT 1 FROM project_members pm WHERE pm.project_id = p.id AND pm.user_id = ?))',
      params: [userId, userId]
    };
  }
  return {
    sql: 'EXISTS (SELECT 1 FROM project_members pm WHERE pm.project_id = p.id AND pm.user_id = ?)',
    params: [userId]
  };
}

router.get('/', authenticateToken, (req: Request, res: Response): void => {
  const user = (req as any).user;
  const access = getAccessibleProjects(user.id, user.role);
  const { resolved } = req.query;

  let sql = `
    SELECT a.*, p.name as project_name
    FROM alerts a
    JOIN projects p ON a.project_id = p.id
    WHERE ${access.sql}
  `;
  const params: any[] = [...access.params];

  if (resolved === '0') {
    sql += ' AND a.is_resolved = 0';
  } else if (resolved === '1') {
    sql += ' AND a.is_resolved = 1';
  }

  sql += ' ORDER BY a.triggered_at DESC';

  const alerts = runQuery(sql, params);
  res.json(alerts);
});

router.put('/:id/resolve', authenticateToken, (req: Request, res: Response): void => {
  const { id } = req.params;
  const user = (req as any).user;

  const alerts = runQuery(`
    SELECT a.* FROM alerts a
    JOIN projects p ON a.project_id = p.id
    WHERE a.id = ?
  `, [id]);

  if (alerts.length === 0) {
    res.status(404).json({ success: false, error: '预警不存在' });
    return;
  }
  const alert = alerts[0] as any;

  const projects = runQuery('SELECT * FROM projects WHERE id = ?', [alert.project_id]);
  const project = projects[0] as any;
  if (user.role !== 'admin' && project.project_manager_id !== user.id) {
    res.status(403).json({ success: false, error: '无权限操作' });
    return;
  }

  runExec('UPDATE alerts SET is_resolved = 1, resolved_at = datetime("now") WHERE id = ?', [id]);
  res.json({ success: true });
});

router.get('/notifications', authenticateToken, (req: Request, res: Response): void => {
  const user = (req as any).user;
  const access = getAccessibleProjects(user.id, user.role);

  const notifications = runQuery(`
    SELECT 
      a.id,
      a.message,
      a.severity,
      a.triggered_at,
      a.is_resolved,
      p.name as project_name,
      p.id as project_id
    FROM alerts a
    JOIN projects p ON a.project_id = p.id
    WHERE ${access.sql}
    ORDER BY a.triggered_at DESC
    LIMIT 50
  `, access.params);

  res.json(notifications);
});

export default router;
