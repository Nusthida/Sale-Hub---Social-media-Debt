import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Clock,
  CreditCard,
  Home,
  PlusCircle,
  ShieldCheck,
  User,
  Users,
  Video,
} from 'lucide-react';
import { EmployeeAuthView } from '../components/employee/EmployeeAuthView';
import { EmployeeHomeTab } from '../components/employee/EmployeeHomeTab';
import { SalesEntryTab } from '../components/employee/SalesEntryTab';
import { SalesHistoryTab } from '../components/employee/SalesHistoryTab';
import { MySocialCardTab } from '../components/employee/MySocialCardTab';
import { ActivitiesTab } from '../components/employee/ActivitiesTab';
import { ProfileTab } from '../components/employee/ProfileTab';
import { ClsmDashboardTab } from '../components/employee/ClsmDashboardTab';
import { useStore } from '../context/StoreContext';

type TabItem = { id: string; label: string; icon: React.ReactNode };

export const EmployeePortal: React.FC = () => {
  const { db, isReady, currentUser, logoutEmployee, showToast } = useStore();
  const [activeTab, setActiveTab] = useState('home');

  const navItems: TabItem[] = useMemo(() => {
    if (!currentUser) return [];
    if (currentUser.role === 'supervisor') {
      return [
        { id: 'clsm', label: 'ทีม CLSM', icon: <Users className="h-4 w-4" /> },
        { id: 'sales', label: 'บันทึกยอด', icon: <PlusCircle className="h-4 w-4" /> },
        ...(currentUser.is_social_member
          ? [{ id: 'card', label: 'การ์ดฉัน', icon: <CreditCard className="h-4 w-4" /> }]
          : []),
        { id: 'profile', label: 'โปรไฟล์', icon: <User className="h-4 w-4" /> },
      ];
    }
    if (currentUser.is_social_member) {
      return [
        { id: 'home', label: 'หน้าแรก', icon: <Home className="h-4 w-4" /> },
        { id: 'card', label: 'การ์ด Social', icon: <CreditCard className="h-4 w-4" /> },
        { id: 'activities', label: 'Live', icon: <Video className="h-4 w-4" /> },
        { id: 'history', label: 'ประวัติยอด', icon: <Clock className="h-4 w-4" /> },
        { id: 'profile', label: 'โปรไฟล์', icon: <User className="h-4 w-4" /> },
      ];
    }
    return [
      { id: 'home', label: 'หน้าแรก', icon: <Home className="h-4 w-4" /> },
      { id: 'sales', label: 'บันทึกยอด', icon: <PlusCircle className="h-4 w-4" /> },
      { id: 'history', label: 'ประวัติยอด', icon: <Clock className="h-4 w-4" /> },
      { id: 'profile', label: 'โปรไฟล์', icon: <User className="h-4 w-4" /> },
    ];
  }, [currentUser]);

  useEffect(() => {
    if (!currentUser) return;
    setActiveTab(currentUser.role === 'supervisor' ? 'clsm' : 'home');
  }, [currentUser?.emp_id, currentUser?.role]);

  if (!isReady || !db) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F4F6F9] text-sm text-slate-500">
        กำลังโหลดระบบ...
      </div>
    );
  }

  if (!currentUser) {
    return <EmployeeAuthView />;
  }

  const handleLogout = () => {
    logoutEmployee();
    showToast('ออกจากระบบเรียบร้อยแล้ว', 'info');
  };

  return (
    <div className="min-h-screen bg-[#F4F6F9] flex flex-col pb-16 md:pb-10">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-white border-b border-slate-200 px-4 sm:px-6 h-14 flex items-center justify-between gap-8">
        <button
          type="button"
          onClick={() => setActiveTab(currentUser.role === 'supervisor' ? 'clsm' : 'home')}
          className="text-lg font-bold tracking-tight text-[#002D63] whitespace-nowrap shrink-0"
        >
          Sales Hub
        </button>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === item.id
                  ? 'border-[#F68B1F] text-[#002D63] font-semibold'
                  : 'border-transparent hover:text-[#002D63]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('sales')}
            className="px-4 py-2 bg-[#F68B1F] hover:bg-[#E07810] text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            บันทึกยอดขาย
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-6">
        {activeTab === 'home' && (
          <EmployeeHomeTab
            user={currentUser}
            entries={db.sales_entries}
            activities={db.social_activities}
            criteria={db.activate_criteria}
            periodLabel={db.current_period_label}
            onNavigate={(tab) => setActiveTab(tab)}
          />
        )}
        {activeTab === 'sales' && (
          <SalesEntryTab user={currentUser} onSubmitted={() => setActiveTab('history')} />
        )}
        {activeTab === 'history' && (
          <SalesHistoryTab
            user={currentUser}
            entries={db.sales_entries}
            users={db.users}
            products={db.products}
          />
        )}
        {activeTab === 'card' && currentUser.is_social_member && (
          <MySocialCardTab user={currentUser} />
        )}
        {activeTab === 'activities' && currentUser.is_social_member && (
          <ActivitiesTab user={currentUser} />
        )}
        {activeTab === 'clsm' && currentUser.role === 'supervisor' && (
          <ClsmDashboardTab supervisor={currentUser} />
        )}
        {activeTab === 'profile' && <ProfileTab user={currentUser} onLogout={handleLogout} />}
      </main>

      {/* Quiet Footer */}
      <footer className="hidden md:flex max-w-6xl w-full mx-auto px-6 py-4 text-xs text-slate-400 items-center justify-between border-t border-slate-200/70">
        <span>Sales Hub · Social Media Club &amp; Debt Expert</span>
        <div className="flex items-center gap-4">
          <button type="button" onClick={() => setActiveTab('profile')} className="hover:text-[#002D63]">
            โปรไฟล์ ({currentUser.first_name})
          </button>
          <Link to="/admin" className="hover:text-[#002D63] inline-flex items-center gap-1">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>หลังบ้าน Admin</span>
          </Link>
        </div>
      </footer>

      {/* Mobile Bottom Nav (compact height to stay well within 15% cap) */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 h-14 bg-white border-t border-slate-200 px-1 flex items-center justify-around">
        {navItems.slice(0, 5).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setActiveTab(item.id)}
            className={`flex flex-col items-center justify-center gap-0.5 text-[10px] px-2 py-1 whitespace-nowrap ${
              activeTab === item.id ? 'text-[#F68B1F] font-semibold' : 'text-slate-500'
            }`}
          >
            {item.icon}
            <span className="truncate max-w-[60px]">{item.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
};
