const laborCodeUrl = 'https://old.adilet.zan.kz/rus/docs/K1500000414'
const articleHeading = /<a name="(z[\w-]+)"><\/a>\s*Статья\s+(\d+(?:-\d+)?)\.\s*([^<]+)/gi
const commonWords = new Set(['быть', 'делат', 'если', 'какие', 'какой', 'когда', 'можно', 'нужно', 'своих', 'такое'])
let cachedArticles
let loadingArticles

function words(text) {
  return new Set(
    (text.toLowerCase().replaceAll('ё', 'е').replace(/зарплат[а-я]*/g, 'заработная плата').match(/[а-я]{4,}/g) || [])
      .map(word => word.slice(0, 5))
      .filter(word => !commonWords.has(word)),
  )
}

function readArticles(html) {
  const document = html.match(/<div[^>]*class="[^"]*\btext_upd\b[^"]*"[^>]*>([\s\S]*?)<div[^>]*class="[^"]*\baftertext\b/)?.[1]
  if (!document) throw new Error('Missing labor code text')
  const headings = [...document.matchAll(articleHeading)]
  if (!headings.length) throw new Error('Missing labor code articles')
  return headings.map((heading, i) => {
    const [label, anchor, number, title] = heading
    const body = document.slice(heading.index + label.length, headings[i + 1]?.index)
      .replace(/<\/p\s*>|<br\s*\/?>/gi, '\n')
      .replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/g, ' ')
      .replace(/[^\S\n]+/g, ' ')
      .replace(/\n\s*\n/g, '\n')
      .trim()
    return {
      number,
      title: title.trim(),
      url: laborCodeUrl + '#' + anchor,
      body,
      titleWords: words(title),
      bodyWords: words(body),
    }
  })
}

async function loadArticles() {
  if (cachedArticles?.expiresAt > Date.now()) return cachedArticles.articles
  if (!loadingArticles) {
    loadingArticles = (async () => {
      const response = await fetch(laborCodeUrl, { signal: AbortSignal.timeout(7000) })
      if (!response.ok) throw new Error('Labor code HTTP ' + response.status)
      const articles = readArticles(await response.text())
      cachedArticles = { articles, expiresAt: Date.now() + 15 * 60 * 1000 }
      return articles
    })().finally(() => { loadingArticles = undefined })
  }
  return loadingArticles
}

export async function findLaborArticles(question, previousQuestion = '') {
  const articles = await loadArticles()
  const queryWords = words(question)
  const previousWords = words(previousQuestion)
  const requestedNumbers = new Set([...question.matchAll(/(?:стать[яиюей]|ст\.)\s*(\d+(?:-\d+)?)/gi)].map(match => match[1]))
  return articles.map(article => {
    let score = requestedNumbers.has(article.number) ? 1000 : 0
    for (const word of queryWords) {
      if (article.titleWords.has(word)) score += 4 + 4 / article.titleWords.size
      if (article.bodyWords.has(word)) score++
    }
    for (const word of previousWords) {
      if (article.titleWords.has(word)) score += 1
    }
    return { article, score }
  })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 6)
    .map(({ article: { number, title, url, body } }) => ({ number, title, url, body }))
}
