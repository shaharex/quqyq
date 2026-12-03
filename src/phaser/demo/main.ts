import { createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { connectCafeStore, mountCafe } from '../index'
import type { CafePhase } from '../CafeScene'
import { demoStore } from './store'
import { chapterTitles, pageFor } from './story'
import { Interview, Journal } from './Interview'
import { bindFullscreen } from './fullscreen'
import './demo.css'
import './story.css'
import './dialogue.css'
import './contract-review.css'

connectCafeStore({
  startInterview: () => demoStore.getState().startInterview(),
  subscribeReset: reset => demoStore.subscribe((next, prev) => {
    if (next.run !== prev.run) reset()
  }),
})

const parent = document.querySelector<HTMLElement>('#cafe')!
const card = document.querySelector<HTMLElement>('.game-card')!
const task = document.querySelector<HTMLElement>('#task')!
const events = new AbortController()
function showChapter() {
  const state = demoStore.getState()
  const page = pageFor(state)
  card.dataset.place = page.place
  card.dataset.step = state.step
  card.dataset.chapter = String(page.chapter)
  parent.inert = state.step !== 'arrival'
  document.querySelector('.task-label')!.textContent = page.chapter + ' / 3 · ' + chapterTitles[page.chapter - 1]
  document.querySelector('#setting')!.textContent = { desk: 'Комната Алихана', cafe: 'Qala Coffee', centre: 'Юридический центр университета' }[page.place]
  task.textContent = state.step === 'arrival' ? 'Поговори с Русланом' : 'Набрано баллов: ' + state.score + ' из 100'
}
showChapter()
const unsubscribe = demoStore.subscribe(showChapter)
parent.addEventListener('cafe:phase', event => {
  const phase = (event as CustomEvent<CafePhase>).detail
  if (demoStore.getState().step === 'arrival' && phase === 'walking') task.textContent = 'Алихан идёт к стойке…'
}, { signal: events.signal })
const dialogue = createRoot(document.querySelector('#conversation')!)
dialogue.render(createElement(Interview))
const journal = createRoot(document.querySelector('#journal')!)
journal.render(createElement(Journal))
const releaseFullscreen = bindFullscreen(document.querySelector('#fullscreen')!)
document.querySelector('#restart')!.addEventListener('click', () => demoStore.getState().restart(), { signal: events.signal })
const unmount = mountCafe(parent)
import.meta.hot?.dispose(() => {
  unmount()
  unsubscribe()
  events.abort()
  dialogue.unmount()
  journal.unmount()
  releaseFullscreen()
})

