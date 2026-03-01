import { NavLink } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  LayoutDashboard,
  Wand2,
  Bot,
  Zap,
  Terminal,
  Puzzle,
  Settings,
  Upload,
  ChevronRight,
  Globe,
  Check,
} from 'lucide-react';
import { useStore } from '@/store/useStore';
import { cn } from '@/lib/utils';
import { useTranslation } from 'react-i18next';
import { useState } from 'react';

const navItems = [
  { to: '/', icon: LayoutDashboard, labelKey: 'dashboard' },
  { to: '/skills', icon: Wand2, labelKey: 'skills' },
  { to: '/agents', icon: Bot, labelKey: 'agents' },
  { to: '/hooks', icon: Zap, labelKey: 'hooks' },
  { to: '/commands', icon: Terminal, labelKey: 'commands' },
  { to: '/plugins', icon: Puzzle, labelKey: 'plugins' },
  { to: '/config', icon: Settings, labelKey: 'config' },
  { to: '/export', icon: Upload, labelKey: 'export' },
];

export function Sidebar() {
  const { scanResult } = useStore();
  const { t, i18n } = useTranslation();
  const [showLangMenu, setShowLangMenu] = useState(false);

  const languages = [
    { code: 'en', name: 'English', native: 'English' },
    { code: 'zh', name: '中文', native: '中文' },
  ];

  const changeLanguage = (code: string) => {
    i18n.changeLanguage(code);
    setShowLangMenu(false);
  };

  const currentLang = languages.find(l => l.code === i18n.language) || languages[0];

  return (
    <motion.aside
      initial={{ x: -20, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      transition={{ duration: 0.3 }}
      className="glass flex w-56 flex-col border-r border-zinc-800/60"
      role="navigation"
      aria-label="Main navigation"
    >
      {/* Logo */}
      <div className="flex items-center gap-3 px-5 py-5 border-b border-zinc-800/60">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/20 glow-primary" aria-hidden="true">
          <span className="text-lg font-bold text-gradient">C</span>
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-sm font-semibold text-zinc-100 truncate">{t('app.name')}</div>
          <div className="text-xs text-zinc-500">{t('app.version')}</div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-3 px-2" aria-label="Primary">
        <div className="space-y-0.5" role="menubar">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              role="menuitem"
              aria-label={t(`nav.${item.labelKey}`)}
              className={({ isActive }) =>
                cn(
                  'group flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-all duration-150',
                  isActive
                    ? 'bg-primary/15 text-primary glow-primary'
                    : 'text-zinc-400 hover:bg-zinc-800/60 hover:text-zinc-200'
                )
              }
            >
              {({ isActive }) => (
                <>
                  <item.icon className={cn('h-4 w-4 flex-shrink-0', isActive ? 'text-primary' : '')} aria-hidden="true" />
                  <span className="flex-1">{t(`nav.${item.labelKey}`)}</span>
                  {isActive && (
                    <ChevronRight className="h-3 w-3 text-primary opacity-60" aria-hidden="true" />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>

      {/* Footer stats */}
      {scanResult && (
        <div className="border-t border-zinc-800/60 px-4 py-3" aria-label="Statistics">
          <div className="text-xs text-zinc-500 mb-2">{t('plugins.enabled')}</div>
          <div className="grid grid-cols-2 gap-1.5" role="list" aria-label="Resource counts">
            <StatPill label={t('nav.skills')} value={scanResult.counts.skills} />
            <StatPill label={t('nav.agents')} value={scanResult.counts.agents} />
            <StatPill label={t('nav.commands')} value={scanResult.counts.commands} />
            <StatPill label={t('nav.plugins')} value={scanResult.counts.plugins} />
          </div>
        </div>
      )}

      {/* Language Switcher */}
      <div className="border-t border-zinc-800/60 px-4 py-3 relative">
        <button
          onClick={() => setShowLangMenu(!showLangMenu)}
          aria-expanded={showLangMenu}
          aria-haspopup="true"
          aria-label={`Current language: ${currentLang.native}. Click to change language.`}
          className="flex items-center gap-2 w-full rounded-lg px-2.5 py-2 text-xs text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200 transition-colors"
        >
          <Globe className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="flex-1 text-left">{currentLang.native}</span>
          <Check className="h-3 w-3 opacity-50" aria-hidden="true" />
        </button>

        {showLangMenu && (
          <>
            <div
              className="fixed inset-0 z-40"
              onClick={() => setShowLangMenu(false)}
              aria-hidden="true"
            />
            <div
              className="absolute bottom-full left-2 right-2 mb-1 glass-card rounded-lg border border-zinc-700 overflow-hidden z-50"
              role="menu"
              aria-label="Language selection"
            >
              {languages.map((lang) => (
                <button
                  key={lang.code}
                  onClick={() => changeLanguage(lang.code)}
                  role="menuitem"
                  aria-selected={i18n.language === lang.code}
                  className={cn(
                    'flex items-center justify-between w-full px-3 py-2 text-xs transition-colors',
                    i18n.language === lang.code
                      ? 'bg-primary/10 text-primary'
                      : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'
                  )}
                >
                  <span>{lang.native}</span>
                  {i18n.language === lang.code && (
                    <Check className="h-3 w-3" aria-hidden="true" />
                  )}
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Keyboard hint */}
      <div className="border-t border-zinc-800/60 px-4 py-3">
        <div className="flex items-center gap-2 text-xs text-zinc-600" aria-label="Keyboard shortcut hint">
          <kbd className="rounded border border-zinc-700 bg-zinc-800 px-1.5 py-0.5 font-mono text-zinc-400" aria-label="Command key">
            ⌘K
          </kbd>
          <span>{t('common.quickSearch')}</span>
        </div>
      </div>
    </motion.aside>
  );
}

function StatPill({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-center justify-between rounded-md bg-zinc-900 px-2 py-1">
      <span className="text-xs text-zinc-500">{label}</span>
      <span className="text-xs font-semibold text-zinc-300">{value}</span>
    </div>
  );
}
