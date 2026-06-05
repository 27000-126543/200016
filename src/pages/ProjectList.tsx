import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Filter, Download, Grid, List, TrendingUp, Clock, Users, Building2 } from 'lucide-react';
import { useProjectStore } from '@/stores/projectStore';
import { cn } from '@/lib/utils';
import type { Project } from '@/types';

const levelLabels: Record<string, { label: string; color: string }> = {
  large: { label: '大型', color: 'bg-[#EF4444]/20 text-[#EF4444] border-[#EF4444]/30' },
  medium: { label: '中型', color: 'bg-[#F59E0B]/20 text-[#F59E0B] border-[#F59E0B]/30' },
  small: { label: '小型', color: 'bg-[#10B981]/20 text-[#10B981] border-[#10B981]/30' },
};

const statusLabels: Record<string, { label: string; color: string }> = {
  planning: { label: '规划中', color: 'bg-slate-500/20 text-slate-400' },
  active: { label: '进行中', color: 'bg-[#3B82F6]/20 text-[#3B82F6]' },
  paused: { label: '暂停', color: 'bg-[#F59E0B]/20 text-[#F59E0B]' },
  completed: { label: '已完成', color: 'bg-[#10B981]/20 text-[#10B981]' },
  cancelled: { label: '已取消', color: 'bg-[#EF4444]/20 text-[#EF4444]' },
};

export default function ProjectList() {
  const { projects, fetchProjects, filters, setFilters, loading, error, exportQuarterlyReport } = useProjectStore();
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [showFilters, setShowFilters] = useState(false);
  const [searchText, setSearchText] = useState('');

  useEffect(() => {
    fetchProjects(filters);
  }, [fetchProjects, filters]);

  const handleSearch = () => {
    setFilters({ ...filters, search: searchText || undefined });
  };

  const handleExport = () => {
    exportQuarterlyReport();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-white">项目管理</h1>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setViewMode(viewMode === 'grid' ? 'list' : 'grid')}
            className="rounded-lg border border-white/10 bg-white/5 p-2 text-slate-400 transition-colors hover:text-white"
          >
            {viewMode === 'grid' ? <List size={18} /> : <Grid size={18} />}
          </button>
          <button
            onClick={handleExport}
            className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-300 transition-colors hover:text-white"
          >
            <Download size={16} />
            导出报告
          </button>
          <Link
            to="/projects/create"
            className="flex items-center gap-2 rounded-lg bg-gradient-to-r from-[#3B82F6] to-[#06B6D4] px-4 py-2 text-sm font-medium text-white shadow-lg shadow-[#3B82F6]/25 transition-all hover:shadow-[#3B82F6]/40"
          >
            <Plus size={16} />
            创建项目
          </Link>
        </div>
      </div>

      <div className="glassmorphism-card rounded-xl border border-white/10 p-4">
        <div className="flex flex-wrap items-center gap-4">
          <div className="relative flex-1 min-w-[200px]">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              placeholder="搜索项目名称或客户..."
              className="w-full rounded-lg border border-white/10 bg-white/5 py-2 pl-9 pr-4 text-sm text-white placeholder-slate-500 outline-none transition-colors focus:border-[#3B82F6] focus:ring-1 focus:ring-[#3B82F6]/50"
            />
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={cn(
              'flex items-center gap-2 rounded-lg border px-3 py-2 text-sm transition-colors',
              showFilters
                ? 'border-[#3B82F6] bg-[#3B82F6]/10 text-[#3B82F6]'
                : 'border-white/10 bg-white/5 text-slate-300 hover:text-white'
            )}
          >
            <Filter size={16} />
            筛选
          </button>
          <select
            value={filters.status || ''}
            onChange={(e) => setFilters({ ...filters, status: (e.target.value as any) || undefined })}
            className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white outline-none"
          >
            <option value="">全部状态</option>
            <option value="planning">规划中</option>
            <option value="active">进行中</option>
            <option value="paused">暂停</option>
            <option value="completed">已完成</option>
            <option value="cancelled">已取消</option>
          </select>
          <select
            value={filters.level || ''}
            onChange={(e) => setFilters({ ...filters, level: (e.target.value as any) || undefined })}
            className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white outline-none"
          >
            <option value="">全部等级</option>
            <option value="large">大型</option>
            <option value="medium">中型</option>
            <option value="small">小型</option>
          </select>
        </div>

        {showFilters && (
          <div className="mt-4 flex flex-wrap gap-3 border-t border-white/10 pt-4">
            <div className="w-full md:w-auto">
              <label className="mb-1 block text-xs text-slate-400">客户名称</label>
              <div className="flex items-center gap-2">
                <Building2 size={14} className="text-slate-500" />
                <input
                  type="text"
                  placeholder="输入客户名称..."
                  value={filters.clientName || ''}
                  onChange={(e) => setFilters({ ...filters, clientName: e.target.value || undefined })}
                  className="flex-1 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-sm text-white outline-none"
                />
              </div>
            </div>
            <div className="w-full md:w-auto">
              <label className="mb-1 block text-xs text-slate-400">项目经理</label>
              <div className="flex items-center gap-2">
                <Users size={14} className="text-slate-500" />
                <select
                  value={filters.managerId || ''}
                  onChange={(e) => setFilters({ ...filters, managerId: e.target.value ? Number(e.target.value) : undefined })}
                  className="flex-1 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-sm text-white outline-none"
                >
                  <option value="">全部</option>
                  <option value="1">系统管理员</option>
                  <option value="2">张三</option>
                </select>
              </div>
            </div>
            <div className="flex w-full items-end gap-2 md:w-auto">
              <button
                onClick={() => fetchProjects(filters)}
                className="rounded-lg bg-[#3B82F6]/20 px-4 py-1.5 text-sm text-[#3B82F6] transition-colors hover:bg-[#3B82F6]/30"
              >
                应用筛选
              </button>
            </div>
            
            {(filters.status || filters.level || filters.search || filters.clientName || filters.managerId) && (
              <div className="mt-2 flex w-full flex-wrap gap-2 border-t border-white/5 pt-3">
                {filters.status && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#3B82F6]/20 px-3 py-1 text-xs text-[#3B82F6]">
                    状态: {statusLabels[filters.status]?.label}
                    <button onClick={() => setFilters({ ...filters, status: undefined })} className="ml-1 hover:text-white">×</button>
                  </span>
                )}
                {filters.level && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#3B82F6]/20 px-3 py-1 text-xs text-[#3B82F6]">
                    等级: {levelLabels[filters.level]?.label}
                    <button onClick={() => setFilters({ ...filters, level: undefined })} className="ml-1 hover:text-white">×</button>
                  </span>
                )}
                {filters.search && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#3B82F6]/20 px-3 py-1 text-xs text-[#3B82F6]">
                    搜索: {filters.search}
                    <button onClick={() => { setSearchText(''); setFilters({ ...filters, search: undefined }); }} className="ml-1 hover:text-white">×</button>
                  </span>
                )}
                {filters.clientName && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#3B82F6]/20 px-3 py-1 text-xs text-[#3B82F6]">
                    客户: {filters.clientName}
                    <button onClick={() => setFilters({ ...filters, clientName: undefined })} className="ml-1 hover:text-white">×</button>
                  </span>
                )}
                {filters.managerId && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#3B82F6]/20 px-3 py-1 text-xs text-[#3B82F6]">
                    经理: {filters.managerId === 1 ? '系统管理员' : '张三'}
                    <button onClick={() => setFilters({ ...filters, managerId: undefined })} className="ml-1 hover:text-white">×</button>
                  </span>
                )}
                <button
                  onClick={() => { setFilters({}); setSearchText(''); fetchProjects({}); }}
                  className="text-xs text-slate-400 hover:text-white"
                >
                  清除全部
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {error && (
        <div className="rounded-lg bg-[#EF4444]/10 px-4 py-3 text-sm text-[#EF4444]">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#3B82F6] border-t-transparent" />
        </div>
      ) : projects.length === 0 ? (
        <div className="glassmorphism-card flex flex-col items-center justify-center rounded-xl border border-white/10 py-20">
          <TrendingUp size={48} className="text-slate-600" />
          <p className="mt-4 text-sm text-slate-500">暂无项目数据</p>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {projects.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </div>
      ) : (
        <div className="glassmorphism-card overflow-hidden rounded-xl border border-white/10">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/10 text-left text-slate-400">
                <th className="px-4 py-3 font-medium">项目名称</th>
                <th className="px-4 py-3 font-medium">客户</th>
                <th className="px-4 py-3 font-medium">等级</th>
                <th className="px-4 py-3 font-medium">状态</th>
                <th className="px-4 py-3 font-medium">进度</th>
                <th className="px-4 py-3 font-medium">预算</th>
                <th className="px-4 py-3 font-medium">负责人</th>
              </tr>
            </thead>
            <tbody>
              {projects.map((project) => (
                <tr
                  key={project.id}
                  className="border-b border-white/5 transition-colors hover:bg-white/5 cursor-pointer"
                  onClick={() => window.location.href = `/projects/${project.id}`}
                >
                  <td className="px-4 py-3 font-medium text-white">{project.name}</td>
                  <td className="px-4 py-3 text-slate-400">{project.client_name}</td>
                  <td className="px-4 py-3">
                    <span className={cn('rounded px-2 py-0.5 text-xs border', levelLabels[project.level]?.color)}>
                      {levelLabels[project.level]?.label}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={cn('rounded px-2 py-0.5 text-xs', statusLabels[project.status]?.color)}>
                      {statusLabels[project.status]?.label}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="h-1.5 w-24 rounded-full bg-white/10">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#3B82F6] to-[#06B6D4]"
                          style={{ width: `${project.progress || 0}%` }}
                        />
                      </div>
                      <span className="text-xs text-slate-400">{project.progress || 0}%</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-400">¥{project.budget}万</td>
                  <td className="px-4 py-3 text-slate-400">{project.manager_name || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function ProjectCard({ project }: { project: Project }) {
  const level = levelLabels[project.level] || levelLabels.small;
  const status = statusLabels[project.status] || statusLabels.planning;

  return (
    <Link
      to={`/projects/${project.id}`}
      className="glassmorphism-card group rounded-xl border border-white/10 p-5 transition-all hover:border-[#3B82F6]/50 hover:shadow-lg hover:shadow-[#3B82F6]/5"
    >
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <h3 className="truncate font-semibold text-white group-hover:text-[#3B82F6] transition-colors">
            {project.name}
          </h3>
          <p className="mt-1 text-xs text-slate-500">{project.client_name}</p>
        </div>
        <span className={cn('ml-2 rounded px-2 py-0.5 text-xs border shrink-0', level.color)}>
          {level.label}
        </span>
      </div>

      <div className="mt-4 flex items-center gap-4 text-xs text-slate-400">
        <span className={cn('rounded px-2 py-0.5', status.color)}>{status.label}</span>
        <span className="flex items-center gap-1">
          <Clock size={12} />
          {project.estimated_duration}个月
        </span>
        <span>¥{project.budget}万</span>
      </div>

      <div className="mt-4">
        <div className="mb-1.5 flex justify-between text-xs">
          <span className="text-slate-400">项目进度</span>
          <span className="font-medium text-white">{project.progress || 0}%</span>
        </div>
        <div className="h-1.5 rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#3B82F6] to-[#06B6D4]"
            style={{ width: `${project.progress || 0}%` }}
          />
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-white/5 pt-3">
        <div className="flex items-center gap-2">
          <div className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-[#3B82F6] to-[#06B6D4] text-xs font-bold text-white">
            {project.manager_name?.[0] || '?'}
          </div>
          <span className="text-xs text-slate-400">{project.manager_name || '未分配'}</span>
        </div>
      </div>
    </Link>
  );
}
