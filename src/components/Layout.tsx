import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Atom,
  FlaskConical,
  Sprout,
  Bug,
  BookOpenCheck,
  MonitorCheck,
  Calculator,
  Database,
  BarChart3,
  BookmarkCheck,
  History,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  X,
  ArrowRight,
  WifiOff,
  Download,
} from 'lucide-react';
import type { NavPage } from '../types/domain';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface LayoutProps {
  activePage: NavPage;
  onNavigate: (page: NavPage) => void;
  sidebarCollapsed: boolean;
  onToggleSidebar: () => void;
  onContinuePractice: () => void;
  hideChrome?: boolean;
  children: React.ReactNode;
}

interface NavItem {
  id: NavPage;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  group: 'Overview' | 'Subjects' | 'Training' | 'Analytics';
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, group: 'Overview' },
  { id: 'physics', label: 'Physics', icon: Atom, group: 'Subjects' },
  { id: 'chemistry', label: 'Chemistry', icon: FlaskConical, group: 'Subjects' },
  { id: 'botany', label: 'Botany', icon: Sprout, group: 'Subjects' },
  { id: 'zoology', label: 'Zoology', icon: Bug, group: 'Subjects' },
  { id: 'practice', label: 'Practice', icon: BookOpenCheck, group: 'Training' },
  { id: 'cbt-tests', label: 'CBT Tests', icon: MonitorCheck, group: 'Training' },
  { id: 'calculation-practice', label: 'Calculation Practice', icon: Calculator, group: 'Training' },
  { id: 'question-bank', label: 'Question Bank', icon: Database, group: 'Training' },
  { id: 'performance', label: 'Performance', icon: BarChart3, group: 'Analytics' },
  { id: 'revision', label: 'Revision', icon: BookmarkCheck, group: 'Analytics' },
  { id: 'test-history', label: 'Test History', icon: History, group: 'Analytics' },
  { id: 'settings', label: 'Settings', icon: Settings, group: 'Analytics' },
];

// Target NEET UG 2027 exam date: 2 May 2027, 14:00 IST
const TARGET_EXAM_TS = new Date('2027-05-02T14:00:00+05:30').getTime();

function getCountdownParts(nowTs: number) {
  const diff = Math.max(0, TARGET_EXAM_TS - nowTs);
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return { days, hours, minutes, seconds };
}

export const Layout: React.FC<LayoutProps> = ({
  activePage,
  onNavigate,
  sidebarCollapsed,
  onToggleSidebar,
  onContinuePractice,
  hideChrome = false,
  children,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [nowTs, setNowTs] = useState(() => Date.now());
  const isOnline = useOnlineStatus();
  const { isInstallable, isInstalled, install } = usePWAInstall();

  useEffect(() => {
    const id = window.setInterval(() => setNowTs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  if (hideChrome) {
    return <div className="min-h-screen bg-[#0B0D12] text-[#F4F5FA]">{children}</div>;
  }

  const countdown = getCountdownParts(nowTs);
  const activeMeta = NAV_ITEMS.find((n) => n.id === activePage) ?? NAV_ITEMS[0];
  const groups: Array<NavItem['group']> = ['Overview', 'Subjects', 'Training', 'Analytics'];

  const handleNavClick = (id: NavPage) => {
    onNavigate(id);
    setMobileOpen(false);
  };

  return (
    <div className="flex min-h-screen bg-[#0B0D12] text-[#F4F5FA]">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 border-r border-white/[0.08] bg-[#131722] transition-all duration-150 ${
          sidebarCollapsed ? 'w-[72px]' : 'w-[248px]'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-white/[0.08] px-4">
          {!sidebarCollapsed && (
            <button
              type="button"
              onClick={() => handleNavClick('dashboard')}
              className="font-display text-base font-bold tracking-tight text-[#F4F5FA] whitespace-nowrap cursor-pointer"
            >
              NEET 2027 Prep
            </button>
          )}
          <button
            type="button"
            onClick={onToggleSidebar}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="rounded-lg p-1.5 text-[#9299AA] hover:bg-white/[0.06] hover:text-[#F4F5FA] transition-colors cursor-pointer mx-auto lg:mx-0"
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Main navigation">
          {groups.map((group) => {
            const items = NAV_ITEMS.filter((i) => i.group === group);
            return (
              <div key={group}>
                {!sidebarCollapsed && (
                  <p className="px-2.5 pb-1.5 text-[11px] font-medium text-[#9299AA]">
                    {group}
                  </p>
                )}
                <ul className="space-y-0.5">
                  {items.map((item) => {
                    const Icon = item.icon;
                    const isActive = activePage === item.id;
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => handleNavClick(item.id)}
                          title={sidebarCollapsed ? item.label : undefined}
                          className={`flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                            isActive
                              ? 'bg-[#8B7CFF]/15 text-[#F4F5FA]'
                              : 'text-[#9299AA] hover:bg-white/[0.04] hover:text-[#F4F5FA]'
                          } ${sidebarCollapsed ? 'justify-center' : ''}`}
                        >
                          <Icon
                            className={`h-4 w-4 shrink-0 ${
                              isActive ? 'text-[#8B7CFF]' : 'text-[#9299AA]'
                            }`}
                          />
                          {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </nav>

        {!sidebarCollapsed && isInstallable && !isInstalled && (
          <div className="border-t border-white/[0.08] p-3">
            <button
              type="button"
              onClick={install}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/[0.1] bg-[#191F2D] px-3 py-2 text-xs font-medium text-[#F4F5FA] hover:bg-[#222A3D] transition-colors cursor-pointer"
            >
              <Download className="h-3.5 w-3.5 text-[#42B8F5]" />
              Install Offline App
            </button>
          </div>
        )}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 flex w-64 flex-col bg-[#131722] border-r border-white/[0.08]">
            <div className="flex h-14 items-center justify-between border-b border-white/[0.08] px-4">
              <span className="font-display text-base font-bold text-[#F4F5FA]">
                NEET 2027 Prep
              </span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg p-1.5 text-[#9299AA] hover:text-[#F4F5FA]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-4">
              {groups.map((group) => (
                <div key={group}>
                  <p className="px-2.5 pb-1 text-[11px] font-medium text-[#9299AA]">
                    {group}
                  </p>
                  <ul className="space-y-0.5">
                    {NAV_ITEMS.filter((i) => i.group === group).map((item) => {
                      const Icon = item.icon;
                      const isActive = activePage === item.id;
                      return (
                        <li key={item.id}>
                          <button
                            type="button"
                            onClick={() => handleNavClick(item.id)}
                            className={`flex w-full items-center gap-3 rounded-lg px-2.5 py-2.5 text-sm font-medium transition-colors ${
                              isActive
                                ? 'bg-[#8B7CFF]/15 text-[#F4F5FA]'
                                : 'text-[#9299AA] hover:bg-white/[0.04] hover:text-[#F4F5FA]'
                            }`}
                          >
                            <Icon
                              className={`h-4 w-4 shrink-0 ${
                                isActive ? 'text-[#8B7CFF]' : 'text-[#9299AA]'
                              }`}
                            />
                            <span>{item.label}</span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col min-w-0">
        {/* 3-Zone Top Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-white/[0.08] bg-[#0B0D12]/95 backdrop-blur px-4 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-2 text-[#9299AA] hover:bg-white/[0.06] hover:text-[#F4F5FA] lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-[#9299AA] whitespace-nowrap">
                NEET 2027 Prep
              </span>
              <span className="hidden sm:inline text-[#9299AA]/50" aria-hidden="true">
                /
              </span>
              <h1 className="font-display font-semibold text-[#F4F5FA] truncate">
                {activeMeta.label}
              </h1>
            </div>
          </div>

          <div className="hidden md:flex items-center gap-2 text-xs text-[#9299AA] whitespace-nowrap">
            <span>2 May 2027</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-num text-[#F4F5FA]">
              {countdown.days}d {String(countdown.hours).padStart(2, '0')}h{' '}
              {String(countdown.minutes).padStart(2, '0')}m{' '}
              {String(countdown.seconds).padStart(2, '0')}s
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onContinuePractice}
              className="flex items-center gap-2 rounded-lg bg-[#8B7CFF] px-4 py-2 text-xs font-semibold text-[#0B0D12] hover:bg-[#9D90FF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Continue Practice
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>

      {!isOnline && (
        <div className="fixed bottom-4 right-4 z-40 flex items-center gap-2 rounded-lg border border-[#F5B94C]/30 bg-[#131722] px-3.5 py-2 text-xs font-medium text-[#F5B94C] shadow-lg">
          <WifiOff className="h-3.5 w-3.5" />
          Offline Mode · Local IndexedDB & Cached Images Active
        </div>
      )}
    </div>
  );
};
