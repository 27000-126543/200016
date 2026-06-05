import { useEffect } from 'react';
import { useAlertStore } from '@/stores/alertStore';
import { AlertTriangle, AlertCircle, Info, Clock, CheckCircle2, X } from 'lucide-react';
import { cn } from '@/lib/utils';

const severityConfig = {
  critical: {
    icon: AlertTriangle,
    color: 'text-[#EF4444]',
    bg: 'bg-[#EF4444]/10',
    border: 'border-[#EF4444]/30',
    label: '严重',
  },
  warning: {
    icon: AlertCircle,
    color: 'text-[#F59E0B]',
    bg: 'bg-[#F59E0B]/10',
    border: 'border-[#F59E0B]/30',
    label: '警告',
  },
  info: {
    icon: Info,
    color: 'text-[#3B82F6]',
    bg: 'bg-[#3B82F6]/10',
    border: 'border-[#3B82F6]/30',
    label: '提示',
  },
};

const typeLabels: Record<string, string> = {
  duration: '工期风险',
  cost: '成本风险',
  quality: '质量风险',
};

export default function AlertCenter() {
  const { alerts, fetchAlerts, resolveAlert } = useAlertStore();

  useEffect(() => {
    fetchAlerts();
  }, [fetchAlerts]);

  const unresolved = alerts.filter((a) => !a.is_resolved);
  const resolved = alerts.filter((a) => a.is_resolved);

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-white">预警中心</h1>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <StatCard label="活跃预警" count={unresolved.length} severity="warning" />
        <StatCard
          label="严重预警"
          count={unresolved.filter((a) => a.severity === 'critical').length}
          severity="critical"
        />
        <StatCard
          label="已处理"
          count={resolved.length}
          severity="info"
        />
      </div>

      <div className="glassmorphism-card rounded-xl border border-white/10 p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-white">待处理预警</h2>
          <span className="text-xs text-slate-500">共 {unresolved.length} 条</span>
        </div>

        {unresolved.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12">
            <CheckCircle2 size={48} className="text-[#10B981]" />
            <p className="mt-4 text-sm text-slate-500">暂无待处理预警</p>
          </div>
        ) : (
          <div className="space-y-3">
            {unresolved.map((alert) => {
              const config = severityConfig[alert.severity] || severityConfig.info;
              const Icon = config.icon;
              return (
                <div
                  key={alert.id}
                  className={cn(
                    'flex items-start gap-4 rounded-lg border bg-white/5 p-4 transition-all',
                    config.border
                  )}
                >
                  <div className={cn('flex h-10 w-10 items-center justify-center rounded-lg', config.bg)}>
                    <Icon size={20} className={config.color} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className={cn('text-xs font-medium', config.color)}>
                        {config.label}
                      </span>
                      <span className="text-xs text-slate-500">
                        {typeLabels[alert.type] || alert.type}
                      </span>
                      <span className="text-xs text-slate-500">·</span>
                      <span className="text-xs text-slate-500">
                        {alert.project_name || `项目#${alert.project_id}`}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-white">{alert.message}</p>
                    <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                      <Clock size={12} />
                      {alert.triggered_at}
                    </p>
                  </div>
                  <button
                    onClick={() => resolveAlert(alert.id)}
                    className="shrink-0 rounded-lg bg-[#10B981]/20 px-3 py-1.5 text-xs text-[#10B981] transition-colors hover:bg-[#10B981]/30"
                  >
                    标记已处理
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {resolved.length > 0 && (
        <div className="glassmorphism-card rounded-xl border border-white/10 p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">已处理预警</h2>
            <span className="text-xs text-slate-500">共 {resolved.length} 条</span>
          </div>

          <div className="space-y-2">
            {resolved.slice(0, 10).map((alert) => {
              const config = severityConfig[alert.severity] || severityConfig.info;
              const Icon = config.icon;
              return (
                <div
                  key={alert.id}
                  className="flex items-center gap-4 rounded-lg border border-white/5 bg-white/[0.02] px-4 py-3 opacity-60"
                >
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/5">
                    <CheckCircle2 size={16} className="text-[#10B981]" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="truncate text-sm text-slate-300">{alert.message}</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {alert.triggered_at} → {alert.resolved_at}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({
  label,
  count,
  severity,
}: {
  label: string;
  count: number;
  severity: 'critical' | 'warning' | 'info';
}) {
  const config = severityConfig[severity];
  const Icon = config.icon;

  return (
    <div className={cn('glassmorphism-card rounded-xl border p-5', config.border)}>
      <div className="flex items-center gap-3">
        <div className={cn('flex h-10 w-10 items-center justify-center rounded-lg', config.bg)}>
          <Icon size={20} className={config.color} />
        </div>
        <div>
          <p className="text-xs text-slate-500">{label}</p>
          <p className={cn('text-2xl font-bold', config.color)}>{count}</p>
        </div>
      </div>
    </div>
  );
}
