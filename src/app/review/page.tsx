import { createClient } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'
import ReviewSession from './ReviewSession'
import { DashboardHeader } from '@/components/DashboardHeader'

export default async function ReviewPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  // 1. Fetch all words the user has access to (RLS handles access)
  const { data: allWords } = await supabase
    .from('words')
    .select('*')

  if (!allWords || allWords.length === 0) {
    return (
      <div className="max-w-4xl mx-auto">
        <ReviewSession words={[]} />
      </div>
    )
  }

  // 2. Fetch known statuses
  const { data: statuses } = await supabase
    .from('user_word_status')
    .select('word_id')
    .eq('user_id', user.id)
    .eq('status', 'known')

  const knownWordIds = new Set(statuses?.map(s => s.word_id) || [])

  // 3. Filter out known words
  const learningWords = allWords.filter(w => !knownWordIds.has(w.id))

  // 4. Shuffle and take 5
  const shuffled = learningWords.sort(() => 0.5 - Math.random())
  const reviewWords = shuffled.slice(0, 5)

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex flex-col">
      <DashboardHeader />
      <main className="flex-1 w-full max-w-4xl mx-auto px-4 py-8">
        <ReviewSession words={reviewWords} />
      </main>
    </div>
  )
}
