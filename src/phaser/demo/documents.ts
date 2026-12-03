import script from './script.json'

export const documentNames = {
  vacancy: 'Объявление о вакансии', chat: 'Переписка с Русланом',
  contract: 'Трудовой договор №014', schedule: 'График смен',
  agreement: 'Согласие на сверхурочную работу', hours: 'Подтверждение работы до 23:00',
  colleague: 'Сообщение Аружан', bank: 'Выписка по счёту',
  payroll: 'Предварительный расчёт', demand: 'Письменное требование',
  inspection: 'Обращение в инспекцию', receipt: 'Регистрация учебного обращения',
}
export type DocId = keyof typeof documentNames
export type Overtime = 'agreed' | 'confirmed' | 'missing' | 'declined'
export type Ending = 'wait' | 'demand' | 'inspection'
export interface Facts {
  contract: boolean
  overtime: Overtime
  waited: boolean
  ending: Ending
}
export const evidence = {
  contract: 'Согласованные условия работы',
  chat: 'Договорённости о ставке и сроках оплаты',
  schedule: 'Запланированные смены',
  agreement: 'Предварительное согласие на дополнительные часы',
  hours: 'Фактическая работа до 23:00',
  colleague: 'Совместные смены, которые видела коллега',
  payroll: 'Часы и начисления, учтённые работодателем',
  bank: 'Отсутствие перевода на этот счёт',
}
export type EvidenceId = keyof typeof evidence
export function evidenceIds(docs: DocId[]): EvidenceId[] {
  return docs.filter((id): id is EvidenceId => Object.hasOwn(evidence, id))
}

const transcript = (lines: string[][]) => lines.map(([name, line]) => name + ' — ' + line)
export const hiringChat = [...script.lines.chatHello, ...script.lines.chatTerms]

export function documentText(id: DocId, facts: Facts): string[] {
  switch (id) {
    case 'vacancy': case 'contract': case 'agreement': case 'payroll': return script.papers[id]
    case 'chat': return transcript(hiringChat)
    case 'schedule': return ['Сентябрь 2026 · ТОО «Qala Coffee»',
      '1, 3, 5, 8, 10, 12, 15, 17, 19, 22, 24, 26 и 29 сентября.',
      'Каждая смена с 16:00 до 21:00. Тринадцать смен по пять оплачиваемых часов, всего 65 часов.']
    case 'hours': return facts.overtime === 'agreed'
      ? ['12 сентября · Учёт рабочего времени', 'Официант Алихан Сейтов отработал с 16:00 до 23:00. Дополнительные часы с 21:00 до 23:00 подтверждены Русланом.']
      : transcript(script.lines.confirmHours)
    case 'colleague': return transcript(script.lines.witness)
    case 'bank': return ['Личный счёт Алихана Сейтова · 5–6 октября 2026 года',
      'Поступлений от ТОО «Qala Coffee» за этот период нет.']
    case 'receipt': return ['Обращение зарегистрировано. Ожидайте рассмотрения.', 'Регистрация внутри игры.']
    case 'demand': case 'inspection': {
      const text = script.papers[id].map(line => facts.waited ? line.replace(/7 октября/g, '21 октября') : line)
      const extra = []
      if (facts.overtime !== 'declined') extra.push(script.extraHours)
      if (!facts.contract) extra.push(id === 'demand' ? script.extraContract :
        'Подписанный экземпляр трудового договора я не получил. К работе приступил 1 сентября по поручению менеджера Руслана.')
      const at = text.findIndex(line => /^(Приложения|К обращению)/.test(line))
      text.splice(at, 0, ...extra)
      if (id === 'inspection') text.push((facts.waited ? '21' : '7') + ' октября 2026 года · Алихан Сейтов')
      return text
    }
  }
}

