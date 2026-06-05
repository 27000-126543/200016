import { Flag } from 'lucide-react';

interface RecentMilestone {
  id: number;
  project_name: string;
  milestone_name: string;
  planned_date: string;
  status: string;
}

interface RecentMilestonesProps {
  data: RecentMilestone[];
}

const statusStyles: Record<string, string> = {
  pending: 'bg-slate-500/20 text-slate-400',
  active: 'bg-[#3B82F6]/20 text-[#3B82F6]',
  completed: 'bg-[#10B981]/20 text-[#10B981]',
};

const statusLabels: Record<string, string> = {
  pending: '待开始',
  active: '进行中',
  completed: '已完成',
};

export default function RecentMilestones({ data }: RecentMilestonesProps) {
  return (
    <div className="glassmorphism-card rounded-xl border border-white/10 p-5">
      <h3 className="mb-4 text-sm font-semibold text-white">近期里程碑</h3>
      {data.length === 0 ? (
        <p className="text-sm text-slate-500">暂无里程碑</p>
      ) : (
        <div className="space-y-3">
          {data.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between rounded-lg border border-white/5 bg-white/[0.02] px-4 py-3"
            >
              <div className="flex items-center gap-3">
                <Flag size={16} className="text-[#3B82F6]" />
                <div>
                  <p className="text-sm font-medium text-white">{item.milestone_name}</p>
                  <p className="text-xs text-slate-500">{item.project_name}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-xs text-slate-400">{item.planned_date}</p>
                <span
                  className={`mt-0.5 inline-block rounded px-1.5 py-0.5 text-xs ${
                    statusStyles[item.status] || statusStyles.pending
                  }`}
                >
                  {statusLabels[item.status] || item.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
