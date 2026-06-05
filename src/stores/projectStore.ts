import { create } from 'zustand';
import type { Project, Milestone, Task, ProjectLevel, ProjectStatus, Attachment } from '@/types';

interface ProjectFilters {
  status?: ProjectStatus;
  level?: ProjectLevel;
  search?: string;
  clientName?: string;
  managerId?: number;
}

interface ProjectState {
  projects: Project[];
  currentProject: Project | null;
  milestones: Milestone[];
  tasks: Task[];
  attachments: Attachment[];
  filters: ProjectFilters;
  loading: boolean;
  error: string | null;
  fetchProjects: (filters?: ProjectFilters) => Promise<void>;
  fetchProject: (id: number) => Promise<void>;
  fetchAttachments: (id: number) => Promise<void>;
  createProject: (data: Partial<Project>) => Promise<void>;
  completeMilestone: (projectId: number, milestoneId: number) => Promise<void>;
  suggestLevel: (budget: number, duration: number) => ProjectLevel;
  exportHealthReport: (projectId: number) => Promise<void>;
  exportQuarterlyReport: () => Promise<void>;
  setFilters: (filters: ProjectFilters) => void;
}

export const useProjectStore = create<ProjectState>((set, get) => ({
  projects: [],
  currentProject: null,
  milestones: [],
  tasks: [],
  attachments: [],
  filters: {},
  loading: false,
  error: null,

  fetchProjects: async (filters?: ProjectFilters) => {
    set({ loading: true, error: null });
    try {
      const params = new URLSearchParams();
      const f = filters || get().filters;
      if (f.status) params.set('status', f.status);
      if (f.level) params.set('level', f.level);
      if (f.search) params.set('search', f.search);
      if (f.clientName) params.set('clientName', f.clientName);
      if (f.managerId) params.set('managerId', String(f.managerId));
      const qs = params.toString();
      const res = await fetch(`/api/projects${qs ? `?${qs}` : ''}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('auth_token')}` },
      });
      if (!res.ok) throw new Error('获取项目列表失败');
      const projects: Project[] = await res.json();
      set({ projects, loading: false });
    } catch (err: any) {
      set({ loading: false, error: err.message });
    }
  },

  fetchProject: async (id: number) => {
    set({ loading: true, error: null });
    try {
      const headers = { Authorization: `Bearer ${localStorage.getItem('auth_token')}` };
      const [projRes, msRes, taskRes] = await Promise.all([
        fetch(`/api/projects/${id}`, { headers }),
        fetch(`/api/projects/${id}/milestones`, { headers }),
        fetch(`/api/projects/${id}/tasks`, { headers }),
      ]);
      if (!projRes.ok) throw new Error('获取项目详情失败');
      const currentProject: Project = await projRes.json();
      const milestones: Milestone[] = msRes.ok ? await msRes.json() : [];
      const tasks: Task[] = taskRes.ok ? await taskRes.json() : [];
      set({ currentProject, milestones, tasks, loading: false });
    } catch (err: any) {
      set({ loading: false, error: err.message });
    }
  },

  fetchAttachments: async (id: number) => {
    try {
      const res = await fetch(`/api/projects/${id}/attachments`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('auth_token')}` },
      });
      if (res.ok) {
        const attachments: Attachment[] = await res.json();
        set({ attachments });
      }
    } catch (err: any) {
      console.error('获取附件失败', err);
    }
  },

  createProject: async (data: Partial<Project>) => {
    set({ loading: true, error: null });
    try {
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('auth_token')}`,
        },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || '创建项目失败');
      }
      const project: Project = await res.json();
      set((s) => ({ projects: [...s.projects, project], loading: false }));
    } catch (err: any) {
      set({ loading: false, error: err.message });
    }
  },

  completeMilestone: async (projectId: number, milestoneId: number) => {
    try {
      const res = await fetch(`/api/projects/${projectId}/milestones/${milestoneId}/complete`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${localStorage.getItem('auth_token')}` },
      });
      if (!res.ok) throw new Error('完成里程碑失败');
      await get().fetchProject(projectId);
    } catch (err: any) {
      set({ error: err.message });
    }
  },

  suggestLevel: (budget: number, duration: number): ProjectLevel => {
    if (budget > 500 || duration > 12) return 'large';
    if (budget > 100 || duration > 6) return 'medium';
    return 'small';
  },

  exportHealthReport: async (projectId: number) => {
    try {
      const res = await fetch(`/api/projects/${projectId}/health-report`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('auth_token')}` },
      });
      if (!res.ok) throw new Error('导出报告失败');
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `project-${projectId}-health-report.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (err: any) {
      set({ error: err.message });
    }
  },

  exportQuarterlyReport: async () => {
    try {
      const projects = get().projects;
      if (projects.length === 0) return;
      const escape = (val: any) => {
        const s = String(val ?? '');
        return s.includes(',') || s.includes('"') || s.includes('\n')
          ? `"${s.replace(/"/g, '""')}"`
          : s;
      };
      const headers = ['项目名称', '客户', '等级', '状态', '进度', '预算(万)', '实际成本(万)', '工期(月)', '已用时(月)', '项目经理'];
      const levelMap: Record<string, string> = { large: '大型', medium: '中型', small: '小型' };
      const statusMap: Record<string, string> = { planning: '规划中', active: '进行中', paused: '暂停', completed: '已完成', cancelled: '已取消' };
      const rows = projects.map(p => [
        escape(p.name),
        escape(p.client_name),
        escape(levelMap[p.level] || p.level),
        escape(statusMap[p.status] || p.status),
        escape(`${p.progress || 0}%`),
        escape(p.budget ?? 0),
        escape(p.actual_cost ?? 0),
        escape(p.estimated_duration ?? 0),
        escape(p.actual_duration ?? 0),
        escape((p as any).manager_name || '-'),
      ]);
      const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
      const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `季度项目健康度报告-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (err: any) {
      set({ error: err.message });
    }
  },

  setFilters: (filters: ProjectFilters) => set({ filters }),
}));
