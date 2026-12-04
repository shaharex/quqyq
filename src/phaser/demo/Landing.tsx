import { chapterTitles } from './story'
import '@fontsource-variable/inter'
import './landing.css'

const descriptions = [
  'Поговори с менеджером и сверь условия договора с перепиской.',
  'Реши, готов ли остаться после смены, и выясни, как будут учтены дополнительные часы.',
  'Проверь расчёт, собери доступные документы и выбери, куда обратиться за помощью.',
]

export function Landing({ onStart }: { onStart: () => void }) {
  return <>
    {window === window.parent && <a className="library-link" href="./#stories">Библиотека игр</a>}
    <div className="cover-layout">
      <div>
        <p className="cover-type">Трудовое право Казахстана</p>
        <h1 id="cover-title">Как Договорились</h1>
        <p className="premise">Арман пришёл на собеседование в кафе в Алматы. Дана уже протягивает ему фартук, а договор обещает в понедельник. Что ты ответишь на его месте?</p>
        <button id="begin" className="launch" type="button" onClick={onStart}>Начать игру</button>
      </div>
      <figure className="cover-scene">
        <img src="/assets/cafe/first-shift-dialogue.png" alt="Кадр из игры. Дана за стойкой предлагает выйти на смену и оформить договор в понедельник." />
        <figcaption><strong>Кафе Qala Coffee</strong><span>Алматы · 29 августа</span></figcaption>
      </figure>
    </div>
    <section className="situations" aria-labelledby="chapters-title">
      <h2 id="chapters-title">Что тебя ждёт</h2>
      <p>Пройди три ситуации от лица Армана. От твоих решений зависит, какие документы у тебя будут к разговору о зарплате.</p>
      <ol>{chapterTitles.map((title, index) => <li key={title}>
        <h3>«{title}»</h3><p>{descriptions[index]}</p>
      </li>)}</ol>
    </section>
    <section className="audience" aria-labelledby="audience-title">
      <h2 id="audience-title">Для кого эта игра</h2>
      <div>
        <p>Для студентов и молодых людей, которые ищут первую подработку или только начали работать. Игра помогает разобраться, что проверить перед подписанием договора, какие материалы сохранить и с чего начать, если оплату задержали.</p>
        <p>На занятиях по правовой грамотности можно пройти эпизод и обсудить последствия разных решений.</p>
      </div>
    </section>
    <footer className="landing-credit">Учебный проект для ORTAQ 2026 · Правовая грамотность</footer>
  </>
}
