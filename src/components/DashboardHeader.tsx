'use client'

import Link from 'next/link'
import { LogOut, BookOpen, LayoutDashboard, Brain, Users } from 'lucide-react'
import { useAuth } from './AuthProvider'

export function DashboardHeader() {
  const { user } = useAuth()

  return (
    <header className="sticky top-0 z-10 bg-white/80 dark:bg-zinc-900/80 backdrop-blur-md border-b border-zinc-200 dark:border-zinc-800">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        <div className="flex items-center gap-6">
          <Link href="/dashboard" className="flex items-center gap-2 text-zinc-900 dark:text-white font-bold text-xl">
            <BookOpen className="w-6 h-6 text-blue-600 dark:text-blue-400" />
            WordVault
          </Link>
          
          <nav className="hidden sm:flex items-center gap-1">
            <Link href="/dashboard" className="flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800">
              <LayoutDashboard className="w-4 h-4" />
              Dashboard
            </Link>
            <Link href="/connections" className="flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800">
              <Users className="w-4 h-4" />
              Connections
            </Link>
            <Link href="/review" className="flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800">
              <Brain className="w-4 h-4" />
              Review
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-4">
          {user && (
            <span className="text-sm text-zinc-500 dark:text-zinc-400 hidden sm:inline-block">
              {user.email}
            </span>
          )}
          <form action="/auth/signout" method="post">
            <button className="p-2 text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors">
              <LogOut className="w-5 h-5" />
            </button>
          </form>
        </div>
      </div>
    </header>
  )
}
