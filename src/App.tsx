import { useState } from 'react'
import Sidebar from './components/Sidebar'
import type { Destination } from './components/Sidebar'
import { SessionProvider } from './state/session'

/**
 * The shell, being rebuilt one piece at a time.
 *
 * Sidebar first; the canvas beside it is still blank on purpose. Everything
 * that *works* is intact and untouched — the access model, the note lifecycle,
 * pinning, search, the derivations — and none of it knows what the screen looks
 * like. `FUNCTIONALITY.md` is the inventory: what each feature does, which file
 * holds it, and the invariants a new design has to keep.
 *
 * The previous design is preserved at git `f84d22b` and its component files are
 * still on disk. Both are for *recovering* a decision, not a default to return
 * to.
 */

function Shell() {
  const [at, setAt] = useState<Destination>('home')

  return (
    <div className="flex h-full">
      <Sidebar at={at} go={setAt} />
      <main className="min-w-0 flex-1 overflow-y-auto bg-white" />
    </div>
  )
}

export default function App() {
  return (
    <SessionProvider>
      <Shell />
    </SessionProvider>
  )
}
