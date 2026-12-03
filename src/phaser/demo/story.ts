import script from './script.json'
import { documentNames, evidence, evidenceIds, type DocId, type Facts } from './documents'

export const steps = [
  'vacancy', 'chatHello', 'chatTerms', 'arrival', 'firstDay', 'requestContract', 'verifyContract',
  'signed', 'workWithout', 'colleague', 'schedule', 'reviewJob',
  'lateShift', 'agree', 'lateRecord', 'stay', 'missing', 'confirmHours', 'skipRecord', 'decline',
  'calculateHours', 'reviewHours', 'bank', 'payChat', 'paySigned', 'payUnsigned', 'witness',
  'payroll', 'calculatePay', 'materials', 'decision', 'wait', 'twoWeeks', 'prepareDemand',
  'readDemand', 'payResult', 'inspection', 'attach', 'registered', 'reason', 'final', 'summary',
] as const
export type Step = typeof steps[number]
export interface Progress extends Facts { step: Step; docs: DocId[]; score: number }
export interface Option {
  label: string; next: Step; facts?: Partial<Facts>; docs?: DocId[]; points?: number
}
export type Exercise =
  | { kind: 'pick' | 'check'; options: string[]; correct: string[]; hint: string }
  | { kind: 'match'; options: string[]; correct: string[]; rows: string[]; hint: string }
export interface Page {
  title: string; date: string; place: 'desk' | 'cafe' | 'centre'; chapter: number
  lines?: string[][]; note?: string; paper?: DocId; task?: Exercise
  options: Option[]; outcome?: string
}

const chapterTitles = ['Договор оформим потом', 'Останься ещё на два часа', 'А где моя зарплата?']
export { chapterTitles }
const lines = script.lines
const go = (next: Step, label = 'Дальше', extra: Partial<Omit<Option, 'next' | 'label'>> = {}): Option =>
  ({ next, label, ...extra })
function pick(options: string[], answer: string, hint: string): Exercise {
  return { kind: 'pick', options, correct: [answer], hint }
}
function check(correct: string[], hint: string, distractors: string[] = []): Exercise {
  return { kind: 'check', options: [...correct.slice(0, 2), ...distractors, ...correct.slice(2)], correct, hint }
}

export function pageFor(s: Progress): Page {
  const idx = steps.indexOf(s.step)
  const chapter = idx < steps.indexOf('lateShift') ? 1 : idx < steps.indexOf('bank') ? 2 : 3
  const cafe = chapter < 3 && !['vacancy', 'chatHello', 'chatTerms'].includes(s.step)
  const base: Page = { chapter, title: chapterTitles[chapter-1], place: cafe ? 'cafe' : 'desk',
    date: chapter === 1 ? (cafe ? '1 сентября · 15:30' : '31 августа · 14:30') :
      chapter === 2 ? '12 сентября · 20:50' : (s.waited ? '21 октября' : '7 октября'), options: [] }
  const page = (data: Partial<Page>): Page => ({ ...base, ...data })
  const worked = s.overtime !== 'declined'
  const confirmed = s.overtime === 'agreed' || s.overtime === 'confirmed'
  switch (s.step) {
    case 'vacancy': return page({ title: 'Первая подработка', paper: 'vacancy', lines: lines.vacancy,
      note: 'Алихан Сейтов, 19 лет. После пар он ищет работу в Алматы.',
      options: [go('chatHello', 'Написать менеджеру', { docs: ['vacancy'] })] })
    case 'chatHello': return page({ title: 'Переписка с Русланом', lines: lines.chatHello, options: [go('chatTerms', 'Уточнить оплату')] })
    case 'chatTerms': return page({ title: 'Условия подработки', lines: lines.chatTerms,
      options: [go('arrival', 'Сохранить переписку и прийти в кафе', { docs: ['chat'] })] })
    case 'arrival': return page({ title: 'Подойди к Руслану у стойки' })
    case 'firstDay': return page({ lines: lines.firstDay, options: [
      go('requestContract', 'Я бы хотел сначала подписать договор. Можем оформить его сегодня?'),
      go('workWithout', 'Хорошо, тогда начну работать. Договор подпишем позже.')] })
    case 'requestContract': return page({ title: 'Два экземпляра', lines: lines.requestContract,
      options: [go('verifyContract', 'Посмотреть договор')] })
    case 'verifyContract': return page({ title: 'Проверь договор', paper: 'contract',
      note: 'Сверь договор с сообщениями Руслана и отметь пять условий, которые важно проверить перед подписью.',
      task: check(['Работодатель', 'Дата начала работы', 'Рабочий график', 'Размер оплаты', 'Дата выплаты'],
        'Сверь, кто нанимает Алихана, когда он начинает, в какие дни работает, сколько получает и когда.', ['Цвет фартука']),
      options: [go('signed', 'Подписать и забрать экземпляр', { facts: { contract: true }, docs: ['contract'], points: 25 })] })
    case 'signed': return page({ title: 'Экземпляр у Алихана', lines: lines.signed, options: [go('schedule', 'Получить график')] })
    case 'workWithout': return page({ title: 'Первая смена без договора', lines: lines.workWithout, options: [go('colleague', 'Поговорить с Аружан')] })
    case 'colleague': return page({ title: 'Совет коллеги', lines: lines.colleague,
      task: pick(['Переписку и график', 'Только меню кафе'], 'Переписку и график', 'Аружан советует сохранить договорённости о сменах.'),
      options: [go('schedule', 'Сохранить подтверждения', { points: 10 })] })
    case 'schedule': return page({ title: 'График на сентябрь', lines: lines.schedule, paper: 'schedule',
      options: [go('reviewJob', 'Сохранить график', { docs: ['schedule'], points: 10 })] })
    case 'reviewJob': return page({ title: 'Что подтверждает работу?', place: 'centre', lines: s.contract ? lines.reviewContract : lines.reviewNoContract,
      options: [go('lateShift', 'Через 11 дней →')] })
    case 'lateShift': return page({ lines: lines.lateShift, options: [
      go('agree', 'Я могу остаться, если мы оформим эти два часа и согласуем оплату.'),
      go('stay', 'Хорошо, останусь. Потом разберёмся.'),
      go('decline', 'Сегодня не могу остаться. У меня уже есть планы.', { facts: { overtime: 'declined' }, points: 15 })] })
    case 'agree': return page({ title: 'Письменное согласие', lines: lines.agree, paper: 'agreement',
      options: [go('lateRecord', 'Согласовать два часа', { facts: { overtime: 'agreed' }, docs: ['agreement'], points: 15 })] })
    case 'lateRecord': return page({ title: 'Смена окончена', date: '12 сентября · 23:00', lines: lines.lateRecord,
      options: [go('calculateHours', 'Сохранить запись о работе', { docs: ['hours'] })] })
    case 'stay': return page({ title: 'Ещё два часа', lines: lines.stay, options: [go('missing', 'Проверить запись утром')] })
    case 'missing': return page({ title: 'В записи только пять часов', date: '13 сентября', lines: lines.missing,
      options: [go('confirmHours', 'Написать Руслану'), go('skipRecord', 'Ничего не делать')] })
    case 'confirmHours': return page({ title: 'Сообщение о переработке', date: '13 сентября', lines: lines.confirmHours,
      options: [go('calculateHours', 'Сохранить переписку', { facts: { overtime: 'confirmed' }, docs: ['hours'] })] })
    case 'skipRecord': return page({ title: 'Запись без подтверждения', date: '13 сентября', lines: lines.skipRecord,
      options: [go('calculateHours', 'Проверить начисление', { facts: { overtime: 'missing' } })] })
    case 'decline': return page({ title: 'В девять домой', lines: lines.decline,
      options: [go('reviewHours', 'Закончить смену')] })
    case 'calculateHours': return page({ title: 'Посчитай оплату переработки', date: 'После смены',
      note: 'Два дополнительных часа. Ставка — 1 500 ₸ в час, коэффициент — 1,5. Отгулы не согласованы. Какое минимальное начисление?',
      task: pick(['1 500 ₸', '3 000 ₸', '4 500 ₸', 'Можно не оплачивать'], '4 500 ₸', lines.wrongOvertime[0][1] + ' Умножь 1 500 на 1,5 и на два часа.'),
      options: [go('reviewHours', 'Проверить ответ')] })
    case 'reviewHours': return page({ title: 'Часы и подтверждения', date: 'После смены', place: 'centre',
      lines: { agreed: lines.reviewAgreed, confirmed: lines.reviewConfirmed, missing: lines.reviewMissing, declined: lines.reviewDeclined }[s.overtime],
      note: 'Алихану 19 лет. Работников младше 18 лет нельзя привлекать к сверхурочной работе.',
      options: [go('bank', '5 октября · День зарплаты')] })
    case 'bank': return page({ date: '5 октября · 22:00', lines: lines.bank, note: 'Алихан открывает банковское приложение. Перевода за сентябрь нет.',
      options: [go('payChat', 'Проверить счёт утром', { docs: ['bank'] })] })
    case 'payChat': return page({ title: 'Зарплата не поступила', date: '6 октября · 10:00', lines: lines.payChat,
      options: [s.contract ? go('paySigned', 'Сослаться на договор') : go('payUnsigned', 'Напомнить о договорённости')] })
    case 'paySigned': return page({ title: 'Дата выплаты в договоре', date: '6 октября', lines: lines.paySigned,
      options: [go('payroll', 'Получить расчёт')] })
    case 'payUnsigned': return page({ title: 'Как подтвердить смены?', date: '6 октября', lines: lines.payUnsigned,
      options: [go('witness', 'Написать Аружан')] })
    case 'witness': return page({ title: 'Подтверждение коллеги', date: '6 октября', lines: lines.witness,
      options: [go('payroll', 'Сохранить сообщение', { docs: ['colleague'] })] })
    case 'payroll': return page({ title: 'Расчёт за сентябрь', paper: 'payroll',
      options: [go('calculatePay', 'Сверить часы', { docs: ['payroll'] })] })
    case 'calculatePay': return page({ title: 'Сколько должны начислить?',
      note: '13 обычных смен по 5 часов. Ставка — 1 500 ₸. ' + (worked ? '12 сентября Алихан отработал ещё два часа.' : 'Все смены закончились по графику.') + ' Выбери начисление до удержаний, без пени.',
      task: pick(['90 000 ₸', '97 500 ₸', '100 500 ₸', '102 000 ₸'], worked ? '102 000 ₸' : '97 500 ₸',
        worked ? '65 × 1 500 + 2 × 1 500 × 1,5 = 102 000 ₸.' : '65 часов × 1 500 ₸ = 97 500 ₸.'),
      options: [go('materials', 'Проверить расчёт', { points: 15 })] })
    case 'materials': {
      const ids = evidenceIds(s.docs)
      const skip = 'Не прикладывать'
      return page({ title: 'Собери материалы', note: 'Для каждого материала выбери, что он подтверждает. Лишнее оставь в стороне.',
        task: { kind: 'match', rows: [...ids.map(id => documentNames[id]), 'Фотография меню кафе', 'Университетское расписание'],
          correct: [...ids.map(id => evidence[id]), skip, skip], options: [...Object.values(evidence), skip],
          hint: 'График показывает план, а расчёт — учтённые часы. Выписка показывает поступления на счёт. Меню и расписание пар не подтверждают долг.' },
        options: [go('decision', 'Собрать папку', { points: 15 })] })
    }
    case 'decision': return page({ title: 'Как поступить дальше?', lines: lines.decision,
      options: [go('wait', 'Подождать ещё две недели', { facts: { waited: true, ending: 'wait' } }),
        go('prepareDemand', 'Направить письменное требование', { facts: { ending: 'demand' } }),
        go('inspection', 'Обратиться в инспекцию труда', { facts: { ending: 'inspection' } })] })
    case 'wait': return page({ title: 'Ещё две недели', date: '7 октября', lines: lines.wait, options: [go('twoWeeks', '21 октября · Проверить счёт')] })
    case 'twoWeeks': return page({ title: 'Потерянное время', lines: lines.twoWeeks,
      options: [go('prepareDemand', 'Подготовить письменное требование', { facts: { ending: 'demand' } }),
        go('inspection', 'Обратиться в инспекцию', { facts: { ending: 'inspection' } }),
        go('reason', 'Завершить и посмотреть разбор')] })
    case 'prepareDemand': return page({ title: 'Составь требование', note: 'Выбери разделы, которые нужны в обращении к работодателю.',
      task: check(['Наименование работодателя', 'Сведения о работнике', 'Период работы', 'Условия оплаты', 'Описание нарушения', 'Требования', 'Приложения', 'Дата'],
        'Укажи стороны, период и условия работы, нарушение, требования, приложения и дату.', ['Любимое блюдо в кафе']),
      options: [go('readDemand', 'Подготовить текст')] })
    case 'readDemand': return page({ title: 'Требование работодателю', paper: 'demand',
      options: [go('payResult', 'Передать учебное требование', { docs: ['demand'] })] })
    case 'payResult': return page({ title: 'Вопрос удалось урегулировать', lines: [...lines.demandReceived, ...(worked ? (confirmed ? lines.hoursFound : lines.hoursDisputed) : [])],
      outcome: 'В этой истории работодатель выплатил подтверждённую зарплату и пеню.' +
        (worked && !confirmed ? ' Два спорных часа ещё нужно подтвердить записями рабочего времени.' : ''),
      options: [go('reason', 'Перейти к разбору')] })
    case 'inspection': return page({ title: 'Университетский юридический центр', place: 'centre',
      lines: [...lines.inspection, ...(!s.contract ? lines.inspectionUnsigned : [])],
      options: [go('attach', 'Подготовить учебное обращение')] })
    case 'attach': return page({ title: 'Приложения к обращению', place: 'centre', paper: 'inspection',
      task: check(evidenceIds(s.docs).map(id => documentNames[id]), 'Приложи собранные подтверждения из своей папки.'),
      options: [go('registered', 'Отправить учебное обращение', { docs: ['inspection', 'receipt'] })] })
    case 'registered': return page({ title: 'Официальное обращение', place: 'centre', paper: 'receipt',
      outcome: 'Если спор останется нерешённым, Айгүл поможет уточнить применимый порядок обращения в согласительную комиссию или в суд.',
      options: [go('reason', 'Перейти к разбору')] })
    case 'reason': {
      const correct = { wait: 'Выплата остаётся нерешённой', demand: 'Требование зафиксировано письменно', inspection: 'Обращение зарегистрировано для рассмотрения' }[s.ending]
      return page({ title: 'Что изменило твоё решение?', place: 'centre', task: pick([correct, 'Выплата автоматически гарантирована'], correct,
        'Сверь ответ с тем, что произошло в твоей ветке.'), options: [go('final', 'Обсудить с Айгүл', { points: 15 })] })
    }
    case 'final': return page({ title: 'Разговор с Айгүл', place: 'centre', lines: lines.final,
      task: check(script.finalChecklist, 'Подумай об оформлении, ставке, сменах, переработке, расчёте и действиях при задержке.', ['Полагаться только на устные обещания']),
      options: [go('summary', 'Посмотреть мой результат', { points: 5 })] })
    case 'summary': return page({ title: { wait: 'Потерянное время', demand: 'Вопрос удалось урегулировать', inspection: 'Официальное обращение' }[s.ending], place: 'centre',
      lines: [['Трудоустройство', s.contract ? 'Подписанный договор подтверждает согласованные условия.' : 'Договора нет. Сохранились переписка, график, предварительный расчёт и сообщение Аружан.'],
        ['Дополнительные часы', { agreed: 'Согласование и выполнение переработки подтверждены.', confirmed: 'Руслан подтвердил работу до 23:00 в переписке.', missing: 'Для двух дополнительных часов ещё нужны подтверждения.', declined: 'Алихан закончил смену в 21:00. Дополнительных часов нет.' }[s.overtime]],
        ['Зарплата за сентябрь', (worked ? '102 000 ₸' : '97 500 ₸') + ' до удержаний. ' + { wait: 'Зарплата задержана, защита прав по-прежнему возможна.', demand: 'В этой ветке работодатель выплатил подтверждённую сумму и пеню.', inspection: 'Учебное обращение зарегистрировано, результат рассмотрения ещё неизвестен.' }[s.ending]]],
      outcome: s.score + ' / 100 · ' + (s.score >= 90 ? 'Отлично разбираешься в трудовых правах' : s.score >= 70 ? 'Знаешь основные способы защиты' : s.score >= 50 ? 'Стоит повторить отдельные положения' : 'Рекомендуется пройти историю повторно') })
  }
}

