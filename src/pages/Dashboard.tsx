import { useEffect } from 'react';
import { useAlertStore } from '@/stores/alertStore';
import { StatCards, RiskHeatmap, OverdueProjects, RecentMilestones, AlertTicker } from '@/components/dashboard';

export default function Dashboard() {
  const {
    dashboardStats,
    riskData,
    overdueProjects,
    recentMilestones,
    alerts,
    fetchDashboard,
    fetchRiskHeatmap,
    fetchOverdue,
    fetchRecentMilestones,
    fetchAlerts,
  } = useAlertStore();

  useEffect(() => {
    fetchDashboard();
    fetchRiskHeatmap();
    fetchOverdue();
    fetchRecentMilestones();
    fetchAlerts();
  }, [fetchDashboard, fetchRiskHeatmap, fetchOverdue, fetchRecentMilestones, fetchAlerts]);

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-white">仪表盘</h1>

      <StatCards stats={dashboardStats} />

      <RiskHeatmap data={riskData} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <OverdueProjects data={overdueProjects} />
        <RecentMilestones data={recentMilestones} />
      </div>

      <AlertTicker alerts={alerts} />
    </div>
  );
}
