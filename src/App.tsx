import { useCallback, useState } from 'react'
import AppRail from './components/AppRail'
import type { Destination } from './components/AppRail'
import ExpiryNotice from './components/ExpiryNotice'
import AuditView from './views/AuditView'
import ChartView from './views/ChartView'
import FlatChart from './views/FlatChart'
import HomeView from './views/HomeView'
import InboxView from './views/InboxView'
import { SessionProvider } from './state/session'

/**
 * The application shell.
 *
 * The chart used to *be* the app: it booted straight into one patient, and the
 * logged-in user's name shared a bar with the patient's. That framing made two
 * quiet claims that are both wrong — that a chart is a destination rather than
 * something you enter, and that "who I am" and "who I am looking at" are the
 * same kind of fact.
 *
 * So the shell is an exoskeleton. A rail holds the product (where you can go,
 * what is blocked on you, who you are). The pane to its right holds one screen
 * at a time, and the chart is one of those screens.
 *
 * It boots to **Home** rather than to a schedule. A schedule is a queue, and a
 * queue can only tell you who is next — landing on one every morning is what
 * made the software feel like a conveyor belt. Home says where you stand; the
 * schedule is a section inside it.
 *
 * Full height, non-scrolling: the shell stays put and the panes scroll inside
 * it. This is the case `ui-kit/tokens.css` flags as the one where `overflow:
 * hidden` on the body is correct rather than dangerous.
 */

function Shell() {
  const [at, setAt] = useState<Destination>('home')
  const [chartOpen, setChartOpen] = useState(false)
  /** Stamped when a chart is opened, so "Recent" can say when rather than what. */
  const [lastOpenedAt, setLastOpenedAt] = useState<string | null>(null)
  const [flat, setFlat] = useState(false)

  const openChart = useCallback(() => {
    setChartOpen(true)
    setLastOpenedAt(new Date().toISOString())
    setAt('chart')
  }, [])

  const go = useCallback((d: Destination) => {
    // The rail's chart entry only exists once a chart has been opened, but
    // Home, the standing bar and the inbox can all hand you back to it.
    if (d === 'chart') {
      setChartOpen(true)
      setLastOpenedAt((prev) => prev ?? new Date().toISOString())
    }
    setAt(d)
  }, [])

  return (
    <div className="flex h-full overflow-hidden bg-white">
      <AppRail
        at={at}
        go={go}
        chartOpen={chartOpen}
        lastOpenedAt={lastOpenedAt}
        flat={flat}
        setFlat={setFlat}
      />

      <main className="flex min-w-0 flex-1 flex-col">
        {at === 'home' && (
          <HomeView onOpenChart={openChart} onGoToInbox={() => go('inbox')} />
        )}

        {at === 'inbox' && <InboxView onOpenChart={openChart} />}

        {at === 'activity' && (
          <div className="flex-1 overflow-y-auto bg-white">
            <AuditView />
          </div>
        )}

        {at === 'chart' &&
          (flat ? (
            <div className="flex-1 overflow-y-auto bg-ink-50/60">
              <FlatChart />
            </div>
          ) : (
            <ChartView onGoToInbox={() => go('inbox')} />
          ))}
      </main>

      <ExpiryNotice />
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
