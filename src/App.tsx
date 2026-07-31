import { SessionProvider } from './state/session'

/**
 * Blank.
 *
 * The visual design was taken back to nothing on purpose. Everything that
 * *works* is intact and untouched — the access model, the note lifecycle,
 * pinning, search, the derivations — and none of it knows or cares what the
 * screen looks like. See `FUNCTIONALITY.md` for the full inventory: what each
 * feature does, which file holds it, and which invariants a new design has to
 * keep.
 *
 * The previous design is preserved in git at `f84d22b`, and every component
 * file is still on disk. Neither is a template. They are there so a decision
 * can be *recovered*, not so it can be reinstated by default.
 *
 * `SessionProvider` stays mounted so that anything added below has working
 * state from its first render.
 *
 * Building from here: put the markup you want in place of this comment.
 */
export default function App() {
  return <SessionProvider>{null}</SessionProvider>
}
