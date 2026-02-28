import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Zap, AlertTriangle, RefreshCw } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

interface HookEntry {
  type: string;
  command: string;
  async?: boolean;
  timeout?: number;
}

interface HookGroup {
  eventType: string;
  hooks: Array<{
    matcher?: string;
    hooks: HookEntry[];
    description?: string;
    source?: string;
    plugin?: string;
  }>;
}

interface Conflict {
  eventType: string;
  matcher: string;
  count: number;
}

interface HooksData {
  hooks: HookGroup[];
  conflicts: Conflict[];
}

export function Hooks() {
  const [data, setData] = useState<HooksData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { t } = useTranslation();

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/hooks');
      if (!res.ok) throw new Error(res.statusText);
      const json = await res.json() as HooksData;
      setData(json);
    } catch (err) {
      const errorMsg = String(err);
      setError(errorMsg);
      toast.error(`Failed to load hooks: ${errorMsg}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const totalHooks = data?.hooks.reduce(
    (acc, g) => acc + g.hooks.reduce((a, h) => a + h.hooks.length, 0),
    0
  ) ?? 0;

  return (
    <div className="h-full overflow-y-auto">
      <div className="max-w-3xl mx-auto p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-zinc-100">{t('hooks.title')}</h1>
            <p className="text-sm text-zinc-500 mt-0.5">
              {totalHooks} {t('hooks.subtitle')}
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={load} disabled={loading}>
            <RefreshCw className={cn('h-3.5 w-3.5', loading && 'animate-spin')} />
            {t('hooks.refresh')}
          </Button>
        </div>

        {error && (
          <div className="glass-card rounded-xl p-4 border border-red-500/30">
            <p className="text-sm text-red-400">{error}</p>
          </div>
        )}

        {/* Conflicts */}
        {data?.conflicts && data.conflicts.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-card rounded-xl p-4 border border-amber-500/30"
          >
            <div className="flex items-center gap-2 mb-3">
              <AlertTriangle className="h-4 w-4 text-amber-400" />
              <span className="text-sm font-semibold text-amber-400">{t('hooks.conflicts.title')}</span>
            </div>
            <div className="space-y-2">
              {data.conflicts.map((conflict, idx) => (
                <div key={idx} className="flex items-center gap-3 text-sm">
                  <Badge variant="warning">{conflict.eventType}</Badge>
                  <span className="text-zinc-400">{t('hooks.matcher')}: </span>
                  <code className="text-xs text-amber-300 bg-amber-500/10 px-1.5 py-0.5 rounded">
                    {conflict.matcher}
                  </code>
                  <span className="text-zinc-500">({conflict.count} {t('hooks.conflicts.hooks')})</span>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {/* Hook groups */}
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
        ) : data?.hooks && data.hooks.length > 0 ? (
          <div className="space-y-4">
            {data.hooks.map((group) => (
              <motion.div
                key={group.eventType}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass-card rounded-xl overflow-hidden"
              >
                <div className="flex items-center gap-3 px-4 py-3 border-b border-zinc-800">
                  <div className="rounded-lg bg-amber-500/20 p-1.5">
                    <Zap className="h-4 w-4 text-amber-400" />
                  </div>
                  <span className="text-sm font-semibold text-zinc-100">{group.eventType}</span>
                  <Badge variant="secondary">{group.hooks.reduce((a, h) => a + h.hooks.length, 0)} {t('hooks.conflicts.hooks')}</Badge>
                </div>
                <div className="p-4 space-y-3">
                  {group.hooks.map((hookDef, idx) => (
                    <div key={idx} className="space-y-2">
                      {hookDef.matcher && (
                        <div className="text-xs text-zinc-500">
                          {t('hooks.matcher')}: <code className="text-zinc-400 bg-zinc-800 px-1.5 py-0.5 rounded">{hookDef.matcher}</code>
                        </div>
                      )}
                      {hookDef.hooks.map((h, i) => (
                        <div
                          key={i}
                          className="flex items-start gap-3 rounded-lg bg-zinc-900 border border-zinc-800 p-3"
                        >
                          <Badge variant="outline" className="flex-shrink-0 mt-0.5">{h.type}</Badge>
                          <div className="flex-1 min-w-0">
                            <code className="text-xs text-zinc-400 font-mono break-all">{h.command}</code>
                            {hookDef.description && (
                              <p className="text-xs text-zinc-500 mt-1">{hookDef.description}</p>
                            )}
                            {hookDef.source && (
                              <div className="flex items-center gap-2 mt-2">
                                <Badge variant={hookDef.source === 'plugin' ? 'warning' : 'secondary'} className="text-xs">
                                  {hookDef.source === 'plugin' ? hookDef.plugin || 'plugin' : 'user'}
                                </Badge>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              </motion.div>
            ))}
          </div>
        ) : !loading && (
          <div className="glass-card rounded-xl p-10 text-center">
            <Zap className="h-10 w-10 text-zinc-700 mx-auto mb-3" />
            <p className="text-zinc-500 text-sm">{t('hooks.noHooks')}</p>
            <p className="text-zinc-600 text-xs mt-1">
              {t('hooks.configEditor')}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
