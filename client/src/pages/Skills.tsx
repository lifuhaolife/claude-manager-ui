import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Wand2, Search, X, ChevronRight, Tag, ExternalLink, Plus, Trash2 } from 'lucide-react';
import { useStore, type Skill } from '@/store/useStore';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import { useTranslation } from 'react-i18next';
import { CreateSkillDialog } from '@/components/CreateSkillDialog';
import { DeleteConfirmDialog } from '@/components/DeleteConfirmDialog';
import { toast } from 'sonner';

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.04 } },
};
const cardItem = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 300, damping: 30 } },
};

function SkillCard({ skill, onClick }: { skill: Skill; onClick: () => void }) {
  const { t } = useTranslation();

  return (
    <motion.button
      variants={cardItem}
      whileHover={{ scale: 1.01, y: -2 }}
      whileTap={{ scale: 0.99 }}
      onClick={onClick}
      className="glass-card group rounded-xl p-4 text-left transition-shadow hover:shadow-lg hover:shadow-black/30 hover:border-violet-500/20 w-full"
    >
      <div className="flex items-start gap-3">
        <div className="flex-shrink-0 rounded-lg bg-violet-500/20 p-2 mt-0.5">
          <Wand2 className="h-4 w-4 text-violet-400" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-zinc-100 truncate group-hover:text-violet-300 transition-colors">
              {skill.title}
            </h3>
            <ChevronRight className="h-3 w-3 flex-shrink-0 text-zinc-600 group-hover:text-zinc-400 transition-colors" />
          </div>
          {skill.description && (
            <p className="mt-1 text-xs text-zinc-500 line-clamp-2 leading-relaxed">
              {skill.description}
            </p>
          )}
          {skill.tags.length > 0 && (
            <div className="mt-2.5 flex flex-wrap gap-1">
              {skill.tags.slice(0, 3).map((tag) => (
                <Badge key={tag} variant="secondary" className="text-xs">
                  {tag}
                </Badge>
              ))}
            </div>
          )}
          <div className="mt-2 flex items-center gap-2">
            <span className={cn(
              'text-xs px-1.5 py-0.5 rounded',
              skill.source === 'global'
                ? 'bg-zinc-800 text-zinc-500'
                : 'bg-amber-500/15 text-amber-500'
            )}>
              {skill.source === 'global' ? t('skills.source.global') : skill.plugin || t('skills.source.plugin')}
            </span>
          </div>
        </div>
      </div>
    </motion.button>
  );
}

function DetailPanel({ skill, onClose, onDelete }: { skill: Skill; onClose: () => void; onDelete: () => void }) {
  return (
    <motion.div
      initial={{ x: 20, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: 20, opacity: 0 }}
      transition={{ type: 'spring', stiffness: 400, damping: 40 }}
      className="glass w-96 flex-shrink-0 border-l border-zinc-800 flex flex-col"
    >
      {/* Header */}
      <div className="flex items-start justify-between border-b border-zinc-800 p-4">
        <div className="flex items-start gap-3">
          <div className="rounded-lg bg-violet-500/20 p-2">
            <Wand2 className="h-4 w-4 text-violet-400" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-zinc-100">{skill.title}</h3>
            <p className="text-xs text-zinc-500 mt-0.5">{skill.name}</p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-800 hover:text-zinc-300 transition-colors"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Meta */}
      <div className="border-b border-zinc-800 px-4 py-3 space-y-2">
        {skill.tags.length > 0 && (
          <div className="flex items-center gap-2 flex-wrap">
            <Tag className="h-3 w-3 text-zinc-500" />
            {skill.tags.map((tag) => (
              <Badge key={tag} variant="secondary">{tag}</Badge>
            ))}
          </div>
        )}
        <div className="flex items-center gap-2 text-xs text-zinc-500">
          <ExternalLink className="h-3 w-3" />
          <span className="truncate">{skill.filePath}</span>
        </div>
      </div>

      {/* Content */}
      <ScrollArea className="flex-1">
        <div className="p-4">
          <pre className="text-xs text-zinc-400 whitespace-pre-wrap font-mono leading-relaxed">
            {skill.content}
          </pre>
        </div>
      </ScrollArea>

      {/* Actions */}
      {skill.source === 'global' && (
        <div className="border-t border-zinc-800 p-4">
          <button
            onClick={onDelete}
            className="w-full px-4 py-2 bg-red-600/10 text-red-500 rounded-lg hover:bg-red-600/20 transition-colors flex items-center justify-center gap-2"
          >
            <Trash2 className="w-4 h-4" />
            Delete Skill
          </button>
        </div>
      )}
    </motion.div>
  );
}

export function Skills() {
  const { skills } = useStore();
  const [search, setSearch] = useState('');
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const [selected, setSelected] = useState<Skill | null>(null);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const { t } = useTranslation();

  const refresh = async () => {
    // Refresh skills from API
    window.location.reload();
  };

  const allTags = Array.from(new Set(skills.flatMap((s) => s.tags))).sort();

  const filtered = skills.filter((s) => {
    const q = search.toLowerCase();
    const matchesSearch =
      !q ||
      s.title.toLowerCase().includes(q) ||
      s.description.toLowerCase().includes(q) ||
      s.name.toLowerCase().includes(q) ||
      s.tags.some((t) => t.toLowerCase().includes(q));
    const matchesTag = !activeTag || s.tags.includes(activeTag);
    return matchesSearch && matchesTag;
  });

  const handleDelete = async () => {
    if (!selected) return;

    setDeleting(true);
    try {
      const response = await fetch(`/api/skills/${selected.name}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        toast.success('Skill deleted successfully');
        setSelected(null);
        setShowDeleteDialog(false);
        refresh();
      } else {
        const data = await response.json();
        toast.error(data.message || 'Failed to delete skill');
      }
    } catch (error) {
      console.error('Error deleting skill:', error);
      toast.error('Failed to delete skill');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="flex h-full">
      <div className="flex-1 overflow-y-auto">
        <div className="p-6 space-y-5">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold text-zinc-100">{t('skills.title')}</h1>
              <p className="text-sm text-zinc-500 mt-0.5">{skills.length} {t('skills.subtitle')}</p>
            </div>
            <button
              onClick={() => setShowCreateDialog(true)}
              className="px-4 py-2 bg-violet-600 text-white rounded-lg hover:bg-violet-700 transition-colors flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Create Skill
            </button>
          </div>

          {/* Search + Filter */}
          <div className="space-y-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t('skills.searchPlaceholder')}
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

            {/* Tag filters */}
            {allTags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                <button
                  onClick={() => setActiveTag(null)}
                  className={cn(
                    'rounded-full px-3 py-1 text-xs transition-colors',
                    !activeTag
                      ? 'bg-primary/20 text-primary border border-primary/30'
                      : 'bg-zinc-800 text-zinc-400 border border-zinc-700 hover:border-zinc-600'
                  )}
                >
                  {t('skills.all')}
                </button>
                {allTags.map((tag) => (
                  <button
                    key={tag}
                    onClick={() => setActiveTag(activeTag === tag ? null : tag)}
                    className={cn(
                      'rounded-full px-3 py-1 text-xs transition-colors',
                      activeTag === tag
                        ? 'bg-violet-500/20 text-violet-400 border border-violet-500/30'
                        : 'bg-zinc-800 text-zinc-400 border border-zinc-700 hover:border-zinc-600'
                    )}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Grid */}
          {filtered.length > 0 ? (
            <motion.div
              variants={container}
              initial="hidden"
              animate="show"
              className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3"
            >
              {filtered.map((skill) => (
                <SkillCard
                  key={skill.filePath}
                  skill={skill}
                  onClick={() => setSelected(selected?.filePath === skill.filePath ? null : skill)}
                />
              ))}
            </motion.div>
          ) : (
            <div className="glass-card rounded-xl p-10 text-center">
              <Wand2 className="h-10 w-10 text-zinc-700 mx-auto mb-3" />
              <p className="text-zinc-500 text-sm">
                {search || activeTag ? t('skills.noResults') : t('skills.noSkills')}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Detail panel */}
      <AnimatePresence>
        {selected && (
          <DetailPanel
            skill={selected}
            onClose={() => setSelected(null)}
            onDelete={() => setShowDeleteDialog(true)}
          />
        )}
      </AnimatePresence>

      {/* Create Dialog */}
      <CreateSkillDialog
        isOpen={showCreateDialog}
        onClose={() => setShowCreateDialog(false)}
        onSuccess={() => refresh()}
      />

      {/* Delete Confirmation Dialog */}
      <DeleteConfirmDialog
        isOpen={showDeleteDialog}
        onClose={() => setShowDeleteDialog(false)}
        onConfirm={handleDelete}
        title="Delete Skill"
        message="Are you sure you want to delete this skill? This action cannot be undone."
        itemName={selected?.name || ''}
        loading={deleting}
      />
    </div>
  );
}
