import initSqlJs, { Database } from 'sql.js';
import bcrypt from 'bcryptjs';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dataDir = path.join(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'project.db');

let db: Database;

const MILESTONE_TEMPLATES: Record<string, { names: string[]; pcts: number[] }> = {
  large: { names: ['需求分析', '方案设计', '详细设计', '开发', '集成测试', 'UAT', '试运行', '验收'], pcts: [10, 10, 15, 30, 15, 8, 7, 5] },
  medium: { names: ['需求分析', '设计开发', '测试', '试运行', '验收'], pcts: [15, 40, 20, 15, 10] },
  small: { names: ['需求确认', '开发测试', '验收'], pcts: [20, 60, 20] },
};

async function initDatabase() {
  const SQL = await initSqlJs();
  let dbBytes: Uint8Array | undefined;
  
  if (fs.existsSync(dbPath)) {
    dbBytes = fs.readFileSync(dbPath);
  }

  db = new SQL.Database(dbBytes);

  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      display_name TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('admin', 'project_manager', 'member', 'client')),
      email TEXT,
      phone TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      client_name TEXT NOT NULL,
      budget REAL NOT NULL,
      estimated_duration INTEGER NOT NULL,
      level TEXT NOT NULL CHECK(level IN ('large', 'medium', 'small')),
      status TEXT DEFAULT 'planning' CHECK(status IN ('planning', 'active', 'paused', 'completed', 'cancelled')),
      project_manager_id INTEGER REFERENCES users(id),
      current_milestone_index INTEGER DEFAULT 0,
      actual_cost REAL DEFAULT 0,
      actual_duration REAL DEFAULT 0,
      start_date TEXT,
      estimated_end_date TEXT,
      actual_end_date TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS project_members (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER REFERENCES projects(id) ON DELETE CASCADE,
      user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      role_in_project TEXT DEFAULT 'member',
      UNIQUE(project_id, user_id)
    );
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS milestones (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER REFERENCES projects(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      order_index INTEGER NOT NULL,
      budget_allocation REAL DEFAULT 0,
      actual_cost REAL DEFAULT 0,
      status TEXT DEFAULT 'pending' CHECK(status IN ('pending', 'active', 'completed')),
      planned_date TEXT,
      completed_date TEXT
    );
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER REFERENCES projects(id) ON DELETE CASCADE,
      milestone_id INTEGER REFERENCES milestones(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      description TEXT,
      module_name TEXT,
      assignee_id INTEGER REFERENCES users(id),
      status TEXT DEFAULT 'todo' CHECK(status IN ('todo', 'in_progress', 'completed', 'locked')),
      is_locked INTEGER DEFAULT 0,
      sort_order INTEGER DEFAULT 0,
      estimated_hours REAL DEFAULT 0,
      actual_hours REAL DEFAULT 0,
      due_date TEXT,
      completed_at TEXT
    );
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS task_dependencies (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      task_id INTEGER REFERENCES tasks(id) ON DELETE CASCADE,
      depends_on_task_id INTEGER REFERENCES tasks(id) ON DELETE CASCADE,
      UNIQUE(task_id, depends_on_task_id)
    );
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS attachments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER REFERENCES projects(id) ON DELETE CASCADE,
      uploaded_by INTEGER REFERENCES users(id),
      filename TEXT NOT NULL,
      file_path TEXT NOT NULL,
      file_type TEXT,
      category TEXT CHECK(category IN ('contract', 'design', 'acceptance', 'other')),
      visibility TEXT DEFAULT 'team' CHECK(visibility IN ('team', 'client')),
      file_size INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now'))
    );
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS alerts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER REFERENCES projects(id) ON DELETE CASCADE,
      type TEXT NOT NULL CHECK(type IN ('duration', 'cost', 'quality')),
      severity TEXT DEFAULT 'warning' CHECK(severity IN ('info', 'warning', 'critical')),
      message TEXT NOT NULL,
      is_resolved INTEGER DEFAULT 0,
      triggered_at TEXT DEFAULT (datetime('now')),
      resolved_at TEXT
    );
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS progress_reports (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER REFERENCES projects(id) ON DELETE CASCADE,
      milestone_id INTEGER REFERENCES milestones(id),
      budget_variance REAL,
      duration_variance REAL,
      summary TEXT,
      generated_at TEXT DEFAULT (datetime('now'))
    );
  `);

  const count = db.exec('SELECT COUNT(*) as c FROM users')[0].values[0][0] as number;
  if (count === 0) {
    seedData();
  }

  saveDatabase();
}

function saveDatabase() {
  const data = db.export();
  const buffer = Buffer.from(data);
  fs.writeFileSync(dbPath, buffer);
}

function seedData() {
  const adminHash = bcrypt.hashSync('admin123', 10);
  const memberHash = bcrypt.hashSync('123456', 10);

  const insertUser = db.prepare(
    'INSERT INTO users (username, password_hash, display_name, role, email, phone) VALUES (?, ?, ?, ?, ?, ?)'
  );
  
  const users: [string, string, string, string, string, string][] = [
    ['admin', adminHash, '系统管理员', 'admin', 'admin@company.com', '13800000001'],
    ['zhangsan', memberHash, '张三', 'project_manager', 'zhangsan@company.com', '13800000002'],
    ['lisi', memberHash, '李四', 'member', 'lisi@company.com', '13800000003'],
    ['wangwu', memberHash, '王五', 'member', 'wangwu@company.com', '13800000004'],
    ['client1', memberHash, '赵六', 'client', 'client1@company.com', '13800000005'],
  ];
  
  users.forEach(u => insertUser.run(u));

  const insertProject = db.prepare(
    `INSERT INTO projects (name, client_name, budget, estimated_duration, level, status, project_manager_id, current_milestone_index, actual_cost, actual_duration, start_date, estimated_end_date, actual_end_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  
  const projects: [string, string, number, number, string, string, number, number, number, number, string | null, string | null, string | null][] = [
    ['银行数字化转型项目', '中国工商银行', 800, 18, 'large', 'active', 2, 2, 180.5, 17, '2025-01-01', '2026-06-30', null],
    ['智慧城市建设项目', '深圳市政府', 650, 15, 'large', 'active', 2, 3, 252.0, 18, '2025-03-01', '2026-05-30', null],
    ['电商平台升级项目', '京东商城', 300, 9, 'medium', 'active', 2, 1, 42.5, 5, '2025-06-01', '2026-02-28', null],
    ['物流管理系统项目', '顺丰速运', 200, 8, 'medium', 'planning', 2, 0, 0, 0, null, null, null],
    ['企业官网改版项目', '华为技术', 50, 3, 'small', 'completed', 2, 2, 47.5, 2.8, '2025-08-01', '2025-10-31', '2025-10-25'],
  ];
  
  projects.forEach(p => insertProject.run(p));

  const insertMilestone = db.prepare(
    `INSERT INTO milestones (project_id, name, order_index, budget_allocation, actual_cost, status, planned_date, completed_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  );
  
  const projectConfigs: { level: string; budget: number; completedCount: number; activeCount: number; plannedDates: string[] }[] = [
    { level: 'large', budget: 800, completedCount: 2, activeCount: 1, plannedDates: ['2025-01-01','2025-03-01','2025-05-01','2025-08-01','2025-12-01','2026-02-01','2026-04-01','2026-05-01'] },
    { level: 'large', budget: 650, completedCount: 3, activeCount: 1, plannedDates: ['2025-03-01','2025-05-01','2025-07-01','2025-10-01','2026-01-01','2026-03-01','2026-04-01','2026-05-01'] },
    { level: 'medium', budget: 300, completedCount: 1, activeCount: 1, plannedDates: ['2025-06-01','2025-07-15','2025-11-01','2025-12-15','2026-01-31'] },
    { level: 'medium', budget: 200, completedCount: 0, activeCount: 0, plannedDates: ['2026-07-01','2026-08-01','2026-11-01','2026-12-01','2027-01-31'] },
    { level: 'small', budget: 50, completedCount: 3, activeCount: 0, plannedDates: ['2025-08-01','2025-09-01','2025-10-15'] },
  ];

  const milestoneIds: number[][] = [];
  projectConfigs.forEach((cfg, pIdx) => {
    const tmpl = MILESTONE_TEMPLATES[cfg.level as keyof typeof MILESTONE_TEMPLATES];
    const ids: number[] = [];
    tmpl.names.forEach((name, mIdx) => {
      const budgetAlloc = cfg.budget * tmpl.pcts[mIdx] / 100;
      let status = 'pending';
      let actualCost = 0;
      let completedDate: string | null = null;
      if (mIdx < cfg.completedCount) {
        status = 'completed';
        completedDate = cfg.plannedDates[mIdx];
        actualCost = budgetAlloc * (1 + (Math.random() * 0.15 + 0.02));
        actualCost = Math.round(actualCost * 100) / 100;
      } else if (mIdx < cfg.completedCount + cfg.activeCount) {
        status = 'active';
      }
      insertMilestone.run([pIdx + 1, name, mIdx, budgetAlloc, actualCost, status, cfg.plannedDates[mIdx], completedDate]);
      const result = db.exec('SELECT last_insert_rowid() as id');
      ids.push(result[0].values[0][0] as number);
    });
    milestoneIds.push(ids);
  });

  const insertTask = db.prepare(
    `INSERT INTO tasks (project_id, milestone_id, title, description, module_name, assignee_id, status, is_locked, sort_order, estimated_hours, actual_hours, due_date, completed_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  
  const taskData = [
    { pid: 1, midIdx: 0, title: '需求调研', desc: '对银行业务需求进行全面调研', module: '需求管理', assignee: 3, status: 'completed', locked: 0, order: 1, estH: 400, actH: 450, due: '2025-01-31', doneAt: '2025-01-30' },
    { pid: 1, midIdx: 0, title: '需求文档编写', desc: '编写需求规格说明书', module: '需求管理', assignee: 3, status: 'completed', locked: 0, order: 2, estH: 300, actH: 340, due: '2025-02-10', doneAt: '2025-02-12' },
    { pid: 1, midIdx: 0, title: '需求评审', desc: '组织需求评审会议', module: '需求管理', assignee: 2, status: 'completed', locked: 0, order: 3, estH: 80, actH: 95, due: '2025-02-15', doneAt: '2025-02-14' },
    { pid: 1, midIdx: 1, title: '系统架构设计', desc: '设计系统整体架构', module: '架构', assignee: 2, status: 'completed', locked: 0, order: 1, estH: 350, actH: 380, due: '2025-03-31', doneAt: '2025-04-02' },
    { pid: 1, midIdx: 1, title: '数据库设计', desc: '设计数据库ER模型', module: '数据库', assignee: 3, status: 'completed', locked: 0, order: 2, estH: 250, actH: 290, due: '2025-04-10', doneAt: '2025-04-15' },
    { pid: 1, midIdx: 1, title: '接口设计', desc: '设计系统间接口规范', module: '接口', assignee: 4, status: 'completed', locked: 0, order: 3, estH: 200, actH: 230, due: '2025-04-15', doneAt: '2025-04-18' },
    { pid: 1, midIdx: 2, title: '模块A详细设计', desc: '核心业务模块详细设计', module: '核心模块', assignee: 3, status: 'in_progress', locked: 0, order: 1, estH: 500, actH: 300, due: '2025-06-30', doneAt: null },
    { pid: 1, midIdx: 2, title: '模块B详细设计', desc: '报表模块详细设计', module: '报表模块', assignee: 4, status: 'in_progress', locked: 0, order: 2, estH: 400, actH: 200, due: '2025-07-15', doneAt: null },
    { pid: 1, midIdx: 2, title: 'UI原型设计', desc: '用户界面原型制作', module: 'UI', assignee: 3, status: 'in_progress', locked: 0, order: 3, estH: 200, actH: 120, due: '2025-06-15', doneAt: null },
    { pid: 1, midIdx: 3, title: '前端开发', desc: '前端页面开发', module: '前端', assignee: 4, status: 'todo', locked: 0, order: 1, estH: 800, actH: 0, due: '2025-10-31', doneAt: null },
    { pid: 1, midIdx: 3, title: '后端开发', desc: '后端服务开发', module: '后端', assignee: 3, status: 'todo', locked: 0, order: 2, estH: 1200, actH: 0, due: '2025-11-30', doneAt: null },
    { pid: 1, midIdx: 3, title: '数据库搭建', desc: '数据库部署与配置', module: '数据库', assignee: 3, status: 'locked', locked: 1, order: 3, estH: 200, actH: 0, due: '2025-12-15', doneAt: null },
    { pid: 1, midIdx: 3, title: 'API对接', desc: '前后端API联调', module: '接口', assignee: 4, status: 'locked', locked: 1, order: 4, estH: 300, actH: 0, due: '2025-12-31', doneAt: null },
    { pid: 2, midIdx: 0, title: '需求调研', desc: '智慧城市需求调研', module: '需求管理', assignee: 3, status: 'completed', locked: 0, order: 1, estH: 500, actH: 600, due: '2025-04-01', doneAt: '2025-04-08' },
    { pid: 2, midIdx: 0, title: '需求分析报告', desc: '编写需求分析报告', module: '需求管理', assignee: 2, status: 'completed', locked: 0, order: 2, estH: 250, actH: 300, due: '2025-04-10', doneAt: '2025-04-12' },
    { pid: 2, midIdx: 1, title: '整体方案设计', desc: '智慧城市整体方案', module: '架构', assignee: 2, status: 'completed', locked: 0, order: 1, estH: 450, actH: 520, due: '2025-05-31', doneAt: '2025-06-03' },
    { pid: 2, midIdx: 1, title: '技术选型', desc: '技术框架选型评估', module: '架构', assignee: 4, status: 'completed', locked: 0, order: 2, estH: 150, actH: 180, due: '2025-06-05', doneAt: '2025-06-05' },
    { pid: 2, midIdx: 2, title: '详细设计文档', desc: '各子系统详细设计', module: '设计', assignee: 3, status: 'completed', locked: 0, order: 1, estH: 500, actH: 580, due: '2025-08-01', doneAt: '2025-08-18' },
    { pid: 2, midIdx: 2, title: '数据库详细设计', desc: '数据库表结构设计', module: '数据库', assignee: 3, status: 'completed', locked: 0, order: 2, estH: 300, actH: 350, due: '2025-08-15', doneAt: '2025-08-20' },
    { pid: 2, midIdx: 3, title: '核心模块开发', desc: '核心功能模块开发', module: '核心', assignee: 3, status: 'in_progress', locked: 0, order: 1, estH: 1500, actH: 800, due: '2025-12-31', doneAt: null },
    { pid: 2, midIdx: 3, title: '前端开发', desc: '前端页面开发', module: '前端', assignee: 4, status: 'in_progress', locked: 0, order: 2, estH: 1000, actH: 500, due: '2026-01-15', doneAt: null },
    { pid: 2, midIdx: 3, title: '接口开发', desc: '系统接口开发', module: '接口', assignee: 3, status: 'in_progress', locked: 0, order: 3, estH: 600, actH: 250, due: '2026-01-31', doneAt: null },
    { pid: 3, midIdx: 0, title: '现有系统分析', desc: '分析现有电商系统', module: '分析', assignee: 3, status: 'completed', locked: 0, order: 1, estH: 250, actH: 230, due: '2025-06-30', doneAt: '2025-07-08' },
    { pid: 3, midIdx: 0, title: '升级需求梳理', desc: '梳理升级需求清单', module: '需求', assignee: 4, status: 'completed', locked: 0, order: 2, estH: 200, actH: 220, due: '2025-07-05', doneAt: '2025-07-10' },
    { pid: 3, midIdx: 1, title: '架构升级设计', desc: '系统架构升级方案', module: '架构', assignee: 2, status: 'in_progress', locked: 0, order: 1, estH: 350, actH: 200, due: '2025-09-30', doneAt: null },
    { pid: 3, midIdx: 1, title: '核心功能开发', desc: '核心功能模块开发', module: '核心', assignee: 3, status: 'in_progress', locked: 0, order: 2, estH: 800, actH: 400, due: '2025-11-30', doneAt: null },
    { pid: 3, midIdx: 1, title: 'UI升级开发', desc: '用户界面升级开发', module: '前端', assignee: 4, status: 'in_progress', locked: 0, order: 3, estH: 600, actH: 300, due: '2025-12-15', doneAt: null },
    { pid: 4, midIdx: 0, title: '需求调研', desc: '物流系统需求调研', module: '需求', assignee: 3, status: 'todo', locked: 0, order: 1, estH: 300, actH: 0, due: null, doneAt: null },
    { pid: 4, midIdx: 0, title: '需求文档', desc: '编写需求文档', module: '需求', assignee: 2, status: 'todo', locked: 0, order: 2, estH: 200, actH: 0, due: null, doneAt: null },
    { pid: 5, midIdx: 0, title: '官网需求确认', desc: '官网改版需求确认', module: '需求', assignee: 4, status: 'completed', locked: 0, order: 1, estH: 80, actH: 70, due: '2025-08-15', doneAt: '2025-08-14' },
    { pid: 5, midIdx: 0, title: '设计需求确认', desc: '设计稿需求确认', module: '设计', assignee: 3, status: 'completed', locked: 0, order: 2, estH: 60, actH: 50, due: '2025-08-20', doneAt: '2025-08-19' },
    { pid: 5, midIdx: 1, title: '前端开发', desc: '官网前端开发', module: '前端', assignee: 4, status: 'completed', locked: 0, order: 1, estH: 300, actH: 280, due: '2025-09-30', doneAt: '2025-09-28' },
    { pid: 5, midIdx: 1, title: '后端开发', desc: 'CMS后端开发', module: '后端', assignee: 3, status: 'completed', locked: 0, order: 2, estH: 200, actH: 190, due: '2025-10-10', doneAt: '2025-10-08' },
    { pid: 5, midIdx: 1, title: '测试', desc: '功能测试与兼容性测试', module: '测试', assignee: 4, status: 'completed', locked: 0, order: 3, estH: 100, actH: 90, due: '2025-10-15', doneAt: '2025-10-14' },
    { pid: 5, midIdx: 2, title: '验收测试', desc: '客户验收测试', module: '验收', assignee: 2, status: 'completed', locked: 0, order: 1, estH: 50, actH: 40, due: '2025-10-25', doneAt: '2025-10-23' },
    { pid: 5, midIdx: 2, title: '上线部署', desc: '系统上线部署', module: '运维', assignee: 3, status: 'completed', locked: 0, order: 2, estH: 30, actH: 25, due: '2025-10-31', doneAt: '2025-10-25' },
  ];

  taskData.forEach(t => {
    insertTask.run([
      t.pid, milestoneIds[t.pid - 1][t.midIdx], t.title, t.desc, t.module, t.assignee,
      t.status, t.locked, t.order, t.estH, t.actH, t.due, t.doneAt
    ]);
  });

  const taskIds: number[][] = [];
  let taskId = 1;
  let prevCount = 0;
  taskData.forEach((t, idx) => {
    if (idx === 0 || t.pid !== taskData[idx - 1].pid) {
      if (idx > 0) taskIds.push(Array.from({ length: prevCount }, (_, i) => taskId - prevCount + i));
      prevCount = 0;
    }
    prevCount++;
    taskId++;
  });
  taskIds.push(Array.from({ length: prevCount }, (_, i) => taskId - prevCount + i));

  const insertDep = db.prepare(
    'INSERT INTO task_dependencies (task_id, depends_on_task_id) VALUES (?, ?)'
  );

  const depData: [number, number][] = [
    [4, 3], [5, 4], [6, 5],
    [10, 9], [11, 9], [12, 10], [13, 11],
    [16, 15], [17, 16], [18, 17],
    [22, 21], [23, 21],
    [26, 25], [27, 26],
  ];
  depData.forEach(d => insertDep.run(d));

  const insertMember = db.prepare(
    'INSERT INTO project_members (project_id, user_id, role_in_project) VALUES (?, ?, ?)'
  );
  
  const members: [number, number, string][] = [
    [1, 2, 'project_manager'], [1, 3, 'member'], [1, 4, 'member'], [1, 5, 'client'],
    [2, 2, 'project_manager'], [2, 3, 'member'], [2, 4, 'member'], [2, 5, 'client'],
    [3, 2, 'project_manager'], [3, 3, 'member'], [3, 4, 'member'],
    [4, 2, 'project_manager'], [4, 3, 'member'],
    [5, 2, 'project_manager'], [5, 4, 'member'],
  ];
  
  members.forEach(m => insertMember.run(m));

  const insertAlert = db.prepare(
    'INSERT INTO alerts (project_id, type, severity, message, is_resolved, triggered_at, resolved_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
  );
  
  const alerts: [number, string, string, string, number, string | null, string | null][] = [
    [2, 'duration', 'critical', '智慧城市建设项目进度严重延期，实际工期已超过预估工期的20%', 0, '2026-04-01 10:00:00', null],
    [2, 'cost', 'warning', '智慧城市建设项目详细设计阶段成本超支，超支比例12.8%', 0, '2025-08-20 14:30:00', null],
    [1, 'cost', 'warning', '银行数字化转型项目方案设计阶段成本超支，超支比例11.3%', 0, '2025-04-18 09:15:00', null],
    [3, 'quality', 'info', '电商平台升级项目代码质量评分偏低，建议加强代码审查', 0, '2025-10-15 11:00:00', null],
    [5, 'quality', 'info', '企业官网改版项目验收阶段发现轻微兼容性问题', 1, '2025-10-20 16:00:00', '2025-10-22 10:00:00'],
    [2, 'cost', 'warning', '智慧城市建设项目方案设计阶段成本超支，超支比例10.8%', 1, '2025-06-05 13:45:00', '2025-06-10 09:00:00'],
  ];
  
  alerts.forEach(a => insertAlert.run(a));

  const insertReport = db.prepare(
    'INSERT INTO progress_reports (project_id, milestone_id, budget_variance, duration_variance, summary, generated_at) VALUES (?, ?, ?, ?, ?, ?)'
  );
  
  const reports: [number, number, number, number, string, string][] = [
    [1, milestoneIds[0][0], 0.08, 0.05, '需求分析阶段整体进展顺利，成本略有超支但控制在合理范围内', '2025-02-15 17:00:00'],
    [1, milestoneIds[0][1], 0.113, 0.08, '方案设计阶段成本超支11.3%，主要因架构方案调整导致工时增加', '2025-04-18 17:00:00'],
    [2, milestoneIds[1][0], 0.10, 0.12, '需求分析阶段进度略有延迟，成本超支10%', '2025-04-10 17:00:00'],
    [2, milestoneIds[1][1], 0.108, 0.06, '方案设计阶段成本超支10.8%，已触发预警', '2025-06-05 17:00:00'],
    [2, milestoneIds[1][2], 0.128, 0.15, '详细设计阶段成本超支12.8%，工期延迟15%', '2025-08-20 17:00:00'],
    [3, milestoneIds[2][0], -0.056, 0.03, '需求分析阶段成本控制良好，略低于预算', '2025-07-10 17:00:00'],
    [5, milestoneIds[4][0], -0.125, -0.05, '需求确认阶段成本节约12.5%', '2025-08-19 17:00:00'],
    [5, milestoneIds[4][1], -0.05, -0.02, '开发测试阶段成本节约5%', '2025-10-14 17:00:00'],
    [5, milestoneIds[4][2], -0.167, -0.03, '验收阶段成本节约16.7%，项目顺利交付', '2025-10-25 17:00:00'],
  ];
  
  reports.forEach(r => insertReport.run(r));

  const insertAttach = db.prepare(
    'INSERT INTO attachments (project_id, uploaded_by, filename, file_path, file_type, category, visibility, file_size, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
  );
  
  const attachments: [number, number, string, string, string, string, string, number, string][] = [
    [1, 2, '银行项目合同.pdf', '/uploads/p1_contract.pdf', 'application/pdf', 'contract', 'team', 2048000, '2025-01-15 09:00:00'],
    [1, 3, '系统架构设计图.png', '/uploads/p1_arch.png', 'image/png', 'design', 'team', 5120000, '2025-04-02 14:30:00'],
    [1, 2, '需求评审报告.docx', '/uploads/p1_review.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'acceptance', 'client', 1536000, '2025-02-14 16:00:00'],
    [2, 2, '智慧城市项目合同.pdf', '/uploads/p2_contract.pdf', 'application/pdf', 'contract', 'team', 3072000, '2025-03-10 10:00:00'],
    [2, 3, '技术方案评审记录.pdf', '/uploads/p2_tech_review.pdf', 'application/pdf', 'other', 'team', 1024000, '2025-06-05 11:30:00'],
    [5, 4, '官网设计稿V2.fig', '/uploads/p5_design.fig', 'application/octet-stream', 'design', 'client', 8192000, '2025-08-20 13:00:00'],
    [5, 2, '验收确认书.pdf', '/uploads/p5_acceptance.pdf', 'application/pdf', 'acceptance', 'client', 512000, '2025-10-23 15:00:00'],
  ];
  
  attachments.forEach(a => insertAttach.run(a));
}

function runQuery(sql: string, params: any[] = []): any[] {
  try {
    const results = db.exec(sql, params);
    if (results.length === 0) return [];
    const { columns, values } = results[0];
    return values.map(row => {
      const obj: any = {};
      columns.forEach((col: string, i: number) => {
        obj[col] = row[i];
      });
      return obj;
    });
  } catch (e) {
    console.error('SQL Error:', e);
    throw e;
  }
}

function runExec(sql: string, params: any[] = []): { lastInsertRowid: number; changes: number } {
  db.run(sql, params);
  saveDatabase();
  const result = db.exec('SELECT last_insert_rowid() as id, changes() as changes')[0].values[0];
  return { lastInsertRowid: result[0] as number, changes: result[1] as number };
}

export { initDatabase, db, runQuery, runExec, saveDatabase, MILESTONE_TEMPLATES };
