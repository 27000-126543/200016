import { Router, type Request, type Response } from 'express';
import multer from 'multer';
import { runQuery, runExec, MILESTONE_TEMPLATES } from '../database.js';
import { authenticateToken } from './auth.js';

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 },
});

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
  const { status, level, search, clientName, managerId, viewType } = req.query as any;
  const user = (req as any).user;
  const access = getAccessibleProjects(user.id, user.role);

  let whereClauses = [access.sql];
  let params: any[] = [...access.params];

  if (status) {
    whereClauses.push('p.status = ?');
    params.push(status);
  }
  if (level) {
    whereClauses.push('p.level = ?');
    params.push(level);
  }
  if (search) {
    whereClauses.push('(p.name LIKE ? OR p.client_name LIKE ?)');
    params.push(`%${search}%`, `%${search}%`);
  }
  if (clientName) {
    whereClauses.push('p.client_name LIKE ?');
    params.push(`%${clientName}%`);
  }
  if (managerId) {
    whereClauses.push('p.project_manager_id = ?');
    params.push(Number(managerId));
  }

  const whereSql = whereClauses.join(' AND ');

  const projects = runQuery(`
    SELECT p.*, u.display_name as manager_name,
      (SELECT COUNT(*) FROM milestones m WHERE m.project_id = p.id AND m.status = 'completed') * 100.0 / 
      (SELECT COUNT(*) FROM milestones m WHERE m.project_id = p.id) as progress
    FROM projects p
    LEFT JOIN users u ON p.project_manager_id = u.id
    WHERE ${whereSql}
    ORDER BY p.created_at DESC
  `, params);

  const result = projects.map(p => ({
    ...p,
    progress: isNaN(p.progress as number) ? 0 : Math.round(p.progress as number)
  }));

  res.json(result);
});

router.get('/suggest-level', authenticateToken, (req: Request, res: Response): void => {
  const { budget, duration } = req.query as any;
  const b = parseFloat(budget);
  const d = parseInt(duration);
  
  let level = 'small';
  if (b > 500 || d > 12) level = 'large';
  else if (b > 100 || d > 6) level = 'medium';

  const tmpl = MILESTONE_TEMPLATES[level as keyof typeof MILESTONE_TEMPLATES];
  const milestones = tmpl.names.map((name, i) => ({
    name,
    order_index: i,
    budget_allocation: b * tmpl.pcts[i] / 100,
    status: 'pending'
  }));

  res.json({ level, milestones });
});

router.get('/:id', authenticateToken, (req: Request, res: Response): void => {
  const { id } = req.params;
  const user = (req as any).user;
  const access = getAccessibleProjects(user.id, user.role);

  const projects = runQuery(`
    SELECT p.*, u.display_name as manager_name,
      (SELECT COUNT(*) FROM milestones m WHERE m.project_id = p.id AND m.status = 'completed') * 100.0 / 
      (SELECT COUNT(*) FROM milestones m WHERE m.project_id = p.id) as progress
    FROM projects p
    LEFT JOIN users u ON p.project_manager_id = u.id
    WHERE p.id = ? AND ${access.sql}
  `, [id, ...access.params]);

  if (projects.length === 0) {
    res.status(404).json({ success: false, error: '项目不存在或无权限访问' });
    return;
  }

  const project = projects[0];
  res.json({
    ...project,
    progress: isNaN(project.progress as number) ? 0 : Math.round(project.progress as number)
  });
});

router.post('/', authenticateToken, (req: Request, res: Response): void => {
  const { name, client_name, budget, estimated_duration, level, project_manager_id } = req.body;
  const user = (req as any).user;

  if (user.role !== 'admin' && user.role !== 'project_manager') {
    res.status(403).json({ success: false, error: '无权限创建项目' });
    return;
  }

  if (!name || !client_name || !budget || !estimated_duration || !level) {
    res.status(400).json({ success: false, error: '必填字段缺失' });
    return;
  }

  try {
    const result = runExec(`
      INSERT INTO projects (name, client_name, budget, estimated_duration, level, project_manager_id, status)
      VALUES (?, ?, ?, ?, ?, ?, 'planning')
    `, [name, client_name, budget, estimated_duration, level, project_manager_id || user.id]);

    const projectId = result.lastInsertRowid;
    const tmpl = MILESTONE_TEMPLATES[level as keyof typeof MILESTONE_TEMPLATES];

    for (let i = 0; i < tmpl.names.length; i++) {
      runExec(`
        INSERT INTO milestones (project_id, name, order_index, budget_allocation, status)
        VALUES (?, ?, ?, ?, 'pending')
      `, [projectId, tmpl.names[i], i, budget * tmpl.pcts[i] / 100]);
    }

    runExec(`
      INSERT INTO project_members (project_id, user_id, role_in_project) VALUES (?, ?, ?)
    `, [projectId, project_manager_id || user.id, 'project_manager']);

    const projects = runQuery('SELECT * FROM projects WHERE id = ?', [projectId]);
    res.json(projects[0]);
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.put('/:id', authenticateToken, (req: Request, res: Response): void => {
  const { id } = req.params;
  const user = (req as any).user;

  const projects = runQuery('SELECT * FROM projects WHERE id = ?', [id]);
  if (projects.length === 0) {
    res.status(404).json({ success: false, error: '项目不存在' });
    return;
  }
  const project = projects[0];

  if (user.role !== 'admin' && project.project_manager_id !== user.id) {
    res.status(403).json({ success: false, error: '无权限修改' });
    return;
  }

  const { name, client_name, budget, estimated_duration, status } = req.body;
  const newName = name || project.name;
  const newClient = client_name || project.client_name;
  const newBudget = budget !== undefined ? budget : project.budget;
  const newDuration = estimated_duration !== undefined ? estimated_duration : project.estimated_duration;
  const newStatus = status || project.status;

  runExec(`
    UPDATE projects SET 
      name = ?, client_name = ?, budget = ?, estimated_duration = ?, status = ?
    WHERE id = ?
  `, [newName, newClient, newBudget, newDuration, newStatus, id]);

  const updated = runQuery('SELECT * FROM projects WHERE id = ?', [id]);
  res.json(updated[0]);
});

router.get('/:id/milestones', authenticateToken, (req: Request, res: Response): void => {
  const { id } = req.params;
  const milestones = runQuery('SELECT * FROM milestones WHERE project_id = ? ORDER BY order_index', [id]);
  res.json(milestones);
});

router.put('/:projectId/milestones/:milestoneId/complete', authenticateToken, (req: Request, res: Response): void => {
  const { projectId, milestoneId } = req.params;
  const user = (req as any).user;

  const projects = runQuery('SELECT * FROM projects WHERE id = ?', [projectId]);
  if (projects.length === 0) {
    res.status(404).json({ success: false, error: '项目不存在' });
    return;
  }
  const project = projects[0];

  if (user.role !== 'admin' && project.project_manager_id !== user.id) {
    res.status(403).json({ success: false, error: '无权限操作' });
    return;
  }

  const milestones = runQuery('SELECT * FROM milestones WHERE id = ? AND project_id = ?', [milestoneId, projectId]);
  if (milestones.length === 0) {
    res.status(404).json({ success: false, error: '里程碑不存在' });
    return;
  }
  const milestone = milestones[0];

  const tasks = runQuery('SELECT actual_hours FROM tasks WHERE milestone_id = ? AND status = "completed"', [milestoneId]);
  const totalHours = tasks.reduce((sum: number, t: any) => sum + (t.actual_hours || 0), 0);
  const actualCost = Math.max(totalHours * 0.08, milestone.actual_cost || milestone.budget_allocation * 0.9);
  const budgetVariance = (actualCost - milestone.budget_allocation) / milestone.budget_allocation;

  try {
    runExec('UPDATE milestones SET status = "completed", actual_cost = ?, completed_date = datetime("now") WHERE id = ?', [actualCost, milestoneId]);
    
    runExec(`
      INSERT INTO progress_reports (project_id, milestone_id, budget_variance, duration_variance, summary, generated_at)
      VALUES (?, ?, ?, ?, ?, datetime("now"))
    `, [
      projectId, 
      milestoneId, 
      budgetVariance, 
      0, 
      `${milestone.name}阶段完成，预算偏差${(budgetVariance * 100).toFixed(1)}%`
    ]);

    if (Math.abs(budgetVariance) > 0.2) {
      runExec(`
        INSERT INTO alerts (project_id, type, severity, message, is_resolved, triggered_at)
        VALUES (?, 'cost', ?, ?, 0, datetime("now"))
      `, [
        projectId,
        budgetVariance > 0.2 ? 'critical' : 'warning',
        `${milestone.name}阶段成本${budgetVariance > 0 ? '超支' : '节约'}${Math.abs(budgetVariance * 100).toFixed(0)}%`
      ]);
    }
    res.json({ success: true, message: '里程碑已完成' });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/:id/tasks', authenticateToken, (req: Request, res: Response): void => {
  const { id } = req.params;
  const tasks = runQuery(`
    SELECT t.*, u.display_name as assignee_name
    FROM tasks t
    LEFT JOIN users u ON t.assignee_id = u.id
    WHERE t.project_id = ?
    ORDER BY t.sort_order, t.id
  `, [id]);

  const depsMap = new Map();
  const deps = runQuery('SELECT * FROM task_dependencies');
  deps.forEach((d: any) => {
    if (!depsMap.has(d.task_id)) depsMap.set(d.task_id, []);
    depsMap.get(d.task_id).push(d);
  });

  tasks.forEach((t: any) => {
    t.dependencies = depsMap.get(t.id) || [];
  });

  res.json(tasks);
});

router.post('/:id/tasks', authenticateToken, (req: Request, res: Response): void => {
  const { id } = req.params;
  const { title, description, module_name, assignee_id, milestone_id, estimated_hours, due_date } = req.body;
  const user = (req as any).user;

  const projects = runQuery('SELECT * FROM projects WHERE id = ?', [id]);
  if (projects.length === 0) {
    res.status(404).json({ success: false, error: '项目不存在' });
    return;
  }
  const project = projects[0];

  if (user.role !== 'admin' && project.project_manager_id !== user.id) {
    res.status(403).json({ success: false, error: '无权限创建任务' });
    return;
  }

  const result = runExec(`
    INSERT INTO tasks (project_id, milestone_id, title, description, module_name, assignee_id, estimated_hours, due_date, status, is_locked)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'todo', 0)
  `, [id, milestone_id || null, title, description || '', module_name || '', assignee_id || null, estimated_hours || 0, due_date || null]);

  const task = runQuery('SELECT * FROM tasks WHERE id = ?', [result.lastInsertRowid]);
  res.json(task[0]);
});

router.put('/tasks/:id', authenticateToken, (req: Request, res: Response): void => {
  const taskId = req.params.id;
  const { status, actual_hours } = req.body;
  const user = (req as any).user;

  const tasks = runQuery('SELECT * FROM tasks WHERE id = ?', [taskId]);
  if (tasks.length === 0) {
    res.status(404).json({ success: false, error: '任务不存在' });
    return;
  }
  const task = tasks[0];

  if (task.is_locked) {
    res.status(400).json({ success: false, error: '任务已锁定，无法编辑' });
    return;
  }

  if (status === 'in_progress' || status === 'completed') {
    const deps = runQuery(`
      SELECT t.* FROM task_dependencies td
      JOIN tasks t ON td.depends_on_task_id = t.id
      WHERE td.task_id = ? AND t.status != 'completed'
    `, [taskId]);
    
    if (deps.length > 0) {
      res.status(400).json({ success: false, error: '存在未完成的前置任务' });
      return;
    }
  }

  const newStatus = status || task.status;
  const newActualHours = actual_hours !== undefined ? actual_hours : task.actual_hours;
  const completedAt = newStatus === 'completed' ? 'datetime("now")' : task.completed_at;

  if (completedAt === 'datetime("now")') {
    runExec(`
      UPDATE tasks SET status = ?, actual_hours = ?, completed_at = datetime("now")
      WHERE id = ?
    `, [newStatus, newActualHours, taskId]);
  } else {
    runExec(`
      UPDATE tasks SET status = ?, actual_hours = ?
      WHERE id = ?
    `, [newStatus, newActualHours, taskId]);
  }

  if (newStatus === 'completed') {
    runExec(`
      UPDATE tasks SET is_locked = 0 WHERE id IN (SELECT task_id FROM task_dependencies WHERE depends_on_task_id = ?)
    `, [taskId]);
  }

  const updated = runQuery('SELECT * FROM tasks WHERE id = ?', [taskId]);
  res.json(updated[0]);
});

router.post('/tasks/:id/dependency', authenticateToken, (req: Request, res: Response): void => {
  const taskId = req.params.id;
  const { depends_on_task_id } = req.body;

  try {
    runExec('INSERT INTO task_dependencies (task_id, depends_on_task_id) VALUES (?, ?)', [taskId, depends_on_task_id]);
    runExec('UPDATE tasks SET is_locked = 1, status = "locked" WHERE id = ?', [taskId]);
    
    const deps = runQuery('SELECT td.* FROM task_dependencies td WHERE td.task_id = ?', [taskId]);
    res.json(deps);
  } catch (err: any) {
    res.status(400).json({ success: false, error: '依赖关系已存在' });
  }
});

router.delete('/tasks/:id/dependency/:depId', authenticateToken, (req: Request, res: Response): void => {
  const { id, depId } = req.params;
  runExec('DELETE FROM task_dependencies WHERE task_id = ? AND id = ?', [id, depId]);
  res.json({ success: true });
});

router.get('/:id/attachments', authenticateToken, (req: Request, res: Response): void => {
  const { id } = req.params;
  const user = (req as any).user;
  const isClient = user.role === 'client';

  let sql = `
    SELECT a.*, u.display_name as uploader_name
    FROM attachments a
    LEFT JOIN users u ON a.uploaded_by = u.id
    WHERE a.project_id = ?
  `;
  const params: any[] = [id];
  
  if (isClient) {
    sql += ' AND a.visibility = "client"';
  }

  const attachments = runQuery(sql, params);
  res.json(attachments);
});

router.post('/:id/attachments', authenticateToken, upload.single('file'), (req: Request, res: Response): void => {
  const { id } = req.params;
  const user = (req as any).user;
  const file = req.file;
  const category = req.body.category || 'other';
  const visibility = req.body.visibility || 'team';

  if (!file) {
    res.status(400).json({ success: false, error: '未选择文件' });
    return;
  }

  const filename = file.originalname;
  const filePath = `/uploads/${Date.now()}_${filename}`;
  const fileType = file.mimetype;
  const fileSize = file.size;

  const result = runExec(`
    INSERT INTO attachments (project_id, uploaded_by, filename, file_path, file_type, category, visibility, file_size)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `, [id, user.id, filename, filePath, fileType, category, visibility, fileSize]);

  const attachment = runQuery('SELECT a.*, u.display_name as uploader_name FROM attachments a LEFT JOIN users u ON a.uploaded_by = u.id WHERE a.id = ?', [result.lastInsertRowid]);
  res.json(attachment[0] || { success: true });
});

router.put('/attachments/:id/visibility', authenticateToken, (req: Request, res: Response): void => {
  const { id } = req.params;
  const { visibility } = req.body;
  runExec('UPDATE attachments SET visibility = ? WHERE id = ?', [visibility, id]);
  res.json({ success: true });
});

router.delete('/attachments/:id', authenticateToken, (req: Request, res: Response): void => {
  const { id } = req.params;
  runExec('DELETE FROM attachments WHERE id = ?', [id]);
  res.json({ success: true });
});

router.post('/:id/progress-reports', authenticateToken, (req: Request, res: Response): void => {
  const { id } = req.params;
  const { milestone_id, budget_variance, duration_variance, summary } = req.body;
  try {
    runExec(`
      INSERT INTO progress_reports (project_id, milestone_id, budget_variance, duration_variance, summary, generated_at)
      VALUES (?, ?, ?, ?, ?, datetime('now'))
    `, [id, milestone_id, budget_variance || 0, duration_variance || 0, summary || '']);
    res.json({ success: true, message: '报告已生成并推送' });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
