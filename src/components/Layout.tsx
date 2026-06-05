import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Menu } from 'lucide-react';
import Sidebar from '@/components/Sidebar';

export default function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="flex h-screen bg-[#0F172A]">
      <Sidebar collapsed={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex flex-1 flex-col lg:ml-64">
        <header className="flex h-14 items-center gap-4 border-b border-white/10 bg-[#0F172A]/80 px-6 backdrop-blur-sm lg:hidden">
          <button
            onClick={() => setSidebarOpen(true)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <Menu size={22} />
          </button>
          <span className="bg-gradient-to-r from-[#3B82F6] to-[#06B6D4] bg-clip-text text-lg font-bold text-transparent">
            项目协同
          </span>
        </header>

        <main
          className="flex-1 overflow-y-auto p-6"
          style={{
            backgroundImage:
              'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.03) 1px, transparent 0)',
            backgroundSize: '24px 24px',
          }}
        >
          <Outlet />
        </main>
      </div>
    </div>
  );
}
