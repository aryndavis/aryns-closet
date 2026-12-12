import type { Session, SupabaseClient } from '@supabase/supabase-js'
import { useEffect, useEffectEvent, useState } from 'react'

/**
 * The signed-in session: undefined while checking for a saved login, null when signed out (or with no Supabase).
 * `onUserChange` runs as soon as a different person is signed in (or out), before the new session is set, so the
 * caller can clear the old person's data first. Token refreshes for the same person don't count as a change.
 */
export function useAuthSession(client: SupabaseClient | null, onUserChange: () => void) {
  const [session, setSession] = useState<Session | null | undefined>(client ? undefined : null)
  const userChanged = useEffectEvent(onUserChange)

  useEffect(() => {
    if (!client) return
    // Who the session belongs to (null = signed out; undefined = not known yet).
    let currentUser: string | null | undefined
    client.auth.getSession().then(({ data }) => {
      currentUser ??= data.session?.user.id ?? null
      setSession(data.session)
    })
    const { data } = client.auth.onAuthStateChange((_event, next) => {
      const nextUser = next?.user.id ?? null
      if (currentUser !== undefined && nextUser !== currentUser) userChanged()
      currentUser = nextUser
      setSession(next)
    })
    return () => data.subscription.unsubscribe()
  }, [client])

  return session
}
