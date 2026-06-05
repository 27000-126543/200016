import { create } from 'zustand';
import type { Alert, DashboardStats, RiskItem } from '@/types';

interface OverdueProject {
  id: number;
  name: string;
  estimated_end_date: string;
  deviation_percent: number;
}

interface RecentMilestone {
  id: number;
  project_name: string;
  milestone_name: string;
  planned_date: string;
  status: string;
}

interface AlertState {
  alerts: Alert[];
  dashboardStats: DashboardStats | null;
  riskData: RiskItem[];
  overdueProjects: OverdueProject[];
  recentMilestones: RecentMilestone[];
  loading: boolean;
  error: string | null;
  fetchAlerts: () => Promise<void>;
  resolveAlert: (id: number) => Promise<void>;
  fetchDashboard: () => Promise<void>;
  fetchRiskHeatmap: () => Promise<void>;
  fetchOverdue: () => Promise<void>;
  fetchRecentMilestones: () => Promise<void>;
}

const authHeaders = () => ({
  Authorization: `Bearer ${localStorage.getItem('auth_token')}`,
});

export const useAlertStore = create<AlertState>((set, get) => ({
  alerts: [],
  dashboardStats: null,
  riskData: [],
  overdueProjects: [],
  recentMilestones: [],
  loading: false,
  error: null,

  fetchAlerts: async () => {
    try {
      const res = await fetch('/api/alerts', { headers: authHeaders() });
      if (!res.ok) throw new Error('获取预警失败');
      const alerts: Alert[] = await res.json();
      set({ alerts });
    } catch (err: any) {
      set({ error: err.message });
    }
  },

  resolveAlert: async (id: number) => {
    try {
      const res = await fetch(`/api/alerts/${id}/resolve`, {
        method: 'PUT',
        headers: authHeaders(),
      });
      if (!res.ok) throw new Error('解决预警失败');
      set((s) => ({
        alerts: s.alerts.map((a) => (a.id === id ? { ...a, is_resolved: true } : a)),
      }));
    } catch (err: any) {
      set({ error: err.message });
    }
  },

  fetchDashboard: async () => {
    set({ loading: true, error: null });
    try {
      const res = await fetch('/api/dashboard/stats', { headers: authHeaders() });
      if (!res.ok) throw new Error('获取仪表盘数据失败');
      const dashboardStats: DashboardStats = await res.json();
      set({ dashboardStats, loading: false });
    } catch (err: any) {
      set({ loading: false, error: err.message });
    }
  },

  fetchRiskHeatmap: async () => {
    try {
      const res = await fetch('/api/dashboard/risk-heatmap', { headers: authHeaders() });
      if (!res.ok) throw new Error('获取风险热力图失败');
      const riskData: RiskItem[] = await res.json();
      set({ riskData });
    } catch (err: any) {
      set({ error: err.message });
    }
  },

  fetchOverdue: async () => {
    try {
      const res = await fetch('/api/dashboard/overdue', { headers: authHeaders() });
      if (!res.ok) throw new Error('获取延期项目失败');
      const overdueProjects: OverdueProject[] = await res.json();
      set({ overdueProjects });
    } catch (err: any) {
      set({ error: err.message });
    }
  },

  fetchRecentMilestones: async () => {
    try {
      const res = await fetch('/api/dashboard/recent-milestones', { headers: authHeaders() });
      if (!res.ok) throw new Error('获取近期里程碑失败');
      const recentMilestones: RecentMilestone[] = await res.json();
      set({ recentMilestones });
    } catch (err: any) {
      set({ error: err.message });
    }
  },
}));
