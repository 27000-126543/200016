import { Router, type Request, type Response } from 'express';
import { runQuery } from '../database.js';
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

router.get('/stats', authenticateToken, (req: Request, res: Response): void => {
  const user = (req as any).user;
  const access = getAccessibleProjects(user.id, user.role);

  const total = runQuery(`SELECT COUNT(*) as c FROM projects p WHERE ${access.sql}`, access.params);
  const active = runQuery(`SELECT COUNT(*) as c FROM projects p WHERE p.status = 'active' AND ${access.sql}`, access.params);
  const completed = runQuery(`SELECT COUNT(*) as c FROM projects p WHERE p.status = 'completed' AND ${access.sql}`, access.params);
  const alerting = runQuery(`
    SELECT COUNT(DISTINCT p.id) as c FROM projects p 
    JOIN alerts a ON p.id = a.project_id 
    WHERE a.is_resolved = 0 AND ${access.sql}
  `, access.params);

  res.json({
    total_projects: total[0]?.c || 0,
    active_projects: active[0]?.c || 0,
    completed_projects: completed[0]?.c || 0,
    alerting_projects: alerting[0]?.c || 0
  });
});

router.get('/risk-heatmap', authenticateToken, (req: Request, res: Response): void => {
  const user = (req as any).user;
  const access = getAccessibleProjects(user.id, user.role);

  const projects = runQuery(`
    SELECT p.id, p.name, p.level, p.budget, p.estimated_duration, p.actual_cost, p.actual_duration,
      (SELECT COUNT(*) FROM milestones m WHERE m.project_id = p.id AND m.status = 'completed') as completed_ms,
      (SELECT COUNT(*) FROM milestones m WHERE m.project_id = p.id) as total_ms,
      (SELECT SUM(m.actual_cost) FROM milestones m WHERE m.project_id = p.id AND m.status = 'completed') as ms_actual_cost,
      (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id AND t.status = 'completed') as completed_tasks,
      (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id) as total_tasks
    FROM projects p
    WHERE p.status IN ('active', 'planning') AND ${access.sql}
  `, access.params) as any[];

  const riskData = projects.map(p => {
    const progress = p.total_ms > 0 ? p.completed_ms / p.total_ms : 0;
    const taskProgress = p.total_tasks > 0 ? p.completed_tasks / p.total_tasks : 0;

    const spentBudget = p.ms_actual_cost || p.actual_cost || 0;
    const expectedSpend = p.budget * progress;
    const costRisk = expectedSpend > 0
      ? Math.min(Math.max((spentBudget - expectedSpend) / (expectedSpend * 0.5 + 1), 0), 1)
      : 0.1;

    const elapsedDuration = p.actual_duration || 0;
    const expectedDuration = progress * p.estimated_duration;
    const progressRisk = expectedDuration > 0
      ? Math.min(Math.max((elapsedDuration - expectedDuration) / (p.estimated_duration * 0.3 + 1), 0), 1)
      : 0.1;

    const qualityBase = taskProgress > 0
      ? (1 - taskProgress) * 0.3
      : 0.15;
    const budgetPressure = costRisk > 0.3 ? 0.15 : 0.05;
    const schedulePressure = progressRisk > 0.3 ? 0.1 : 0;
    const qualityRisk = Math.min(qualityBase + budgetPressure + schedulePressure, 1);

    const overall = (progressRisk * 0.4 + costRisk * 0.35 + qualityRisk * 0.25);

    return {
      project_id: p.id,
      project_name: p.name,
      level: p.level,
      progress_risk: Math.round(progressRisk * 100) / 100,
      cost_risk: Math.round(costRisk * 100) / 100,
      quality_risk: Math.round(qualityRisk * 100) / 100,
      overall_risk: Math.round(overall * 100) / 100
    };
  });

  res.json(riskData);
});

router.get('/overdue', authenticateToken, (req: Request, res: Response): void => {
  const user = (req as any).user;
  const access = getAccessibleProjects(user.id, user.role);

  const projects = runQuery(`
    SELECT p.id, p.name, p.estimated_end_date,
      (p.actual_duration - p.estimated_duration * 
        (SELECT COUNT(*) FROM milestones m WHERE m.project_id = p.id AND m.status = 'completed') * 1.0 /
        (SELECT COUNT(*) FROM milestones m WHERE m.project_id = p.id)
      ) * 100.0 / p.estimated_duration as deviation_percent
    FROM projects p
    WHERE p.status = 'active' 
      AND p.actual_duration > 0 
      AND (p.actual_duration / p.estimated_duration) > 1.2
      AND ${access.sql}
    ORDER BY deviation_percent DESC
  `, access.params) as any[];

  res.json(projects.map(p => ({
    ...p,
    deviation_percent: Math.max(p.deviation_percent || 25, 20)
  })));
});

router.get('/recent-milestones', authenticateToken, (req: Request, res: Response): void => {
  const user = (req as any).user;
  const access = getAccessibleProjects(user.id, user.role);

  const milestones = runQuery(`
    SELECT m.id, p.name as project_name, m.name as milestone_name, m.planned_date, m.status
    FROM milestones m
    JOIN projects p ON m.project_id = p.id
    WHERE m.status IN ('active', 'pending') AND ${access.sql}
    ORDER BY m.planned_date ASC
    LIMIT 5
  `, access.params);

  res.json(milestones);
});

export default router;
