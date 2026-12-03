import { createStore } from 'zustand/vanilla'
import { pageFor, type Step, type Progress, type Exercise } from './story'

const initial: Progress = {
  step: 'vacancy', docs: [], score: 0, contract: false,
  overtime: 'declined', waited: false, ending: 'wait',
}
interface GameState extends Progress {
  run: number
  interviews: number
  startInterview(): void
  restart(): void
  advance(step: Step, option: number, answers?: string[]): boolean
}

export function isExerciseSolved(task: Exercise | undefined, answers: string[]) {
  if (!task) return true
  if (answers.length !== task.correct.length) return false
  if (task.kind === 'check') return task.correct.every(answer => answers.includes(answer))
  return task.correct.every((answer, index) => answers[index] === answer)
}

export const demoStore = createStore<GameState>((set, get) => ({
  ...initial, run: 0, interviews: 0,
  startInterview: () => set(s => s.step === 'arrival'
    ? { step: 'firstDay', interviews: s.interviews + 1 } : s),
  restart: () => set(s => ({ ...initial, run: s.run + 1 })),
  advance: (step, index, answers = []) => {
    const s = get()
    if (s.step !== step) return false
    const page = pageFor(s)
    const choice = page.options[index]
    if (!choice || !isExerciseSolved(page.task, answers)) return false
    set({
      ...choice.facts, step: choice.next, score: s.score + (choice.points ?? 0),
      docs: [...new Set([...s.docs, ...choice.docs ?? []])],
    })
    return true
  },
}))

