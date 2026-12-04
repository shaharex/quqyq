import { useRef, useState } from 'react'
import { comparisons } from '../phaser/demo/contractComparisons'
import { documentNames, documentText, hiringChat } from '../phaser/demo/documents'
import { demoStore, isExerciseSolved } from '../phaser/demo/store'
import { pageFor } from '../phaser/demo/story'

const progress = { ...demoStore.getInitialState(), step: 'verifyContract' as const }
const page = pageFor(progress)
const task = page.task!
const [, date, ...contract] = documentText('contract', progress)
const vacancy = documentText('vacancy', progress)[0]

export function Review({ restart }: { restart: () => void }) {
  const [active, setActive] = useState(task.correct[0])
  const [answers, setAnswers] = useState<string[]>([])
  const [panel, setPanel] = useState<'contract' | 'source'>('contract')
  const [result, setResult] = useState<'correct' | 'retry' | null>(null)
  const firstRow = useRef<HTMLButtonElement>(null)
  const comparison = comparisons[active]
  const chat = comparison?.chat === undefined ? undefined : hiringChat[comparison.chat]
  const sourceName = chat ? documentNames.chat : documentNames.vacancy

  function toggle(option: string) {
    setActive(option)
    setResult(null)
    setAnswers(current => current.includes(option) ? current.filter(label => label !== option) : [...current, option])
  }

  return <section className="review">
    <div className="scene-title"><h1 tabIndex={-1}>Сверка договора</h1><span className="meta">1 сентября · 15:30</span></div>
    <p className="brief">{page.note} Нажми на условие, чтобы увидеть источник.</p>
    <div className="panel-switch" role="group" aria-label="Материалы для сверки">
      <button aria-pressed={panel === 'contract'} onClick={() => setPanel('contract')}>Договор</button>
      <button aria-pressed={panel === 'source'} onClick={() => setPanel('source')}>Источники</button>
    </div>
    <div className="desk" data-panel={panel}>
      <section className="document" aria-labelledby="doc-title">
        <span className="meta">{date}</span><h2 id="doc-title">{documentNames.contract}</h2>
        {task.options.map((option, index) => {
          const rule = comparisons[option]
          const line = rule && contract.find(text => text.startsWith(rule.field + ' — '))
          return <div className={'field' + (active === option ? ' current' : '')} key={option}>
            <input type="checkbox" aria-label={'Отметить: ' + option} checked={answers.includes(option)} onChange={() => toggle(option)} />
            <button ref={index === 0 ? firstRow : undefined} aria-pressed={active === option} onClick={() => setActive(option)}>
              <strong>{option}</strong>{line && <span>{line.slice(rule.field.length + 3)}</span>}
            </button>
          </div>
        })}
      </section>
      <section className="source" aria-labelledby="source-title">
        <span className="meta">Источник для сверки</span><h2 id="source-title">{comparison ? sourceName : 'Материалы дела'}</h2>
        <div aria-live="polite">
          <p className="source-field">{active}</p>
          {comparison ? <>
            <blockquote>{chat ? chat[1] : vacancy}</blockquote>
            <p className="attribution">{chat ? chat[0] + ', менеджер Qala Coffee' : 'Объявление Qala Coffee'}</p>
          </> : <p>Такого условия в договоре и переписке нет.</p>}
        </div>
      </section>
    </div>
    <div className="review-footer">
      <div role="status"><strong>{result === 'correct' ? 'Все пять условий выбраны верно' : result === 'retry' ? 'Проверь выбор ещё раз' : 'Отмечено условий: ' + answers.length + ' из 5'}</strong>
        {result === 'retry' && <p>{task.hint}</p>}</div>
      {result === 'correct' ? <button className="primary" onClick={restart}>Завершить эпизод</button>
        : result === 'retry' ? <button onClick={() => {
          setResult(null)
          setPanel('contract')
          requestAnimationFrame(() => firstRow.current?.focus())
        }}>Исправить выбор</button>
        : <button className="primary" onClick={() => setResult(isExerciseSolved(task, answers) ? 'correct' : 'retry')}>Проверить</button>}
    </div>
  </section>
}
