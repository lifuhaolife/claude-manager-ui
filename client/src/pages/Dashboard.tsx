import { motion } from 'framer-motion';
import { Wand2, Bot, Terminal, Puzzle, FileText, Settings2, TrendingUp } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { useNavigate } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { useTranslation } from 'react-i18next';

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.07 },
  },
};

const item = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 300, damping: 30 } },
};

interface StatCardProps {
  icon: React.ElementType;
  label: string;
  value: number;
  color: string;
  bgColor: string;
  onClick: () => void;
}

function StatCard({ icon: Icon, label, value, color, bgColor, onClick }: StatCardProps) {
  return (
    <motion.button
      variants={item}
      whileHover={{ scale: 1.02, y: -2 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className="glass-card group rounded-xl p-5 text-left transition-shadow hover:shadow-lg hover:shadow-black/30 w-full"
    >
      <div className="flex items-start justify-between">
        <div className={cn('rounded-lg p-2.5', bgColor)}>
          <Icon className={cn('h-5 w-5', color)} />
        </div>
        <TrendingUp className="h-4 w-4 text-zinc-600 group-hover:text-zinc-400 transition-colors" />
      </div>
      <div className="mt-4">
        <div className={cn('text-3xl font-bold tabular-nums', color)}>{value}</div>
        <div className="mt-1 text-sm text-zinc-400">{label}</div>
      </div>
    </motion.button>
  );
}

function ContextAdvisor({ skills }: { skills: Array<{ name: string; title: string; description: string; tags: string[] }> }) {
  const { t } = useTranslation();

  const tagCounts: Record<string, number> = {};
  for (const skill of skills) {
    for (const tag of skill.tags) {
      tagCounts[tag] = (tagCounts[tag] || 0) + 1;
    }
  }

  const topTags = Object.entries(tagCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([tag]) => tag);

  const suggestedSkills = skills
    .filter((s) => s.tags.some((t) => topTags.includes(t)))
    .slice(0, 6);

  if (suggestedSkills.length === 0 && skills.length > 0) {
    suggestedSkills.push(...skills.slice(0, 6));
  }

  return (
    <motion.div variants={item} className="glass-card rounded-xl p-5">
      <div className="flex items-center gap-2 mb-4">
        <div className="rounded-lg bg-primary/20 p-2">
          <Wand2 className="h-4 w-4 text-primary" />
        </div>
        <div>
          <h3 className="text-sm font-semibold text-zinc-100">{t('dashboard.contextAdvisor.title')}</h3>
          <p className="text-xs text-zinc-500">{t('dashboard.contextAdvisor.subtitle')}</p>
        </div>
      </div>

      {suggestedSkills.length > 0 ? (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {suggestedSkills.map((skill) => (
            <div
              key={skill.name}
              className="rounded-lg bg-zinc-900 border border-zinc-800 px-3 py-2 hover:border-primary/30 hover:bg-primary/5 transition-colors cursor-pointer group"
            >
              <div className="text-xs font-medium text-zinc-300 truncate group-hover:text-primary transition-colors">
                {skill.title}
              </div>
              {skill.description && (
                <div className="mt-0.5 text-xs text-zinc-600 truncate">
                  {skill.description.slice(0, 50)}
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="text-sm text-zinc-500 text-center py-4">
          No skills found in ~/.claude/skills/
        </div>
      )}

      <div className="mt-3 text-xs text-zinc-600">
        Tip: Press{' '}
        <kbd className="rounded border border-zinc-700 bg-zinc-800 px-1 py-0.5 font-mono text-zinc-500">
          ⌘K
        </kbd>{' '}
        to quickly search skills, agents, and commands.
      </div>
    </motion.div>
  );
}

export function Dashboard() {
  const { scanResult, skills, agents, commands } = useStore();
  const navigate = useNavigate();
  const { t } = useTranslation();

  const counts = scanResult?.counts || {
    skills: 0,
    agents: 0,
    commands: 0,
    plugins: 0,
    rules: 0,
  };

  const statCards = [
    {
      icon: Wand2,
      label: t('dashboard.stats.skills'),
      value: counts.skills,
      color: 'text-violet-400',
      bgColor: 'bg-violet-500/20',
      route: '/skills',
    },
    {
      icon: Bot,
      label: t('dashboard.stats.agents'),
      value: counts.agents,
      color: 'text-cyan-400',
      bgColor: 'bg-cyan-500/20',
      route: '/agents',
    },
    {
      icon: Terminal,
      label: t('dashboard.stats.commands'),
      value: counts.commands,
      color: 'text-emerald-400',
      bgColor: 'bg-emerald-500/20',
      route: '/commands',
    },
    {
      icon: Puzzle,
      label: t('dashboard.stats.plugins'),
      value: counts.plugins,
      color: 'text-amber-400',
      bgColor: 'bg-amber-500/20',
      route: '/plugins',
    },
    {
      icon: FileText,
      label: t('dashboard.stats.rules'),
      value: counts.rules,
      color: 'text-rose-400',
      bgColor: 'bg-rose-500/20',
      route: '/config',
    },
    {
      icon: Settings2,
      label: t('dashboard.stats.configFiles'),
      value: (scanResult?.hasSettings ? 1 : 0) + (scanResult?.hasClaudeMd ? 1 : 0),
      color: 'text-zinc-300',
      bgColor: 'bg-zinc-700/50',
      route: '/config',
    },
  ];

  return (
    <div className="h-full overflow-y-auto">
      <div className="max-w-5xl mx-auto p-6 space-y-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          <h1 className="text-2xl font-bold text-zinc-100">
            {t('dashboard.title')}
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            {t('dashboard.subtitle')}
            {scanResult && (
              <span className="ml-2 text-zinc-600">
                · {scanResult.claudeHome}
              </span>
            )}
          </p>
        </motion.div>

        {/* Stat cards */}
        <motion.div
          variants={container}
          initial="hidden"
          animate="show"
          className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6"
        >
          {statCards.map((card) => (
            <StatCard
              key={card.label}
              icon={card.icon}
              label={card.label}
              value={card.value}
              color={card.color}
              bgColor={card.bgColor}
              onClick={() => navigate(card.route)}
            />
          ))}
        </motion.div>

        {/* Context Advisor */}
        <motion.div
          variants={container}
          initial="hidden"
          animate="show"
        >
          <ContextAdvisor skills={skills} />
        </motion.div>

        {/* Recent agents */}
        {agents.length > 0 && (
          <motion.div
            variants={item}
            initial="hidden"
            animate="show"
            className="glass-card rounded-xl p-5"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="rounded-lg bg-cyan-500/20 p-2">
                  <Bot className="h-4 w-4 text-cyan-400" />
                </div>
                <h3 className="text-sm font-semibold text-zinc-100">{t('dashboard.availableAgents')}</h3>
              </div>
              <button
                onClick={() => navigate('/agents')}
                className="text-xs text-zinc-500 hover:text-primary transition-colors"
              >
                {t('dashboard.viewAll')} →
              </button>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {agents.slice(0, 6).map((agent) => (
                <div
                  key={agent.name}
                  className="flex items-start gap-2.5 rounded-lg bg-zinc-900 border border-zinc-800 p-3"
                >
                  <Bot className="h-4 w-4 text-cyan-400 mt-0.5 flex-shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-zinc-300 truncate">{agent.title}</div>
                    {agent.model && (
                      <div className="mt-0.5 text-xs text-zinc-600">{agent.model}</div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {/* Recent commands */}
        {commands.length > 0 && (
          <motion.div
            variants={item}
            initial="hidden"
            animate="show"
            className="glass-card rounded-xl p-5"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="rounded-lg bg-emerald-500/20 p-2">
                  <Terminal className="h-4 w-4 text-emerald-400" />
                </div>
                <h3 className="text-sm font-semibold text-zinc-100">{t('dashboard.slashCommands')}</h3>
              </div>
              <button
                onClick={() => navigate('/commands')}
                className="text-xs text-zinc-500 hover:text-primary transition-colors"
              >
                {t('dashboard.viewAll')} →
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {commands.slice(0, 12).map((cmd) => (
                <div
                  key={cmd.name}
                  className="rounded-md bg-zinc-900 border border-zinc-800 px-2.5 py-1 text-xs font-mono text-emerald-400"
                >
                  /{cmd.name}
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
