import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter'
import './home.css'

const examples = [
  'Что проверить в трудовом договоре?',
  'Как оплачиваются сверхурочные?',
  'Что делать, если задержали зарплату?',
]

type Source = { url: string, title: string }
type Message = { role: 'user' | 'model', text: string, sources?: Source[] }
type RequestState = { question: string, error?: string }

const conversationPath = '#ask/conversation'
const legalDocuments = [
  {
    title: 'Трудовой кодекс РК',
    description: 'Трудовой договор, рабочее время, оплата и отпуск',
    url: 'https://adilet.zan.kz/rus/docs/K1500000414',
  },
  {
    title: 'Конституция РК',
    description: 'Основные права, свободы и обязанности',
    url: 'https://adilet.zan.kz/rus/docs/K2600000000',
  },
]

function Chat({ conversation }: { conversation: boolean }) {
  const [history, setHistory] = useState<Message[]>([])
  const [draft, setDraft] = useState('')
  const [request, setRequest] = useState<RequestState | null>(null)
  const pending = !!request && !request.error
  const title = useRef<HTMLHeadingElement>(null)
  const discussion = useRef<HTMLDivElement>(null)
  const lastTurn = useRef<HTMLDivElement>(null)
  const busy = useRef(false)

  useEffect(() => {
    if (conversation) title.current?.focus({ preventScroll: true })
  }, [conversation])

  useEffect(() => {
    if (conversation && discussion.current && lastTurn.current) {
      discussion.current.scrollTop = lastTurn.current.offsetTop - 20
    }
  }, [conversation, history, request])

  async function ask(question: string) {
    const text = question.trim()
    if (busy.current || !text) return
    busy.current = true
    setDraft('')
    setRequest({ question: text })
    if (!conversation) location.hash = conversationPath
    const user: Message = { role: 'user', text }
    try {
      const messages = [...history.slice(-10), user].map(({ role, text }) => ({ role, text }))
      const response = await fetch('/api/chat', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages }), signal: AbortSignal.timeout(70000),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error)
      if (typeof data.answer !== 'string' || !Array.isArray(data.sources)) throw new Error()
      setHistory([...history, user, { role: 'model', text: data.answer, sources: data.sources }])
      setRequest(null)
    } catch (e) {
      const error = e instanceof Error && /[А-Яа-яЁё]/.test(e.message)
        ? e.message
        : 'Связь прервалась. Попробуй отправить вопрос ещё раз.'
      setRequest({ question: text, error })
      setDraft(text)
    } finally {
      busy.current = false
    }
  }

  const composer = (
    <form className="composer" onSubmit={e => { e.preventDefault(); void ask(draft) }}>
      <label className="sr" htmlFor="question">{history.length ? 'Уточняющий вопрос' : 'Вопрос о правах'}</label>
      <textarea id="question" value={draft} readOnly={pending} maxLength={2000}
        placeholder={history.length ? 'Что хочешь уточнить?' : 'Опиши свою ситуацию или задай вопрос…'}
        onChange={e => setDraft(e.target.value)} onKeyDown={e => {
          if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void ask(draft) }
        }} />
      <div className="actions">
        {!conversation && <span><i aria-hidden="true">✧</i> ИИ-помощник</span>}
        <button disabled={pending || !draft.trim()}>Отправить</button>
      </div>
    </form>
  )

  if (conversation) return <main className="conversation" aria-labelledby="conversation-title">
    <header className="conversation-heading">
      <h1 id="conversation-title" ref={title} tabIndex={-1}>Вопрос–ответ</h1>
    </header>
    <aside className="legal-documents" aria-labelledby="legal-documents-title">
      <div className="legal-panel">
        <h2 id="legal-documents-title">Законодательство РК</h2>
        <p className="legal-provider">Официальные тексты на «Әділет»</p>
        <ul>
          {legalDocuments.map(doc => <li key={doc.url}>
            <a href={doc.url} target="_blank" rel="noreferrer">
              <span>
                <strong>{doc.title}</strong>
                <small>{doc.description}</small>
              </span>
              <span className="external-arrow" aria-hidden="true">↗</span>
            </a>
          </li>)}
        </ul>
      </div>
    </aside>
    <div className="discussion" ref={discussion} role="log" aria-label="Переписка">
      {history.map((m, index) => <div className={'message ' + m.role} key={index} ref={!request && index === history.length - 1 ? lastTurn : undefined}>
        <strong>{m.role === 'user' ? 'Ты' : 'Quqyq · ИИ'}</strong><p>{m.text}</p>
        {m.sources?.map(s => <a key={s.url} href={s.url} target="_blank" rel="noreferrer">{s.title}</a>)}
      </div>)}
      {request && <div ref={lastTurn}>
        <div className="message user"><strong>Ты</strong><p>{request.question}</p></div>
        {request.error
          ? <p className="error" role="alert">{request.error}</p>
          : <p className="chat-status" role="status">Ищу ответ в официальных источниках…</p>}
      </div>}
    </div>
    <div className="conversation-input">{composer}</div>
  </main>

  return <main className="chat">
    <header className="welcome">
      <h1>Что хочешь узнать<br /> о своих правах?</h1>
      <p>Изучай свои права с Quqyq. Задай вопрос ИИ или разбери<br className="wide" /> рабочую ситуацию в игре.</p>
    </header>
    {composer}
    {(history.length > 0 || request) && <a className="resume-chat" href={conversationPath}>Вернуться к переписке</a>}
    <section className="examples" aria-label="Примеры вопросов">
      <h2>Попробуй спросить</h2>
      {examples.map(q => <button key={q} disabled={pending} onClick={() => void ask(q)}>{q}<span aria-hidden="true">↗</span></button>)}
    </section>
  </main>
}

function Home() {
  const storyPath = '#stories/kak-dogovorilis'
  const [route, setRoute] = useState(location.hash)
  const story = route === storyPath
  const library = route === '#stories'
  const conversation = route === conversationPath
  const [opened, setOpened] = useState(story)
  useEffect(() => {
    const sync = () => {
      setRoute(location.hash)
      if (location.hash === storyPath) setOpened(true)
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])
  return <div className={'platform' + (story ? ' playing' : '') + (conversation ? ' discussing' : '')}>
    <header className="mast">
      <a className="brand" href="#ask"><span aria-hidden="true">§</span>Quqyq</a>
      <nav aria-label="Разделы платформы">
        <a href="#ask" aria-current={!library && !story ? 'page' : undefined}>Спросить о правах</a>
        <a href="#stories" aria-current={library || story ? 'page' : undefined}>Игровые истории</a>
      </nav>
      <span className="location">Казахстан</span>
    </header>
    <div className="ask-page" hidden={library || story}><Chat conversation={conversation} /></div>
    {library && <main className="library">
      <h1>Библиотека игр</h1>
      <p className="library-intro">Выбери историю и попробуй отстоять свои права в повседневной ситуации.</p>
      <ul className="story-list"><li>
        <a className="story-card" href={storyPath} aria-labelledby="story-name">
          <img src="/assets/preview/cafe-conversation.png" alt="" />
          <div className="story-summary">
            <p className="story-topic">Трудовое право</p>
            <h2 id="story-name">Как Договорились</h2>
            <p>Арману предлагают первую смену в кафе. Договор обещают подписать потом.</p>
            <div className="story-action"><span>3 ситуации</span><strong>Открыть историю</strong></div>
          </div>
        </a>
      </li></ul>
    </main>}
    {opened && <main className="game" hidden={!story}>
      <nav aria-label="Путь к игре"><a href="#stories">Библиотека игр</a><span aria-hidden="true"> / </span>Как Договорились</nav>
      <iframe title="Как Договорились" src="./cafe-demo.html" allowFullScreen />
    </main>}
  </div>
}

createRoot(document.getElementById('root')!).render(<Home />)
