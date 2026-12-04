import { useEffect, useRef, useState } from 'react'
import { useStore } from 'zustand'
import { demoStore } from './store'
import { ContractReview } from './ContractReview'
import { CounterEpisode } from './CounterEpisode'
import { pageFor, type Exercise, type Progress } from './story'
import { codeUrl, documentNames, documentText, evidence, shiftConfirmation, type DocId } from './documents'
import script from './script.json'

const portraits: Record<string, string> = {
  Арман: 'student',
  Дана: 'manager',
  Аружан: 'colleague',
  Айгүл: 'adviser',
}

function Paper({ id, state, open = false }: { id: DocId; state: Progress; open?: boolean }) {
  const pendingSignature = (id === 'contract' || id === 'agreement') && !state.docs.includes(id)
  return <details className="paper" open={open}>
    <summary>{documentNames[id]}</summary>
    <div>{documentText(id, state).map((line, i) =>
      <p key={i}>{pendingSignature && line.startsWith('Подпись работника') ? 'Подпись работника: __________' : line}</p>)}
      {id === 'contract' && <small>Сокращённый учебный фрагмент договора.</small>}
    </div>
  </details>
}

function Questions({ task, answers, change }: { task: Exercise; answers: string[]; change: (values: string[]) => void }) {
  if (task.kind === 'match') return <div className="exercises">
    {task.rows.map((row, i) => <label key={row}>{row}
      <select value={answers[i] ?? ''} onChange={event => {
        const next = [...answers]; next[i] = event.target.value; change(next)
      }}><option value="">Что подтверждает?</option>{task.options.map(option => <option key={option}>{option}</option>)}</select>
    </label>)}
  </div>
  return <div className={'exercises exercises-' + task.kind}>{task.options.map(option =>
    <label className="answer" key={option}>
      <input type={task.kind === 'pick' ? 'radio' : 'checkbox'} name="answer" checked={answers.includes(option)}
        onChange={e => change(task.kind === 'pick' ? [option] :
          e.target.checked ? [...answers, option] : answers.filter(a => a !== option))} />
      {option}
    </label>)}</div>
}

function ScenePage({ state }: { state: Progress }) {
  const page = pageFor(state)
  const [answers, setAnswers] = useState<string[]>([])
  const [error, setError] = useState(false)
  const [lineIndex, setLineIndex] = useState(0)
  const title = useRef<HTMLHeadingElement>(null)
  const body = useRef<HTMLDivElement>(null)
  const hint = useRef<HTMLParagraphElement>(null)
  const continueButton = useRef<HTMLButtonElement>(null)
  const summary = state.step === 'summary'
  const lines = page.lines ?? []
  const line = summary ? undefined : lines[lineIndex]
  const speaker = line?.[0].split(',')[0]
  const portrait = speaker && portraits[speaker]
  const hasDetails = Boolean(page.task || page.paper || page.outcome)
  const hasNextLine = Boolean(line && (lineIndex + 1 < lines.length || hasDetails))

  useEffect(() => {
    if (title.current) {
      title.current.focus({ preventScroll: true })
      const bounds = title.current.getBoundingClientRect()
      if (bounds.top < 0 || bounds.bottom > innerHeight) title.current.scrollIntoView({ block: 'nearest' })
    }
  }, [state.step])
  useEffect(() => {
    if (lineIndex === 0) return
    body.current?.scrollTo(0, 0)
    const focusTarget = continueButton.current ?? title.current
    focusTarget?.focus({ preventScroll: true })
  }, [lineIndex])
  useEffect(() => {
    if (error) hint.current?.scrollIntoView({ block: 'nearest' })
  }, [error])

  if (state.step === 'arrival') return null
  if (state.step === 'verifyContract' && page.task?.kind === 'check') {
    return <ContractReview page={page} task={page.task} title={title} state={state} />
  }
  const spoken = Boolean(line)
  const replies = page.options.map((opt, index) =>
    <button key={opt.next} onClick={() => { if (!demoStore.getState().advance(state.step, index, answers)) setError(true) }}>
      {opt.label}
    </button>)
  return <section className={'dialogue-window' + (spoken ? ' dialogue-window-spoken' : '')} aria-labelledby="story-title">
    <header className="dialogue-heading">
      <div className="story-meta">Кейс {page.chapter} из 3 <span>·</span> {page.date}</div>
      <h2 id="story-title" ref={title} tabIndex={-1}>{page.title}</h2>
    </header>
    <div className="dialogue-scroll" ref={body}>
      {page.note && (!line || (page.lines?.length === 1 && !hasDetails)) && <p className="story-note">{page.note}</p>}
      {page.paper && !line &&
        <Paper id={page.paper} state={state} open={['payroll', 'receipt', 'schedule'].includes(page.paper)} />}
      {line && <div className="dialogue-line" aria-live="polite">
        {portrait && <div className={'dialogue-portrait portrait-' + portrait} aria-hidden="true" />}
        <div>
          <div className="dialogue-attribution">
            <strong className="dialogue-speaker">{speaker}{line[0].includes('мысли') && <small>Мысли</small>}</strong>
            {spoken && <span className="dialogue-date">{page.date}</span>}
          </div>
          <p>{line[1]}</p>
        </div>
      </div>}
      {summary && <>
        <h3>Твои решения</h3>
        {state.firstShiftEnd && <div className="utterance"><strong>Первая смена</strong><p>{{
          left: 'Ты ушёл на пары в 18:00.', stayed: 'Ты остался до закрытия.', deferred: 'Ты отложил выход до подписания договора.',
        }[state.firstShiftEnd]} Дана написала: «{shiftConfirmation[state.firstShiftEnd]}»</p></div>}
        {lines.map(([label, text]) => <div className="utterance" key={label}><strong>{label}</strong><p>{text}</p></div>)}
        <h3>Что лежит в твоей папке</h3>
        <ul className="evidence-list">{state.docs.map(id => <li key={id}>
          <strong>{documentNames[id]}</strong><span>{{
            ...evidence, vacancy: 'Условия из объявления о работе', demand: 'Письменное требование Армана о выплате',
            inspection: 'Содержание обращения в инспекцию', receipt: 'Регистрация учебного обращения',
          }[id]}</span>
        </li>)}</ul>
        <a className="code-link" href={codeUrl} target="_blank" rel="noreferrer">Трудовой кодекс РК на «Әділет»</a>
      </>}
      {page.outcome && !line && <p className="outcome">{page.outcome}</p>}
      {page.task && !line && <Questions task={page.task} answers={answers} change={values => { setAnswers(values); setError(false) }} />}
      {error && <p className="hint" role="alert" ref={hint}>{page.task?.hint}</p>}
      {!hasNextLine && replies.length > 1 && <div className="replies dialogue-choices">{replies}</div>}
    </div>
    {(hasNextLine || replies.length === 1 || summary) && <footer className="dialogue-actions replies">
      {hasNextLine
        ? <button ref={continueButton} onClick={() => setLineIndex(lineIndex + 1)}>Дальше</button>
        : summary ? <button onClick={() => demoStore.getState().restart()}>Начать заново</button> : replies}
    </footer>}
  </section>
}

export function Interview() {
  const state = useStore(demoStore)
  if (state.step === 'firstDay') return <CounterEpisode key={state.run} exits={pageFor(state).options} />
  return <ScenePage key={state.run + state.step} state={state} />
}

export function Journal() {
  const state = useStore(demoStore)
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => { dialog.current?.close() }, [state.run])
  return <>
    <button className="journal-trigger" onClick={() => dialog.current?.showModal()}>Папка <span>{state.docs.length}</span></button>
    <dialog ref={dialog} className="journal" aria-labelledby="journal-title">
      <header><h2 id="journal-title">Папка Армана</h2><button onClick={() => dialog.current?.close()}>Закрыть</button></header>
      {state.docs.length === 0 && <p>Здесь появятся документы, которые Арман сохранит по ходу истории.</p>}
      {state.docs.map(id => <Paper key={state.run + id} id={id} state={state} />)}
      <details className="paper"><summary>Библиотека · Трудовой кодекс РК</summary>
        {script.library.map(([article, text]) => <p key={article}><b>Статья {article.trim()}.</b> {text.trim()}</p>)}
        <a href={codeUrl} target="_blank" rel="noreferrer">Открыть кодекс на «Әділет»</a>
      </details>
    </dialog>
  </>
}

