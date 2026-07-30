import { createClient } from '@/utils/supabase/server'
import { WordPool } from '@/components/WordPool'

export const dynamic = 'force-dynamic'

export default async function DashboardPage() {
  const supabase = await createClient()
  
  // Fetch initial words for the shared pool
  const { data: words } = await supabase
    .from('words')
    .select('*')
    .order('created_at', { ascending: false })

  const { data: { user } } = await supabase.auth.getUser()

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-zinc-900 dark:text-white">Your Word Vault</h1>
        <p className="text-zinc-500 dark:text-zinc-400 mt-1">Your personal vocabulary space, shared with your connections</p>
      </div>

      <WordPool initialWords={words || []} currentUserId={user?.id || ''} />
    </div>
  )
}
