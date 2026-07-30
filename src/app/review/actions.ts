'use server'

import { createClient } from '@/utils/supabase/server'

export async function markWordStatus(wordId: string, status: 'known' | 'learning') {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated' }

  const { error } = await supabase
    .from('user_word_status')
    .upsert({
      word_id: wordId,
      user_id: user.id,
      status: status,
      last_reviewed_at: new Date().toISOString()
    }, { onConflict: 'word_id, user_id' })

  if (error) {
    console.error('Failed to update word status', error)
    return { error: 'Failed to update status' }
  }

  return { success: true }
}
