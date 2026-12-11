// Home, the Admin panel and My Settings. Home and Admin switch from the Main nav (Conversations and Admin Panel);
// My Settings opens from "My Settings" in the avatar menu (and Admin Panel there opens the Admin panel).
// Home reads src/pages/HomePage/homeData.ts, the Admin panel src/pages/SharedInboxes/data.ts, My Settings src/pages/MySettings/data.ts.
import { useEffect, useState } from 'react'
import { HomePage } from './pages/HomePage'
import { SharedInboxesPage } from './pages/SharedInboxes'
import { MySettingsPage } from './pages/MySettings/MySettingsPage'
import type { Approach } from './pages/MySettings/NotificationSettings'

type Page = 'home' | 'admin' | 'settings'

// /approach-1 … /approach-5 open My Settings › Notifications Settings on that approach.
const approachFromPath = (): Approach | null => {
  const m = window.location.pathname.match(/^\/approach-([1-5])\/?$/)
  return m ? (Number(m[1]) as Approach) : null
}

export default function App() {
  // Opening the site starts on Notifications Settings › Channel first (/approach-1); Conversations stays a click away in the Main nav
  const [approach, setApproach] = useState<Approach>(() => approachFromPath() ?? 1)
  const [page, setPage] = useState<Page>('settings')
  // Keep the address in step: Notifications Settings lives at /approach-N, everything else at /
  useEffect(() => {
    const path = page === 'settings' ? `/approach-${approach ?? 1}` : '/'
    if (window.location.pathname !== path) window.history.replaceState(null, '', path)
  }, [page, approach])
  // Only Conversations and Admin Panel have a page; the other Main nav items stay where they are.
  const onNavChange = (id: string) => { if (id === 'admin') setPage('admin'); else if (id === 'conversations') setPage('home') }
  const onMenuSelect = (_menu: 'user' | 'help', id: string) => { if (id === 'my-settings') setPage('settings'); else if (id === 'admin-panel') setPage('admin') }
  if (page === 'admin') return <SharedInboxesPage onNavChange={onNavChange} onMenuSelect={onMenuSelect} />
  if (page === 'settings') return <MySettingsPage approach={approach ?? 1} onApproachChange={setApproach} onNavChange={onNavChange} onMenuSelect={onMenuSelect} />
  return <HomePage onNavChange={onNavChange} onMenuSelect={onMenuSelect} />
}
