import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Bot, X, ExternalLink, Zap } from 'lucide-react';
import { useStore, type Agent } from '@/store/useStore';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import { useTranslation } from 'react-i18next';

function modelVariant(model?: string): 'haiku' | 'sonnet' | 'opus' | 'secondary' {
  if (!model) return 'secondary';
  if (model.includes('haiku')) return 'haiku';
  if (model.includes('sonnet')) return 'sonnet';
  if (model.includes('opus')) return 'opus';
  return 'secondary';
}

function AgentRow({ agent, isSelected, onClick }: {
  agent: Agent;
  isSelected: boolean;
  onClick: () => void;
}) {
  const { t } = useTranslation();

  return (
    <motion.button
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      whileHover={{ x: 2 }}
      onClick={onClick}
      className={cn(
        'w-full flex items-start gap-4 rounded-xl p-4 text-left transition-all duration-150 border',
        isSelected
          ? 'bg-cyan-500/10 border-cyan-500/30'
          : 'glass-card border-transparent hover:border-zinc-700'
      )}
    >
      <div className="flex-shrink-0 rounded-xl bg-cyan-500/20 p-3">
        <Bot className="h-5 w-5 text-cyan-400" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold text-zinc-100">{agent.title}</h3>
          {agent.model && (
            <Badge variant={modelVariant(agent.model)}>{agent.model}</Badge>
          )}
        </div>
        {agent.description && (
          <p className="mt-1 text-xs text-zinc-500 line-clamp-2 leading-relaxed">
            {agent.description}
          </p>
        )}
        {agent.triggerWhen && (
          <div className="mt-2 flex items-center gap-1.5 text-xs text-zinc-600">
            <Zap className="h-3 w-3" />
            <span className="truncate">{t('agents.trigger')}: {agent.triggerWhen}</span>
          </div>
        )}
        <div className="mt-2 flex flex-wrap gap-1">
          {agent.tags.slice(0, 4).map((tag) => (
            <Badge key={tag} variant="secondary">{tag}</Badge>
          ))}
        </div>
      </div>
    </motion.button>
  );
}

function AgentDetail({ agent, onClose }: { agent: Agent; onClose: () => void }) {
  const { t } = useTranslation();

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
          <div className="rounded-xl bg-cyan-500/20 p-2.5">
            <Bot className="h-5 w-5 text-cyan-400" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-zinc-100">{agent.title}</h3>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-xs text-zinc-500">{agent.name}</span>
              {agent.model && (
                <Badge variant={modelVariant(agent.model)} className="text-xs">
                  {agent.model}
                </Badge>
              )}
            </div>
          </div>
        </div>
        <button
          onClick={onClose}
          className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-800 hover:text-zinc-300"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {agent.triggerWhen && (
        <div className="border-b border-zinc-800 px-4 py-3">
          <div className="text-xs font-medium text-zinc-400 mb-1">{t('agents.trigger')}</div>
          <div className="text-xs text-zinc-500 bg-zinc-900 rounded-lg p-2.5">
            {agent.triggerWhen}
          </div>
        </div>
      )}

      <div className="border-b border-zinc-800 px-4 py-2.5">
        <div className="flex items-center gap-2 text-xs text-zinc-500">
          <ExternalLink className="h-3 w-3" />
          <span className="truncate">{agent.filePath}</span>
        </div>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-4">
          <pre className="text-xs text-zinc-400 whitespace-pre-wrap font-mono leading-relaxed">
            {agent.content}
          </pre>
        </div>
      </ScrollArea>
    </motion.div>
  );
}

export function Agents() {
  const { agents } = useStore();
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Agent | null>(null);
  const { t } = useTranslation();

  const filtered = agents.filter((a) => {
    const q = search.toLowerCase();
    return (
      !q ||
      a.title.toLowerCase().includes(q) ||
      a.description.toLowerCase().includes(q) ||
      a.name.toLowerCase().includes(q) ||
      (a.model && a.model.toLowerCase().includes(q))
    );
  });

  return (
    <div className="flex h-full">
      <div className="flex-1 overflow-y-auto">
        <div className="p-6 space-y-5">
          <div>
            <h1 className="text-xl font-bold text-zinc-100">{t('agents.title')}</h1>
            <p className="text-sm text-zinc-500 mt-0.5">{agents.length} {t('agents.subtitle')}</p>
          </div>

          <div className="relative">
            <Bot className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('agents.searchPlaceholder')}
              className="pl-9"
            />
          </div>

          <div className="space-y-2">
            {filtered.length > 0 ? (
              filtered.map((agent) => (
                <AgentRow
                  key={agent.filePath}
                  agent={agent}
                  isSelected={selected?.filePath === agent.filePath}
                  onClick={() => setSelected(selected?.filePath === agent.filePath ? null : agent)}
                />
              ))
            ) : (
              <div className="glass-card rounded-xl p-10 text-center">
                <Bot className="h-10 w-10 text-zinc-700 mx-auto mb-3" />
                <p className="text-zinc-500 text-sm">
                  {search ? t('agents.noResults') : t('agents.noAgents')}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      <AnimatePresence>
        {selected && (
          <AgentDetail agent={selected} onClose={() => setSelected(null)} />
        )}
      </AnimatePresence>
    </div>
  );
}
