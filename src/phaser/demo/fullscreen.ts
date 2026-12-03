export function bindFullscreen(button: HTMLButtonElement) {
  const page = document.documentElement
  const label = button.querySelector('span')!
  const events = new AbortController()
  const on = { signal: events.signal }
  let fallback = false
  let pending = false
  let scrollY = 0

  function sync() {
    const expanded = document.fullscreenElement === page || fallback
    const wasExpanded = page.classList.contains('game-expanded')
    page.classList.toggle('game-expanded', expanded)
    button.setAttribute('aria-pressed', String(expanded))
    label.textContent = expanded ? 'Свернуть' : 'На весь экран'
    if (wasExpanded && !expanded) window.scrollTo(0, scrollY)
  }

  async function toggle() {
    if (pending) return
    pending = true
    try {
      if (document.fullscreenElement === page) {
        await document.exitFullscreen()
      } else if (fallback) {
        fallback = false
      } else {
        scrollY = window.scrollY
        try {
          await page.requestFullscreen()
        } catch {
          // Embedded browsers and some phones only permit expansion within the tab.
          fallback = true
        }
      }
    } finally {
      pending = false
      if (!events.signal.aborted) sync()
    }
  }

  button.addEventListener('click', toggle, on)
  document.addEventListener('fullscreenchange', sync, on)
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && fallback) {
      fallback = false
      sync()
      button.focus()
    }
  }, on)
  return () => {
    events.abort()
    if (document.fullscreenElement === page) void document.exitFullscreen()
    page.classList.remove('game-expanded')
  }
}
