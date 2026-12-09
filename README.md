# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.

---

# Синхронизация прогресса между устройствами

Один аккаунт (почта) — одна статистика: фишки, достижения, титулы/темы/рецепты,
прочитанное в меню/хранилище/словаре, кликер, «Царевна», МГБ, казино, TerraCore
и музыкальные предпочтения подтягиваются при входе с любого устройства.

## Что нужно сделать один раз

Выполнить SQL из `supabase/migrations/0001_user_progress.sql`
(Supabase → SQL Editor → New query → Run). Скрипт создаёт таблицу `public.user_progress`,
RLS-политики «только своя строка», триггер `updated_at` и добавляет таблицу в Realtime.

Без миграции приложение работает как раньше (прогресс локальный),
а в профиле появится карточка «нет связи с сервером» с текстом ошибки Supabase.

## Как это работает

- `src/lib/progressSync.js` — снимок сторов (`arcade`, `leykostaz`, `menu`, `vault`,
  `dict`, `terracore`, `player`) → `merge` с серверным снимком → `apply` обратно в сторы → upsert.
- `src/lib/useSocialSync.js` — хук в `Shell`: запускает сессию синхронизации, когда аккаунт готов.
- Правила слияния:
  - списки/множества (раскрытое, избранное, достижения, титулы, темы, рецепты,
    точки районов TerraCore, прослушанное) — **union**, ничего не теряется;
  - рекорды и счётчики (кликер, флаппи, МГБ, крутки, квесты, эхо) — **max**;
  - фишки, мусор, активный титул, комфорт — **last-write-wins** по штампу изменения;
  - «сейф взломан» и праздничные флаги — **OR**.
- Пуши дебаунсятся (1.8 с), перед записью раз в ~10 с подтягивается свежий серверный
  снимок, realtime-подписка на `user_progress` доносит изменения с других устройств.
- **Не синхронизируется** (это настройки устройства): звук, сложность, качество графики,
  фильтры и сортировки, громкость плеера, погода, лампа, UI мессенджера, локальный чат
  с Бобнитом, голосовые памятки TerraCore (аудио лежит в IndexedDB устройства).
- Вход в **другой** аккаунт на том же устройстве не смешивает прогресс: прежний локальный
  снимок складывается в `localStorage['leycore-backup:<uid>']`, а на экране — данные нового
  аккаунта. Служебные ключи: `leycore-sync-uid` (последний аккаунт), `leycore-sync-stamps`.
- В профиле есть карточка синхронизации (статус + кнопка «Синхронизировать») и короткий `id`
  аккаунта — по нему видно, что оба устройства в одном аккаунте.

## Проверка логики

```bash
npm run test:sync   # 42 проверки merge/apply/snapshot без браузера и сети
```

