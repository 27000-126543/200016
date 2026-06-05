export type UserRole = 'admin' | 'project_manager' | 'member' | 'client';
export type ProjectLevel = 'large' | 'medium' | 'small';
export type ProjectStatus = 'planning' | 'active' | 'paused' | 'completed' | 'cancelled';
export type TaskStatus = 'todo' | 'in_progress' | 'completed' | 'locked';
export type MilestoneStatus = 'pending' | 'active' | 'completed';
export type AlertType = 'duration' | 'cost' | 'quality';
export type AlertSeverity = 'info' | 'warning' | 'critical';
export type AttachmentCategory = 'contract' | 'design' | 'acceptance' | 'other';
export type AttachmentVisibility = 'team' | 'client';

export interface User {
  id: number;
  username: string;
  display_name: string;
  role: UserRole;
  email: string;
  phone: string;
  created_at: string;
}

export interface Project {
  id: number;
  name: string;
  client_name: string;
  budget: number;
  estimated_duration: number;
  level: ProjectLevel;
  status: ProjectStatus;
  project_manager_id: number;
  current_milestone_index: number;
  actual_cost: number;
  actual_duration: number;
  start_date: string;
  estimated_end_date: string;
  actual_end_date: string;
  created_at: string;
  manager_name?: string;
  progress?: number;
  risk_score?: { progress: number; cost: number; quality: number };
}

export interface ProjectMember {
  id: number;
  project_id: number;
  user_id: number;
  role_in_project: string;
  user?: User;
}

export interface Milestone {
  id: number;
  project_id: number;
  name: string;
  order_index: number;
  budget_allocation: number;
  actual_cost: number;
  status: MilestoneStatus;
  planned_date: string;
  completed_date: string;
}

export interface Task {
  id: number;
  project_id: number;
  milestone_id: number;
  title: string;
  description: string;
  module_name: string;
  assignee_id: number;
  status: TaskStatus;
  is_locked: boolean;
  sort_order: number;
  estimated_hours: number;
  actual_hours: number;
  due_date: string;
  completed_at: string;
  assignee_name?: string;
  dependencies?: TaskDependency[];
}

export interface TaskDependency {
  id: number;
  task_id: number;
  depends_on_task_id: number;
}

export interface Attachment {
  id: number;
  project_id: number;
  uploaded_by: number;
  filename: string;
  file_path: string;
  file_type: string;
  category: AttachmentCategory;
  visibility: AttachmentVisibility;
  file_size: number;
  created_at: string;
  uploader_name?: string;
}

export interface Alert {
  id: number;
  project_id: number;
  type: AlertType;
  severity: AlertSeverity;
  message: string;
  is_resolved: boolean;
  triggered_at: string;
  resolved_at: string;
  project_name?: string;
}

export interface ProgressReport {
  id: number;
  project_id: number;
  milestone_id: number;
  budget_variance: number;
  duration_variance: number;
  summary: string;
  generated_at: string;
}

export interface DashboardStats {
  total_projects: number;
  active_projects: number;
  completed_projects: number;
  alerting_projects: number;
}

export interface RiskItem {
  project_id: number;
  project_name: string;
  level: ProjectLevel;
  progress_risk: number;
  cost_risk: number;
  quality_risk: number;
  overall_risk: number;
}
