# Новое Чаепитие: сайт

Обычный статический сайт без сборки: `index.html`, `styles.css`, `script.js`, `content.js` и папка `assets`.

## Что положить рядом (берёте из чата с ботом / тестового репозитория)

- `netlify/functions/bot.mjs` (в нём /api/now-playing, /api/server, /api/myths, /api/activity)
- `netlify/functions/auth.mjs` (вход через Discord: /api/auth/login, /api/auth/me, /api/auth/logout)
- `netlify.toml`, если он есть в тестовом репозитории, и всё, что лежало рядом с функциями (например, `package.json`)

## Что нужно в Netlify

- Переменные `DISCORD_CLIENT_ID` и `DISCORD_CLIENT_SECRET` (Site configuration → Environment variables), те же, что на тестовом сайте
- В Discord Developer Portal → OAuth2 → Redirects добавить адрес `https://ВАШ-САЙТ/api/auth/callback`
- Выкладывать через GitHub, как тестовый сайт

## Что правится руками

Файл `content.js`: ивенты, ссылки на эфир, соседи, бегущая строка.
Всё остальное (аватарки и роли администрации, иконка сервера, музыка, мифы, статистика) приходит от бота само.

## Если бот не отвечает

Блоки не ломаются: «Сейчас играет» покажет «Тишина в чайной», мифы и администрация скроются или покажут пустое состояние, плитки статистики останутся с прочерками.
