import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Gauge, Clock, DollarSign, Building2, Users, Sparkles, CheckCircle2, X, ChevronRight } from 'lucide-react';
import { useProjectStore } from '@/stores/projectStore';
import { cn } from '@/lib/utils';
import type { Milestone, ProjectLevel } from '@/types';

const levelInfo: Record<ProjectLevel, { label: string; color: string; border: string; bg: string; desc: string; size: string }> = {
  large: { label: '大型项目', color: 'text-[#EF4444]', border: 'border-[#EF4444]/50', bg: 'bg-[#EF4444]/10', desc: '预算>500万 或 工期>12个月', size: '8个里程碑节点' },
  medium: { label: '中型项目', color: 'text-[#F59E0B]', border: 'border-[#F59E0B]/50', bg: 'bg-[#F59E0B]/10', desc: '预算100-500万 或 工期6-12个月', size: '5个里程碑节点' },
  small: { label: '小型项目', color: 'text-[#10B981]', border: 'border-[#10B981]/50', bg: 'bg-[#10B981]/10', desc: '预算<100万 且 工期<6个月', size: '3个里程碑节点' },
};

const milestoneNames: Record<ProjectLevel, string[]> = {
  large: ['需求分析', '方案设计', '详细设计', '开发', '集成测试', 'UAT', '试运行', '验收'],
  medium: ['需求分析', '设计开发', '测试', '试运行', '验收'],
  small: ['需求确认', '开发测试', '验收'],
};

export default function ProjectCreate() {
  const navigate = useNavigate();
  const { createProject, loading, error } = useProjectStore();

  const [name, setName] = useState('');
  const [clientName, setClientName] = useState('');
  const [budget, setBudget] = useState('');
  const [estimatedDuration, setEstimatedDuration] = useState('');
  const [suggestedLevel, setSuggestedLevel] = useState<ProjectLevel | null>(null);
  const [selectedLevel, setSelectedLevel] = useState<ProjectLevel | null>(null);
  const [projectManagerId, setProjectManagerId] = useState('');
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [showLevelConfirm, setShowLevelConfirm] = useState(false);
  const [step, setStep] = useState(1);

  useEffect(() => {
    const b = parseFloat(budget);
    const d = parseInt(estimatedDuration);
    if (!isNaN(b) && !isNaN(d) && b > 0 && d > 0) {
      let level: ProjectLevel = 'small';
      if (b > 500 || d > 12) level = 'large';
      else if (b > 100 || d > 6) level = 'medium';
      setSuggestedLevel(level);
      if (!selectedLevel) {
        setSelectedLevel(level);
      }
    }
  }, [budget, estimatedDuration, selectedLevel]);

  useEffect(() => {
    if (selectedLevel) {
      const ms = milestoneNames[selectedLevel].map((name, i) => ({
        id: i + 1,
        project_id: 0,
        name,
        order_index: i,
        budget_allocation: parseFloat(budget || '0') * [20, 40, 40][i % 3] / 100,
        actual_cost: 0,
        status: 'pending' as const,
        planned_date: '',
        completed_date: ''
      }));
      setMilestones(ms);
    }
  }, [selectedLevel, budget]);

  const handleCalculateLevel = () => {
    const b = parseFloat(budget);
    const d = parseInt(estimatedDuration);
    if (isNaN(b) || isNaN(d) || b <= 0 || d <= 0) return;
    let level: ProjectLevel = 'small';
    if (b > 500 || d > 12) level = 'large';
    else if (b > 100 || d > 6) level = 'medium';
    setSelectedLevel(level);
    setSuggestedLevel(level);
    setShowLevelConfirm(true);
  };

  const handleConfirmLevel = () => {
    setShowLevelConfirm(false);
    setStep(2);
  };

  const handleSubmit = async () => {
    if (!name || !clientName || !budget || !estimatedDuration || !selectedLevel) return;

    await createProject({
      name,
      client_name: clientName,
      budget: parseFloat(budget),
      estimated_duration: parseInt(estimatedDuration),
      level: selectedLevel,
      project_manager_id: parseInt(projectManagerId) || 2,
    });

    if (!error) {
      navigate('/projects');
    }
  };

  const levelScore = () => {
    const b = parseFloat(budget) || 0;
    const d = parseInt(estimatedDuration) || 0;
    return Math.min(Math.round(((b / 600) * 50 + (d / 14) * 50)), 100);
  };

  const finalLevel = selectedLevel || suggestedLevel;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-center gap-3">
        <Link to="/projects" className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-white/10 hover:text-white">
          <ArrowLeft size={20} />
        </Link>
        <h1 className="text-xl font-bold text-white">创建项目</h1>
      </div>

      <div className="flex items-center justify-center gap-4">
        {[1, 2].map((s) => (
          <div key={s} className="flex items-center gap-2">
            <div
              className={cn(
                'flex h-8 w-8 items-center justify-center rounded-full border-2 text-sm font-medium transition-colors',
                step >= s
                  ? 'border-[#3B82F6] bg-[#3B82F6] text-white'
                  : 'border-white/20 text-slate-500'
              )}
            >
              {step > s ? <CheckCircle2 size={16} /> : s}
            </div>
            <span className={cn('text-sm', step >= s ? 'text-white' : 'text-slate-500')}>
              {s === 1 ? '基本信息' : '确认创建'}
            </span>
            {s < 2 && <div className={cn('h-0.5 w-16', step > s ? 'bg-[#3B82F6]' : 'bg-white/10')} />}
          </div>
        ))}
      </div>

      {error && (
        <div className="rounded-lg bg-[#EF4444]/10 px-4 py-3 text-sm text-[#EF4444]">
          {error}
        </div>
      )}

      {step === 1 ? (
        <div className="glassmorphism-card space-y-6 rounded-xl border border-white/10 p-6">
          <h2 className="text-lg font-semibold text-white">项目基本信息</h2>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div className="md:col-span-2">
              <label className="mb-1.5 block text-sm font-medium text-slate-300">
                项目名称
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition-colors focus:border-[#3B82F6] focus:ring-1 focus:ring-[#3B82F6]/50"
                placeholder="请输入项目名称"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-300">
                <Building2 size={14} className="mb-0.5 mr-1 inline" />
                客户名称
              </label>
              <input
                type="text"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition-colors focus:border-[#3B82F6] focus:ring-1 focus:ring-[#3B82F6]/50"
                placeholder="请输入客户名称"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-300">
                <Users size={14} className="mb-0.5 mr-1 inline" />
                项目经理
              </label>
              <select
                value={projectManagerId}
                onChange={(e) => setProjectManagerId(e.target.value)}
                className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white outline-none transition-colors focus:border-[#3B82F6] focus:ring-1 focus:ring-[#3B82F6]/50"
              >
                <option value="">请选择项目经理</option>
                <option value="2">张三 (项目经理)</option>
                <option value="1">系统管理员</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-300">
                <DollarSign size={14} className="mb-0.5 mr-1 inline" />
                预算金额 (万元)
              </label>
              <input
                type="number"
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition-colors focus:border-[#3B82F6] focus:ring-1 focus:ring-[#3B82F6]/50"
                placeholder="请输入预算金额"
                min="1"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-300">
                <Clock size={14} className="mb-0.5 mr-1 inline" />
                预估工期 (月)
              </label>
              <input
                type="number"
                value={estimatedDuration}
                onChange={(e) => setEstimatedDuration(e.target.value)}
                className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition-colors focus:border-[#3B82F6] focus:ring-1 focus:ring-[#3B82F6]/50"
                placeholder="请输入预估工期"
                min="1"
                max="36"
              />
            </div>
          </div>

          {finalLevel && (
            <div className="space-y-4 border-t border-white/10 pt-4">
              <div className="flex items-center gap-2">
                <Sparkles size={16} className="text-[#3B82F6]" />
                <h3 className="text-sm font-medium text-slate-300">系统推荐项目等级</h3>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {(['small', 'medium', 'large'] as ProjectLevel[]).map((level) => {
                  const info = levelInfo[level];
                  const isSelected = finalLevel === level;
                  return (
                    <button
                      key={level}
                      onClick={() => setSelectedLevel(level)}
                      className={cn(
                        'rounded-xl border-2 p-4 text-left transition-all',
                        isSelected
                          ? `${info.border} ${info.bg} shadow-lg`
                          : 'border-white/10 bg-white/5 hover:border-white/20'
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <span className={cn('text-sm font-semibold', info.color)}>
                          {info.label}
                        </span>
                        {isSelected && <CheckCircle2 size={18} className="text-[#3B82F6]" />}
                      </div>
                      <p className="mt-2 text-xs text-slate-500">{info.desc}</p>
                      <p className="mt-1 text-xs text-slate-400">{info.size}</p>
                    </button>
                  );
                })}
              </div>

              <div className="mt-4 flex items-center gap-6 rounded-lg bg-white/5 p-4">
                <div className="relative">
                  <Gauge size={56} className="text-slate-600" />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-lg font-bold text-white">{levelScore()}%</span>
                  </div>
                </div>
                <div>
                  <p className="text-sm text-slate-400">综合评分</p>
                  <p className="text-xs text-slate-500 mt-1">
                    基于预算{budget && ` ¥${budget}万`} 和 工期{estimatedDuration && ` ${estimatedDuration}个月`} 推算
                  </p>
                </div>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-3 pt-4">
            <Link
              to="/projects"
              className="rounded-lg border border-white/10 px-5 py-2.5 text-sm text-slate-300 transition-colors hover:bg-white/5"
            >
              取消
            </Link>
            <button
              onClick={handleCalculateLevel}
              disabled={!budget || !estimatedDuration || !finalLevel}
              className="rounded-lg bg-gradient-to-r from-[#3B82F6] to-[#06B6D4] px-5 py-2.5 text-sm font-medium text-white shadow-lg shadow-[#3B82F6]/25 transition-all hover:shadow-[#3B82F6]/40 disabled:opacity-50"
            >
              推算项目等级
            </button>
          </div>
        </div>
      ) : (
        <div className="glassmorphism-card space-y-6 rounded-xl border border-white/10 p-6">
          <h2 className="text-lg font-semibold text-white">确认项目信息</h2>

          <div className="rounded-lg bg-white/5 p-4">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-slate-500">项目名称</span>
                <p className="mt-1 font-medium text-white">{name}</p>
              </div>
              <div>
                <span className="text-slate-500">客户名称</span>
                <p className="mt-1 font-medium text-white">{clientName}</p>
              </div>
              <div>
                <span className="text-slate-500">预算金额</span>
                <p className="mt-1 font-medium text-white">¥{budget}万元</p>
              </div>
              <div>
                <span className="text-slate-500">预估工期</span>
                <p className="mt-1 font-medium text-white">{estimatedDuration}个月</p>
              </div>
              <div>
                <span className="text-slate-500">项目等级</span>
                <p className={cn('mt-1 font-medium', finalLevel && levelInfo[finalLevel].color)}>
                  {finalLevel && levelInfo[finalLevel].label}
                </p>
              </div>
              <div>
                <span className="text-slate-500">项目经理</span>
                <p className="mt-1 font-medium text-white">
                  {projectManagerId === '2' ? '张三' : projectManagerId === '1' ? '系统管理员' : '未选择'}
                </p>
              </div>
            </div>
          </div>

          <div>
            <h3 className="mb-3 text-sm font-medium text-slate-300">里程碑模板</h3>
            <div className="relative">
              <div className="flex items-center gap-2 overflow-x-auto pb-2">
                {milestones.map((ms, i) => (
                  <div key={ms.id} className="flex shrink-0 items-center">
                    <div className="flex flex-col items-center">
                      <div className={cn(
                        'flex h-10 w-10 items-center justify-center rounded-full text-sm font-medium',
                        'border-2 border-[#3B82F6] bg-[#3B82F6]/20 text-[#3B82F6]'
                      )}>
                        {i + 1}
                      </div>
                      <p className="mt-2 w-20 truncate text-center text-xs text-slate-400">{ms.name}</p>
                      <p className="text-[10px] text-slate-500">¥{ms.budget_allocation.toFixed(1)}万</p>
                    </div>
                    {i < milestones.length - 1 && (
                      <div className="mx-1 h-0.5 w-8 rounded bg-[#3B82F6]/30" />
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
            <button
              onClick={() => setStep(1)}
              className="rounded-lg border border-white/10 px-5 py-2.5 text-sm text-slate-300 transition-colors hover:bg-white/5"
            >
              上一步
            </button>
            <button
              onClick={handleSubmit}
              disabled={loading}
              className="rounded-lg bg-gradient-to-r from-[#3B82F6] to-[#06B6D4] px-5 py-2.5 text-sm font-medium text-white shadow-lg shadow-[#3B82F6]/25 transition-all hover:shadow-[#3B82F6]/40 disabled:opacity-50"
            >
              {loading ? '创建中...' : '创建项目'}
            </button>
          </div>
        </div>
      )}

      {showLevelConfirm && finalLevel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm" onClick={(e) => { if (e.target === e.currentTarget) setShowLevelConfirm(false); }}>
          <div className="w-full max-w-md rounded-xl border border-white/20 bg-slate-900 p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-white">项目等级推算结果</h3>
              <button
                onClick={() => setShowLevelConfirm(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-4">
              <div className={cn(
                'rounded-xl border-2 p-4',
                levelInfo[finalLevel].border,
                levelInfo[finalLevel].bg
              )}>
                <div className="flex items-center justify-between">
                  <span className={cn('text-lg font-bold', levelInfo[finalLevel].color)}>
                    {levelInfo[finalLevel].label}
                  </span>
                  <Sparkles size={24} className={levelInfo[finalLevel].color} />
                </div>
                <p className="mt-2 text-sm text-slate-400">
                  {levelInfo[finalLevel].desc}
                </p>
              </div>

              <div className="rounded-lg bg-white/5 p-4">
                <h4 className="mb-3 text-sm font-medium text-white">推荐里程碑模板</h4>
                <div className="space-y-2">
                  {milestones.map((ms, i) => (
                  <div key={ms.id} className="flex items-center gap-3">
                    <div className="flex h-6 w-6 items-center justify-center rounded-full bg-[#3B82F6]/20 text-[10px] font-medium text-[#3B82F6]">
                      {i + 1}
                    </div>
                    <span className="flex-1 text-sm text-white">{ms.name}</span>
                    <span className="text-xs text-slate-500">预算 {ms.budget_allocation.toFixed(1)}万</span>
                  </div>
                ))}
                </div>
              </div>

              <div className="rounded-lg bg-white/5 p-4">
                <p className="text-xs text-slate-400">
                  系统根据您输入的预算 ¥{budget}万 和 工期 {estimatedDuration}个月
                  自动推算出该项目等级。
                </p>
                <p className="mt-2 text-xs text-slate-500">
                  如需调整等级，请返回上一步手动选择。
                </p>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => setShowLevelConfirm(false)}
                className="rounded-lg border border-white/10 px-4 py-2 text-sm text-slate-300 transition-colors hover:bg-white/5"
              >
                返回修改
              </button>
              <button
                onClick={handleConfirmLevel}
                className="flex items-center gap-1 rounded-lg bg-gradient-to-r from-[#3B82F6] to-[#06B6D4] px-4 py-2 text-sm font-medium text-white"
              >
                确认并继续
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
