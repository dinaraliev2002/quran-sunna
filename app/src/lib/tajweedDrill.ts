// Задания игрового упражнения ступени 0: собираются из букв урока, неверные варианты — похожие буквы из уже пройденных
import type { TjDrillKind } from '../types/tajweed'
import { HARAKAT, ORDER, formsOf, letterOf, similarTo } from './tajweedLetters'

/** Задание с выбором ответа. big — что показать крупно (арабский), audio — слово для прослушивания, opts — варианты */
export interface ChoiceTask {
  k: Exclude<TjDrillKind, 'match'>
  /** буква, к которой относится задание (для повторения по интервалам); у слов — пусто */
  ch: string
  q: string
  big?: string
  audio?: string
  /** варианты — арабские (буквы, слоги) или русские (названия, чтение) */
  ar: boolean
  /** варианты — ссылки на слова мусхафа (текст подгружается) */
  refs?: boolean
  opts: string[]
  a: number
}
export interface MatchTask { k: 'match'; ch: ''; pairs: { ch: string; name: string }[] }
export type DrillTask = ChoiceTask | MatchTask

const shuffle = <T,>(a: T[]) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]] } return b }

/** Неверные варианты: сначала похожие буквы из доступных, потом любые доступные */
function others(ch: string, pool: string[], n: number): string[] {
  const sim = shuffle(similarTo(ch).filter((x) => pool.includes(x)))
  const rest = shuffle(pool.filter((x) => x !== ch && !sim.includes(x)))
  return [...sim, ...rest].slice(0, n)
}

/** Варианты с верным на случайном месте */
function choice(right: string, wrong: string[]): { opts: string[]; a: number } {
  const opts = shuffle([right, ...wrong])
  return { opts, a: opts.indexOf(right) }
}

const POS = { iso: 'отдельно', ini: 'в начале слова', med: 'в середине слова', fin: 'в конце слова' } as const

/** Буквы, из которых берутся неверные варианты: всё, что пройдено до последней буквы урока по порядку изучения (не меньше четырёх) */
export function poolFor(letters: string[]): string[] {
  const last = Math.max(...letters.map((c) => ORDER.indexOf(c)))
  return ORDER.slice(0, Math.max(last + 1, 4))
}

export function buildDrill(opt: { letters: string[]; kinds: TjDrillKind[]; words?: { ref: string; tr: string }[]; n?: number; pool?: string[] }): DrillTask[] {
  const letters = opt.letters.filter((c) => letterOf(c))
  const pool = opt.pool ?? poolFor(letters)
  const tasks: ChoiceTask[] = []
  for (const ch of letters) {
    const l = letterOf(ch)!
    for (const k of opt.kinds) {
      if (k === 'name') {
        tasks.push({ k, ch, q: 'Как называется буква?', big: ch, ar: false, ...choice(l.name, others(ch, pool, 3).map((x) => letterOf(x)!.name)) })
      } else if (k === 'letter') {
        tasks.push({ k, ch, q: `Найдите букву «${l.name}»`, ar: true, ...choice(ch, others(ch, pool, 3)) })
      } else if (k === 'form') {
        const fs = formsOf(ch).filter((f) => f.pos !== 'iso')
        const f = fs[Math.floor(Math.random() * fs.length)]
        if (f) tasks.push({ k, ch, q: `Какая это буква? Так она пишется ${POS[f.pos]}`, big: f.f, ar: true, ...choice(ch, others(ch, pool, 3)) })
      } else if (k === 'syll' && l.snd) {
        // слог с каждой огласовкой: «ба», «би», «бу»
        for (const h of HARAKAT) {
          const right = l.snd + h.v
          const wrong = HARAKAT.filter((x) => x.v !== h.v).map((x) => l.snd + x.v)
          const sim = others(ch, pool, 3).map((x) => letterOf(x)!).find((x) => x.snd && x.snd !== l.snd)
          if (sim) wrong.push(sim.snd + h.v)
          tasks.push({ k, ch, q: 'Как читается слог?', big: ch + h.m, ar: false, ...choice(right, wrong) })
        }
      }
    }
  }
  if (opt.kinds.includes('listen') && opt.words && opt.words.length >= 3) {
    for (const w of opt.words) {
      const wrong = shuffle(opt.words.filter((x) => x.ref !== w.ref)).slice(0, Math.min(3, opt.words.length - 1)).map((x) => x.ref)
      tasks.push({ k: 'listen', ch: '', q: 'Послушайте и выберите слово', audio: w.ref, ar: true, refs: true, ...choice(w.ref, wrong) })
    }
  }
  let out: DrillTask[] = shuffle(tasks).slice(0, opt.n ?? tasks.length)
  // «пары» — в середине упражнения, если букв хотя бы три
  if (opt.kinds.includes('match')) {
    const src = letters.length >= 3 ? letters : [...letters, ...others(letters[0], pool, 3 - letters.length)]
    const pairs = shuffle(src).slice(0, 5).map((c) => ({ ch: c, name: letterOf(c)!.name }))
    const at = Math.floor(out.length / 2)
    out = [...out.slice(0, at), { k: 'match', ch: '', pairs }, ...out.slice(at)]
  }
  return out
}

export { shuffle }
