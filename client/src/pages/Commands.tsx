import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Terminal, Search, X, ExternalLink } from 'lucide-react';
import { useStore, type Command } from '@/store/useStore';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import { useTranslation } from 'react-i18next';
import { useApi } from '@/hooks/useApi';
import { toast } from 'sonner';

function CommandCard({ cmd, isSelected, onClick }: {
  cmd: Command;
  isSelected: boolean;
  onClick: () => void;
}) {
  const { t } = useTranslation();

  return (
    <motion.button
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ scale: 1.01 }}
      whileTap={{ scale: 0.99 }}
      onClick={onClick}
      className={cn(
        'w-full flex items-start gap-4 rounded-xl p-4 text-left transition-all border',
        isSelected
          ? 'bg-emerald-500/10 border-emerald-500/30'
          : 'glass-card border-transparent hover:border-zinc-700'
      )}
    >
      <div className="flex-shrink-0 rounded-lg bg-emerald-500/20 p-2">
        <Terminal className="h-4 w-4 text-emerald-400" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <code className={cn(
            'text-sm font-mono font-semibold',
            isSelected ? 'text-emerald-300' : 'text-emerald-400'
          )}>
            /{cmd.name}
          </code>
          {cmd.source === 'plugin' && cmd.plugin && (
            <Badge variant="warning" className="text-xs">{cmd.plugin}</Badge>
          )}
        </div>
        {cmd.description && (
          <p className="mt-1 text-xs text-zinc-500 line-clamp-2 leading-relaxed">
            {cmd.description}
          </p>
        )}
      </div>
    </motion.button>
  );
}

function CommandDetail({ cmd, onClose }: { cmd: Command; onClose: () => void }) {
  return (
    <motion.div
      initial={{ x: 20, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: 20, opacity: 0 }}
      transition={{ type: 'spring', stiffness: 400, damping: 40 }}
      className="glass w-96 flex-shrink-0 border-l border-zinc-800 flex flex-col"
    >
      <div className="flex items-start justify-between border-b border-zinc-800 p-4">
        <div className="flex items-start gap-3">
          <div className="rounded-lg bg-emerald-500/20 p-2">
            <Terminal className="h-4 w-4 text-emerald-400" />
          </div>
          <div>
            <code className="text-sm font-mono font-semibold text-emerald-400">/{cmd.name}</code>
            <p className="text-xs text-zinc-500 mt-0.5">{cmd.title}</p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-800 hover:text-zinc-300"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="border-b border-zinc-800 px-4 py-2.5">
        <div className="flex items-center gap-2 text-xs text-zinc-500">
          <ExternalLink className="h-3 w-3" />
          <span className="truncate">{cmd.filePath}</span>
        </div>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-4">
          <pre className="text-xs text-zinc-400 whitespace-pre-wrap font-mono leading-relaxed">
            {cmd.content}
          </pre>
        </div>
      </ScrollArea>
    </motion.div>
  );
}

export function Commands() {
  const { commands } = useStore();
  const { loadCommands } = useApi();
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Command | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { t } = useTranslation();

  useEffect(() => {
    setLoading(true);
    loadCommands()
      .catch((err) => {
        const errorMsg = String(err);
        setError(errorMsg);
        toast.error(`Failed to load commands: ${errorMsg}`);
      })
      .finally(() => setLoading(false));
  }, []);

  const filtered = commands.filter((c) => {
    const q = search.toLowerCase();
    return (
      !q ||
      c.name.toLowerCase().includes(q) ||
      c.title.toLowerCase().includes(q) ||
      c.description.toLowerCase().includes(q)
    );
  });

  return (
    <div className="flex h-full">
      <div className="flex-1 overflow-y-auto">
        <div className="p-6 space-y-5">
          <div>
            <h1 className="text-xl font-bold text-zinc-100">{t('commands.title')}</h1>
            <p className="text-sm text-zinc-500 mt-0.5">
              {commands.length} {t('commands.subtitle')}
            </p>
          </div>

          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('commands.searchPlaceholder')}
              className="pl-9"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>

          <div className="space-y-2">
            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="glass-card rounded-xl p-4 animate-pulse">
                    <div className="h-4 bg-zinc-800 rounded w-32 mb-3" />
                    <div className="space-y-2">
                      <div className="h-3 bg-zinc-800 rounded w-full" />
                      <div className="h-3 bg-zinc-800 rounded w-3/4" />
                    </div>
                  </div>
                ))}
              </div>
            ) : error ? (
              <div className="glass-card rounded-xl p-10 text-center border border-red-500/30">
                <Terminal className="h-10 w-10 text-red-400 mx-auto mb-3" />
                <p className="text-red-400 text-sm">{error}</p>
              </div>
            ) : filtered.length > 0 ? (
              filtered.map((cmd) => (
                <CommandCard
                  key={cmd.filePath}
                  cmd={cmd}
                  isSelected={selected?.filePath === cmd.filePath}
                  onClick={() => setSelected(selected?.filePath === cmd.filePath ? null : cmd)}
                />
              ))
            ) : (
              <div className="glass-card rounded-xl p-10 text-center">
                <Terminal className="h-10 w-10 text-zinc-700 mx-auto mb-3" />
                <p className="text-zinc-500 text-sm">
                  {search ? t('commands.noResults') : t('commands.noCommands')}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      <AnimatePresence>
        {selected && (
          <CommandDetail cmd={selected} onClose={() => setSelected(null)} />
        )}
      </AnimatePresence>
    </div>
  );
}
