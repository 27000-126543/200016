import type { DashboardStats } from '@/types';
import { Briefcase, Activity, CheckCircle, AlertTriangle } from 'lucide-react';

interface StatCardsProps {
  stats: DashboardStats | null;
}

const cards = [
  { key: 'total_projects' as const, label: '项目总数', icon: Briefcase, color: 'from-[#3B82F6] to-[#06B6D4]' },
  { key: 'active_projects' as const, label: '进行中', icon: Activity, color: 'from-[#10B981] to-[#06B6D4]' },
  { key: 'completed_projects' as const, label: '已完成', icon: CheckCircle, color: 'from-[#3B82F6] to-[#8B5CF6]' },
  { key: 'alerting_projects' as const, label: '预警项目', icon: AlertTriangle, color: 'from-[#F59E0B] to-[#EF4444]' },
];

export default function StatCards({ stats }: StatCardsProps) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((card) => (
        <div
          key={card.key}
          className="glassmorphism-card group rounded-xl border border-white/10 p-5 transition-all hover:border-white/20"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-400">{card.label}</p>
              <p className="mt-1 text-2xl font-bold text-white">
                {stats ? stats[card.key] : '-'}
              </p>
            </div>
            <div
              className={`flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br ${card.color} opacity-80 shadow-lg`}
            >
              <card.icon size={20} className="text-white" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
