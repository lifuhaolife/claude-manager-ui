import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Settings, FileText, Save, RefreshCw, CheckCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useApi } from '@/hooks/useApi';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { useTranslation } from 'react-i18next';
import MonacoEditor from '@monaco-editor/react';

type ConfigType = 'claudemd' | 'settings';

export function Config() {
  const { loadConfig, saveConfig } = useApi();
  const [activeTab, setActiveTab] = useState<ConfigType>('claudemd');
  const [content, setContent] = useState('');
  const [originalContent, setOriginalContent] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const { t } = useTranslation();

  const isDirty = content !== originalContent;

  const load = async (type: ConfigType) => {
    setLoading(true);
    try {
      const data = await loadConfig(type);
      setContent(data.content);
      setOriginalContent(data.content);
    } catch (err) {
      toast.error(t('toast.configLoadFailed', { error: String(err) }).replace('{{error}}', String(err)));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(activeTab);
  }, [activeTab]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await saveConfig(activeTab, content);
      setOriginalContent(content);
      toast.success(t('toast.configSaved'), {
        icon: <CheckCircle className="h-4 w-4 text-emerald-400" />,
      });
    } catch (err) {
      toast.error(t('toast.configSaveFailed', { error: String(err) }).replace('{{error}}', String(err)));
    } finally {
      setSaving(false);
    }
  };

  const tabs = [
    { id: 'claudemd' as const, label: t('config.claudemd'), icon: FileText, language: 'markdown' },
    { id: 'settings' as const, label: t('config.settings'), icon: Settings, language: 'json' },
  ];

  const activeTabInfo = tabs.find((t) => t.id === activeTab)!;

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="glass border-b border-zinc-800 px-6 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-zinc-100">{t('config.title')}</h1>
          <p className="text-sm text-zinc-500 mt-0.5">{t('config.subtitle')}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => load(activeTab)}
            disabled={loading}
          >
            <RefreshCw className={cn('h-3.5 w-3.5', loading && 'animate-spin')} />
            {t('config.reload')}
          </Button>
          <Button
            size="sm"
            onClick={handleSave}
            disabled={saving || !isDirty}
            className={cn(isDirty ? '' : 'opacity-50')}
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? t('config.saving') : t('config.save')}
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 border-b border-zinc-800 px-6 py-2">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              'flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm transition-colors',
              activeTab === tab.id
                ? 'bg-primary/15 text-primary'
                : 'text-zinc-500 hover:bg-zinc-800 hover:text-zinc-300'
            )}
          >
            <tab.icon className="h-3.5 w-3.5" />
            {tab.label}
            {isDirty && activeTab === tab.id && (
              <span className="h-1.5 w-1.5 rounded-full bg-primary" />
            )}
          </button>
        ))}
      </div>

      {/* Editor */}
      <div className="flex-1 overflow-hidden">
        {loading ? (
          <div className="flex h-full items-center justify-center">
            <RefreshCw className="h-6 w-6 animate-spin text-zinc-600" />
          </div>
        ) : (
          <motion.div
            key={activeTab}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.2 }}
            className="h-full"
          >
            <MonacoEditor
              height="100%"
              language={activeTabInfo.language}
              value={content}
              onChange={(val) => setContent(val || '')}
              theme="vs-dark"
              options={{
                fontSize: 13,
                fontFamily: 'JetBrains Mono, Fira Code, monospace',
                lineNumbers: 'on',
                wordWrap: 'on',
                minimap: { enabled: false },
                scrollBeyondLastLine: false,
                renderLineHighlight: 'gutter',
                padding: { top: 16, bottom: 16 },
                tabSize: 2,
                bracketPairColorization: { enabled: true },
                smoothScrolling: true,
                cursorSmoothCaretAnimation: 'on',
              }}
            />
          </motion.div>
        )}
      </div>
    </div>
  );
}
