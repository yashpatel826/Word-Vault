'use server'

import { createClient } from '@/utils/supabase/server'

export async function addRemarkAction(wordId: string, remarkText: string) {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    throw new Error('Not authenticated')
  }

  const userName = user.user_metadata?.full_name || user.email || 'Unknown User'

  const { data: newRemark, error } = await supabase
    .from('remarks')
    .insert({
      word_id: wordId,
      user_id: user.id,
      user_name: userName,
      remark_text: remarkText
    })
    .select()
    .single()

  if (error) {
    throw new Error(error.message)
  }

  return newRemark
}

export async function deleteRemarkAction(remarkId: string) {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    throw new Error('Not authenticated')
  }

  const { error } = await supabase
    .from('remarks')
    .delete()
    .eq('id', remarkId)
    .eq('user_id', user.id) // Ensure user can only delete their own

  if (error) {
    throw new Error(error.message)
  }
}
