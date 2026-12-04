import { createElement } from 'react'
import { createRoot } from 'react-dom/client'
import type { CafePhase } from '../CafeScene'
import { documentNames } from './documents'
import { demoStore } from './store'
import { chapterTitles, pageFor } from './story'
import { Interview, Journal } from './Interview'
import { Landing } from './Landing'
import { bindFullscreen } from './fullscreen'
import './demo.css'
import './story.css'
import './dialogue.css'
import './contract-review.css'
import './counter-episode.css'
import './edition.css'

const parent = document.querySelector<HTMLElement>('#cafe')!
const card = document.querySelector<HTMLElement>('.game-card')!
const task = document.querySelector<HTMLElement>('#task')!
const events = new AbortController()
const cover = document.querySelector<HTMLElement>('#cover')!
const intro = document.querySelector<HTMLElement>('.intro')!
const restart = document.querySelector<HTMLButtonElement>('#restart')!
let unmount: (() => void) | undefined
let loading = false
async function beginGame() {
  demoStore.getState().begin()
  window.scrollTo(0, 0)
  if (!unmount) {
    task.textContent = 'Открываем кафе…'
    if (loading) return
    loading = true
    try {
      const { connectCafeStore, mountCafe } = await import('../index')
      if (events.signal.aborted || !demoStore.getState().started) return
      connectCafeStore({
        startInterview: () => demoStore.getState().startInterview(),
        subscribeReset: reset => demoStore.subscribe((next, prev) => {
          if (next.run !== prev.run) reset()
        }),
      })
      unmount = mountCafe(parent)
    } catch {
      task.textContent = 'Не удалось загрузить кафе. Проверь соединение и нажми «Начать заново».'
      return
    } finally {
      loading = false
    }
  }
  const target = parent.querySelector<HTMLButtonElement>('.ortaq-talk')
  if (target && !target.hidden) target.focus({ preventScroll: true })
  else card.focus({ preventScroll: true })
}
const landing = createRoot(cover)
landing.render(createElement(Landing, { onStart: beginGame }))
card.tabIndex = -1
function showChapter() {
  const state = demoStore.getState()
  const page = pageFor(state)
  cover.hidden = state.started
  card.hidden = intro.hidden = restart.hidden = !state.started
  card.dataset.place = page.place
  card.dataset.step = state.step
  card.dataset.chapter = String(page.chapter)
  parent.inert = state.step !== 'arrival' && state.step !== 'firstDay'
  document.querySelector('.task-label')!.textContent = page.chapter + ' / 3 · ' + chapterTitles[page.chapter - 1]
  const place = { desk: 'Комната Армана', cafe: 'Qala Coffee', centre: 'Юридический центр университета' }[page.place]
  document.querySelector('#setting')!.textContent = place
  document.querySelector('.location strong')!.textContent = place
  task.textContent = state.step === 'arrival' ? 'Нажми «Поговорить» у стойки.' :
    state.step === 'firstDay' ? 'Поговори с Даной или осмотри предметы у стойки.' :
    state.step === 'summary' ? 'Итоги прохождения' : page.title
}
showChapter()
const unsubscribe = demoStore.subscribe((next, prev) => {
  showChapter()
  const added = next.docs.filter(id => !prev.docs.includes(id))
  if (added.length) task.textContent = 'В папке: ' + added.map(id => documentNames[id]).join(', ')
  if (next.run !== prev.run) {
    cover.querySelector<HTMLButtonElement>('#begin')?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }
})
parent.addEventListener('cafe:phase', event => {
  const phase = (event as CustomEvent<CafePhase>).detail
  if (demoStore.getState().step === 'arrival') {
    if (phase === 'walking') task.textContent = 'Арман идёт к стойке…'
    if (phase === 'ready') showChapter()
  }
}, { signal: events.signal })
const dialogue = createRoot(document.querySelector('#conversation')!)
dialogue.render(createElement(Interview))
const journal = createRoot(document.querySelector('#journal')!)
journal.render(createElement(Journal))
const releaseFullscreen = bindFullscreen(document.querySelector('#fullscreen')!)
document.querySelector('#restart')!.addEventListener('click', () => demoStore.getState().restart(), { signal: events.signal })
import.meta.hot?.dispose(() => {
  unmount?.()
  unsubscribe()
  events.abort()
  landing.unmount()
  dialogue.unmount()
  journal.unmount()
  releaseFullscreen()
})

