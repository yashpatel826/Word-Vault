'use server'

import { createClient } from '@/utils/supabase/server'

export async function addWordAction(word: string, meaning: string) {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    throw new Error('Not authenticated')
  }

  const addedByName = user.user_metadata?.full_name || user.email || 'Unknown User'

  const { data: newWord, error } = await supabase
    .from('words')
    .insert({
      word: word.toLowerCase(),
      canonical_meaning: meaning.trim(),
      added_by: user.id,
      added_by_name: addedByName
    })
    .select()
    .single()

  if (error) {
    throw new Error(error.message)
  }

  return newWord
}

export async function deleteWordAction(wordId: string) {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Not authenticated')

  const { error } = await supabase
    .from('words')
    .delete()
    .eq('id', wordId)
    .eq('added_by', user.id) // Only allow deleting own words

  if (error) throw new Error(error.message)
}

export async function updateWordMeaningAction(wordId: string, meaning: string) {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Not authenticated')

  const { error } = await supabase
    .from('words')
    .update({ canonical_meaning: meaning.trim() })
    .eq('id', wordId)
    .eq('added_by', user.id) // Only allow updating own words

  if (error) throw new Error(error.message)
}
