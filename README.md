# Новое Чаепитие: сайт

Статический сайт без сборки: `index.html`, `styles.css`, `script.js`, `content.js` и папка `assets`.

## Что положить рядом (из чата с ботом / тестового репозитория)

- `netlify/functions/bot.mjs` (в нём /api/now-playing, /api/server, /api/myths, /api/activity)
- `netlify/functions/auth.mjs` (вход через Discord: /api/auth/login, /api/auth/me, /api/auth/logout)
- `netlify.toml`, если он есть в тестовом репозитории, и всё, что лежало рядом с функциями (например, `package.json`)

## Что нужно в Netlify

- Переменные `DISCORD_CLIENT_ID` и `DISCORD_CLIENT_SECRET`
- В Discord Developer Portal → OAuth2 → Redirects адрес `https://ВАШ-САЙТ/api/auth/callback`

## Что правится руками

Файл `content.js`: ивенты, цитаты, ссылка-приглашение, ID сервера, канал Twitch, плейлист YouTube, соседи.
Остальное (аватарки и роли администрации, иконка сервера, музыка, мифы, статистика) приходит от бота само.

## Клики

- Клик по администратору открывает его профиль в Discord, оттуда можно написать.
- Клик по голосовому каналу в «Где сидят сейчас» ведёт в сам канал, если человек вошёл на сайт и состоит на сервере, и на приглашение, если нет. Для прямой ссылки на канал боту нужно отдавать `id` канала в `voice.channels` у /api/activity.

## Пасхалка

7 быстрых кликов по логотипу открывают «Комнату секретов» (картинки в ней: assets/secret1.jpg, hero.jpg, logo.png, их можно заменить).
