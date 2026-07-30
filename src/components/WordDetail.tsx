'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/utils/supabase/client'
import { Loader2, Send, Trash2, ArrowLeft } from 'lucide-react'
import { addRemarkAction, deleteRemarkAction } from '@/app/words/[id]/actions'
import { useAuth } from '@/components/AuthProvider'
import Link from 'next/link'

type Word = {
  id: string
  word: string
  canonical_meaning: string
  added_by_name: string
}

type Remark = {
  id: string
  remark_text: string
  created_at: string
  user_id: string
  user_name: string
}

export function WordDetail({ word, initialRemarks }: { word: Word, initialRemarks: Remark[] }) {
  const [remarks, setRemarks] = useState<Remark[]>(initialRemarks)
  const [newRemark, setNewRemark] = useState('')
  const [isAdding, setIsAdding] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const { user } = useAuth()
  const supabase = createClient()

  useEffect(() => {
    const channel = supabase
      .channel(`word-${word.id}`)
      .on('postgres_changes', 
        { event: '*', schema: 'public', table: 'remarks', filter: `word_id=eq.${word.id}` }, 
        (payload) => {
          if (payload.eventType === 'INSERT') {
            setRemarks((prev) => {
              if (prev.some(r => r.id === payload.new.id)) return prev;
              return [...prev, payload.new as Remark]
            })
          } else if (payload.eventType === 'DELETE') {
            setRemarks((prev) => prev.filter(r => r.id !== payload.old.id))
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [word.id, supabase])

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newRemark.trim() || isAdding) return

    const textToAdd = newRemark.trim()
    setNewRemark('')
    setIsAdding(true)
    
    const tempId = `temp-${Date.now()}`
    const tempObj: Remark = {
      id: tempId,
      remark_text: textToAdd,
      created_at: new Date().toISOString(),
      user_id: user?.id || '',
      user_name: user?.user_metadata?.full_name || user?.email || 'You'
    }
    setRemarks(prev => [...prev, tempObj])

    try {
      const realRemark = await addRemarkAction(word.id, textToAdd)
      setRemarks(prev => prev.map(r => r.id === tempId ? realRemark : r))
    } catch (error) {
      console.error('Failed to add remark:', error)
      setRemarks(prev => prev.filter(r => r.id !== tempId))
      alert('Failed to add remark.')
    } finally {
      setIsAdding(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (deletingId) return
    setDeletingId(id)
    
    const backup = [...remarks]
    setRemarks(prev => prev.filter(r => r.id !== id))

    try {
      await deleteRemarkAction(id)
    } catch (error) {
      console.error('Failed to delete remark:', error)
      setRemarks(backup)
      alert('Failed to delete remark.')
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <Link 
        href="/dashboard" 
        className="inline-flex items-center gap-2 text-sm font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-white mb-8 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Word Pool
      </Link>

      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-6 md:p-8 mb-8 shadow-sm">
        <h1 className="text-3xl md:text-4xl font-bold text-zinc-900 dark:text-white capitalize mb-4">
          {word.word}
        </h1>
        <div className="prose dark:prose-invert max-w-none">
          <p className="text-lg text-zinc-600 dark:text-zinc-400">
            {word.canonical_meaning || 'No definition available.'}
          </p>
        </div>
        <div className="mt-6 pt-6 border-t border-zinc-100 dark:border-zinc-800 flex items-center gap-2 text-sm text-zinc-500 dark:text-zinc-500">
          <span>Added by</span>
          <span className="font-medium text-zinc-700 dark:text-zinc-300 bg-zinc-100 dark:bg-zinc-800 px-2 py-1 rounded-md border border-zinc-200 dark:border-zinc-700">
            {word.added_by_name || 'Unknown'}
          </span>
        </div>
      </div>

      <div className="space-y-6">
        <h3 className="text-xl font-bold text-zinc-900 dark:text-white">Remarks & Context</h3>
        
        <form onSubmit={handleAdd} className="flex gap-3">
          <input 
            type="text" 
            value={newRemark}
            onChange={(e) => setNewRemark(e.target.value)}
            placeholder="Add a usage example, mnemonic, or context..."
            required
            className="flex-1 px-4 py-3 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-sm transition-colors"
          />
          <button 
            type="submit"
            disabled={isAdding || !newRemark.trim()}
            className="flex items-center justify-center min-w-[56px] bg-blue-600 hover:bg-blue-700 text-white rounded-xl transition-colors disabled:opacity-50 shadow-sm"
          >
            {isAdding ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
          </button>
        </form>

        <div className="space-y-4 mt-6">
          {remarks.length === 0 ? (
            <div className="text-center py-12 text-zinc-500 dark:text-zinc-400 bg-white/50 dark:bg-zinc-900/50 rounded-xl border border-dashed border-zinc-200 dark:border-zinc-800">
              No remarks yet. Be the first to add context!
            </div>
          ) : (
            remarks.map((r) => (
              <div 
                key={r.id} 
                className="group relative bg-white dark:bg-zinc-900 p-5 rounded-xl border border-zinc-200 dark:border-zinc-800 shadow-sm transition-all hover:border-zinc-300 dark:hover:border-zinc-700"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-zinc-800 dark:text-zinc-200">{r.remark_text}</p>
                    <div className="flex items-center gap-2 mt-3 text-xs font-medium text-zinc-500 dark:text-zinc-500">
                      <span>{r.user_name || 'Unknown'}</span>
                      <span>•</span>
                      <span>{new Date(r.created_at).toLocaleDateString()}</span>
                    </div>
                  </div>
                  
                  {(user?.id === r.user_id && !r.id.startsWith('temp-')) && (
                    <button
                      type="button"
                      onClick={() => handleDelete(r.id)}
                      disabled={deletingId === r.id}
                      className="opacity-0 group-hover:opacity-100 p-2 text-zinc-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg transition-all focus:opacity-100 disabled:opacity-50"
                      title="Delete remark"
                    >
                      {deletingId === r.id ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Trash2 className="w-4 h-4" />
                      )}
                    </button>
                  )}
                  {r.id.startsWith('temp-') && (
                    <Loader2 className="w-4 h-4 animate-spin text-blue-500 mt-2" />
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
