'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/utils/supabase/client'
import Link from 'next/link'
import { ChevronRight, Plus, Loader2, Trash2, Edit2, Save, X } from 'lucide-react'
import { addWordAction, deleteWordAction, updateWordMeaningAction } from '@/app/dashboard/actions'

export type Word = {
  id: string
  word: string
  canonical_meaning: string
  created_at: string
  added_by: string
  added_by_name: string
}

export function WordPool({ initialWords, currentUserId }: { initialWords: Word[], currentUserId: string }) {
  const [words, setWords] = useState<Word[]>(initialWords)
  const [search, setSearch] = useState('')
  const [isAdding, setIsAdding] = useState(false)
  const [newWordText, setNewWordText] = useState('')
  const [newMeaningText, setNewMeaningText] = useState('')

  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingMeaning, setEditingMeaning] = useState('')
  const [isSavingEdit, setIsSavingEdit] = useState(false)
  const [isDeletingId, setIsDeletingId] = useState<string | null>(null)
  
  const supabase = createClient()

  useEffect(() => {
    const channel = supabase
      .channel('public:words')
      .on('postgres_changes', 
        { event: '*', schema: 'public', table: 'words' }, 
        (payload) => {
          if (payload.eventType === 'INSERT') {
            setWords((prev) => {
              if (prev.some(w => w.id === payload.new.id)) return prev;
              return [payload.new as Word, ...prev]
            })
          } else if (payload.eventType === 'DELETE') {
            setWords((prev) => prev.filter(w => w.id !== payload.old.id))
          } else if (payload.eventType === 'UPDATE') {
            setWords((prev) => prev.map(w => w.id === payload.new.id ? payload.new as Word : w))
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [supabase])

  const filteredWords = words.filter(w => w.word.toLowerCase().includes(search.toLowerCase()))

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newWordText.trim() || isAdding) return

    const wordToAdd = newWordText.trim()
    const meaningToAdd = newMeaningText.trim()
    setNewWordText('')
    setNewMeaningText('')
    setIsAdding(true)
    
    // Optimistic UI update
    const tempId = `temp-${Date.now()}`
    const tempWord: Word = {
      id: tempId,
      word: wordToAdd.toLowerCase(),
      canonical_meaning: meaningToAdd,
      created_at: new Date().toISOString(),
      added_by: currentUserId,
      added_by_name: 'You'
    }
    setWords(prev => [tempWord, ...prev])

    try {
      const realWord = await addWordAction(wordToAdd, meaningToAdd)
      setWords(prev => prev.map(w => w.id === tempId ? realWord : w))
    } catch (error) {
      console.error('Failed to add word:', error)
      setWords(prev => prev.filter(w => w.id !== tempId))
      alert('Failed to add word.')
    } finally {
      setIsAdding(false)
    }
  }

  const handleDelete = async (e: React.MouseEvent, id: string) => {
    e.preventDefault() // prevent navigating to detail page
    if (!confirm('Are you sure you want to delete this word?')) return

    setIsDeletingId(id)
    try {
      await deleteWordAction(id)
      setWords(prev => prev.filter(w => w.id !== id))
    } catch (err: any) {
      alert('Failed to delete: ' + err.message)
    } finally {
      setIsDeletingId(null)
    }
  }

  const startEdit = (e: React.MouseEvent, id: string, currentMeaning: string) => {
    e.preventDefault()
    setEditingId(id)
    setEditingMeaning(currentMeaning || '')
  }

  const saveEdit = async (e: React.MouseEvent, id: string) => {
    e.preventDefault()
    setIsSavingEdit(true)
    try {
      await updateWordMeaningAction(id, editingMeaning)
      setWords(prev => prev.map(w => w.id === id ? { ...w, canonical_meaning: editingMeaning.trim() } : w))
      setEditingId(null)
    } catch (err: any) {
      alert('Failed to update meaning: ' + err.message)
    } finally {
      setIsSavingEdit(false)
    }
  }

  const cancelEdit = (e: React.MouseEvent) => {
    e.preventDefault()
    setEditingId(null)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <input 
          type="text" 
          placeholder="Search words..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full sm:max-w-xs px-4 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
        />

        <form onSubmit={handleAdd} className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
          <input 
            type="text" 
            value={newWordText}
            onChange={(e) => setNewWordText(e.target.value)}
            placeholder="Add new word..."
            required
            className="flex-1 sm:w-40 px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
          />
          <input 
            type="text" 
            value={newMeaningText}
            onChange={(e) => setNewMeaningText(e.target.value)}
            placeholder="Meaning (optional)..."
            className="flex-1 sm:w-48 px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
          />
          <button 
            type="submit"
            disabled={isAdding || !newWordText.trim()}
            className="flex items-center justify-center min-w-[90px] gap-2 bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-50 dark:hover:bg-zinc-200 text-white dark:text-zinc-900 px-4 py-2 rounded-lg font-medium transition-colors disabled:opacity-50"
          >
            {isAdding ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Plus className="w-4 h-4" /><span className="hidden sm:inline">Add</span></>}
          </button>
        </form>
      </div>

      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 overflow-hidden shadow-sm">
        {filteredWords.length === 0 ? (
          <div className="p-12 text-center text-zinc-500 dark:text-zinc-400">
            {search ? 'No words match your search.' : 'Your vault is empty — add your first word!'}
          </div>
        ) : (
          <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {filteredWords.map((w) => {
              const isOwner = w.added_by === currentUserId
              const isEditing = editingId === w.id

              return (
                <li key={w.id} className="group relative flex items-center justify-between p-4 sm:p-5 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors">
                  <Link href={`/words/${w.id}`} className="absolute inset-0 z-0"></Link>
                  
                  <div className="relative z-10 flex-1 pr-4 truncate flex items-center gap-3">
                    <h4 className="text-lg font-bold text-zinc-900 dark:text-white capitalize whitespace-nowrap">
                      {w.word}
                    </h4>
                    
                    {isEditing ? (
                      <div className="flex items-center gap-2 flex-1 max-w-md ml-2">
                        <input 
                          type="text" 
                          autoFocus
                          value={editingMeaning}
                          onChange={(e) => setEditingMeaning(e.target.value)}
                          placeholder="Update meaning..."
                          className="flex-1 px-3 py-1 text-sm rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus:outline-none focus:ring-1 focus:ring-blue-500"
                        />
                        <button onClick={(e) => saveEdit(e, w.id)} disabled={isSavingEdit} className="p-1.5 text-green-600 hover:bg-green-50 dark:hover:bg-green-900/30 rounded">
                          {isSavingEdit ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                        </button>
                        <button onClick={cancelEdit} disabled={isSavingEdit} className="p-1.5 text-zinc-400 hover:text-zinc-600 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded">
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 truncate">
                        {w.canonical_meaning && (
                          <span className="text-zinc-500 dark:text-zinc-400 text-sm truncate">
                            — {w.canonical_meaning}
                          </span>
                        )}
                        {!w.canonical_meaning && isOwner && (
                          <span className="text-zinc-400 text-xs italic">
                            — No meaning (click edit to add)
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                  
                  <div className="relative z-10 flex items-center gap-1">
                    {!isEditing && isOwner && !w.id.startsWith('temp-') && (
                      <>
                        <button 
                          onClick={(e) => startEdit(e, w.id, w.canonical_meaning)}
                          className="p-2 text-zinc-400 sm:opacity-0 sm:group-hover:opacity-100 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-lg transition-all"
                          title="Edit meaning"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button 
                          onClick={(e) => handleDelete(e, w.id)}
                          disabled={isDeletingId === w.id}
                          className="p-2 text-zinc-400 sm:opacity-0 sm:group-hover:opacity-100 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition-all disabled:opacity-50"
                          title="Delete word"
                        >
                          {isDeletingId === w.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                        </button>
                      </>
                    )}
                    
                    <div className="p-2 text-zinc-300 dark:text-zinc-600 pointer-events-none">
                      {w.id.startsWith('temp-') ? (
                        <Loader2 className="w-5 h-5 animate-spin text-blue-500" />
                      ) : (
                        <ChevronRight className="w-5 h-5" />
                      )}
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}
