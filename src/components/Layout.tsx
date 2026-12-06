import React, { useState } from 'react';
import {
  LayoutDashboard,
  Map as MapIcon,
  ClipboardCheck,
  FileSpreadsheet,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
  Bell,
  Sun,
  Moon,
  Globe,
  User,
  Menu,
  X,
  Building2,
  UserCheck,
  Users,
  ListTodo,
  FilePlus2,
  Sparkles,
} from 'lucide-react';
import { useForestGuard } from '../context/ForestGuardContext';
import { InspectorPageId, Language, PageId } from '../types/forest';

const GOV_NAV_ITEMS: Array<{ id: PageId; icon: React.FC<{ className?: string }> }> = [
  { id: 'overview', icon: LayoutDashboard },
  { id: 'monitoring', icon: MapIcon },
  { id: 'inspectors', icon: Users },
  { id: 'inspections', icon: ClipboardCheck },
  { id: 'ai_advisor', icon: Sparkles },
  { id: 'reports', icon: FileSpreadsheet },
  { id: 'settings', icon: Settings },
];

const INSPECTOR_NAV_ITEMS: Array<{ id: InspectorPageId; icon: React.FC<{ className?: string }> }> = [
  { id: 'inspector_dashboard', icon: LayoutDashboard },
  { id: 'inspector_map', icon: MapIcon },
  { id: 'inspector_tasks', icon: ListTodo },
  { id: 'inspector_reports', icon: FilePlus2 },
  { id: 'inspector_profile', icon: User },
];

export const EcoLensLogo: React.FC<{ collapsed?: boolean }> = ({ collapsed }) => (
  <div className="flex items-center gap-2.5">
    <svg
      width="30"
      height="30"
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0"
      aria-hidden="true"
    >
      <rect width="32" height="32" rx="8" fill="#163D2B" />
      <circle cx="14.5" cy="14.5" r="7.5" stroke="#E8F5EC" strokeWidth="2" />
      <path d="M20.1 20.1L25 25" stroke="#74C69D" strokeWidth="2.4" strokeLinecap="round" />
      <path
        d="M11.3 17.3C11.3 13.4 13.9 10.9 17.8 11C17.9 14.9 15.4 17.4 11.3 17.3Z"
        fill="#74C69D"
      />
      <path d="M12.1 16.6L16.1 12.7" stroke="#163D2B" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
    {!collapsed && (
      <span className="truncate font-display text-sm font-bold tracking-tight text-[#17251D] dark:text-white whitespace-nowrap">
        EcoLens
      </span>
    )}
  </div>
);

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    page,
    setPage,
    language,
    setLanguage,
    t,
    theme,
    toggleTheme,
    userRoleMode,
    setUserRoleMode,
    inspectorPage,
    setInspectorPage,
    activeInspector,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
  } = useForestGuard();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const roleNotifications = notifications.filter(
    (n) =>
      n.targetRole === userRoleMode &&
      (userRoleMode === 'government' || !n.targetInspectorId || n.targetInspectorId === activeInspector.id)
  );
  const unreadNotifCount = roleNotifications.filter((n) => !n.read).length;

  return (
    <div className="flex min-h-screen bg-[#F7F8F7] text-[#17251D] dark:bg-[#0D1511] dark:text-[#EDF3EF]">
      {/* Desktop Sidebar */}
      <aside
        className={`no-print hidden flex-col border-r border-slate-200/80 bg-white transition-all duration-150 dark:border-slate-800 dark:bg-[#121D17] lg:flex ${
          collapsed ? 'w-[68px]' : 'w-[228px]'
        }`}
      >
        <div className="flex h-14 items-center justify-between border-b border-slate-200/80 px-3.5 dark:border-slate-800">
          <EcoLensLogo collapsed={collapsed} />
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-white"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
        </div>

        <nav className="flex-1 space-y-0.5 overflow-y-auto px-2.5 py-3" aria-label="Main navigation">
          {userRoleMode === 'government'
            ? GOV_NAV_ITEMS.map(({ id, icon: Icon }) => {
                const active = page === id;
                return (
                  <button
                    key={id}
                    onClick={() => setPage(id)}
                    title={t.nav[id]}
                    className={`flex min-h-[40px] w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-[13px] font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#E8F5EC] text-[#163D2B] dark:bg-[#1E3B2B] dark:text-[#9CE0B6]'
                        : 'text-slate-600 hover:bg-slate-100/80 hover:text-[#17251D] dark:text-slate-300 dark:hover:bg-slate-800/60 dark:hover:text-white'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {!collapsed && <span className="truncate">{t.nav[id]}</span>}
                  </button>
                );
              })
            : INSPECTOR_NAV_ITEMS.map(({ id, icon: Icon }) => {
                const active = inspectorPage === id;
                return (
                  <button
                    key={id}
                    onClick={() => setInspectorPage(id)}
                    title={t.inspectorNav[id]}
                    className={`flex min-h-[40px] w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-[13px] font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#E8F5EC] text-[#163D2B] dark:bg-[#1E3B2B] dark:text-[#9CE0B6]'
                        : 'text-slate-600 hover:bg-slate-100/80 hover:text-[#17251D] dark:text-slate-300 dark:hover:bg-slate-800/60 dark:hover:text-white'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {!collapsed && <span className="truncate">{t.inspectorNav[id]}</span>}
                  </button>
                );
              })}
        </nav>
      </aside>

      {/* Mobile Drawer (Government Mode) */}
      {mobileNavOpen && userRoleMode === 'government' && (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-[1px]"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-10 flex w-64 flex-col bg-white shadow-xl dark:bg-[#121D17]">
            <div className="flex h-14 items-center justify-between border-b border-slate-200 px-4 dark:border-slate-800">
              <EcoLensLogo />
              <button
                onClick={() => setMobileNavOpen(false)}
                className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label={t.common.close}
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 overflow-y-auto p-3">
              {GOV_NAV_ITEMS.map(({ id, icon: Icon }) => {
                const active = page === id;
                return (
                  <button
                    key={id}
                    onClick={() => {
                      setPage(id);
                      setMobileNavOpen(false);
                    }}
                    className={`flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition-colors ${
                      active
                        ? 'bg-[#E8F5EC] text-[#163D2B] dark:bg-[#1E3B2B] dark:text-[#9CE0B6]'
                        : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{t.nav[id]}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Compact Top Header */}
        <header className="no-print sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-sm dark:border-slate-800 dark:bg-[#121D17]/95">
          <div className="flex h-14 items-center justify-between gap-3 px-4 lg:px-6">
            <div className="flex min-w-0 items-center gap-3">
              {userRoleMode === 'government' && (
                <button
                  onClick={() => setMobileNavOpen(true)}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 lg:hidden dark:text-slate-300 dark:hover:bg-slate-800"
                  aria-label="Menu"
                >
                  <Menu className="h-5 w-5" />
                </button>
              )}

              <div className="flex min-w-0 items-center gap-2.5">
                <div className="lg:hidden">
                  <EcoLensLogo />
                </div>
                <span className="hidden truncate text-xs font-medium text-[#17251D] dark:text-white xl:inline">
                  {t.tagline}
                </span>
                <span className="hidden text-slate-300 dark:text-slate-700 xl:inline">·</span>
                <span className="hidden truncate text-xs font-medium text-slate-500 sm:inline dark:text-slate-400">
                  {t.pilotBadge}
                </span>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {/* Compact Government / Inspector Mode Switcher */}
              <div
                className="flex items-center rounded-xl border border-slate-200 bg-[#F7F8F7] p-0.5 dark:border-slate-700 dark:bg-[#192820]"
                role="group"
                aria-label="User role mode"
              >
                <button
                  onClick={() => setUserRoleMode('government')}
                  className={`flex min-h-[32px] items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    userRoleMode === 'government'
                      ? 'bg-[#163D2B] text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
                  }`}
                >
                  <Building2 className="h-3.5 w-3.5" />
                  <span>{t.roles.government}</span>
                </button>
                <button
                  onClick={() => setUserRoleMode('inspector')}
                  className={`flex min-h-[32px] items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    userRoleMode === 'inspector'
                      ? 'bg-[#287A4B] text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
                  }`}
                >
                  <UserCheck className="h-3.5 w-3.5" />
                  <span>{t.roles.inspector}</span>
                </button>
              </div>

              {/* Language Selector */}
              <div className="flex min-h-[36px] items-center gap-1 rounded-xl border border-slate-200 bg-white px-2 dark:border-slate-700 dark:bg-[#121D17]">
                <Globe className="h-3.5 w-3.5 text-slate-400" />
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value as Language)}
                  aria-label={t.settingsUi.languageLabel}
                  className="bg-transparent py-1 text-xs font-medium text-[#17251D] focus:outline-none dark:text-white"
                >
                  <option value="uz" className="dark:bg-[#121D17]">UZ</option>
                  <option value="ru" className="dark:bg-[#121D17]">RU</option>
                  <option value="en" className="dark:bg-[#121D17]">EN</option>
                </select>
              </div>

              {/* Notifications */}
              <div className="relative">
                <button
                  onClick={() => setNotifOpen(!notifOpen)}
                  className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  aria-label={t.topbar.notifications}
                >
                  <Bell className="h-4 w-4" />
                  {unreadNotifCount > 0 && (
                    <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#DC2626] px-1 font-mono text-[10px] font-semibold text-white tabular-nums">
                      {unreadNotifCount}
                    </span>
                  )}
                </button>
                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-slate-200 bg-white p-3.5 shadow-lg dark:border-slate-800 dark:bg-[#17251D]">
                    <div className="mb-2.5 flex items-center justify-between text-xs font-semibold text-[#17251D] dark:text-white">
                      <span>{t.topbar.notifications}</span>
                      <div className="flex items-center gap-2">
                        {unreadNotifCount > 0 && (
                          <button
                            onClick={markAllNotificationsRead}
                            className="text-[11px] font-medium text-[#287A4B] hover:underline"
                          >
                            {t.topbar.markRead}
                          </button>
                        )}
                        <button
                          onClick={() => setNotifOpen(false)}
                          className="rounded p-0.5 text-slate-400 hover:text-slate-600"
                          aria-label={t.common.close}
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    {roleNotifications.length === 0 ? (
                      <p className="py-3 text-center text-xs text-slate-500">
                        {t.topbar.noNotifications}
                      </p>
                    ) : (
                      <div className="space-y-1.5">
                        {roleNotifications.slice(0, 5).map((n) => (
                          <button
                            key={n.id}
                            onClick={() => {
                              markNotificationRead(n.id);
                              if (userRoleMode === 'inspector') {
                                setInspectorPage(
                                  n.reportId && !n.taskId
                                    ? 'inspector_reports'
                                    : 'inspector_tasks'
                                );
                              } else {
                                setPage(n.reportId ? 'inspectors' : 'inspections');
                              }
                              setNotifOpen(false);
                            }}
                            className={`w-full rounded-xl border px-3 py-2 text-left text-xs transition-colors ${
                              n.read
                                ? 'border-slate-100 opacity-75 dark:border-slate-800'
                                : 'border-[#287A4B]/30 bg-[#E8F5EC]/50 dark:bg-[#1E3B2B]/40'
                            }`}
                          >
                            <div className="font-semibold text-[#17251D] dark:text-white">
                              {n.title}
                            </div>
                            <div className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-300">
                              {n.message}
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Theme Toggle */}
              <button
                onClick={toggleTheme}
                className="hidden h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition-colors hover:bg-slate-50 sm:flex dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                aria-label={t.settingsUi.themeLabel}
              >
                {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
              </button>

              {/* Profile */}
              <div className="hidden items-center gap-2 border-l border-slate-200 pl-2.5 md:flex dark:border-slate-800">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#E8F5EC] text-[#163D2B] dark:bg-[#1E3B2B] dark:text-[#9CE0B6]">
                  <User className="h-4 w-4" />
                </div>
                <div className="text-xs leading-tight">
                  <div className="font-medium text-[#17251D] dark:text-white whitespace-nowrap">
                    {userRoleMode === 'government' ? 'Bo‘stonliq GIS' : activeInspector.name}
                  </div>
                  <div className="text-[11px] text-[#64748B] dark:text-slate-400 whitespace-nowrap">
                    {userRoleMode === 'government' ? t.topbar.inspectorRole : t.roles.inspector}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main
          className={`mx-auto w-full max-w-[1440px] flex-1 p-4 lg:p-6 ${
            userRoleMode === 'inspector' ? 'pb-22 lg:pb-6' : ''
          }`}
        >
          {children}
        </main>
      </div>

      {/* Mobile Bottom Tab Bar (Inspector Mode Only) */}
      {userRoleMode === 'inspector' && (
        <nav
          aria-label="Inspector mobile navigation"
          className="no-print fixed right-0 bottom-0 left-0 z-40 grid h-16 grid-cols-5 border-t border-slate-200 bg-white/95 backdrop-blur-md lg:hidden dark:border-slate-800 dark:bg-[#121D17]/95"
        >
          {INSPECTOR_NAV_ITEMS.map(({ id, icon: Icon }) => {
            const active = inspectorPage === id;
            return (
              <button
                key={id}
                onClick={() => setInspectorPage(id)}
                className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 px-1 text-[10px] font-medium transition-colors ${
                  active
                    ? 'text-[#163D2B] dark:text-[#9CE0B6]'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className={`h-5 w-5 ${active ? 'stroke-[2.25]' : ''}`} />
                <span className="max-w-full truncate px-0.5">{t.inspectorNav[id]}</span>
              </button>
            );
          })}
        </nav>
      )}
    </div>
  );
};
