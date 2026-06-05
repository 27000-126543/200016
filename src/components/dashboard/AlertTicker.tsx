import type { Alert } from '@/types';
import { AlertTriangle, AlertCircle, Info } from 'lucide-react';
import { cn } from '@/lib/utils';

interface AlertTickerProps {
  alerts: Alert[];
}

const severityConfig = {
  critical: { icon: AlertTriangle, color: 'text-[#EF4444]', bg: 'bg-[#EF4444]' },
  warning: { icon: AlertCircle, color: 'text-[#F59E0B]', bg: 'bg-[#F59E0B]' },
  info: { icon: Info, color: 'text-[#3B82F6]', bg: 'bg-[#3B82F6]' },
};

export default function AlertTicker({ alerts }: AlertTickerProps) {
  const unresolved = alerts.filter((a) => !a.is_resolved);
  if (unresolved.length === 0) return null;

  const tickerContent = unresolved.map((alert, i) => {
    const config = severityConfig[alert.severity];
    return (
      <span key={alert.id} className="inline-flex items-center gap-2 whitespace-nowrap px-6">
        <config.icon size={14} className={config.color} />
        <span className={cn('text-sm', config.color)}>
          [{alert.project_name || `项目${alert.project_id}`}]
        </span>
        <span className="text-sm text-slate-300">{alert.message}</span>
        {i < unresolved.length - 1 && <span className="mx-2 text-slate-600">|</span>}
      </span>
    );
  });

  return (
    <div className="glassmorphism-card overflow-hidden rounded-xl border border-white/10">
      <div className="flex items-center gap-2 border-b border-white/5 px-4 py-2">
        <AlertTriangle size={14} className="text-[#F59E0B]" />
        <span className="text-xs font-medium text-slate-400">实时预警</span>
      </div>
      <div className="relative overflow-hidden py-2">
        <div className="alert-ticker flex">
          <div className="alert-ticker-content flex">{tickerContent}</div>
          <div className="alert-ticker-content flex">{tickerContent}</div>
        </div>
      </div>
    </div>
  );
}
