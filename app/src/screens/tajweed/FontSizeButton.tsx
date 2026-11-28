import { haptic } from '../../lib/telegram'
import { useTajweed } from '../../store/tajweed'
import { t } from '../../i18n'

const SIZES = [1, 1.15, 1.3, 0.9]

/** Кнопка «Аа»: размер текста в уроках таджвида по кругу (обычный → крупнее → самый крупный → мельче) */
export function FontSizeButton() {
  const fs = useTajweed((s) => s.fs)
  const setFs = useTajweed((s) => s.setFs)
  const next = () => { haptic.tick(); setFs(SIZES[(SIZES.indexOf(fs) + 1) % SIZES.length] ?? 1) }
  return (
    <button className="icon-btn tj-fs" onClick={next} aria-label={t('Размер текста')}>
      <span>A<small>a</small></span>
      <i>{Math.round(fs * 100)}%</i>
    </button>
  )
}
