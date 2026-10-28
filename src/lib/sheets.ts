// Bottom sheets add a history entry while open, so the Android back gesture (including
// predictive back) and the browser Back button close the top sheet instead of leaving the app.
// Sheets can stack: the settings sheet can open the currency picker on top of it.

type Entry = { id: string; close: () => void }
const stack: Entry[] = []
let skipPops = 0
let listening = false

function onPopState() {
  if (skipPops > 0) { skipPops--; return }
  stack.pop()?.close()
}

export function pushSheet(id: string, close: () => void) {
  if (typeof window === 'undefined' || stack.some(entry => entry.id === id)) return
  if (!listening) { window.addEventListener('popstate', onPopState); listening = true }
  stack.push({ id, close })
  history.pushState({ ...(history.state ?? {}), sheet: id }, '')
}

/** Called when a sheet closes by tap, swipe or Esc: removes its history entry quietly. */
export function popSheet(id: string) {
  const index = stack.findIndex(entry => entry.id === id)
  if (index < 0) return
  stack.splice(index, 1)
  skipPops++
  history.back()
}

export function openSheetCount() { return stack.length }

/** Runs after the closing sheets have removed their history entries, so a screen change lands on the right entry. */
export function afterSheetsClose(run: () => void) {
  if (typeof window === 'undefined' || stack.length === 0) { run(); return }
  window.addEventListener('popstate', () => window.setTimeout(run, 0), { once: true })
}
