// Функции, которые пока видны только в тестовой версии (и при разработке), а в обычной версии и в приложениях магазинов скрыты.

/** Проверка голосом: запись ответа и сверка слов, ИИ-помощник, платный доступ. Пока дорабатывается — для всех скрыта */
export const VOICE_CHECK = import.meta.env.DEV || import.meta.env.VITE_TEST_FEATURES === '1' // переменная — для тестового APK
  || (typeof location !== 'undefined' && location.pathname.includes('/test/'))

/** Курс таджвида (docs/10-tajweed-plan.md): пока готов один модуль — только в тестовой версии */
export const TAJWEED = VOICE_CHECK
