import Link from 'next/link'
import { createClient } from '@/utils/supabase/server'
import { ArrowRight, BookOpen } from 'lucide-react'

export default async function Home() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-zinc-50 dark:bg-zinc-950 px-4">
      <div className="max-w-3xl text-center space-y-8">
        <div className="flex justify-center mb-6">
          <div className="bg-white dark:bg-zinc-900 p-4 rounded-2xl shadow-sm border border-zinc-100 dark:border-zinc-800">
            <BookOpen className="w-12 h-12 text-blue-600 dark:text-blue-400" />
          </div>
        </div>
        
        <h1 className="text-5xl sm:text-6xl font-extrabold tracking-tight text-zinc-900 dark:text-white">
          Master your vocabulary with <span className="text-blue-600 dark:text-blue-400">WordVault</span>
        </h1>
        
        <p className="text-xl text-zinc-600 dark:text-zinc-400 max-w-2xl mx-auto leading-relaxed">
          The shared vocabulary tool for saving English words that are hard to remember. Create lists, collaborate with friends, and add personal remarks and mnemonics.
        </p>

        <div className="pt-8 flex justify-center gap-4">
          {user ? (
            <Link 
              href="/dashboard"
              className="group flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-8 py-3.5 rounded-full font-medium text-lg transition-all hover:scale-105 active:scale-95"
            >
              Go to Dashboard
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </Link>
          ) : (
            <Link 
              href="/login"
              className="group flex items-center gap-2 bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 px-8 py-3.5 rounded-full font-medium text-lg transition-all hover:scale-105 active:scale-95"
            >
              Get Started
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </Link>
          )}
        </div>
      </div>
    </div>
  )
}
