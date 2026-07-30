'use client'

import { useState } from 'react'
import { markWordStatus } from './actions'
import { Check, RotateCcw, BrainCircuit } from 'lucide-react'
import Link from 'next/link'

type Word = {
  id: string
  word: string
  canonical_meaning: string
}

export default function ReviewSession({ words }: { words: Word[] }) {
  const [currentIndex, setCurrentIndex] = useState(0)
  const [showMeaning, setShowMeaning] = useState(false)
  const [finished, setFinished] = useState(false)

  if (words.length === 0) {
    return (
      <div className="text-center py-20">
        <div className="mx-auto w-16 h-16 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-full flex items-center justify-center mb-4">
          <BrainCircuit className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-bold text-zinc-900 dark:text-white mb-2">You're all caught up!</h2>
        <p className="text-zinc-500 dark:text-zinc-400 mb-6">There are no words left to review.</p>
        <Link 
          href="/dashboard"
          className="bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 px-6 py-2.5 rounded-full font-medium"
        >
          Back to Dashboard
        </Link>
      </div>
    )
  }

  if (finished) {
    return (
      <div className="text-center py-20">
        <div className="mx-auto w-16 h-16 bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 rounded-full flex items-center justify-center mb-4">
          <Check className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-bold text-zinc-900 dark:text-white mb-2">Session Complete</h2>
        <p className="text-zinc-500 dark:text-zinc-400 mb-6">Great job! You've reviewed {words.length} words.</p>
        <Link 
          href="/dashboard"
          className="bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 px-6 py-2.5 rounded-full font-medium"
        >
          Back to Dashboard
        </Link>
      </div>
    )
  }

  const word = words[currentIndex]

  const handleNext = async (status: 'known' | 'learning') => {
    await markWordStatus(word.id, status)
    
    if (currentIndex < words.length - 1) {
      setCurrentIndex(currentIndex + 1)
      setShowMeaning(false)
    } else {
      setFinished(true)
    }
  }

  return (
    <div className="max-w-xl mx-auto py-8">
      <div className="mb-8 flex justify-between items-center text-sm font-medium text-zinc-500">
        <span>Review Session</span>
        <span>{currentIndex + 1} of {words.length}</span>
      </div>

      <div 
        className={`relative w-full aspect-square sm:aspect-[4/3] rounded-3xl border border-zinc-200 dark:border-zinc-800 shadow-sm p-8 flex flex-col items-center justify-center text-center cursor-pointer transition-all duration-300 ${showMeaning ? 'bg-blue-50 dark:bg-blue-900/10 border-blue-200 dark:border-blue-800' : 'bg-white dark:bg-zinc-900 hover:shadow-md'}`}
        onClick={() => setShowMeaning(true)}
      >
        <h2 className="text-4xl sm:text-5xl font-black text-zinc-900 dark:text-white capitalize mb-6">
          {word.word}
        </h2>
        
        {showMeaning ? (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-300">
            <p className="text-lg text-zinc-700 dark:text-zinc-300">
              {word.canonical_meaning}
            </p>
          </div>
        ) : (
          <p className="text-zinc-400 dark:text-zinc-600 animate-pulse">
            Tap to reveal meaning
          </p>
        )}
      </div>

      {showMeaning && (
        <div className="mt-8 flex gap-4 animate-in fade-in slide-in-from-bottom-4 duration-300">
          <button 
            onClick={() => handleNext('learning')}
            className="flex-1 py-4 flex flex-col items-center justify-center gap-2 rounded-2xl border border-orange-200 dark:border-orange-900/50 bg-orange-50 dark:bg-orange-900/20 text-orange-700 dark:text-orange-400 hover:bg-orange-100 dark:hover:bg-orange-900/40 transition-colors"
          >
            <RotateCcw className="w-6 h-6" />
            <span className="font-bold">Still Learning</span>
          </button>
          
          <button 
            onClick={() => handleNext('known')}
            className="flex-1 py-4 flex flex-col items-center justify-center gap-2 rounded-2xl border border-green-200 dark:border-green-900/50 bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400 hover:bg-green-100 dark:hover:bg-green-900/40 transition-colors"
          >
            <Check className="w-6 h-6" />
            <span className="font-bold">Mark as Known</span>
          </button>
        </div>
      )}
    </div>
  )
}
