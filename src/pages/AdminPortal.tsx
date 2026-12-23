import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  BarChart3,
  LogOut,
  Menu,
  Settings,
  Table2,
  Users,
  X,
} from 'lucide-react';
import { AdminAuthView } from '../components/admin/AdminAuthView';
import { AdminEmployeesModule } from '../components/admin/AdminEmployeesModule';
import { AdminAnalyticsModule } from '../components/admin/AdminAnalyticsModule';
import { AdminSalesModule } from '../components/admin/AdminSalesModule';
import { AdminSettingsModule } from '../components/admin/AdminSettingsModule';
import { useStore } from '../context/StoreContext';

type AdminModuleId = 'employees' | 'analytics' | 'sales' | 'settings';

const NAV_ITEMS: Array<{ id: AdminModuleId; label: string; icon: React.ReactNode }> = [
  { id: 'employees', label: '01. จัดการพนักงานและสิทธิ์', icon: <Users className="h-4 w-4" /> },
  { id: 'analytics', label: '02. Executive Dashboard', icon: <BarChart3 className="h-4 w-4" /> },
  { id: 'sales', label: '03. ฐานข้อมูลยอดขาย', icon: <Table2 className="h-4 w-4" /> },
  { id: 'settings', label: '04. ตั้งค่าระบบ', icon: <Settings className="h-4 w-4" /> },
];

export const AdminPortal: React.FC = () => {
  const { db, isReady, adminUser, logoutAdmin, showToast } = useStore();
  const [moduleId, setModuleId] = useState<AdminModuleId>('analytics');
  const [drawerOpen, setDrawerOpen] = useState(false);

  if (!isReady || !db) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F4F6F9] text-sm text-slate-500">
        กำลังโหลดศูนย์จัดการ...
      </div>
    );
  }

  if (!adminUser) {
    return <AdminAuthView />;
  }

  const activeNav = NAV_ITEMS.find((n) => n.id === moduleId) || NAV_ITEMS[0];

  const handleLogout = () => {
    logoutAdmin();
    showToast('ออกจากระบบ Admin เรียบร้อย', 'info');
  };

  return (
    <div className="min-h-screen bg-[#F4F6F9] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 bg-[#002D63] text-white flex-col shrink-0">
        <div className="h-16 px-5 flex items-center border-b border-white/10">
          <span className="text-lg font-bold tracking-tight">Sales Hub Admin</span>
        </div>

        <nav className="flex-1 p-3 space-y-1 text-sm">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setModuleId(item.id)}
              className={`w-full px-3.5 py-2.5 rounded-xl flex items-center gap-2.5 text-left transition-colors whitespace-nowrap ${
                moduleId === item.id
                  ? 'bg-white text-[#002D63] font-semibold'
                  : 'text-blue-100 hover:bg-white/10'
              }`}
            >
              {item.icon}
              <span className="truncate">{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-white/10 space-y-2 text-xs">
          <div className="text-blue-200 truncate">
            {adminUser.first_name} {adminUser.last_name} ({adminUser.emp_id})
          </div>
          <Link
            to="/"
            className="w-full py-2 px-3 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center gap-2"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>ไปหน้าบ้านพนักงาน</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full py-2 px-3 rounded-lg text-orange-200 hover:bg-white/10 flex items-center gap-2"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>ออกจากระบบ</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="lg:hidden fixed inset-0 z-50 bg-slate-900/50 flex">
          <div className="w-72 bg-[#002D63] text-white flex flex-col h-full">
            <div className="h-14 px-4 flex items-center justify-between border-b border-white/10">
              <span className="font-bold">Sales Hub Admin</span>
              <button type="button" onClick={() => setDrawerOpen(false)} aria-label="ปิดเมนู">
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1 text-sm">
              {NAV_ITEMS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setModuleId(item.id);
                    setDrawerOpen(false);
                  }}
                  className={`w-full px-3.5 py-2.5 rounded-xl flex items-center gap-2.5 text-left ${
                    moduleId === item.id ? 'bg-white text-[#002D63] font-semibold' : 'text-blue-100'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              ))}
            </nav>
            <div className="p-4 border-t border-white/10 space-y-2 text-xs">
              <Link to="/" className="block py-2 px-3 rounded-lg bg-white/10 text-white">
                กลับหน้าบ้านพนักงาน
              </Link>
              <button type="button" onClick={handleLogout} className="w-full text-left py-2 px-3 text-orange-200">
                ออกจากระบบ
              </button>
            </div>
          </div>
          <div className="flex-1" onClick={() => setDrawerOpen(false)} />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="lg:hidden p-2 rounded-lg hover:bg-slate-100 text-slate-700"
              aria-label="เปิดเมนู"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="text-sm font-semibold text-[#002D63] truncate">
              <span className="text-slate-400 font-normal">Admin / </span>
              <span>{activeNav.label}</span>
            </div>
          </div>
          <div className="flex items-center gap-3 shrink-0 text-xs">
            <span className="hidden sm:inline text-slate-500">
              {import.meta.env.VITE_DATA_MODE === 'supabase' ? 'โหมด Supabase' : 'โหมดข้อมูลจำลอง (Local)'}
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
          {moduleId === 'employees' && <AdminEmployeesModule adminId={adminUser.emp_id} />}
          {moduleId === 'analytics' && <AdminAnalyticsModule />}
          {moduleId === 'sales' && <AdminSalesModule adminId={adminUser.emp_id} />}
          {moduleId === 'settings' && <AdminSettingsModule adminId={adminUser.emp_id} />}
        </main>
      </div>
    </div>
  );
};
