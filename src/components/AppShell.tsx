import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Building2, FileText, Monitor, Plus, Zap } from 'lucide-react';
import DBELogo from './DBELogo';

interface AppShellProps {
  title: string;
  subtitle?: string;
  headerAction?: React.ReactNode;
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { path: '/', label: 'Roteiros', icon: FileText },
  { path: '/clientes', label: 'Clientes', icon: Building2 },
  { path: '/teleprompter', label: 'Teleprompter', icon: Monitor },
  { path: '/teleprompter-rapido', label: 'Rápido', icon: Zap },
];

const AppShell: React.FC<AppShellProps> = ({ title, subtitle, headerAction, children }) => {
  const location = useLocation();
  const navigate = useNavigate();

  const isActive = (path: string) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  return (
    <div className="min-h-[100dvh] bg-dbe-darker text-zinc-100 flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-zinc-800/80 bg-[#0D0D11] z-30">
        <div className="p-5 border-b border-zinc-800/80 flex items-center gap-3">
          <DBELogo className="h-9" />
        </div>

        <div className="p-4">
          <button
            onClick={() => navigate('/novo')}
            className="btn-primary w-full justify-center"
          >
            <Plus size={18} />
            Nova apresentação
          </button>
        </div>

        <nav className="flex-1 px-3 space-y-1">
          {NAV_ITEMS.map(({ path, label, icon: Icon }) => {
            const active = isActive(path);
            return (
              <button
                key={path}
                onClick={() => navigate(path)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  active
                    ? 'bg-dbe-blue/15 text-dbe-blue border border-dbe-blue/25'
                    : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900'
                }`}
              >
                <Icon size={18} />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-zinc-800/80 text-[11px] text-zinc-600">
          DBE · Dos Bastidores ao Espetáculo
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Mobile & Desktop Topbar */}
        <header className="sticky top-0 z-30 bg-dbe-darker/90 backdrop-blur-xl border-b border-zinc-800/80">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="lg:hidden shrink-0">
                <DBELogo className="h-7" />
              </div>
              <div className="min-w-0">
                <h1 className="font-display font-bold text-base sm:text-xl text-white truncate leading-tight">
                  {title}
                </h1>
                {subtitle && (
                  <p className="hidden sm:block text-xs text-zinc-500 truncate">{subtitle}</p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {headerAction}
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-4 sm:py-6 pb-[calc(5.5rem+env(safe-area-inset-bottom))] lg:pb-10">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Navegação principal"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[#0D0D11]/95 backdrop-blur-xl border-t border-zinc-800/80 pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-4 h-16 max-w-lg mx-auto px-2">
          {NAV_ITEMS.map(({ path, label, icon: Icon }) => {
            const active = isActive(path);
            return (
              <button
                key={path}
                onClick={() => navigate(path)}
                className={`flex flex-col items-center justify-center gap-1 rounded-xl transition-colors min-h-[44px] ${
                  active ? 'text-dbe-blue' : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                <div className={`px-3 py-1 rounded-full transition-colors ${active ? 'bg-dbe-blue/15' : ''}`}>
                  <Icon size={19} />
                </div>
                <span className="text-[11px] font-semibold leading-none">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};

export default AppShell;
