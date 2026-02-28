import { motion } from 'framer-motion';
import { Puzzle, Wand2, Terminal, Bot, Power, PowerOff, RefreshCw } from 'lucide-react';
import { useStore, type Plugin } from '@/store/useStore';
import { useApi } from '@/hooks/useApi';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.06 } },
};

const cardItem = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 280, damping: 28 } },
};

function PluginCard({ plugin, onToggle }: { plugin: Plugin; onToggle: (enabled: boolean) => void }) {
  const [toggling, setToggling] = useState(false);
  const { t } = useTranslation();

  const handleToggle = async (enabled: boolean) => {
    setToggling(true);
    try {
      await onToggle(enabled);
    } finally {
      setToggling(false);
    }
  };

  // Cache-based plugins cannot be toggled
  const isCachePlugin = plugin.dirPath.includes('/cache/');

  return (
    <motion.div
      variants={cardItem}
      className={cn(
        'glass-card rounded-xl p-5 transition-all border',
        plugin.enabled ? 'border-zinc-800/60' : 'border-zinc-800/30 opacity-60'
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 flex-1 min-w-0">
          <div className={cn(
            'flex-shrink-0 rounded-xl p-2.5',
            plugin.enabled ? 'bg-amber-500/20' : 'bg-zinc-800'
          )}>
            <Puzzle className={cn('h-5 w-5', plugin.enabled ? 'text-amber-400' : 'text-zinc-600')} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm font-semibold text-zinc-100 truncate">{plugin.name}</h3>
              {plugin.version && (
                <Badge variant="secondary">v{plugin.version}</Badge>
              )}
              <Badge variant={plugin.enabled ? 'success' : 'secondary'}>
                {plugin.enabled ? t('plugins.enabled') : t('plugins.disabled')}
              </Badge>
              {isCachePlugin && (
                <Badge variant="warning" className="text-xs">Cache</Badge>
              )}
            </div>
            {plugin.description && (
              <p className="mt-1 text-xs text-zinc-500 line-clamp-2 leading-relaxed">
                {plugin.description}
              </p>
            )}
          </div>
        </div>
        <Switch
          checked={plugin.enabled}
          onCheckedChange={handleToggle}
          disabled={toggling || isCachePlugin}
        />
      </div>

      {/* Asset counts */}
      <div className="mt-4 flex items-center gap-3">
        {plugin.skillCount > 0 && (
          <div className="flex items-center gap-1.5 rounded-lg bg-violet-500/10 px-2.5 py-1">
            <Wand2 className="h-3 w-3 text-violet-400" />
            <span className="text-xs text-violet-400 font-medium">{plugin.skillCount} {t('plugins.totalSkills')}</span>
          </div>
        )}
        {plugin.commandCount > 0 && (
          <div className="flex items-center gap-1.5 rounded-lg bg-emerald-500/10 px-2.5 py-1">
            <Terminal className="h-3 w-3 text-emerald-400" />
            <span className="text-xs text-emerald-400 font-medium">{plugin.commandCount} {t('plugins.totalCommands')}</span>
          </div>
        )}
        {plugin.agentCount > 0 && (
          <div className="flex items-center gap-1.5 rounded-lg bg-cyan-500/10 px-2.5 py-1">
            <Bot className="h-3 w-3 text-cyan-400" />
            <span className="text-xs text-cyan-400 font-medium">{plugin.agentCount} {t('plugins.totalSkills')}</span>
          </div>
        )}
        {plugin.skillCount === 0 && plugin.commandCount === 0 && plugin.agentCount === 0 && (
          <span className="text-xs text-zinc-600">{t('plugins.noAssets')}</span>
        )}
      </div>

      {/* Path */}
      <div className="mt-2 text-xs text-zinc-700 truncate font-mono">
        {plugin.dirPath}
      </div>
    </motion.div>
  );
}

export function Plugins() {
  const { plugins, setPlugins } = useStore();
  const { togglePlugin, loadPlugins } = useApi();
  const { t } = useTranslation();

  const handleToggle = async (name: string, enabled: boolean) => {
    try {
      await togglePlugin(name, enabled);
      const updated = plugins.map((p) =>
        p.name === name ? { ...p, enabled } : p
      );
      setPlugins(updated);
      toast.success(t('toast.pluginEnabled', { name }).replace('{{name}}', name));
    } catch (err) {
      const errorMsg = String(err);
      // Show more helpful error message
      if (errorMsg.includes('Cannot toggle cache-based plugins')) {
        toast.error('Cache-based plugins cannot be toggled. Install the plugin to manage it.');
      } else {
        toast.error(t('toast.toggleFailed', { error: errorMsg }).replace('{{error}}', errorMsg));
      }
    }
  };

  const enabledCount = plugins.filter((p) => p.enabled).length;

  return (
    <div className="h-full overflow-y-auto">
      <div className="max-w-4xl mx-auto p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-zinc-100">{t('plugins.title')}</h1>
            <p className="text-sm text-zinc-500 mt-0.5">
              {enabledCount} {t('plugins.of')} {plugins.length} {t('plugins.enabled')}
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => loadPlugins().catch(console.error)}
          >
            <RefreshCw className="h-3.5 w-3.5" />
            {t('common.refresh')}
          </Button>
        </div>

        {/* Summary bar */}
        {plugins.length > 0 && (
          <div className="glass-card rounded-xl p-4 flex items-center gap-6">
            <div className="flex items-center gap-2">
              <Power className="h-4 w-4 text-emerald-400" />
              <span className="text-sm text-zinc-300">{enabledCount} {t('plugins.enabled')}</span>
            </div>
            <div className="flex items-center gap-2">
              <PowerOff className="h-4 w-4 text-zinc-600" />
              <span className="text-sm text-zinc-500">{plugins.length - enabledCount} {t('plugins.disabled')}</span>
            </div>
            <div className="ml-auto flex items-center gap-3 text-xs text-zinc-600">
              <span>{plugins.reduce((a, p) => a + p.skillCount, 0)} {t('plugins.totalSkills')}</span>
              <span>{plugins.reduce((a, p) => a + p.commandCount, 0)} {t('plugins.totalCommands')}</span>
            </div>
          </div>
        )}

        {plugins.length > 0 ? (
          <motion.div
            variants={container}
            initial="hidden"
            animate="show"
            className="grid grid-cols-1 gap-4 sm:grid-cols-2"
          >
            {plugins.map((plugin) => (
              <PluginCard
                key={plugin.name}
                plugin={plugin}
                onToggle={(enabled) => handleToggle(plugin.name, enabled)}
              />
            ))}
          </motion.div>
        ) : (
          <div className="glass-card rounded-xl p-10 text-center">
            <Puzzle className="h-10 w-10 text-zinc-700 mx-auto mb-3" />
            <p className="text-zinc-500 text-sm">{t('plugins.noPlugins')}</p>
            <p className="text-zinc-600 text-xs mt-1">
              {t('plugins.installTip')}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
