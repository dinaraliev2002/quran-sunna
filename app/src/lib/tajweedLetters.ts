// Арабские буквы для упражнений ступени 0: название, звук для слогов, соединяется ли со следующей, похожие буквы
export interface TjLetter {
  ch: string
  /** название, как в уроках: «бā», «джӣм» */
  name: string
  /** согласный звук для слогов: «б», «дж», «ḳ»; у алифа — пусто */
  snd: string
  /** соединяется со следующей буквой (есть формы в начале и в середине слова) */
  join: boolean
}

export const LETTERS: TjLetter[] = [
  { ch: 'ا', name: 'алиф', snd: '', join: false },
  { ch: 'ب', name: 'бā', snd: 'б', join: true },
  { ch: 'ت', name: 'тā', snd: 'т', join: true },
  { ch: 'ث', name: 'ṯā', snd: 'ṯ', join: true },
  { ch: 'ج', name: 'джӣм', snd: 'дж', join: true },
  { ch: 'ح', name: 'ḥā', snd: 'ḥ', join: true },
  { ch: 'خ', name: 'хā', snd: 'х', join: true },
  { ch: 'د', name: 'дāль', snd: 'д', join: false },
  { ch: 'ذ', name: 'ḏāль', snd: 'ḏ', join: false },
  { ch: 'ر', name: 'рā', snd: 'р', join: false },
  { ch: 'ز', name: 'зāй', snd: 'з', join: false },
  { ch: 'س', name: 'сӣн', snd: 'с', join: true },
  { ch: 'ش', name: 'шӣн', snd: 'ш', join: true },
  { ch: 'ص', name: 'ṣāд', snd: 'ṣ', join: true },
  { ch: 'ض', name: 'ḍāд', snd: 'ḍ', join: true },
  { ch: 'ط', name: 'ṭā', snd: 'ṭ', join: true },
  { ch: 'ظ', name: 'ẓā', snd: 'ẓ', join: true },
  { ch: 'ع', name: 'ъайн', snd: 'ъ', join: true },
  { ch: 'غ', name: 'гайн', snd: 'г', join: true },
  { ch: 'ف', name: 'фā', snd: 'ф', join: true },
  { ch: 'ق', name: 'ḳāф', snd: 'ḳ', join: true },
  { ch: 'ك', name: 'кāф', snd: 'к', join: true },
  { ch: 'ل', name: 'лāм', snd: 'л', join: true },
  { ch: 'م', name: 'мӣм', snd: 'м', join: true },
  { ch: 'ن', name: 'нӯн', snd: 'н', join: true },
  { ch: 'ه', name: 'hā', snd: 'h', join: true },
  { ch: 'و', name: 'вāв', snd: 'в', join: false },
  { ch: 'ي', name: 'йā', snd: 'й', join: true },
]

/** Порядок изучения букв на ступени 0 (как в курсе «Учимся читать Коран»): от простых и похожих на русские к горловым и тяжёлым */
export const ORDER = 'ا ر ز م ت ن ي ب ك ل و ه ف ق ش س ث ص ط ج خ ح غ ع د ض ذ ظ'.split(' ')

const BY = new Map(LETTERS.map((l) => [l.ch, l]))
export const letterOf = (ch: string) => BY.get(ch)

/** Группы похожих букв — из них берутся «коварные» неверные варианты */
const SIMILAR = ['ب ت ث ن ي', 'ج ح خ', 'د ذ', 'ر ز', 'س ش ص', 'ص ض', 'ط ظ', 'ع غ ء', 'ف ق', 'ك ق', 'ت ط', 'د ض', 'ذ ز ظ', 'س ث', 'ه ح', 'و ر']
export function similarTo(ch: string): string[] {
  const out = new Set<string>()
  for (const g of SIMILAR) { const s = g.split(' '); if (s.includes(ch)) s.forEach((x) => x !== ch && BY.has(x) && out.add(x)) }
  return [...out]
}

/** Формы буквы: отдельно, в начале, в середине, в конце (у несоединяющихся — только отдельно и в конце) */
export function formsOf(ch: string): { pos: 'iso' | 'ini' | 'med' | 'fin'; f: string }[] {
  const l = BY.get(ch)
  if (!l) return []
  return l.join
    ? [{ pos: 'iso', f: ch }, { pos: 'ini', f: ch + 'ـ' }, { pos: 'med', f: 'ـ' + ch + 'ـ' }, { pos: 'fin', f: 'ـ' + ch }]
    : [{ pos: 'iso', f: ch }, { pos: 'fin', f: 'ـ' + ch }]
}

export const HARAKAT = [
  { m: 'َ', v: 'а' }, // фатха
  { m: 'ِ', v: 'и' }, // кясра
  { m: 'ُ', v: 'у' }, // дамма
] as const
