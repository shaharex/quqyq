import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { demoStore } from './store'
import { codeUrl, firstShiftChat, shiftConfirmation } from './documents'
import script from './script.json'
import type { Option } from './story'

import { beats } from './counterLines'

type Beat = keyof typeof beats
const clock: Partial<Record<Beat, string>> = { start: '16:00', news: '17:50', leave: '18:00', left: '18:00', stay: '17:50', stayed: '21:00' }
const reliefQuestion = 'Мы договаривались до шести. Кто меня сменит?'

function ShiftPhone({ close, onRead, beat }: { close(): void; onRead(): void; beat: Beat }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const message = useRef<HTMLLIElement>(null)
  const [screen, setScreen] = useState<'home' | 'chat' | 'law'>('home')
  useEffect(() => { dialog.current?.showModal() }, [])
  useEffect(() => {
    if (screen !== 'chat' || !message.current) return
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.intersectionRatio >= 0.8)) onRead()
    }, { root: dialog.current, threshold: 0.8 })
    observer.observe(message.current)
    return () => observer.disconnect()
  }, [screen, onRead])
  const article = script.library.find(([id]) => id === '33')!
  const confirmation = beat === 'left' || beat === 'stayed' || beat === 'deferred' ? shiftConfirmation[beat] : undefined
  return <dialog className="shift-phone" ref={dialog} onClose={close} aria-label="Телефон Армана">
    <header><span>Телефон Армана</span><button onClick={() => dialog.current?.close()} aria-label="Закрыть телефон">✕</button></header>
    <div className="phone-screen">
      <h2>{screen === 'home' ? '29 августа' : screen === 'chat' ? 'Дана' : 'Статья 33 ТК РК'}</h2>
      {screen === 'home' && <div className="phone-apps"><button onClick={() => setScreen('chat')}>Переписка с Даной <span>›</span></button>
        <button onClick={() => setScreen('law')}>Трудовой кодекс <span>›</span></button></div>}
      {screen === 'chat' && <ol className="shift-messages">{firstShiftChat.map(([who, text], i) =>
        <li key={text} ref={i === firstShiftChat.length - 1 ? message : undefined} data-author={who}><small>{who}</small>{text}</li>)}
        {confirmation && <li><small>Дана · {clock[beat] ?? '15:55'}</small>{confirmation}</li>}</ol>}
      {screen === 'law' && <><h3>{article[1]}</h3><p>Договор заключают до выхода на работу. Если работодатель по своей вине его не оформил, трудовые отношения возникают с первого дня фактической работы.</p>
        <a href={codeUrl + '#:~:text=' + encodeURIComponent('Статья 33. Порядок заключения, изменения и дополнения трудового договора')} target="_blank" rel="noreferrer">Открыть полную статью на «Әділет» ↗</a></>}
      {screen !== 'home' && <button className="phone-back" onClick={() => setScreen('home')}>← В телефон</button>}
    </div>
  </dialog>
}

export function CounterEpisode({ exits }: { exits: Option[] }) {
  const [beat, setBeat] = useState<Beat>('offer')
  const [phone, setPhone] = useState(false)
  const [read, setRead] = useState(false)
  const [ready, setReady] = useState(false)
  const [speaker, words] = beats[beat]
  const stage = document.querySelector<HTMLElement>('.ortaq-cafe-stage')!
  const takingOrders = beat === 'start'
  const atCounter = ['thought', 'hours', 'paper', 'relief'].includes(beat)
  function move(next: Beat) { setReady(false); setBeat(next) }
  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (takingOrders) move('news')
      else setReady(true)
    }, takingOrders ? 3400 : speaker === 'Дана' ? 750 : 250)
    return () => window.clearTimeout(timer)
  }, [beat, takingOrders, speaker])
  const reply = (label: string, next: Beat) => <button disabled={!ready} onClick={() => move(next)}>{label}</button>
  const exitIndex = exits.findIndex(choice => choice.facts?.firstShiftEnd === beat)
  const evening = ['news', 'leave', 'left', 'stay', 'stayed'].includes(beat)
  return <>
    {createPortal(<div className={'counter-props' + (evening ? ' evening' : '')} data-beat={beat}>
      {!takingOrders && <button className="counter-prop prop-phone" onClick={() => setPhone(true)}><i aria-hidden="true"/><span>Телефон</span></button>}
      {!evening && !takingOrders && <button className="counter-prop prop-apron" disabled={!atCounter || !ready} onClick={() => move('start')}><i aria-hidden="true"/><span>Взять фартук</span></button>}
    </div>, stage)}
    <section className="dialogue-window dialogue-window-spoken shift-dialogue" aria-label="Разговор у стойки">
      <div className="dialogue-scroll">
        <div className="dialogue-line" aria-live="polite">
          <div className={'dialogue-portrait portrait-' + (speaker === 'Дана' ? 'manager' : 'student')} aria-hidden="true"/>
          <div><div className="dialogue-attribution"><strong className="dialogue-speaker">{speaker}</strong><span className="dialogue-date">29 августа · {clock[beat] ?? '15:55'}</span></div>
          {beat === 'offer' && <small>Дана кладёт фартук на стойку.</small>}<p>{words}</p></div>
        </div>
        <div className="replies shift-replies">
          {beat === 'offer' && reply('Дальше', 'thought')}
          {atCounter && <>
            {read && beat !== 'relief' && reply(reliefQuestion, 'relief')}
            {beat !== 'hours' && reply('До какого времени нужна помощь?', 'hours')}
            {beat !== 'paper' && reply('Когда можно подписать договор?', 'paper')}
            {(beat === 'paper' || beat === 'relief') && reply('Сегодня не выйду. Вернусь за договором', 'defer')}
          </>}
          {beat === 'news' && <>{reply('В шесть уйду на пары', 'leave')}{reply('Останусь до закрытия', 'stay')}</>}
          {beat === 'leave' && reply('Передать заказы и уйти', 'left')}
          {beat === 'stay' && reply('Закончить смену', 'stayed')}
          {beat === 'defer' && reply('Договориться на вторник', 'deferred')}
          {exitIndex >= 0 && <button onClick={() => demoStore.getState().advance('firstDay', exitIndex)}>{exits[exitIndex].label}</button>}
        </div>
      </div>
    </section>
    {phone && <ShiftPhone beat={beat} close={() => setPhone(false)} onRead={() => setRead(true)} />}
  </>
}
