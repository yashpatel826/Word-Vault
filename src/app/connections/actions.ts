'use server'

import { createClient } from '@/utils/supabase/server'
import { revalidatePath } from 'next/cache'

export async function sendConnectionRequest(email: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Not authenticated')
  if (user.email === email) throw new Error('You cannot connect with yourself')

  // Find user by email in profiles
  const { data: profile } = await supabase
    .from('profiles')
    .select('id')
    .eq('email', email)
    .single()

  if (!profile) {
    throw new Error('User not found. They must sign in first.')
  }

  // Check if connection already exists
  const { data: existing } = await supabase
    .from('connections')
    .select('*')
    .or(`and(requester_id.eq.${user.id},receiver_id.eq.${profile.id}),and(requester_id.eq.${profile.id},receiver_id.eq.${user.id})`)
    .maybeSingle()

  if (existing) {
    throw new Error('A connection or pending request already exists with this user.')
  }

  const { error } = await supabase
    .from('connections')
    .insert({
      requester_id: user.id,
      receiver_id: profile.id,
      status: 'pending'
    })

  if (error) throw new Error(error.message)
  revalidatePath('/connections')
}

export async function acceptConnectionRequest(connectionId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Not authenticated')

  const { error } = await supabase
    .from('connections')
    .update({ status: 'accepted' })
    .eq('id', connectionId)
    .eq('receiver_id', user.id)

  if (error) throw new Error(error.message)
  revalidatePath('/connections')
}

export async function removeConnection(connectionId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Not authenticated')

  const { error } = await supabase
    .from('connections')
    .delete()
    .eq('id', connectionId)
    .or(`requester_id.eq.${user.id},receiver_id.eq.${user.id}`)

  if (error) throw new Error(error.message)
  revalidatePath('/connections')
}
