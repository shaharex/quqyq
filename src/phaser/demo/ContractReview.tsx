import { useEffect, useRef, useState, type RefObject } from 'react'
import { documentNames, documentText, hiringChat } from './documents'
import { demoStore, isExerciseSolved } from './store'
import type { Exercise, Page, Progress } from './story'

const comparisons: Record<string, { field: string; explanation: string; chat?: number }> = {
  'Работодатель': {
    field: 'Работодатель',
    explanation: 'Убедись, что в договоре указана организация, от чьего имени Руслан предложил работу.',
  },
  'Дата начала работы': {
    field: 'Дата начала работы',
    explanation: 'Руслан пригласил Алихана на следующий день после переписки 31 августа.',
    chat: 7,
  },
  'Рабочий график': {
    field: 'Режим работы',
    explanation: 'Сверь дни и часы смен с предложением Руслана.',
    chat: 3,
  },
  'Размер оплаты': {
    field: 'Оплата труда',
    explanation: 'Ставка в договоре совпадает с почасовой оплатой, которую назвал Руслан.',
    chat: 5,
  },
  'Дата выплаты': {
    field: 'Выплата заработной платы',
    explanation: 'В обоих источниках зарплату обещают пятого числа следующего месяца.',
    chat: 5,
  },
}

const tabs = [
  { id: 'contract', label: 'Договор' },
  { id: 'chat', label: 'Переписка' },
] as const
type ReviewTab = typeof tabs[number]['id']

export function ContractReview({ page, task, state, title }: {
  page: Page
  task: Exercise
  state: Progress
  title: RefObject<HTMLHeadingElement | null>
}) {
  const [tab, setTab] = useState<ReviewTab>('contract')
  const [answers, setAnswers] = useState<string[]>([])
  const [checked, setChecked] = useState(false)
  const resultHeading = useRef<HTMLHeadingElement>(null)
  const firstChoice = useRef<HTMLInputElement>(null)
  const returnToContract = useRef(false)
  const correct = isExerciseSolved(task, answers)
  const [, date, ...text] = documentText('contract', state)
  const fields = new Map(text.filter(line => line.includes(' — ')).map(line => {
    const [name, value] = line.split(' — ', 2)
    return [name, value]
  }))
  const wholeDocumentOptions = task.options.filter(option => !comparisons[option])
  const signatureLines = text.filter(line => line.startsWith('Подпись'))

  useEffect(() => {
    if (checked) resultHeading.current?.focus()
    else if (returnToContract.current) firstChoice.current?.focus()
  }, [checked])

  function choice(option: string, first = false) {
    const comparison = comparisons[option]
    return <label className="contract-choice" key={option}>
      <input ref={first ? firstChoice : undefined} type="checkbox" checked={answers.includes(option)}
        onChange={event => {
          const selected = event.target.checked
          setAnswers(current => selected ? [...current, option] : current.filter(value => value !== option))
        }} />
      <span><strong>{option}</strong>
        {comparison && <span className="contract-value">{fields.get(comparison.field)}</span>}
      </span>
    </label>
  }

  return <section className="contract-review" aria-labelledby="story-title">
    <header className="contract-review-header">
      <div className="story-meta">Кейс {page.chapter} из 3 <span>·</span> {page.date}</div>
      <h2 id="story-title" ref={title} tabIndex={-1}>{page.title}</h2>
      <p>{page.note}</p>
    </header>
    {!checked && <>
      <div className="contract-tabs" role="tablist" aria-label="Материалы для сверки">
        {tabs.map(({ id, label }) => <button key={id} type="button" id={'review-tab-' + id} role="tab"
          aria-controls={'review-' + id} aria-selected={tab === id} tabIndex={tab === id ? 0 : -1}
          onClick={() => setTab(id)} onKeyDown={event => {
            if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
            event.preventDefault()
            const next = event.key === 'Home' ? 'contract' : event.key === 'End' ? 'chat' :
              id === 'contract' ? 'chat' : 'contract'
            setTab(next)
            document.getElementById('review-tab-' + next)?.focus()
          }}>{label}</button>)}
      </div>
      <div className="contract-sources" data-tab={tab}>
        <div id="review-contract" role="tabpanel" aria-label="Договор" tabIndex={0}>
          <article className="contract-paper">
            <header><h3>{documentNames.contract}</h3><p>{date}</p></header>
            <div role="group" aria-label="Условия для сверки">
              {task.options.filter(option => comparisons[option]).map((option, index) => choice(option, index === 0))}
              <div className="contract-other-choices">{wholeDocumentOptions.map(option => choice(option))}</div>
            </div>
            <details className="contract-details">
              <summary>Остальные условия договора</summary>
              <dl>{[...fields].filter(([name]) => !Object.values(comparisons).some(item => item.field === name))
                .map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
              {text.filter(line => !line.includes(' — ') && !line.startsWith('Подпись'))
                .map(line => <p key={line}>{line}</p>)}
            </details>
            <footer className="contract-signatures">
              <small>Сокращённый учебный фрагмент договора.</small>
              {signatureLines.map(line => <p key={line}>{line.replace(/^(Подпись работника: ).+/, '$1__________')}</p>)}
            </footer>
          </article>
        </div>
        <div id="review-chat" role="tabpanel" aria-label="Переписка" tabIndex={0}>
          <section className="contract-chat" aria-labelledby="contract-chat-title">
            <header><h3 id="contract-chat-title">Переписка с Русланом</h3><p>Менеджер Qala Coffee</p></header>
            <ol>{hiringChat.map(([speaker, message], index) =>
              <li key={index} className={speaker === 'Алихан' ? 'from-student' : undefined}>
                <strong>{speaker}</strong><p>{message}</p>
              </li>)}</ol>
          </section>
        </div>
      </div>
    </>}
    {checked && <div className="contract-result">
      <header>
        <h3 ref={resultHeading} tabIndex={-1}>{correct ? 'Все пять условий выбраны верно' : 'Проверь выбор ещё раз'}</h3>
        {!correct && <p>{task.hint}</p>}
      </header>
      <ul>{task.options.map(option => {
        const expected = task.correct.includes(option)
        const selected = answers.includes(option)
        const comparison = comparisons[option]
        const message = comparison?.chat === undefined ? undefined : hiringChat[comparison.chat]
        return <li key={option} className={expected === selected ? 'is-correct' : 'needs-review'}>
          <div className="result-point">
            <strong>{option}</strong>
            <span>{expected ? (selected ? 'Верно выбрано' : 'Пропущено') : (selected ? 'Лишняя отметка' : 'Отмечать не нужно')}</span>
          </div>
          <p>{comparison?.explanation ?? 'Цвет фартука не помогает сверить условия работы.'}</p>
          {comparison && <div className="result-evidence">
            <blockquote><strong>Договор</strong><p>{fields.get(comparison.field)}</p></blockquote>
            <blockquote><strong>{message ? 'Переписка · ' + message[0] : 'Объявление'}</strong>
              <p>{message ? message[1] : documentText('vacancy', state)[0]}</p>
            </blockquote>
          </div>}
        </li>
      })}</ul>
    </div>}
    <footer className="contract-review-footer">
      <span role="status">Выбрано <strong>{answers.length} из {task.correct.length}</strong></span>
      {!checked
        ? <button type="button" disabled={answers.length !== task.correct.length} onClick={() => setChecked(true)}>Проверить</button>
        : correct
          ? <button type="button" onClick={() => demoStore.getState().advance(state.step, 0, answers)}>{page.options[0].label}</button>
          : <button type="button" onClick={() => {
            returnToContract.current = true
            setTab('contract')
            setChecked(false)
          }}>Исправить выбор</button>}
    </footer>
  </section>
}
