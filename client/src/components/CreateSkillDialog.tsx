import React, { useState, useRef } from 'react'
import { Plus, X, FileText } from 'lucide-react'
import { toast } from 'sonner'
import { useFocusTrap } from '@/hooks/useAccessibility'

interface CreateSkillDialogProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
}

export function CreateSkillDialog({ isOpen, onClose, onSuccess }: CreateSkillDialogProps) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [content, setContent] = useState('')
  const [loading, setLoading] = useState(false)
  const dialogRef = useRef<HTMLDivElement>(null)

  // Focus trap for accessibility
  useFocusTrap(isOpen, dialogRef)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!name.trim() || !content.trim()) {
      toast.error('Name and content are required')
      return
    }

    // Validate name format
    if (!/^[a-z0-9-]+$/.test(name)) {
      toast.error('Name must be lowercase alphanumeric with dashes only')
      return
    }

    setLoading(true)

    try {
      const response = await fetch('/api/skills', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim(),
          content: content.trim(),
        }),
      })

      const data = await response.json()

      if (response.ok) {
        toast.success('Skill created successfully')
        setName('')
        setDescription('')
        setContent('')
        onSuccess()
        onClose()
      } else {
        toast.error(data.message || 'Failed to create skill')
      }
    } catch (error) {
      console.error('Error creating skill:', error)
      toast.error('Failed to create skill')
    } finally {
      setLoading(false)
    }
  }

  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-skill-title"
    >
      <div
        ref={dialogRef}
        className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between p-6 border-b dark:border-gray-700">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5" aria-hidden="true" />
            <h2 id="create-skill-title" className="text-xl font-semibold">Create New Skill</h2>
          </div>
          <button
            onClick={onClose}
            data-dialog-close
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
            aria-label="Close dialog"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label htmlFor="name" className="block text-sm font-medium mb-2">
              Name <span className="text-red-500">*</span>
            </label>
            <input
              id="name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="my-skill-name"
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600"
              required
            />
            <p className="text-xs text-gray-500 mt-1">
              Lowercase letters, numbers, and dashes only
            </p>
          </div>

          <div>
            <label htmlFor="description" className="block text-sm font-medium mb-2">
              Description
            </label>
            <input
              id="description"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief description of the skill"
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600"
            />
          </div>

          <div>
            <label htmlFor="content" className="block text-sm font-medium mb-2">
              Content <span className="text-red-500">*</span>
            </label>
            <textarea
              id="content"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="# My Skill&#10;&#10;Description of what this skill does...&#10;&#10;## Usage&#10;&#10;Instructions here..."
              rows={12}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 font-mono text-sm dark:bg-gray-700 dark:border-gray-600"
              required
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || !name.trim() || !content.trim()}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Creating...
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" />
                  Create Skill
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}