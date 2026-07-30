import { createClient } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'
import { WordDetail } from '@/components/WordDetail'
import { DashboardHeader } from '@/components/DashboardHeader'

export default async function WordDetailPage({ 
  params 
}: { 
  params: Promise<{ id: string }>
}) {
  const { id } = await params;
  const supabase = await createClient()

  // Fetch word details
  const { data: word, error: wordError } = await supabase
    .from('words')
    .select('*')
    .eq('id', id)
    .single()

  if (wordError || !word) {
    redirect('/dashboard')
  }

  // Fetch remarks
  const { data: remarks } = await supabase
    .from('remarks')
    .select('*')
    .eq('word_id', id)
    .order('created_at', { ascending: true })

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex flex-col">
      <DashboardHeader />
      <main className="flex-1 w-full mx-auto">
        <WordDetail word={word} initialRemarks={remarks || []} />
      </main>
    </div>
  )
}
