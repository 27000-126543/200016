import type { RiskItem } from '@/types';
import { cn } from '@/lib/utils';

interface RiskHeatmapProps {
  data: RiskItem[];
}

function riskColor(value: number): string {
  if (value > 0.7) return 'bg-[#EF4444]';
  if (value > 0.4) return 'bg-[#F59E0B]';
  return 'bg-[#10B981]';
}

function riskLabel(value: number): string {
  if (value > 0.7) return '高风险';
  if (value > 0.4) return '中风险';
  return '低风险';
}

export default function RiskHeatmap({ data }: RiskHeatmapProps) {
  if (data.length === 0) {
    return (
      <div className="glassmorphism-card rounded-xl border border-white/10 p-5">
        <h3 className="mb-4 text-sm font-semibold text-white">风险热力图</h3>
        <p className="text-sm text-slate-500">暂无数据</p>
      </div>
    );
  }

  return (
    <div className="glassmorphism-card rounded-xl border border-white/10 p-5">
      <h3 className="mb-4 text-sm font-semibold text-white">风险热力图</h3>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-slate-400">
              <th className="py-2 pr-4 text-left font-medium">项目</th>
              <th className="px-4 py-2 text-center font-medium">进度风险</th>
              <th className="px-4 py-2 text-center font-medium">成本风险</th>
              <th className="px-4 py-2 text-center font-medium">质量风险</th>
              <th className="pl-4 py-2 text-center font-medium">综合风险</th>
            </tr>
          </thead>
          <tbody>
            {data.map((item) => (
              <tr key={item.project_id} className="border-t border-white/5">
                <td className="py-2.5 pr-4">
                  <span className="font-medium text-white">{item.project_name}</span>
                  <span
                    className={cn(
                      'ml-2 rounded px-1.5 py-0.5 text-xs',
                      item.level === 'large'
                        ? 'bg-[#EF4444]/20 text-[#EF4444]'
                        : item.level === 'medium'
                          ? 'bg-[#F59E0B]/20 text-[#F59E0B]'
                          : 'bg-[#10B981]/20 text-[#10B981]'
                    )}
                  >
                    {item.level === 'large' ? '大型' : item.level === 'medium' ? '中型' : '小型'}
                  </span>
                </td>
                {[
                  { val: item.progress_risk, label: riskLabel(item.progress_risk) },
                  { val: item.cost_risk, label: riskLabel(item.cost_risk) },
                  { val: item.quality_risk, label: riskLabel(item.quality_risk) },
                  { val: item.overall_risk, label: riskLabel(item.overall_risk) },
                ].map((cell, i) => (
                  <td key={i} className="px-4 py-2.5 text-center">
                    <span
                      className={cn(
                        'inline-block min-w-[4rem] rounded px-2 py-1 text-xs font-medium text-white',
                        riskColor(cell.val)
                      )}
                    >
                      {(cell.val * 100).toFixed(0)}%
                    </span>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-3 flex items-center gap-4 text-xs text-slate-400">
        <span className="flex items-center gap-1.5"><span className="inline-block h-2.5 w-2.5 rounded bg-[#10B981]" /> 低风险 (&lt;40%)</span>
        <span className="flex items-center gap-1.5"><span className="inline-block h-2.5 w-2.5 rounded bg-[#F59E0B]" /> 中风险 (40%-70%)</span>
        <span className="flex items-center gap-1.5"><span className="inline-block h-2.5 w-2.5 rounded bg-[#EF4444]" /> 高风险 (&gt;70%)</span>
      </div>
    </div>
  );
}
