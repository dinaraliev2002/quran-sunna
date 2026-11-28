import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Icon } from '../../components/Icon'
import { useTajweedData } from '../../hooks/useTajweedData'
import { useCardSwipe } from '../../hooks/useCardSwipe'
import { findLesson, nextLesson } from '../../lib/tajweedCourse'
import { haptic } from '../../lib/telegram'
import { usePlayer } from '../../store/player'
import { useTajweed } from '../../store/tajweed'
import type { TjCard, TjCourse, TjIndex } from '../../types/tajweed'
import { FontSizeButton } from './FontSizeButton'
import { Inline } from './TjText'
import type { Surah } from '../../lib/data'
import { DrillCard } from './cards/DrillCard'
import { ExamplesCard } from './cards/ExamplesCard'
import { LettersCard } from './cards/LettersCard'
import { MatnCard } from './cards/MatnCard'
import { PracticeCard } from './cards/PracticeCard'
import { QuizCard } from './cards/QuizCard'
import { TableCard } from './cards/TableCard'
import { TestCard } from './cards/TestCard'
import { TextCard } from './cards/TextCard'
import { WordsCard } from './cards/WordsCard'
import { t } from '../../i18n'

// Урок: карточки по одной (объяснение → буквы → матн → примеры → проверка → сура для практики), в конце — итог
export default function Lesson() {
  const { lesson: id = '' } = useParams()
  const nav = useNavigate()
  const { data } = useTajweedData()
  const [step, setStep] = useState(0)
  const [score, setScore] = useState({ ok: 0, total: 0 })
  const [quizDone, setQuizDone] = useState<Record<number, boolean>>({})
  const top = useRef<HTMLDivElement>(null)
  const finish = useTajweed((s) => s.finish)
  const open = useTajweed((s) => s.open)
  const fs = useTajweed((s) => s.fs)

  useEffect(() => { open(id); setStep(0); setScore({ ok: 0, total: 0 }); setQuizDone({}) }, [id, open])
  useEffect(() => () => usePlayer.getState().stop(), []) // ушли с урока — чтец замолкает
  useEffect(() => { top.current?.scrollTo({ top: 0 }) }, [step])

  const lesson = data ? findLesson(data.course, id) : null
  // свайп: вправо — предыдущая карточка, влево — следующая (если не ждёт ответа на проверку)
  const swipe = useRef<(dir: 1 | -1) => void>(() => {})
  useCardSwipe(top, (dir) => swipe.current(dir), !!lesson)
  if (!data) return <div className="tjl"><div className="loading">{t('Загрузка…')}</div></div>
  if (!lesson) return <div className="tjl"><div className="empty">{t('Урок не найден')}</div></div>

  const cards = lesson.cards
  const end = step >= cards.length
  const card = cards[step]
  const blocked = (card?.t === 'quiz' || card?.t === 'test' || card?.t === 'drill') && !quizDone[step]
  const pctOf = (s: { ok: number; total: number }) => (s.total ? Math.round((s.ok / s.total) * 100) : 100)
  const pct = pctOf(score)
  /** s — счёт с только что пройденной проверкой (состояние обновится позже) */
  const go = (n: number, s = score) => {
    haptic.tick()
    usePlayer.getState().stop()
    if (n >= cards.length) finish(lesson.id, pctOf(s))
    setStep(n)
  }
  const nxt = nextLesson(data.course, lesson.id)
  swipe.current = (dir) => {
    if (dir < 0 && step > 0 && !end) go(step - 1)
    else if (dir > 0 && !end && !blocked) go(step + 1)
  }

  return (
    <div className="tjl" ref={top} style={{ ['--tj-fs' as string]: fs }}>
      <div className="azc-top">
        <button className="icon-btn" onClick={() => nav('/tajweed')} aria-label={t('К курсу')}><Icon id="back" /></button>
        <div className="ttl"><b><Inline text={lesson.title} /></b><span>{lesson.sub}</span></div>
        <FontSizeButton />
      </div>
      <div className="tj-steps">{cards.map((_, i) => <span key={i} className={i < step || end ? 'done' : i === step ? 'on' : ''} />)}</div>

      {!end && <CardView key={step} card={card} course={data.course} index={data.index} surahs={data.surahs} onQuiz={(ok, total) => { const s = { ok: score.ok + ok, total: score.total + total }; setScore(s); setQuizDone((q) => ({ ...q, [step]: true })); go(step + 1, s) }} />}
      {!end && (step > 0 || !blocked) && (
        <div className="tj-nav">
          {step > 0 && <button className="tj-prev" onClick={() => go(step - 1)} aria-label={t('Предыдущая карточка')}><Icon id="back" /></button>}
          {!blocked && <button className="bigbtn" onClick={() => go(step + 1)}>{step + 1 >= cards.length ? t('Завершить урок') : t('Далее')}<Icon id="right" /></button>}
        </div>
      )}

      {end && (
        <div className="tj-card tj-end">
          <div className={'big' + (pct >= 80 ? '' : ' again')}><Icon id={pct >= 80 ? 'check' : 'repeat'} /></div>
          <h2>{score.total ? t('Верных ответов: {ok} из {total}', { ok: score.ok, total: score.total }) : t('Урок пройден')}</h2>
          <div className="tj-body"><p>{pct >= 80 ? t('БаракаЛлаху фикум! Закрепите правило: послушайте суру для практики и повторяйте за чтецом.') : t('Стоит пройти урок ещё раз — правило станет привычным после нескольких повторений.')}</p></div>
          {nxt && <button className="bigbtn" onClick={() => nav(`/tajweed/${nxt.id}`, { replace: true })}>{t('Следующий урок: {title}', { title: nxt.title })}<Icon id="right" /></button>}
          <button className="tj-link" onClick={() => go(0)}>{t('Пройти ещё раз')}</button>
          <button className="tj-link" onClick={() => nav('/tajweed')}>{t('К курсу')}</button>
        </div>
      )}
    </div>
  )
}

function CardView({ card, course, index, surahs, onQuiz }: { card: TjCard; course: TjCourse; index: TjIndex; surahs: Surah[]; onQuiz: (ok: number, total: number) => void }) {
  switch (card.t) {
    case 'text': return <TextCard card={card} />
    case 'letters': return <LettersCard card={card} />
    case 'matn': return <MatnCard card={card} book={course.books?.[card.book]} />
    case 'examples': return <ExamplesCard card={card} index={index} surahs={surahs} />
    case 'quiz': return <QuizCard card={card} index={index} surahs={surahs} onDone={onQuiz} />
    case 'practice': return <PracticeCard card={card} index={index} surahs={surahs} />
    case 'test': return <TestCard card={card} onDone={onQuiz} />
    case 'table': return <TableCard card={card} />
    case 'words': return <WordsCard card={card} />
    case 'drill': return <DrillCard card={card} onDone={onQuiz} />
  }
}
