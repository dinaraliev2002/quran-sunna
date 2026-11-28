import { useEffect, useMemo, useRef, useState } from 'react'
import { Icon } from '../../../components/Icon'
import { haptic } from '../../../lib/telegram'
import { buildDrill, shuffle, type ChoiceTask, type DrillTask, type MatchTask } from '../../../lib/tajweedDrill'
import { playWord, stopWord, wordsText } from '../../../lib/tajweedWords'
import { useTajweed } from '../../../store/tajweed'
import type { TjCard, TjDrillKind } from '../../../types/tajweed'
import { InlineB, TjArabic, Inline, yaCls } from '../TjText'
import { t } from '../../../i18n'

type DrillCardT = Extract<TjCard, { t: 'drill' }>
const DEFAULT_KINDS: TjDrillKind[] = ['name', 'letter', 'form', 'match']

/**
 * Игровое упражнение (как в Duolingo): задания по одному, верно — дальше сам, ошибка — показываем верный ответ,
 * а задание возвращается в конец. Без очков и жизней. В конце — сколько с первого раза и какие буквы повторить;
 * по каждой букве отмечается результат для повторения по интервалам. onDone(верно с первого раза, всего заданий)
 */
export function DrillCard({ card, onDone }: { card: DrillCardT; onDone: (ok: number, total: number) => void }) {
  const tasks = useMemo(() => buildDrill({ letters: card.letters.split(/\s+/), kinds: card.kinds ?? DEFAULT_KINDS, words: card.words, n: card.n }), [card])
  const [queue, setQueue] = useState<DrillTask[]>(tasks)
  const [pos, setPos] = useState(0)
  const [firstOk, setFirstOk] = useState(0)
  const [missed, setMissed] = useState<Set<string>>(new Set())
  const [seenWrong, setSeenWrong] = useState<Set<DrillTask>>(new Set())
  const [words, setWords] = useState<Record<string, string>>({})
  const [matchMiss, setMatchMiss] = useState(false)
  const markLetter = useTajweed((s) => s.markLetter)
  const done = pos >= queue.length

  // тексты слов для заданий «послушай и выбери»
  useEffect(() => {
    const refs = card.words?.map((w) => w.ref) ?? []
    if (!refs.length) return
    wordsText(refs).then((txt) => setWords(Object.fromEntries(refs.map((r, i) => [r, txt[i]]))))
  }, [card])
  useEffect(() => () => stopWord(), [])

  const answered = (task: DrillTask, ok: boolean) => {
    if (!ok) {
      if (task.ch) setMissed((m) => new Set(m).add(task.ch))
      if (!seenWrong.has(task)) { setSeenWrong((s) => new Set(s).add(task)); setQueue((q) => [...q, task]) }
    } else if (!seenWrong.has(task)) setFirstOk((n) => n + 1)
  }
  const next = () => setPos((p) => p + 1)

  const finish = () => {
    // буквы урока: без ошибок — ступень выше, с ошибкой — повторить скоро
    const letters = new Set(tasks.map((x) => x.ch).filter(Boolean))
    tasks.forEach((x) => x.k === 'match' && x.pairs.forEach((p) => letters.add(p.ch)))
    letters.forEach((ch) => markLetter(ch, !missed.has(ch)))
    onDone(firstOk, tasks.length)
  }

  if (done) {
    const perfect = missed.size === 0 && seenWrong.size === 0 && !matchMiss
    return (
      <div className="tj-card tj-drill tj-end">
        <div className={'big' + (perfect ? '' : ' again')}><Icon id={perfect ? 'check' : 'repeat'} /></div>
        <h2>{perfect ? t('Без единой ошибки!') : t('С первого раза: {ok} из {total}', { ok: firstOk, total: tasks.length })}</h2>
        {!perfect && missed.size > 0 && (
          <div className="tj-body"><p>{t('Ошибки исправлены. Эти буквы вернутся в повторение:')}</p><div className={'tj-drill-miss' + yaCls([...missed].join(' '))} dir="rtl">{[...missed].join(' ')}</div></div>
        )}
        <button className="bigbtn" onClick={finish}>{t('Готово')}<Icon id="right" /></button>
      </div>
    )
  }

  const task = queue[pos]
  return (
    <div className="tj-card tj-drill">
      {card.title && pos === 0 && <h2><span><Inline text={card.title} /></span></h2>}
      <div className="tj-drill-bar"><span style={{ width: `${Math.round((pos / queue.length) * 100)}%` }} /></div>
      {task.k === 'match'
        ? <MatchView key={pos} task={task} onMiss={(ch) => { setMissed((m) => new Set(m).add(ch)); setMatchMiss(true) }} onDone={(clean) => { if (clean) setFirstOk((n) => n + 1); next() }} />
        : <ChoiceView key={pos} task={task} words={words} onAnswer={(ok) => answered(task, ok)} onNext={next} again={seenWrong.has(task)} />}
      {card.note && pos === 0 && <div className="tj-src"><InlineB text={card.note} /></div>}
    </div>
  )
}

function ChoiceView({ task, words, onAnswer, onNext, again }: { task: ChoiceTask; words: Record<string, string>; onAnswer: (ok: boolean) => void; onNext: () => void; again: boolean }) {
  const [picked, setPicked] = useState<number | null>(null)
  const [wasAgain] = useState(again) // повтор после ошибки — запоминаем на момент показа
  const [playing, setPlaying] = useState(false)
  const timer = useRef<number | undefined>(undefined)
  const play = () => { if (!task.audio) return; setPlaying(true); playWord(task.audio, () => setPlaying(false)) }
  useEffect(() => { if (task.audio) play(); return () => window.clearTimeout(timer.current) }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const pick = (i: number) => {
    if (picked !== null) return
    const ok = i === task.a
    setPicked(i)
    onAnswer(ok)
    if (ok) { haptic.success(); timer.current = window.setTimeout(onNext, 650) } else haptic.tap()
  }
  const label = (o: string) => (task.refs ? <TjArabic text={words[o] ?? '…'} plain /> : o)
  return (
    <>
      {wasAgain && <div className="tj-drill-again">{t('Ещё раз — вы ошиблись здесь раньше')}</div>}
      <p className="tj-qt">{t(task.q)}</p>
      {task.big && <div className={'tj-drill-big' + yaCls(task.big)} dir="rtl">{task.big}</div>}
      {task.audio && <button className={'tj-drill-play' + (playing ? ' on' : '')} onClick={play} aria-label={t('Послушать')}><Icon id={playing ? 'pause' : 'play'} /></button>}
      <div className={'tj-drill-opts' + (task.ar ? ' ar' : '') + (task.refs ? ' words' : '')}>
        {task.opts.map((o, i) => {
          const cls = picked === null ? '' : i === task.a ? ' ok' : i === picked ? ' bad' : ' faded'
          return <button key={i} className={'tj-drill-opt' + cls + (task.ar && !task.refs ? yaCls(o) : '')} dir={task.ar ? 'rtl' : undefined} onClick={() => pick(i)}>{label(o)}</button>
        })}
      </div>
      {picked !== null && picked !== task.a && <button className="bigbtn" onClick={onNext}>{t('Понятно, дальше')}<Icon id="right" /></button>}
    </>
  )
}

/** Пары: нажмите букву, потом её название. Верная пара исчезает, ошибка — мигает красным */
function MatchView({ task, onMiss, onDone }: { task: MatchTask; onMiss: (ch: string) => void; onDone: (clean: boolean) => void }) {
  const names = useMemo(() => shuffle(task.pairs.map((p) => p.name)), [task])
  const chars = useMemo(() => shuffle(task.pairs.map((p) => p.ch)), [task])
  const [sel, setSel] = useState<{ side: 'ch' | 'name'; v: string } | null>(null)
  const [ok, setOk] = useState<Set<string>>(new Set())
  const [bad, setBad] = useState<string[]>([])
  const [miss, setMiss] = useState(false)
  const nameOf = (ch: string) => task.pairs.find((p) => p.ch === ch)!.name

  const tap = (side: 'ch' | 'name', v: string) => {
    if (!sel || sel.side === side) { setSel({ side, v }); haptic.tick(); return }
    const ch = side === 'ch' ? v : sel.v
    const name = side === 'name' ? v : sel.v
    if (nameOf(ch) === name) {
      haptic.success()
      const n = new Set(ok).add(ch)
      setOk(n)
      setSel(null)
      if (n.size === task.pairs.length) window.setTimeout(() => onDone(!miss), 500)
    } else {
      haptic.tap()
      onMiss(ch)
      setMiss(true)
      setBad([ch, name])
      setSel(null)
      window.setTimeout(() => setBad([]), 600)
    }
  }
  const cls = (side: 'ch' | 'name', v: string, matched: boolean) =>
    'tj-drill-opt' + (matched ? ' gone' : '') + (sel?.side === side && sel.v === v ? ' sel' : '') + (bad.includes(v) ? ' bad' : '')
  return (
    <>
      <p className="tj-qt">{t('Соберите пары: буква и её название')}</p>
      <div className="tj-match">
        <div className="col">{names.map((n) => { const m = [...ok].some((c) => nameOf(c) === n); return <button key={n} disabled={m} className={cls('name', n, m)} onClick={() => tap('name', n)}>{n}</button> })}</div>
        <div className="col ar">{chars.map((c) => <button key={c} disabled={ok.has(c)} className={cls('ch', c, ok.has(c)) + yaCls(c)} dir="rtl" onClick={() => tap('ch', c)}>{c}</button>)}</div>
      </div>
    </>
  )
}
