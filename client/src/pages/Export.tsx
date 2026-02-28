import { useState } from 'react';
import { motion } from 'framer-motion';
import { Upload, FileText, Settings, Wand2, Bot, Terminal, CheckCircle, FolderOpen, ChevronRight, ArrowLeft } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { useApi } from '@/hooks/useApi';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';

interface ExportConfig {
  targetDir: string;
  include: {
    claudeMd: boolean;
    settings: boolean;
    skills: string[];
    agents: string[];
    commands: string[];
    rules: boolean;
  };
}

type Step = 1 | 2 | 3;

export function Export() {
  const { skills, agents, commands, scanResult } = useStore();
  const { exportPreview, exportRun } = useApi();
  const { t } = useTranslation();

  const [step, setStep] = useState<Step>(1);
  const [config, setConfig] = useState<ExportConfig>({
    targetDir: '',
    include: {
      claudeMd: true,
      settings: false,
      skills: [],
      agents: [],
      commands: [],
      rules: false,
    },
  });
  const [preview, setPreview] = useState<{ files: Array<{ path: string; type: string }>; totalFiles: number } | null>(null);
  const [exporting, setExporting] = useState(false);
  const [exported, setExported] = useState<string[] | null>(null);

  const toggleSkill = (name: string) => {
    setConfig((c) => ({
      ...c,
      include: {
        ...c.include,
        skills: c.include.skills.includes(name)
          ? c.include.skills.filter((s) => s !== name)
          : [...c.include.skills, name],
      },
    }));
  };

  const toggleAgent = (name: string) => {
    setConfig((c) => ({
      ...c,
      include: {
        ...c.include,
        agents: c.include.agents.includes(name)
          ? c.include.agents.filter((a) => a !== name)
          : [...c.include.agents, name],
      },
    }));
  };

  const toggleCommand = (name: string) => {
    setConfig((c) => ({
      ...c,
      include: {
        ...c.include,
        commands: c.include.commands.includes(name)
          ? c.include.commands.filter((cmd) => cmd !== name)
          : [...c.include.commands, name],
      },
    }));
  };

  const selectAllSkills = () => {
    setConfig((c) => ({
      ...c,
      include: { ...c.include, skills: skills.map((s) => s.name) },
    }));
  };

  const clearSkills = () => {
    setConfig((c) => ({
      ...c,
      include: { ...c.include, skills: [] },
    }));
  };

  const handleNextStep = async () => {
    if (step === 1) {
      try {
        const data = await exportPreview(config);
        setPreview(data as { files: Array<{ path: string; type: string }>; totalFiles: number });
        setStep(2);
      } catch (err) {
        toast.error(t('toast.previewFailed', { error: String(err) }).replace('{{error}}', String(err)));
      }
    } else if (step === 2) {
      if (!config.targetDir) {
        toast.error('Please specify a target directory');
        return;
      }
      setStep(3);
      setExporting(true);
      try {
        const result = await exportRun(config);
        setExported(result.exported);
        toast.success(t('toast.exportSuccess', { count: result.exported.length, dir: result.targetDir })
          .replace('{{count}}', String(result.exported.length))
          .replace('{{dir}}', result.targetDir));
      } catch (err) {
        toast.error(t('toast.exportFailed', { error: String(err) }).replace('{{error}}', String(err)));
        setStep(2);
      } finally {
        setExporting(false);
      }
    }
  };

  const typeIcon: Record<string, React.ReactNode> = {
    markdown: <FileText className="h-3.5 w-3.5 text-violet-400" />,
    json: <Settings className="h-3.5 w-3.5 text-cyan-400" />,
    skill: <Wand2 className="h-3.5 w-3.5 text-violet-400" />,
    agent: <Bot className="h-3.5 w-3.5 text-cyan-400" />,
    command: <Terminal className="h-3.5 w-3.5 text-emerald-400" />,
    directory: <FolderOpen className="h-3.5 w-3.5 text-amber-400" />,
  };

  const steps = [
    { key: 'select', label: t('export.steps.select') },
    { key: 'preview', label: t('export.steps.preview') },
    { key: 'export', label: t('export.steps.export') },
  ];

  return (
    <div className="h-full overflow-y-auto">
      <div className="max-w-2xl mx-auto p-6 space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-xl font-bold text-zinc-100">{t('export.title')}</h1>
          <p className="text-sm text-zinc-500 mt-0.5">{t('export.subtitle')}</p>
        </div>

        {/* Step indicator */}
        <div className="flex items-center gap-2">
          {steps.map((stepItem, idx) => {
            const stepNum = (idx + 1) as Step;
            const isActive = step === stepNum;
            const isDone = step > stepNum;
            return (
              <div key={stepItem.label} className="flex items-center gap-2">
                <div
                  className={cn(
                    'flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold transition-colors',
                    isDone
                      ? 'bg-emerald-500 text-white'
                      : isActive
                      ? 'bg-primary text-white'
                      : 'bg-zinc-800 text-zinc-500'
                  )}
                >
                  {isDone ? <CheckCircle className="h-3.5 w-3.5" /> : stepNum}
                </div>
                <span className={cn(
                  'text-sm',
                  isActive ? 'text-zinc-100 font-medium' : 'text-zinc-500'
                )}>
                  {stepItem.label}
                </span>
                {idx < steps.length - 1 && (
                  <ChevronRight className="h-4 w-4 text-zinc-700 mx-1" />
                )}
              </div>
            );
          })}
        </div>

        {/* Step 1: Select content */}
        {step === 1 && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-4"
          >
            {/* Core files */}
            <div className="glass-card rounded-xl p-4 space-y-3">
              <h3 className="text-sm font-semibold text-zinc-200">{t('export.coreFiles')}</h3>
              <label className="flex items-center gap-3 cursor-pointer group">
                <input
                  type="checkbox"
                  checked={config.include.claudeMd}
                  onChange={(e) =>
                    setConfig((c) => ({ ...c, include: { ...c.include, claudeMd: e.target.checked } }))
                  }
                  className="w-4 h-4 rounded border-zinc-600 bg-zinc-800 accent-primary"
                />
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-violet-400" />
                  <span className="text-sm text-zinc-300">CLAUDE.md</span>
                  {scanResult?.hasClaudeMd && <Badge variant="success">{t('plugins.enabled')}</Badge>}
                </div>
              </label>
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.include.settings}
                  onChange={(e) =>
                    setConfig((c) => ({ ...c, include: { ...c.include, settings: e.target.checked } }))
                  }
                  className="w-4 h-4 rounded border-zinc-600 bg-zinc-800 accent-primary"
                />
                <div className="flex items-center gap-2">
                  <Settings className="h-4 w-4 text-cyan-400" />
                  <span className="text-sm text-zinc-300">settings.json</span>
                  {scanResult?.hasSettings && <Badge variant="success">{t('plugins.enabled')}</Badge>}
                </div>
              </label>
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.include.rules}
                  onChange={(e) =>
                    setConfig((c) => ({ ...c, include: { ...c.include, rules: e.target.checked } }))
                  }
                  className="w-4 h-4 rounded border-zinc-600 bg-zinc-800 accent-primary"
                />
                <div className="flex items-center gap-2">
                  <FolderOpen className="h-4 w-4 text-amber-400" />
                  <span className="text-sm text-zinc-300">rules/ {t('export.directory')}</span>
                  {scanResult && scanResult.counts.rules > 0 && (
                    <Badge variant="secondary">{scanResult.counts.rules} files</Badge>
                  )}
                </div>
              </label>
            </div>

            {/* Skills */}
            <div className="glass-card rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-zinc-200">
                  {t('nav.skills')}
                  <span className="ml-2 text-xs text-zinc-500">
                    ({config.include.skills.length}/{skills.length} {t('export.selected')})
                  </span>
                </h3>
                <div className="flex gap-2">
                  <button onClick={selectAllSkills} className="text-xs text-primary hover:text-primary/80">
                    {t('skills.all')}
                  </button>
                  <span className="text-zinc-700">·</span>
                  <button onClick={clearSkills} className="text-xs text-zinc-500 hover:text-zinc-300">
                    {t('common.clear')}
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-1.5 max-h-48 overflow-y-auto">
                {skills.map((s) => (
                  <label key={s.name} className="flex items-center gap-2 cursor-pointer rounded-lg hover:bg-zinc-800 p-1.5">
                    <input
                      type="checkbox"
                      checked={config.include.skills.includes(s.name)}
                      onChange={() => toggleSkill(s.name)}
                      className="w-3.5 h-3.5 rounded border-zinc-600 bg-zinc-800 accent-primary"
                    />
                    <span className="text-xs text-zinc-400 truncate">{s.title}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Agents */}
            {agents.length > 0 && (
              <div className="glass-card rounded-xl p-4 space-y-3">
                <h3 className="text-sm font-semibold text-zinc-200">
                  {t('nav.agents')}
                  <span className="ml-2 text-xs text-zinc-500">
                    ({config.include.agents.length}/{agents.length} {t('export.selected')})
                  </span>
                </h3>
                <div className="grid grid-cols-2 gap-1.5 max-h-36 overflow-y-auto">
                  {agents.map((a) => (
                    <label key={a.name} className="flex items-center gap-2 cursor-pointer rounded-lg hover:bg-zinc-800 p-1.5">
                      <input
                        type="checkbox"
                        checked={config.include.agents.includes(a.name)}
                        onChange={() => toggleAgent(a.name)}
                        className="w-3.5 h-3.5 rounded border-zinc-600 bg-zinc-800 accent-primary"
                      />
                      <span className="text-xs text-zinc-400 truncate">{a.title}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {/* Commands */}
            {commands.length > 0 && (
              <div className="glass-card rounded-xl p-4 space-y-3">
                <h3 className="text-sm font-semibold text-zinc-200">
                  {t('nav.commands')}
                  <span className="ml-2 text-xs text-zinc-500">
                    ({config.include.commands.length}/{commands.length} {t('export.selected')})
                  </span>
                </h3>
                <div className="grid grid-cols-2 gap-1.5 max-h-36 overflow-y-auto">
                  {commands.map((c) => (
                    <label key={c.name} className="flex items-center gap-2 cursor-pointer rounded-lg hover:bg-zinc-800 p-1.5">
                      <input
                        type="checkbox"
                        checked={config.include.commands.includes(c.name)}
                        onChange={() => toggleCommand(c.name)}
                        className="w-3.5 h-3.5 rounded border-zinc-600 bg-zinc-800 accent-primary"
                      />
                      <code className="text-xs text-emerald-400 truncate">/{c.name}</code>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {/* Target dir */}
            <div className="glass-card rounded-xl p-4 space-y-2">
              <h3 className="text-sm font-semibold text-zinc-200">{t('export.targetDir')}</h3>
              <p className="text-xs text-zinc-500">{t('export.targetDirHint')}</p>
              <Input
                value={config.targetDir}
                onChange={(e) => setConfig((c) => ({ ...c, targetDir: e.target.value }))}
                placeholder={t('export.placeholder')}
              />
            </div>

            <Button onClick={handleNextStep} className="w-full" disabled={!config.targetDir}>
              {t('export.previewExport')}
              <ChevronRight className="h-4 w-4" />
            </Button>
          </motion.div>
        )}

        {/* Step 2: Preview */}
        {step === 2 && preview && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-4"
          >
            <div className="glass-card rounded-xl p-4 space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-zinc-200">{t('export.filesToExport')}</h3>
                <Badge variant="secondary">{preview.totalFiles} files</Badge>
              </div>
              <div className="space-y-1 max-h-64 overflow-y-auto">
                {preview.files.map((file, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-2.5 rounded-lg bg-zinc-900 px-3 py-2"
                  >
                    {typeIcon[file.type] || <FileText className="h-3.5 w-3.5 text-zinc-500" />}
                    <code className="text-xs text-zinc-400 font-mono">{file.path}</code>
                  </div>
                ))}
              </div>
            </div>

            <div className="glass-card rounded-xl p-4 space-y-2">
              <h3 className="text-sm font-semibold text-zinc-200">{t('export.exportDestination')}</h3>
              <div className="flex items-center gap-2 bg-zinc-900 rounded-lg p-3">
                <FolderOpen className="h-4 w-4 text-amber-400 flex-shrink-0" />
                <code className="text-xs text-zinc-300 font-mono break-all">{config.targetDir}/.claude/</code>
              </div>
            </div>

            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={() => setStep(1)}
                className="flex-1"
              >
                <ArrowLeft className="h-4 w-4" />
                {t('export.back')}
              </Button>
              <Button onClick={handleNextStep} className="flex-1">
                <Upload className="h-4 w-4" />
                {t('export.exportNow')}
              </Button>
            </div>
          </motion.div>
        )}

        {/* Step 3: Done */}
        {step === 3 && (
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            className="space-y-4"
          >
            {exporting ? (
              <div className="glass-card rounded-xl p-10 text-center space-y-4">
                <Upload className="h-10 w-10 text-primary mx-auto animate-bounce" />
                <p className="text-sm text-zinc-400">Loading...</p>
              </div>
            ) : exported ? (
              <div className="glass-card rounded-xl p-6 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="rounded-full bg-emerald-500/20 p-3">
                    <CheckCircle className="h-6 w-6 text-emerald-400" />
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-zinc-100">{t('export.exportComplete')}</h3>
                    <p className="text-sm text-zinc-500">{exported.length} {t('export.filesExported')}</p>
                  </div>
                </div>
                <div className="space-y-1 max-h-48 overflow-y-auto">
                  {exported.map((f, idx) => (
                    <div key={idx} className="flex items-center gap-2 text-xs text-zinc-500">
                      <CheckCircle className="h-3 w-3 text-emerald-400 flex-shrink-0" />
                      <code className="font-mono">.claude/{f}</code>
                    </div>
                  ))}
                </div>
                <Button
                  variant="outline"
                  onClick={() => {
                    setStep(1);
                    setExported(null);
                    setPreview(null);
                  }}
                  className="w-full"
                >
                  {t('export.exportAnother')}
                </Button>
              </div>
            ) : null}
          </motion.div>
        )}
      </div>
    </div>
  );
}
