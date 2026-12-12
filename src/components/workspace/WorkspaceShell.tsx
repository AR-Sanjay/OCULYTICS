import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Activity,
  Bell,
  Bot,
  ChevronLeft,
  ChevronRight,
  Eye,
  Globe2,
  LayoutDashboard,
  LogOut,
  Menu,
  Microscope,
  ScanEye,
  Search,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { useAuth, type UserRole } from '../../context/AuthContext.tsx';
import { EyeExplorationExperience } from '../public/EyeExplorationExperience.tsx';
import { DashboardOverview } from './DashboardOverview.tsx';
import { PatientsView } from './PatientsView.tsx';
import { DetectModule } from './DetectModule.tsx';
import { CopilotModule } from './CopilotModule.tsx';
import { TrackModule } from './TrackModule.tsx';
import { ResearchModule } from './ResearchModule.tsx';
import { ReachModule } from './ReachModule.tsx';
import { AdminModule } from './AdminModule.tsx';

export type WorkspaceTab =
  | 'dashboard'
  | 'patients'
  | 'detect'
  | 'copilot'
  | 'track'
  | 'research'
  | 'reach'
  | 'anatomy'
  | 'admin';

interface WorkspaceShellProps {
  onExitToPublic: () => void;
}

export const WorkspaceShell: React.FC<WorkspaceShellProps> = ({ onExitToPublic }) => {
  const { user, signInDemo, logout, apiFetch } = useAuth();
  const [activeTab, setActiveTab] = useState<WorkspaceTab>(() =>
    user?.role === 'researcher'
      ? 'research'
      : user?.role === 'administrator'
        ? 'admin'
        : 'dashboard',
  );
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [quickSearch, setQuickSearch] = useState('');
  const [notifications, setNotifications] = useState<
    Array<{ id: string; text: string; targetTab: WorkspaceTab }>
  >([]);

  useEffect(() => {
    apiFetch('/api/dashboard')
      .then((r) => r.json())
      .then((d) => {
        const items: Array<{ id: string; text: string; targetTab: WorkspaceTab }> = [];
        if (d.metrics?.pendingScanReviews > 0) {
          items.push({
            id: 'pending-scans',
            text: `${d.metrics.pendingScanReviews} imaging job(s) awaiting clinician review.`,
            targetTab: 'detect',
          });
        }
        if (d.metrics?.patientsRequiringFollowup > 0) {
          items.push({
            id: 'followups',
            text: `${d.metrics.patientsRequiringFollowup} scheduled/overdue follow-up task(s).`,
            targetTab: 'track',
          });
        }
        if (d.metrics?.activeReachReferrals > 0) {
          items.push({
            id: 'reach',
            text: `${d.metrics.activeReachReferrals} remote Reach referral(s) awaiting triage.`,
            targetTab: 'reach',
          });
        }
        setNotifications(items);
      })
      .catch(() => {});
  }, [activeTab]);

  const navItems: Array<{
    id: WorkspaceTab;
    label: string;
    icon: React.ReactNode;
    roles: UserRole[];
  }> = [
    {
      id: 'dashboard',
      label: 'Clinical Dashboard',
      icon: <LayoutDashboard className="w-4 h-4 shrink-0" />,
      roles: ['ophthalmologist', 'researcher', 'administrator'],
    },
    {
      id: 'patients',
      label: user?.role === 'researcher' ? 'De-identified Cohorts' : 'Patient Management',
      icon: <Users className="w-4 h-4 shrink-0" />,
      roles: ['ophthalmologist', 'researcher', 'administrator'],
    },
    {
      id: 'detect',
      label: 'OCULYTICS Detect',
      icon: <ScanEye className="w-4 h-4 shrink-0" />,
      roles: ['ophthalmologist', 'researcher', 'administrator'],
    },
    {
      id: 'copilot',
      label: 'OCULYTICS Copilot',
      icon: <Bot className="w-4 h-4 shrink-0" />,
      roles: ['ophthalmologist', 'researcher', 'administrator'],
    },
    {
      id: 'track',
      label: 'OCULYTICS Track',
      icon: <Activity className="w-4 h-4 shrink-0" />,
      roles: ['ophthalmologist', 'researcher', 'administrator'],
    },
    {
      id: 'research',
      label: 'OCULYTICS Research',
      icon: <Microscope className="w-4 h-4 shrink-0" />,
      roles: ['ophthalmologist', 'researcher', 'administrator'],
    },
    {
      id: 'reach',
      label: 'OCULYTICS Reach',
      icon: <Globe2 className="w-4 h-4 shrink-0" />,
      roles: ['ophthalmologist', 'researcher', 'administrator'],
    },
    {
      id: 'anatomy',
      label: '3D Eye Anatomy',
      icon: <Eye className="w-4 h-4 shrink-0" />,
      roles: ['ophthalmologist', 'researcher', 'administrator'],
    },
    {
      id: 'admin',
      label: 'Administration & Audit',
      icon: <ShieldCheck className="w-4 h-4 shrink-0" />,
      roles: ['administrator'],
    },
  ];

  const visibleNavItems = navItems.filter((item) =>
    user ? item.roles.includes(user.role) : true,
  );

  const currentTitle =
    visibleNavItems.find((i) => i.id === activeTab)?.label ?? 'Clinical Workspace';

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const term = quickSearch.trim().toLowerCase();
    if (!term) return;
    if (term.includes('research') || term.includes('gene') || term.includes('stem')) {
      setActiveTab('research');
    } else if (term.includes('detect') || term.includes('scan') || term.includes('oct')) {
      setActiveTab('detect');
    } else if (term.includes('track') || term.includes('iop') || term.includes('rnfl')) {
      setActiveTab('track');
    } else if (term.includes('reach') || term.includes('remote')) {
      setActiveTab('reach');
    } else if (term.includes('eye') || term.includes('3d') || term.includes('retina')) {
      setActiveTab('anatomy');
    } else if (term.includes('copilot') || term.includes('draft')) {
      setActiveTab('copilot');
    } else {
      setActiveTab('patients');
    }
    setQuickSearch('');
  };

  return (
    <div className="min-h-screen bg-[#060911] text-[#f4f7fb] flex">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden lg:flex flex-col border-r border-slate-800/80 bg-[#080d18] transition-all duration-200 ${
          sidebarCollapsed ? 'w-16' : 'w-64'
        }`}
      >
        <div className="h-16 px-4 border-b border-slate-800/80 flex items-center justify-between">
          {!sidebarCollapsed && (
            <button
              type="button"
              onClick={onExitToPublic}
              className="flex items-center gap-2 text-base font-bold tracking-tight text-white whitespace-nowrap"
            >
              <Eye className="w-4 h-4 text-cyan-400" />
              <span>OCULYTICS</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          >
            {sidebarCollapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <ChevronLeft className="w-4 h-4" />
            )}
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {visibleNavItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                title={item.label}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30'
                    : 'text-slate-400 hover:text-white hover:bg-slate-900/70'
                }`}
              >
                {item.icon}
                {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-800/80">
          <button
            type="button"
            onClick={onExitToPublic}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs text-slate-400 hover:text-white hover:bg-slate-900"
          >
            <Eye className="w-4 h-4 shrink-0" />
            {!sidebarCollapsed && <span>Public Website</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <motion.div
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ duration: 0.2 }}
              className="w-72 bg-[#080d18] border-r border-slate-800 p-4 flex flex-col"
            >
              <div className="flex items-center justify-between mb-6">
                <span className="flex items-center gap-2 font-bold text-white">
                  <Eye className="w-4 h-4 text-cyan-400" />
                  OCULYTICS
                </span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1.5 text-slate-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <nav className="flex-1 space-y-1">
                {visibleNavItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-medium ${
                      activeTab === item.id
                        ? 'bg-cyan-500/15 text-cyan-300'
                        : 'text-slate-300 hover:bg-slate-900'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                ))}
              </nav>
              <button
                type="button"
                onClick={onExitToPublic}
                className="mt-4 px-3 py-2 rounded-lg border border-slate-800 text-xs text-slate-300"
              >
                Return to Public Website
              </button>
            </motion.div>
            <div
              className="flex-1 bg-black/60"
              onClick={() => setMobileMenuOpen(false)}
            />
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 border-b border-slate-800/80 bg-[#060911]/95 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-slate-800 text-slate-300"
              aria-label="Open menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <h1 className="font-display text-sm sm:text-base font-semibold text-white truncate">
              {currentTitle}
            </h1>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <form onSubmit={handleSearchSubmit} className="hidden md:block relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={quickSearch}
                onChange={(e) => setQuickSearch(e.target.value)}
                placeholder="Jump to module or topic..."
                className="w-56 rounded-lg border border-slate-800 bg-[#0b101d] pl-8 pr-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
              />
            </form>

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((p) => !p);
                  setProfileOpen(false);
                }}
                aria-label="Notification Centre"
                className="relative p-2 rounded-lg border border-slate-800 bg-[#0b101d] text-slate-300 hover:text-white"
              >
                <Bell className="w-4 h-4" />
                {notifications.length > 0 && (
                  <span className="absolute -top-1 -right-1 px-1.5 py-0.2 rounded-full bg-cyan-500 text-slate-950 font-mono text-[10px] font-bold">
                    {notifications.length}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-72 rounded-xl border border-slate-800 bg-[#0b101d] p-3 space-y-2 z-40">
                  <div className="text-xs font-semibold text-white pb-1 border-b border-slate-800">
                    Clinical & Queue Alerts
                  </div>
                  {notifications.length === 0 ? (
                    <div className="text-xs text-slate-400 py-2">No active alerts.</div>
                  ) : (
                    notifications.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => {
                          setActiveTab(n.targetTab);
                          setNotifOpen(false);
                        }}
                        className="w-full text-left rounded-lg p-2.5 text-xs text-slate-300 hover:bg-slate-900"
                      >
                        {n.text}
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* Profile Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((p) => !p);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2.5 px-3 py-1.5 rounded-lg border border-slate-800 bg-[#0b101d] text-xs text-white hover:border-slate-700"
              >
                <span className="font-medium truncate max-w-[140px]">
                  {user?.displayName}
                </span>
                <span className="text-cyan-400 font-mono text-[11px] capitalize">
                  {user?.role}
                </span>
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-64 rounded-xl border border-slate-800 bg-[#0b101d] p-4 space-y-3 z-40">
                  <div>
                    <div className="text-xs font-semibold text-white">
                      {user?.displayName}
                    </div>
                    <div className="text-[11px] text-slate-400 truncate">{user?.email}</div>
                    <div className="text-[11px] text-teal-400 mt-0.5">
                      {user?.institution}
                    </div>
                  </div>

                  {user?.isDemo && (
                    <div className="border-t border-slate-800 pt-2.5">
                      <div className="text-[11px] text-slate-400 mb-1.5">
                        Switch Demonstration Role
                      </div>
                      <div className="grid grid-cols-1 gap-1">
                        {(['ophthalmologist', 'researcher', 'administrator'] as UserRole[]).map(
                          (r) => (
                            <button
                              key={r}
                              type="button"
                              onClick={async () => {
                                await signInDemo(r);
                                setActiveTab(
                                  r === 'researcher'
                                    ? 'research'
                                    : r === 'administrator'
                                      ? 'admin'
                                      : 'dashboard',
                                );
                                setProfileOpen(false);
                              }}
                              className={`text-left px-2.5 py-1.5 rounded text-xs capitalize ${
                                user.role === r
                                  ? 'bg-cyan-500/20 text-cyan-300'
                                  : 'text-slate-300 hover:bg-slate-900'
                              }`}
                            >
                              {r}
                            </button>
                          ),
                        )}
                      </div>
                    </div>
                  )}

                  <div className="border-t border-slate-800 pt-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        logout();
                        setProfileOpen(false);
                        onExitToPublic();
                      }}
                      className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded text-xs text-rose-300 hover:bg-rose-500/10"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
            >
              {activeTab === 'dashboard' && (
                <DashboardOverview
                  onQuickNavigate={(t) => setActiveTab(t as WorkspaceTab)}
                />
              )}
              {activeTab === 'patients' && <PatientsView />}
              {activeTab === 'detect' && <DetectModule />}
              {activeTab === 'copilot' && <CopilotModule />}
              {activeTab === 'track' && <TrackModule />}
              {activeTab === 'research' && <ResearchModule />}
              {activeTab === 'reach' && <ReachModule />}
              {activeTab === 'anatomy' && <EyeExplorationExperience />}
              {activeTab === 'admin' && <AdminModule />}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
};
