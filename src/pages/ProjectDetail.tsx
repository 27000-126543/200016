import { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Lock, CheckCircle, Clock, DollarSign, User, FileText, Paperclip, Plus, Eye, EyeOff, X, Send, Upload, File, Trash2 } from 'lucide-react';
import { useProjectStore } from '@/stores/projectStore';
import { cn } from '@/lib/utils';
import type { Task, Milestone, Attachment } from '@/types';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

const taskStatusLabels: Record<string, { label: string; color: string; bg: string }> = {
  todo: { label: '待办', color: 'text-slate-400', bg: 'border-slate-500/30' },
  in_progress: { label: '进行中', color: 'text-[#3B82F6]', bg: 'border-[#3B82F6]/30' },
  completed: { label: '已完成', color: 'text-[#10B981]', bg: 'border-[#10B981]/30' },
  locked: { label: '锁定', color: 'text-slate-500', bg: 'border-slate-600/30' },
};

const milestoneStatusLabels: Record<string, { label: string; color: string; dot: string }> = {
  pending: { label: '待开始', color: 'text-slate-400', dot: 'bg-slate-500' },
  active: { label: '进行中', color: 'text-[#3B82F6]', dot: 'bg-[#3B82F6]' },
  completed: { label: '已完成', color: 'text-[#10B981]', dot: 'bg-[#10B981]' },
};

const fileCategoryLabels: Record<string, { label: string; color: string }> = {
  contract: { label: '合同', color: 'text-[#3B82F6]' },
  design: { label: '设计稿', color: 'text-[#06B6D4]' },
  acceptance: { label: '验收', color: 'text-[#10B981]' },
  other: { label: '其他', color: 'text-slate-400' },
};

export default function ProjectDetail() {
  const { id } = useParams<{ id: string }>();
  const { currentProject, milestones, tasks, attachments, fetchProject, completeMilestone, loading, error, fetchAttachments } = useProjectStore();
  const [activeTab, setActiveTab] = useState<'overview' | 'tasks' | 'cost' | 'files'>('overview');
  const [showAddTask, setShowAddTask] = useState(false);
  const [showMilestoneComplete, setShowMilestoneComplete] = useState<Milestone | null>(null);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadCategory, setUploadCategory] = useState('other');
  const [uploadVisibility, setUploadVisibility] = useState<'team' | 'client'>('team');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (id) {
      fetchProject(parseInt(id));
      fetchAttachments(parseInt(id));
    }
  }, [id, fetchProject, fetchAttachments]);

  const handleTaskStatusChange = async (taskId: number, newStatus: string) => {
    try {
      const res = await fetch(`/api/projects/tasks/${taskId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
        },
        body: JSON.stringify({ status: newStatus })
      });
      if (res.ok && id) {
        fetchProject(parseInt(id));
      }
    } catch (e) {
      console.error('更新任务状态失败', e);
    }
  };

  const handleCompleteMilestone = (milestone: Milestone) => {
    setShowMilestoneComplete(milestone);
  };

  const confirmCompleteMilestone = async (withReport: boolean) => {
    if (showMilestoneComplete && id) {
      const ms = showMilestoneComplete;
      const budgetAlloc = ms.budget_allocation || 0;
      const actualCost = ms.actual_cost || budgetAlloc * 0.95;
      const variance = budgetAlloc > 0 ? (actualCost - budgetAlloc) / budgetAlloc : 0;

      await completeMilestone(parseInt(id), showMilestoneComplete.id);

      if (withReport) {
        try {
          await fetch(`/api/projects/${id}/progress-reports`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${localStorage.getItem('auth_token')}`,
            },
            body: JSON.stringify({
              milestone_id: ms.id,
              budget_variance: variance,
              duration_variance: 0,
              summary: `${ms.name}阶段完成，预算偏差${(variance * 100).toFixed(1)}%`,
            }),
          });
        } catch (e) {
          console.error('推送报告失败', e);
        }
      }

      setShowMilestoneComplete(null);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setUploadFile(e.target.files[0]);
    }
  };

  const handleUpload = async () => {
    if (!uploadFile || !id) return;

    const formData = new FormData();
    formData.append('file', uploadFile);
    formData.append('category', uploadCategory);
    formData.append('visibility', uploadVisibility);

    try {
      const res = await fetch(`/api/projects/${id}/attachments`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
        },
        body: formData
      });
      if (res.ok) {
        setShowUploadModal(false);
        setUploadFile(null);
        fetchAttachments(parseInt(id));
      }
    } catch (e) {
      console.error('上传失败', e);
    }
  };

  const handleDeleteAttachment = async (attId: number) => {
    if (!id) return;
    try {
      await fetch(`/api/projects/attachments/${attId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
        }
      });
      fetchAttachments(parseInt(id));
    } catch (e) {
      console.error('删除失败', e);
    }
  };

  const costData = milestones.map((m) => ({
    name: m.name,
    预算: m.budget_allocation,
    实际: m.actual_cost || 0,
  }));

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#3B82F6] border-t-transparent" />
      </div>
    );
  }

  if (!currentProject) {
    return (
      <div className="glassmorphism-card flex flex-col items-center justify-center rounded-xl border border-white/10 py-20">
        <FileText size={48} className="text-slate-600" />
        <p className="mt-4 text-sm text-slate-500">项目不存在</p>
      </div>
    );
  }

  const tabLabels = [
    { key: 'overview', label: '概览' },
    { key: 'tasks', label: '任务看板' },
    { key: 'cost', label: '成本追踪' },
    { key: 'files', label: '附件管理' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link to="/projects" className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-white/10 hover:text-white">
          <ArrowLeft size={20} />
        </Link>
        <div className="flex-1 min-w-0">
          <h1 className="text-xl font-bold text-white truncate">{currentProject.name}</h1>
          <p className="text-sm text-slate-500">{currentProject.client_name}</p>
        </div>
      </div>

      {error && (
        <div className="rounded-lg bg-[#EF4444]/10 px-4 py-3 text-sm text-[#EF4444]">
          {error}
        </div>
      )}

      <div className="glassmorphism-card rounded-xl border border-white/10 p-5">
        <div className="flex flex-wrap gap-6">
          <StatItem icon={<DollarSign size={16} className="text-[#3B82F6]" />} label="预算" value={`¥${currentProject.budget}万`} />
          <StatItem icon={<Clock size={16} className="text-[#06B6D4]" />} label="预估工期" value={`${currentProject.estimated_duration}个月`} />
          <StatItem icon={<User size={16} className="text-[#F59E0B]" />} label="已用时" value={`${currentProject.actual_duration || 0}个月`} />
          <StatItem icon={<CheckCircle size={16} className="text-[#10B981]" />} label="进度" value={`${currentProject.progress || 0}%`} />
        </div>
      </div>

      <div className="flex gap-1 overflow-x-auto border-b border-white/10">
        {tabLabels.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key as any)}
            className={cn(
              'shrink-0 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors whitespace-nowrap',
              activeTab === tab.key
                ? 'border-[#3B82F6] text-[#3B82F6]'
                : 'border-transparent text-slate-400 hover:text-white'
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="glassmorphism-card rounded-xl border border-white/10 p-5">
            <h3 className="mb-4 text-sm font-semibold text-white">里程碑进度</h3>
            <div className="relative">
              <div className="mb-8 flex items-start">
                {milestones.map((ms, i) => (
                  <MilestoneNode
                    key={ms.id}
                    milestone={ms}
                    isLast={i === milestones.length - 1}
                    onComplete={() => handleCompleteMilestone(ms)}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'tasks' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-sm font-semibold text-white">任务列表</h3>
            <button
              onClick={() => setShowAddTask(!showAddTask)}
              className="flex items-center gap-1 rounded-lg bg-[#3B82F6]/20 px-3 py-1.5 text-xs text-[#3B82F6] transition-colors hover:bg-[#3B82F6]/30"
            >
              <Plus size={14} />
              添加任务
            </button>
          </div>

          {showAddTask && (
            <div className="glassmorphism-card rounded-xl border border-white/10 p-4">
              <p className="text-xs text-slate-500">任务创建表单</p>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
            {(['todo', 'in_progress', 'completed', 'locked'] as const).map((status) => (
              <TaskColumn
                key={status}
                status={status}
                tasks={tasks.filter((t) => {
                  const hasUnmetDep = (t.dependencies || []).some(d => {
                    const dep = tasks.find(dt => dt.id === d.depends_on_task_id);
                    return dep && dep.status !== 'completed';
                  });
                  const isLockedTask = t.is_locked || hasUnmetDep;
                  if (status === 'locked') return isLockedTask;
                  return t.status === status && !isLockedTask;
                })}
                allTasks={tasks}
                onStatusChange={handleTaskStatusChange}
              />
            ))}
          </div>
        </div>
      )}

      {activeTab === 'cost' && (
        <div className="glassmorphism-card rounded-xl border border-white/10 p-5">
          <h3 className="mb-4 text-sm font-semibold text-white">成本追踪</h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={costData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1e293b',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '8px',
                  }}
                />
                <Legend />
                <Bar dataKey="预算" fill="#3B82F6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="实际" fill="#06B6D4" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-4">
            <div className="rounded-lg bg-white/5 p-4">
              <p className="text-sm text-slate-400">总预算</p>
              <p className="mt-1 text-xl font-bold text-white">¥{currentProject.budget}万</p>
            </div>
            <div className="rounded-lg bg-white/5 p-4">
              <p className="text-sm text-slate-400">实际支出</p>
              <p className="mt-1 text-xl font-bold text-white">¥{currentProject.actual_cost || 0}万</p>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'files' && (
        <div className="glassmorphism-card rounded-xl border border-white/10 p-5">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-sm font-semibold text-white">项目附件</h3>
            <button 
              onClick={() => setShowUploadModal(true)}
              className="flex items-center gap-1 rounded-lg bg-[#3B82F6]/20 px-3 py-1.5 text-xs text-[#3B82F6] transition-colors hover:bg-[#3B82F6]/30"
            >
              <Upload size={14} />
              上传附件
            </button>
          </div>

          <div className="space-y-3">
            {attachments.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">暂无附件</p>
            ) : (
              attachments.map((att) => (
                <AttachmentItem 
                  key={att.id} 
                  attachment={att} 
                  onDelete={() => handleDeleteAttachment(att.id)}
                />
              ))
            )}
          </div>
        </div>
      )}

      {showMilestoneComplete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm" onClick={(e) => { if (e.target === e.currentTarget) setShowMilestoneComplete(null); }}>
          <div className="w-full max-w-md rounded-xl border border-white/20 bg-slate-900 p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-white">完成里程碑</h3>
              <button
                onClick={() => setShowMilestoneComplete(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-4">
              <div className="rounded-lg bg-white/5 p-4">
                <h4 className="font-medium text-white">{showMilestoneComplete.name}</h4>
                <div className="mt-3 grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-slate-500">预算分配</span>
                    <p className="mt-1 text-white">¥{((showMilestoneComplete.budget_allocation || 0)).toFixed(1)}万</p>
                  </div>
                  <div>
                    <span className="text-slate-500">已发生成本</span>
                    <p className="mt-1 text-white">¥{((showMilestoneComplete.actual_cost || showMilestoneComplete.budget_allocation * 0.95 || 0)).toFixed(1)}万</p>
                  </div>
                </div>
              </div>

              {(() => {
                const budgetAlloc = showMilestoneComplete.budget_allocation || 0;
                const actualCost = showMilestoneComplete.actual_cost || budgetAlloc * 0.95;
                const variance = budgetAlloc > 0 ? (actualCost - budgetAlloc) / budgetAlloc : 0;
                const variancePct = (variance * 100).toFixed(1);
                const overAmount = (actualCost - budgetAlloc).toFixed(2);
                const isOverBudget = variance > 0;
                return (
                  <div className={`rounded-lg p-4 ${
                    isOverBudget
                      ? 'bg-[#EF4444]/10 border border-[#EF4444]/30'
                      : 'bg-[#10B981]/10 border border-[#10B981]/30'
                  }`}>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-slate-300">成本偏差</span>
                      <span className={cn(
                        'text-lg font-bold',
                        isOverBudget ? 'text-[#EF4444]' : 'text-[#10B981]'
                      )}>
                        {isOverBudget ? '+' : ''}{variancePct}%
                      </span>
                    </div>
                    <div className="mt-2 flex items-center justify-between">
                      <span className="text-sm text-slate-300">{isOverBudget ? '超支金额' : '节约金额'}</span>
                      <span className="text-sm text-white">
                        ¥{Math.abs(parseFloat(overAmount)).toFixed(2)}万
                      </span>
                    </div>
                  </div>
                );
              })()}

              <p className="text-xs text-slate-500">
                完成里程碑后将更新项目进度，并生成成本偏差记录。
                建议生成进度报告并推送给项目相关人员。
              </p>
            </div>

            <div className="mt-6 flex flex-col gap-3">
              <button
                onClick={() => confirmCompleteMilestone(true)}
                className="flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-[#3B82F6] to-[#06B6D4] px-4 py-2.5 text-sm font-medium text-white"
              >
                <Send size={16} />
                生成进度报告并推送
              </button>
              <button
                onClick={() => confirmCompleteMilestone(false)}
                className="w-full rounded-lg border border-white/10 px-4 py-2.5 text-sm text-slate-300 transition-colors hover:bg-white/5"
              >
                仅完成里程碑
              </button>
              <button
                onClick={() => setShowMilestoneComplete(null)}
                className="w-full text-sm text-slate-500 hover:text-white"
              >
                取消
              </button>
            </div>
          </div>
        </div>
      )}

      {showUploadModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm" onClick={(e) => { if (e.target === e.currentTarget) { setShowUploadModal(false); setUploadFile(null); } }}>
          <div className="w-full max-w-md rounded-xl border border-white/20 bg-slate-900 p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-white">上传附件</h3>
              <button
                onClick={() => { setShowUploadModal(false); setUploadFile(null); }}
                className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-4">
              <div 
                className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-white/20 bg-white/5 p-8 cursor-pointer hover:border-[#3B82F6]/50"
                onClick={() => fileInputRef.current?.click()}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  className="hidden"
                  onChange={handleFileSelect}
                />
                {uploadFile ? (
                  <>
                    <File size={48} className="text-[#3B82F6]" />
                    <p className="mt-3 text-sm font-medium text-white">{uploadFile.name}</p>
                    <p className="text-xs text-slate-500">{(uploadFile.size / 1024 / 1024).toFixed(2)} MB</p>
                  </>
                ) : (
                  <>
                    <Upload size={48} className="text-slate-500" />
                    <p className="mt-3 text-sm text-slate-300">点击选择文件</p>
                    <p className="text-xs text-slate-500">支持 PDF、图片、Word、Excel 等格式</p>
                  </>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-300">文件分类</label>
                <div className="grid grid-cols-4 gap-2">
                  {(['contract', 'design', 'acceptance', 'other'] as const).map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setUploadCategory(cat)}
                      className={cn(
                        'rounded-lg border py-2 text-xs transition-colors',
                        uploadCategory === cat
                          ? 'border-[#3B82F6] bg-[#3B82F6]/20 text-[#3B82F6]'
                          : 'border-white/10 text-slate-400 hover:border-white/20'
                      )}
                    >
                      {fileCategoryLabels[cat].label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-300">可见权限</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setUploadVisibility('team')}
                    className={cn(
                      'flex items-center justify-center gap-2 rounded-lg border py-2.5 text-sm transition-colors',
                      uploadVisibility === 'team'
                        ? 'border-[#3B82F6] bg-[#3B82F6]/20 text-[#3B82F6]'
                        : 'border-white/10 text-slate-400 hover:border-white/20'
                    )}
                  >
                    <Eye size={14} />
                    项目组成员可见
                  </button>
                  <button
                    onClick={() => setUploadVisibility('client')}
                    className={cn(
                      'flex items-center justify-center gap-2 rounded-lg border py-2.5 text-sm transition-colors',
                      uploadVisibility === 'client'
                        ? 'border-[#10B981] bg-[#10B981]/20 text-[#10B981]'
                        : 'border-white/10 text-slate-400 hover:border-white/20'
                    )}
                  >
                    <Eye size={14} />
                    客户可见
                  </button>
                </div>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => { setShowUploadModal(false); setUploadFile(null); }}
                className="rounded-lg border border-white/10 px-4 py-2 text-sm text-slate-300 transition-colors hover:bg-white/5"
              >
                取消
              </button>
              <button
                onClick={handleUpload}
                disabled={!uploadFile}
                className="rounded-lg bg-gradient-to-r from-[#3B82F6] to-[#06B6D4] px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
              >
                上传
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StatItem({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/5">
        {icon}
      </div>
      <div>
        <p className="text-xs text-slate-500">{label}</p>
        <p className="text-sm font-semibold text-white">{value}</p>
      </div>
    </div>
  );
}

function MilestoneNode({
  milestone,
  isLast,
  onComplete,
}: {
  milestone: Milestone;
  isLast: boolean;
  onComplete: () => void;
}) {
  const status = milestoneStatusLabels[milestone.status] || milestoneStatusLabels.pending;

  return (
    <div className="relative flex-1">
      <div className="flex flex-col items-center">
        <button
          onClick={milestone.status === 'active' ? onComplete : undefined}
          className={cn(
            'flex h-10 w-10 items-center justify-center rounded-full border-2 text-sm font-medium transition-all z-10 relative',
            milestone.status === 'completed'
              ? 'border-[#10B981] bg-[#10B981] text-white'
              : milestone.status === 'active'
              ? 'border-[#3B82F6] bg-[#3B82F6] text-white animate-pulse cursor-pointer hover:scale-110'
              : 'border-slate-600 bg-slate-800 text-slate-400'
          )}
        >
          {milestone.status === 'completed' ? <CheckCircle size={18} /> : milestone.order_index + 1}
        </button>
        <p className="mt-2 w-24 truncate text-center text-xs font-medium text-white">
          {milestone.name}
        </p>
        <span className={cn('text-xs', status.color)}>{status.label}</span>
      </div>
      {!isLast && (
        <div
          className={cn(
            'absolute top-5 left-1/2 h-0.5 w-full -translate-x-1/2 -translate-y-1/2',
            milestone.status === 'completed' ? 'bg-[#10B981]' : 'bg-white/20'
          )}
        />
      )}
    </div>
  );
}

function TaskColumn({
  status,
  tasks,
  allTasks,
  onStatusChange,
}: {
  status: string;
  tasks: Task[];
  allTasks: Task[];
  onStatusChange: (id: number, status: string) => void;
}) {
  const label = taskStatusLabels[status];

  return (
    <div className="glassmorphism-card rounded-xl border border-white/10 p-4">
      <div className="mb-3 flex items-center justify-between">
        <h4 className={cn('text-sm font-medium', label.color)}>
          {label.label}
        </h4>
        <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs text-slate-400">
          {tasks.length}
        </span>
      </div>

      <div className="space-y-2">
        {tasks.map((task) => (
          <TaskCard key={task.id} task={task} onStatusChange={onStatusChange} allTasks={allTasks} />
        ))}
        {tasks.length === 0 && (
          <p className="py-4 text-center text-xs text-slate-500">暂无任务</p>
        )}
      </div>
    </div>
  );
}

function TaskCard({
  task,
  onStatusChange,
  allTasks,
}: {
  task: Task;
  onStatusChange: (id: number, status: string) => void;
  allTasks: Task[];
}) {
  const nextStatus = task.status === 'todo' ? 'in_progress' : 'completed';
  const label = taskStatusLabels[task.status];

  const unfinishedDeps = (task.dependencies || []).filter((dep) => {
    const depTask = allTasks.find((t) => t.id === dep.depends_on_task_id);
    return depTask && depTask.status !== 'completed';
  });
  const hasUnfinishedDependencies = unfinishedDeps.length > 0;
  const isLocked = task.is_locked || hasUnfinishedDependencies;

  return (
    <div
      className={cn(
        'rounded-lg border bg-white/5 p-3 transition-all',
        isLocked
          ? 'border-slate-700/50 opacity-60'
          : 'border-white/10 hover:bg-white/[0.08]'
      )}
    >
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            {isLocked && <Lock size={12} className="text-slate-500" />}
            <p className={cn(
              'truncate text-sm font-medium',
              isLocked ? 'text-slate-500' : 'text-white'
            )}>
              {task.title}
            </p>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {task.module_name || '未分配模块'}
          </p>
          {hasUnfinishedDependencies && (
            <p className="mt-1 text-[10px] text-[#F59E0B]">
              等待前置任务完成
            </p>
          )}
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-br from-[#3B82F6] to-[#06B6D4] text-[10px] font-bold text-white">
            {task.assignee_name?.[0] || '?'}
          </div>
          <span className="text-xs text-slate-400">
            {task.assignee_name || '未分配'}
          </span>
        </div>

        {!isLocked && task.status !== 'completed' && (
          <button
            onClick={() => onStatusChange(task.id, nextStatus)}
            className="rounded bg-[#3B82F6]/20 px-2 py-0.5 text-xs text-[#3B82F6] transition-colors hover:bg-[#3B82F6]/30"
          >
            {task.status === 'todo' ? '开始' : '完成'}
          </button>
        )}
      </div>
    </div>
  );
}

function AttachmentItem({
  attachment,
  onDelete,
}: {
  attachment: Attachment;
  onDelete: () => void;
}) {
  const categoryLabel = fileCategoryLabels[attachment.category || 'other'];
  
  return (
    <div className="flex items-center justify-between rounded-lg border border-white/5 bg-white/[0.02] px-4 py-3 hover:bg-white/[0.05]">
      <div className="flex items-center gap-3 flex-1 min-w-0">
        <Paperclip size={16} className="text-[#3B82F6] shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-white truncate">{attachment.filename}</p>
          <p className="text-xs text-slate-500">
            <span className={categoryLabel.color}>{categoryLabel.label}</span>
            <span className="mx-2">·</span>
            {((attachment.file_size || 0) / 1024 / 1024).toFixed(2)} MB
            <span className="mx-2">·</span>
            {attachment.uploader_name}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <span className={cn(
          'rounded px-2 py-0.5 text-xs shrink-0',
          attachment.visibility === 'team' 
            ? 'bg-[#3B82F6]/20 text-[#3B82F6]' 
            : 'bg-[#10B981]/20 text-[#10B981]'
        )}>
          <Eye size={12} className="inline mr-1" />
          {attachment.visibility === 'team' ? '项目组' : '客户'}
        </span>
        <button
          onClick={onDelete}
          className="rounded p-1 text-slate-500 hover:bg-white/10 hover:text-[#EF4444]"
        >
          <Trash2 size={14} />
        </button>
      </div>
    </div>
  );
}
