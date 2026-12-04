import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { beats } from '../phaser/demo/counterLines'
import { Review } from './Review'
import '@fontsource-variable/inter'
import '@fontsource/ibm-plex-mono/cyrillic-400.css'
import '@fontsource/ibm-plex-mono/latin-400.css'
import './preview.css'

type Screen = 'intro' | 'counter' | 'review'
type Beat = 'offer' | 'thought' | 'hours' | 'paper' | 'defer'

function CafePrint({ caption }: { caption: string }) {
  return <figure className="print">
    <img src="/assets/preview/qala-coffee.webp" alt="Дана протягивает Арману сложенный фартук через стойку кафе. За окном видны горы Алматы." />
    <figcaption><strong>Qala Coffee</strong><span>{caption}</span></figcaption>
  </figure>
}

function Counter({ openReview }: { openReview: () => void }) {
  const [beat, setBeat] = useState<Beat>('offer')
  const words = useRef<HTMLParagraphElement>(null)
  useEffect(() => { if (beat !== 'offer') words.current?.focus() }, [beat])
  const [name, text] = beats[beat]
  return <>
    <div className="scene-title"><h1 tabIndex={-1}>Разговор у стойки</h1><span className="meta">29 августа · 15:55</span></div>
    <div className="counter-grid">
      <CafePrint caption="Алматы" />
      <section className="conversation" aria-label="Разговор с Даной">
        <span className="meta">{name === 'Дана' ? 'Менеджер кафе' : 'Мысли Армана'}</span>
        <h2>{name}</h2><p className="speech" ref={words} tabIndex={-1}>{text}</p>
        <div className="choices">
          {beat === 'offer' ? <button className="primary" onClick={() => setBeat('thought')}>Дальше</button>
            : beat === 'defer' ? <button className="primary" onClick={openReview}>Вернуться за договором · 1 сентября</button>
            : <>
              {beat !== 'hours' && <button onClick={() => setBeat('hours')}>До какого времени нужна помощь?</button>}
              {beat !== 'paper' && <button onClick={() => setBeat('paper')}>Когда можно подписать договор?</button>}
              {beat === 'paper' && <button className="primary" onClick={() => setBeat('defer')}>Сегодня не выйду. Вернусь за договором</button>}
            </>}
        </div>
      </section>
    </div>
  </>
}

function Preview() {
  const [screen, setScreen] = useState<Screen>('intro')
  const main = useRef<HTMLElement>(null)
  const previous = useRef(screen)
  useEffect(() => {
    if (previous.current === screen) return
    previous.current = screen
    main.current?.querySelector('h1')?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }, [screen])
  return <div className="sheet">
    <header className="mast">
      <span className="wordmark"><i aria-hidden="true" />Quqyq</span><span className="discipline">Правовая грамотность</span>
      {screen !== 'intro' && <button className="restart" onClick={() => setScreen('intro')}>Начать заново</button>}
    </header>
    <main ref={main}>
      {screen === 'intro' && <>
        <div className="hero">
          <div className="hero-copy">
            <p className="meta kicker">Интерактивная история</p>
            <h1 tabIndex={-1}>Как<br />договорились</h1>
            <p className="lead">Интерактивная история о подработке и трудовых правах в Казахстане.</p>
            <p>Арман пришёл на собеседование в кафе. Дана уже протягивает фартук, а договор обещает в понедельник. Что ей ответить?</p>
            <button className="primary" onClick={() => setScreen('counter')}>Начать игру</button>
          </div>
          <CafePrint caption="Алматы · 29 августа" />
        </div>
        <section className="route" aria-label="Содержание эпизода">
          <h2>В этом эпизоде</h2>
          <div><h3>Разговор у стойки</h3><p>Уточни часы работы и реши, когда выйти на смену.</p></div>
          <div><h3>Сверка договора</h3><p>Сопоставь письменные условия с тем, о чём вы договорились.</p></div>
        </section>
      </>}
      {screen === 'counter' && <Counter openReview={() => setScreen('review')} />}
      {screen === 'review' && <Review restart={() => setScreen('intro')} />}
    </main>
    <footer className="credit"><span>Как договорились</span><span>Учебный проект · ORTAQ 2026</span></footer>
  </div>
}

createRoot(document.getElementById('preview')!).render(<Preview />)
