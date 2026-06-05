import { NavLink } from 'react-router-dom';
import { LayoutDashboard, FolderKanban, AlertTriangle, LogOut, X } from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';
import { cn } from '@/lib/utils';

const navItems = [
  { to: '/', label: '仪表盘', icon: LayoutDashboard },
  { to: '/projects', label: '项目管理', icon: FolderKanban },
  { to: '/alerts', label: '预警中心', icon: AlertTriangle },
];

const roleLabels: Record<string, string> = {
  admin: '管理员',
  project_manager: '项目经理',
  member: '成员',
  client: '客户',
};

interface SidebarProps {
  collapsed: boolean;
  onClose: () => void;
}

export default function Sidebar({ collapsed, onClose }: SidebarProps) {
  const { user, logout } = useAuthStore();

  return (
    <>
      {collapsed && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={onClose}
        />
      )}
      <aside
        className={cn(
          'fixed top-0 left-0 z-50 flex h-full w-64 flex-col bg-[#0F172A] transition-transform duration-300 lg:translate-x-0',
          collapsed ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="flex h-16 items-center justify-between px-6">
          <span className="bg-gradient-to-r from-[#3B82F6] to-[#06B6D4] bg-clip-text text-xl font-bold text-transparent">
            项目协同
          </span>
          <button onClick={onClose} className="text-slate-400 hover:text-white lg:hidden">
            <X size={20} />
          </button>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              onClick={onClose}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-gradient-to-r from-[#3B82F6]/20 to-[#06B6D4]/10 text-white'
                    : 'text-slate-400 hover:bg-white/5 hover:text-white'
                )
              }
            >
              <item.icon size={20} />
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-white/10 p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[#3B82F6] to-[#06B6D4] text-sm font-bold text-white">
              {user?.display_name?.[0] || '?'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="truncate text-sm font-medium text-white">
                {user?.display_name || '未登录'}
              </p>
              <span className="inline-block rounded bg-[#3B82F6]/20 px-1.5 py-0.5 text-xs text-[#3B82F6]">
                {user ? roleLabels[user.role] || user.role : ''}
              </span>
            </div>
            <button
              onClick={logout}
              className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-white/10 hover:text-white"
              title="退出登录"
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
