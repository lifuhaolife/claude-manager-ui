import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Toaster } from 'sonner';
import { Sidebar } from './Sidebar';
import { SearchPalette } from './SearchPalette';
import { useApi } from '@/hooks/useApi';
import { useKeyboard } from '@/hooks/useKeyboard';
import { useTranslation } from 'react-i18next';
import { Bell, GitBranch, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

const pageTitles: Record<string, string> = {
  '/': 'dashboard',
  '/skills': 'skills',
  '/agents': 'agents',
  '/hooks': 'hooks',
  '/commands': 'commands',
  '/plugins': 'plugins',
  '/config': 'config',
  '/export': 'export',
};

export function Layout() {
  const { loadAll } = useApi();
  useKeyboard();
  const { t } = useTranslation();
  const location = useLocation();
  const [searchFocused, setSearchFocused] = useState(false);

  useEffect(() => {
    loadAll().catch(console.error);
  }, []);

  const currentPage = pageTitles[location.pathname] || 'dashboard';
  const pageTitle = t(`nav.${currentPage}`);

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-zinc-950">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top Navigation Bar */}
        <header className="glass border-b border-zinc-800/60 px-6 py-3 flex items-center justify-between gap-4">
          {/* Breadcrumb */}
          <div className="flex items-center gap-2 flex-1">
            <nav className="flex items-center text-sm text-zinc-500">
              <span className="text-zinc-400 font-medium">{pageTitle}</span>
            </nav>
          </div>

          {/* Search in top bar */}
          <div className={cn(
            'relative transition-all duration-200',
            searchFocused ? 'w-64' : 'w-48'
          )}>
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-500" />
            <Input
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setSearchFocused(false)}
              placeholder={`${t('common.search')}...`}
              className="h-8 pl-8 text-xs bg-zinc-900/50 border-zinc-700/50"
            />
          </div>

          {/* Quick actions */}
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" className="h-8 w-8 text-zinc-400 hover:text-zinc-200">
              <GitBranch className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" className="h-8 w-8 text-zinc-400 hover:text-zinc-200 relative">
              <Bell className="h-4 w-4" />
              <span className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-primary" />
            </Button>
          </div>
        </header>

        {/* Main content */}
        <main className="flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
      <SearchPalette />
      <Toaster
        theme="dark"
        position="bottom-right"
        toastOptions={{
          classNames: {
            toast: 'glass-card border-zinc-700',
            title: 'text-zinc-100',
            description: 'text-zinc-400',
          },
        }}
      />
    </div>
  );
}
