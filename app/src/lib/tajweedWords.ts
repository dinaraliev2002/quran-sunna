// Слова из мусхафа для уроков чтения: текст слова и его озвучка (пословное чтение Quran.com)
import { loadSurah } from './data'
import { parseRef } from './tajweedCourse'
import { usePlayer } from '../store/player'

const pad = (n: number) => String(n).padStart(3, '0')

/** Озвучка отдельного слова: «сура:аят:слово» (слово с 1) */
export const wordAudioUrl = (ref: string) => { const { s, a, w } = parseRef(ref); return `https://audio.qurancdn.com/wbw/${pad(s)}_${pad(a)}_${pad(w)}.mp3` }

/** Текст слов по ссылкам (нет аята или слова — пустая строка) */
export async function wordsText(refs: string[]): Promise<string[]> {
  return Promise.all(refs.map(async (ref) => {
    const { s, a, w } = parseRef(ref)
    const list = await loadSurah(s).catch(() => null)
    return list?.[a - 1]?.w[w - 1] ?? ''
  }))
}

let audio: HTMLAudioElement | null = null
/** Сыграть слово; повторное нажатие на играющее — стоп. onEnd — когда закончилось или остановлено */
export function playWord(ref: string, onEnd: () => void) {
  usePlayer.getState().stop()
  if (audio) { audio.pause(); audio.onended = null; audio = null }
  const a = new Audio(wordAudioUrl(ref))
  audio = a
  a.onended = () => { if (audio === a) audio = null; onEnd() }
  a.onerror = () => { if (audio === a) audio = null; onEnd() }
  a.play().catch(() => onEnd())
}
export function stopWord() { if (audio) { audio.pause(); audio = null } }
