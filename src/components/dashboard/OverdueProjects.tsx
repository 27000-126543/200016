import { Clock } from 'lucide-react';
import { Link } from 'react-router-dom';

interface OverdueProject {
  id: number;
  name: string;
  estimated_end_date: string;
  deviation_percent: number;
}

interface OverdueProjectsProps {
  data: OverdueProject[];
}

export default function OverdueProjects({ data }: OverdueProjectsProps) {
  return (
    <div className="glassmorphism-card rounded-xl border border-white/10 p-5">
      <h3 className="mb-4 text-sm font-semibold text-white">延期项目</h3>
      {data.length === 0 ? (
        <p className="text-sm text-slate-500">暂无延期项目</p>
      ) : (
        <div className="space-y-3">
          {data.map((item) => (
            <Link
              key={item.id}
              to={`/projects/${item.id}`}
              className="flex items-center justify-between rounded-lg border border-white/5 bg-white/[0.02] px-4 py-3 transition-colors hover:bg-white/5"
            >
              <div className="flex items-center gap-3">
                <Clock size={16} className="text-[#EF4444]" />
                <div>
                  <p className="text-sm font-medium text-white">{item.name}</p>
                  <p className="text-xs text-slate-500">
                    计划结束: {item.estimated_end_date}
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-[#EF4444]/15 px-2.5 py-0.5 text-xs font-semibold text-[#EF4444]">
                +{item.deviation_percent.toFixed(0)}%
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
