import type { TjCard } from '../../../types/tajweed'
import { DATA_BASE } from '../../../lib/data'
import { Rich, TjArabic, Inline, isBare, yaCls } from '../TjText'
import { t } from '../../../i18n'

/** Объяснение правила: заголовок, крупная арабская строка (длинная — аят, хадис — мельче; арабских запятых нет в шрифте мусхафа),
 *  картинки (схемы, можно несколько; из папки book-img — временная, из книги), абзацы */
export function TextCard({ card }: { card: Extract<TjCard, { t: 'text' }> }) {
  const imgs = card.img ? ([] as string[]).concat(card.img) : []
  const temp = imgs.some(i => i.includes('book-img/'))
  return (
    <div className="tj-card">
      {card.title && <h2><span><Inline text={card.title} /></span></h2>}
      {card.ar && <div className={'tj-big' + (card.ar.length > 60 ? ' long' : '') + (isBare(card.ar) ? ' bare' + yaCls(card.ar) : '')} dir="rtl"><TjArabic text={card.ar.replace(/،/g, '')} /></div>}
      {imgs.length > 0 && (
        <figure className="tj-img">
          <div className={'pics' + (imgs.length > 1 ? ' many' : '')}>
            {imgs.map(i => <img key={i} src={DATA_BASE + i} alt={card.imgNote ?? card.title ?? ''} loading="lazy" />)}
          </div>
          {(card.imgNote || temp) && <figcaption>{card.imgNote}{temp && <span className="tmp">{t('Временная схема из книги «Уроки таджвида»')}</span>}</figcaption>}
        </figure>
      )}
      <div className="tj-body"><Rich text={card.body} /></div>
    </div>
  )
}
