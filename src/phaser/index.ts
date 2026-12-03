import Phaser from 'phaser'
import { CafeScene } from './CafeScene'
import './cafe.css'

export interface CafeStoreConnection {
  startInterview(): void
  subscribeReset(resetScene: () => void): () => void
}

let connection: CafeStoreConnection | undefined

/** Bind the application's actions before the first mount. Each mount captures its own connection. */
export function connectCafeStore(store: CafeStoreConnection) {
  connection = store
}

export function mountCafe(parent: HTMLElement): () => void {
  const store = connection
  if (!store) throw new Error('Call connectCafeStore before mounting the cafe.')

  const root = document.createElement('div')
  root.className = 'ortaq-cafe'
  const viewport = document.createElement('div')
  viewport.className = 'ortaq-cafe-viewport'
  const stage = document.createElement('div')
  stage.className = 'ortaq-cafe-stage'
  const talk = document.createElement('button')
  talk.type = 'button'
  talk.className = 'ortaq-talk'
  talk.hidden = true
  talk.innerHTML = '<span><svg aria-hidden="true" width="16" height="16" viewBox="0 0 20 20" fill="none"><path d="M3 3.5h14v10H9l-4.5 3v-3H3z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M6 8.5h2m2 0h2m2 0h1" stroke="currentColor" stroke-width="1.7"/></svg>Поговорить</span>'

  stage.append(talk)
  viewport.append(stage)
  root.append(viewport)
  parent.append(root)

  const scene = new CafeScene(phase => {
    talk.hidden = phase !== 'ready'
    root.dataset.phase = phase
    root.dispatchEvent(new CustomEvent('cafe:phase', { bubbles: true, detail: phase }))
  }, () => store.startInterview())
  const game = new Phaser.Game({
    type: Phaser.CANVAS, parent: stage, width: 400, height: 240,
    backgroundColor: '#405747', pixelArt: true, roundPixels: true,
    scale: { mode: Phaser.Scale.FIT, expandParent: false },
    audio: { noAudio: true }, banner: false, scene,
    callbacks: { postBoot: instance => {
      instance.canvas.setAttribute('role', 'img')
      instance.canvas.setAttribute('aria-label', 'Кафе «Qala Coffee». Руслан ждёт Алихана у стойки.')
    } },
    input: { keyboard: false, mouse: { preventDefaultWheel: false }, touch: { capture: false } },
  })

  const events = new AbortController()
  const on = { signal: events.signal }
  talk.addEventListener('click', () => scene.approach(), on)
  for (const name of ['pointerenter', 'focus']) talk.addEventListener(name, () => scene.highlight(true), on)
  for (const name of ['pointerleave', 'blur']) talk.addEventListener(name, () => scene.highlight(false), on)
  const resize = new ResizeObserver(() => {
    if (game.isBooted) {
      game.scale.getParentBounds()
      game.scale.refresh()
    }
  })
  resize.observe(stage)
  const unsubscribe = store.subscribeReset(() => scene.reset())
  let disposed = false
  return () => {
    if (disposed) return
    disposed = true
    unsubscribe()
    events.abort()
    resize.disconnect()
    scene.dispose()
    game.destroy(true)
    root.remove()
  }
}

