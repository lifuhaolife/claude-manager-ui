import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Wand2, Bot, Terminal, X } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { cn } from '@/lib/utils';
import { useTranslation } from 'react-i18next';

type ResultItem = {
  type: 'skill' | 'agent' | 'command';
  name: string;
  title: string;
  description: string;
  route: string;
};

export function SearchPalette() {
  const { isSearchOpen, setSearchOpen, skills, agents, commands } = useStore();
  const [query, setQuery] = useState('');
  const [selectedIdx, setSelectedIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const { t } = useTranslation();

  useEffect(() => {
    if (isSearchOpen) {
      setQuery('');
      setSelectedIdx(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isSearchOpen]);

  const results: ResultItem[] = query.trim()
    ? [
        ...skills
          .filter(
            (s) =>
              s.title.toLowerCase().includes(query.toLowerCase()) ||
              s.description.toLowerCase().includes(query.toLowerCase()) ||
              s.tags.some((t) => t.toLowerCase().includes(query.toLowerCase()))
          )
          .slice(0, 5)
          .map((s) => ({
            type: 'skill' as const,
            name: s.name,
            title: s.title,
            description: s.description,
            route: '/skills',
          })),
        ...agents
          .filter(
            (a) =>
              a.title.toLowerCase().includes(query.toLowerCase()) ||
              a.description.toLowerCase().includes(query.toLowerCase())
          )
          .slice(0, 3)
          .map((a) => ({
            type: 'agent' as const,
            name: a.name,
            title: a.title,
            description: a.description,
            route: '/agents',
          })),
        ...commands
          .filter(
            (c) =>
              c.title.toLowerCase().includes(query.toLowerCase()) ||
              c.description.toLowerCase().includes(query.toLowerCase())
          )
          .slice(0, 3)
          .map((c) => ({
            type: 'command' as const,
            name: c.name,
            title: c.title,
            description: c.description,
            route: '/commands',
          })),
      ]
    : [];

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIdx((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIdx((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter' && results[selectedIdx]) {
      navigate(results[selectedIdx].route);
      setSearchOpen(false);
    }
  };

  const typeIcon = {
    skill: <Wand2 className="h-4 w-4 text-violet-400" />,
    agent: <Bot className="h-4 w-4 text-cyan-400" />,
    command: <Terminal className="h-4 w-4 text-emerald-400" />,
  };

  const typeLabel = {
    skill: t('nav.skills'),
    agent: t('nav.agents'),
    command: t('nav.commands'),
  };

  return (
    <AnimatePresence>
      {isSearchOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm"
            onClick={() => setSearchOpen(false)}
          />

          {/* Palette */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -8 }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
            className="fixed left-1/2 top-[20%] z-50 w-full max-w-lg -translate-x-1/2"
          >
            <div className="glass-card overflow-hidden rounded-xl shadow-2xl glow-primary">
              {/* Search input */}
              <div className="flex items-center gap-3 border-b border-zinc-800 px-4 py-3">
                <Search className="h-4 w-4 flex-shrink-0 text-zinc-400" />
                <input
                  ref={inputRef}
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setSelectedIdx(0);
                  }}
                  onKeyDown={handleKeyDown}
                  placeholder={t('skills.searchPlaceholder')}
                  className="flex-1 bg-transparent text-sm text-zinc-100 outline-none placeholder:text-zinc-500"
                />
                <button
                  onClick={() => setSearchOpen(false)}
                  className="rounded p-1 text-zinc-500 hover:text-zinc-300"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Results */}
              {results.length > 0 ? (
                <div className="max-h-80 overflow-y-auto py-1.5">
                  {results.map((item, idx) => (
                    <button
                      key={`${item.type}-${item.name}`}
                      onMouseEnter={() => setSelectedIdx(idx)}
                      onClick={() => {
                        navigate(item.route);
                        setSearchOpen(false);
                      }}
                      className={cn(
                        'flex w-full items-start gap-3 px-4 py-2.5 text-left transition-colors',
                        idx === selectedIdx ? 'bg-primary/10' : 'hover:bg-zinc-800/50'
                      )}
                    >
                      <div className="mt-0.5 flex-shrink-0">{typeIcon[item.type]}</div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-zinc-100 truncate">
                            {item.title}
                          </span>
                          <span className="text-xs text-zinc-600 flex-shrink-0">
                            {typeLabel[item.type]}
                          </span>
                        </div>
                        {item.description && (
                          <p className="mt-0.5 text-xs text-zinc-500 truncate">
                            {item.description}
                          </p>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              ) : query.trim() ? (
                <div className="py-8 text-center text-sm text-zinc-500">
                  No results for "{query}"
                </div>
              ) : (
                <div className="py-6 text-center text-sm text-zinc-600">
                  {t('skills.searchPlaceholder')}
                </div>
              )}

              {/* Footer hints */}
              <div className="border-t border-zinc-800 px-4 py-2 flex items-center gap-4 text-xs text-zinc-600">
                <span className="flex items-center gap-1">
                  <kbd className="rounded border border-zinc-700 bg-zinc-800 px-1 py-0.5 font-mono text-zinc-500">↑↓</kbd>
                  {t('keyboard.navigate')}
                </span>
                <span className="flex items-center gap-1">
                  <kbd className="rounded border border-zinc-700 bg-zinc-800 px-1 py-0.5 font-mono text-zinc-500">↵</kbd>
                  {t('keyboard.open')}
                </span>
                <span className="flex items-center gap-1">
                  <kbd className="rounded border border-zinc-700 bg-zinc-800 px-1 py-0.5 font-mono text-zinc-500">esc</kbd>
                  {t('keyboard.close')}
                </span>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
