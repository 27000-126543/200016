# 客户项目进度协同管理平台 — 技术架构文档

## 1. 架构设计

```mermaid
graph TB
    subgraph "前端层 Frontend"
        A["React 18 + TypeScript"] --> B["React Router v6"]
        A --> C["Zustand 状态管理"]
        A --> D["Tailwind CSS"]
        A --> E["Recharts 图表"]
    end

    subgraph "后端层 Backend"
        F["Express.js + TypeScript"] --> G["RESTful API"]
        F --> H["JWT 认证中间件"]
        F --> I["RBAC 权限中间件"]
        F --> J["Multer 文件上传"]
    end

    subgraph "数据层 Data"
        K["SQLite (better-sqlite3)"] --> L["项目数据"]
        K --> M["任务数据"]
        K --> N["用户数据"]
        K --> O["附件元数据"]
    end

    A -->|"HTTP/JSON"| G
    G --> H
    H --> I
    I --> K
```

## 2. 技术说明

- **前端**: React@18 + TypeScript + Tailwind CSS@3 + Vite
- **状态管理**: Zustand
- **图表库**: Recharts
- **路由**: React Router DOM v6
- **初始化工具**: vite-init (react-express-ts 模板)
- **后端**: Express@4 + TypeScript (ESM)
- **数据库**: SQLite (better-sqlite3)
- **认证**: JWT (jsonwebtoken)
- **文件上传**: Multer
- **密码**: bcryptjs

## 3. 路由定义

| 路由 | 用途 |
|------|------|
| `/` | 首页仪表盘 — 风险热力图、预警滚动、统计概览 |
| `/projects` | 项目列表页 — 多维度筛选、导出报告 |
| `/projects/create` | 项目创建页 — 等级推算、里程碑预览 |
| `/projects/:id` | 项目详情页 — 任务看板、成本追踪、附件管理 |
| `/alerts` | 预警中心 — 预警列表、通知记录 |

## 4. API 定义

### 4.1 认证 API

```typescript
POST   /api/auth/login          // 用户登录
POST   /api/auth/logout         // 用户登出
GET    /api/auth/me             // 获取当前用户信息
```

### 4.2 项目 API

```typescript
GET    /api/projects             // 获取项目列表(支持筛选)
POST   /api/projects             // 创建项目
GET    /api/projects/:id         // 获取项目详情
PUT    /api/projects/:id         // 更新项目信息
POST   /api/projects/:id/complete-milestone/:milestoneId  // 完成里程碑
GET    /api/projects/suggest-level  // 根据预算和工期推算项目等级
GET    /api/projects/health-report  // 导出季度健康度报告
```

### 4.3 任务 API

```typescript
GET    /api/projects/:id/tasks   // 获取项目任务列表
POST   /api/projects/:id/tasks   // 创建任务
PUT    /api/tasks/:id            // 更新任务状态
POST   /api/tasks/:id/dependency // 设置任务依赖关系
DELETE /api/tasks/:id/dependency/:depId  // 删除依赖关系
```

### 4.4 附件 API

```typescript
GET    /api/projects/:id/attachments       // 获取项目附件列表
POST   /api/projects/:id/attachments       // 上传附件
DELETE /api/attachments/:id                // 删除附件
PUT    /api/attachments/:id/visibility     // 修改附件可见权限
GET    /api/attachments/:id/download       // 下载附件
```

### 4.5 预警 API

```typescript
GET    /api/alerts                // 获取预警列表
GET    /api/alerts/notifications  // 获取通知记录
PUT    /api/alerts/:id/resolve    // 标记预警已处理
```

### 4.6 用户 API

```typescript
GET    /api/users                 // 获取用户列表(管理员)
POST   /api/users                 // 创建用户(管理员)
PUT    /api/users/:id             // 更新用户信息
GET    /api/users/:id/projects    // 获取用户参与的项目
```

## 5. 数据模型

### 5.1 数据模型定义

```mermaid
erDiagram
    User ||--o{ ProjectMember : "参与"
    Project ||--o{ ProjectMember : "包含"
    Project ||--o{ Milestone : "拥有"
    Project ||--o{ Task : "包含"
    Project ||--o{ Attachment : "拥有"
    Project ||--o{ Alert : "触发"
    Milestone ||--o{ Task : "包含"
    Task ||--o{ TaskDependency : "前置"
    Task ||--o{ TaskDependency : "后置"
    User ||--o{ Task : "负责"
    Project ||--o{ ProgressReport : "生成"

    User {
        int id PK
        string username
        string password_hash
        string display_name
        string role
        string email
        string phone
        datetime created_at
    }

    Project {
        int id PK
        string name
        string client_name
        float budget
        int estimated_duration
        string level
        string status
        int project_manager_id FK
        int current_milestone_index
        float actual_cost
        float actual_duration
        datetime start_date
        datetime estimated_end_date
        datetime actual_end_date
        datetime created_at
    }

    ProjectMember {
        int id PK
        int project_id FK
        int user_id FK
        string role_in_project
    }

    Milestone {
        int id PK
        int project_id FK
        string name
        int order_index
        float budget_allocation
        float actual_cost
        string status
        datetime planned_date
        datetime completed_date
    }

    Task {
        int id PK
        int project_id FK
        int milestone_id FK
        string title
        string description
        string module_name
        int assignee_id FK
        string status
        bool is_locked
        int sort_order
        float estimated_hours
        float actual_hours
        datetime due_date
        datetime completed_at
    }

    TaskDependency {
        int id PK
        int task_id FK
        int depends_on_task_id FK
    }

    Attachment {
        int id PK
        int project_id FK
        int uploaded_by FK
        string filename
        string file_path
        string file_type
        string category
        string visibility
        int file_size
        datetime created_at
    }

    Alert {
        int id PK
        int project_id FK
        string type
        string severity
        string message
        bool is_resolved
        datetime triggered_at
        datetime resolved_at
    }

    ProgressReport {
        int id PK
        int project_id FK
        int milestone_id FK
        float budget_variance
        float duration_variance
        string summary
        datetime generated_at
    }
```

### 5.2 数据定义语言

```sql
CREATE TABLE users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    display_name TEXT NOT NULL,
    role TEXT NOT NULL CHECK(role IN ('admin', 'project_manager', 'member', 'client')),
    email TEXT,
    phone TEXT,
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE projects (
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

CREATE TABLE project_members (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id INTEGER REFERENCES projects(id) ON DELETE CASCADE,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    role_in_project TEXT DEFAULT 'member',
    UNIQUE(project_id, user_id)
);

CREATE TABLE milestones (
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

CREATE TABLE tasks (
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

CREATE TABLE task_dependencies (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    task_id INTEGER REFERENCES tasks(id) ON DELETE CASCADE,
    depends_on_task_id INTEGER REFERENCES tasks(id) ON DELETE CASCADE,
    UNIQUE(task_id, depends_on_task_id)
);

CREATE TABLE attachments (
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

CREATE TABLE alerts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id INTEGER REFERENCES projects(id) ON DELETE CASCADE,
    type TEXT NOT NULL CHECK(type IN ('duration', 'cost', 'quality')),
    severity TEXT DEFAULT 'warning' CHECK(severity IN ('info', 'warning', 'critical')),
    message TEXT NOT NULL,
    is_resolved INTEGER DEFAULT 0,
    triggered_at TEXT DEFAULT (datetime('now')),
    resolved_at TEXT
);

CREATE TABLE progress_reports (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id INTEGER REFERENCES projects(id) ON DELETE CASCADE,
    milestone_id INTEGER REFERENCES milestones(id),
    budget_variance REAL,
    duration_variance REAL,
    summary TEXT,
    generated_at TEXT DEFAULT (datetime('now'))
);

-- 索引
CREATE INDEX idx_projects_status ON projects(status);
CREATE INDEX idx_projects_level ON projects(level);
CREATE INDEX idx_projects_client ON projects(client_name);
CREATE INDEX idx_tasks_project ON tasks(project_id);
CREATE INDEX idx_tasks_milestone ON tasks(milestone_id);
CREATE INDEX idx_tasks_assignee ON tasks(assignee_id);
CREATE INDEX idx_tasks_status ON tasks(status);
CREATE INDEX idx_alerts_project ON alerts(project_id);
CREATE INDEX idx_alerts_resolved ON alerts(is_resolved);
CREATE INDEX idx_project_members_user ON project_members(user_id);
CREATE INDEX idx_project_members_project ON project_members(project_id);
```
