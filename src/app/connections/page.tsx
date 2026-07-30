import { createClient } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'
import { DashboardHeader } from '@/components/DashboardHeader'
import { UserPlus, UserMinus, Check, Clock } from 'lucide-react'
import { sendConnectionRequest, acceptConnectionRequest, removeConnection } from './actions'

export const dynamic = 'force-dynamic'

export default async function ConnectionsPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  // Fetch connections where user is requester or receiver
  const { data: connectionsData } = await supabase
    .from('connections')
    .select('*')
    .or(`requester_id.eq.${user.id},receiver_id.eq.${user.id}`)
    .order('created_at', { ascending: false })

  const connections = connectionsData || []

  // Fetch profiles for those connections to show emails
  const otherUserIds = connections.map(c => c.requester_id === user.id ? c.receiver_id : c.requester_id)
  
  const { data: profiles } = await supabase
    .from('profiles')
    .select('id, email, full_name')
    .in('id', otherUserIds.length ? otherUserIds : ['00000000-0000-0000-0000-000000000000'])

  const profileMap = new Map((profiles || []).map(p => [p.id, p]))

  const pendingReceived = connections.filter(c => c.receiver_id === user.id && c.status === 'pending')
  const pendingSent = connections.filter(c => c.requester_id === user.id && c.status === 'pending')
  const activeConnections = connections.filter(c => c.status === 'accepted')

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex flex-col">
      <DashboardHeader />
      <main className="flex-1 w-full max-w-4xl mx-auto px-4 py-8">
        
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-zinc-900 dark:text-white">Connections</h1>
          <p className="text-zinc-500 dark:text-zinc-400 mt-2">
            Connect with friends to share your personal word spaces. Once connected, your dashboard will show a combined pool of your words and theirs.
          </p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400 rounded-xl border border-red-200 dark:border-red-900">
            {error}
          </div>
        )}

        <div className="bg-white dark:bg-zinc-900 p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-sm mb-8">
          <h2 className="text-xl font-bold text-zinc-900 dark:text-white mb-4">Add a Connection</h2>
          <form 
            action={async (formData) => {
              'use server'
              const email = formData.get('email') as string
              try {
                await sendConnectionRequest(email)
              } catch (err: any) {
                redirect(`/connections?error=${encodeURIComponent(err.message)}`)
              }
            }}
            className="flex flex-col sm:flex-row gap-3"
          >
            <input 
              type="email" 
              name="email"
              placeholder="Friend's email address..."
              required
              className="flex-1 px-4 py-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button 
              type="submit"
              className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-xl font-medium transition-colors"
            >
              <UserPlus className="w-5 h-5" />
              Send Request
            </button>
          </form>
        </div>

        <div className="grid md:grid-cols-2 gap-8">
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-zinc-900 dark:text-white">Your Connections ({activeConnections.length})</h3>
            {activeConnections.length === 0 ? (
              <p className="text-zinc-500 dark:text-zinc-400 bg-white dark:bg-zinc-900 p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 border-dashed">
                No active connections yet.
              </p>
            ) : (
              <ul className="space-y-3">
                {activeConnections.map(c => {
                  const otherId = c.requester_id === user.id ? c.receiver_id : c.requester_id
                  const profile = profileMap.get(otherId)
                  return (
                    <li key={c.id} className="flex items-center justify-between bg-white dark:bg-zinc-900 p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 shadow-sm">
                      <div>
                        <p className="font-medium text-zinc-900 dark:text-white">{profile?.full_name || 'User'}</p>
                        <p className="text-sm text-zinc-500 dark:text-zinc-400">{profile?.email || 'Unknown email'}</p>
                      </div>
                      <form action={async () => { 'use server'; await removeConnection(c.id); }}>
                        <button className="p-2 text-zinc-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg transition-colors">
                          <UserMinus className="w-5 h-5" />
                        </button>
                      </form>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>

          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-bold text-zinc-900 dark:text-white mb-4">Received Requests ({pendingReceived.length})</h3>
              {pendingReceived.length === 0 ? (
                <p className="text-zinc-500 dark:text-zinc-400 text-sm">No pending received requests.</p>
              ) : (
                <ul className="space-y-3">
                  {pendingReceived.map(c => {
                    const profile = profileMap.get(c.requester_id)
                    return (
                      <li key={c.id} className="flex items-center justify-between bg-white dark:bg-zinc-900 p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 shadow-sm">
                        <div>
                          <p className="font-medium text-zinc-900 dark:text-white">{profile?.email || 'Unknown User'}</p>
                          <p className="text-xs text-zinc-500">Wants to connect</p>
                        </div>
                        <div className="flex gap-2">
                          <form action={async () => { 'use server'; await acceptConnectionRequest(c.id); }}>
                            <button className="p-2 text-green-600 hover:bg-green-50 dark:hover:bg-green-950/30 rounded-lg transition-colors">
                              <Check className="w-5 h-5" />
                            </button>
                          </form>
                          <form action={async () => { 'use server'; await removeConnection(c.id); }}>
                            <button className="p-2 text-zinc-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg transition-colors">
                              <UserMinus className="w-5 h-5" />
                            </button>
                          </form>
                        </div>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>

            <div>
              <h3 className="text-lg font-bold text-zinc-900 dark:text-white mb-4">Sent Requests ({pendingSent.length})</h3>
              {pendingSent.length === 0 ? (
                <p className="text-zinc-500 dark:text-zinc-400 text-sm">No pending sent requests.</p>
              ) : (
                <ul className="space-y-3">
                  {pendingSent.map(c => {
                    const profile = profileMap.get(c.receiver_id)
                    return (
                      <li key={c.id} className="flex items-center justify-between bg-white dark:bg-zinc-900 p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 shadow-sm opacity-70">
                        <div>
                          <p className="font-medium text-zinc-900 dark:text-white">{profile?.email || 'Unknown User'}</p>
                          <p className="text-xs text-zinc-500 flex items-center gap-1"><Clock className="w-3 h-3"/> Pending</p>
                        </div>
                        <form action={async () => { 'use server'; await removeConnection(c.id); }}>
                          <button className="text-sm text-red-500 hover:underline">Cancel</button>
                        </form>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          </div>
        </div>

      </main>
    </div>
  )
}
