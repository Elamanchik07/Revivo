# 🚀 REVIVO — Инструкция запуска

## Структура проекта

```
revivo-marketplace/
├── backend/     ← Node.js + Express + MongoDB API сервер
├── mobile/      ← React Native (Expo) мобильное приложение
├── admin-panel/ ← Веб-панель администратора
└── shared/      ← Общие типы и утилиты
```

---

## 📋 Требования

| Инструмент | Версия | Установка |
|------------|--------|-----------|
| Node.js | >= 18 | https://nodejs.org |
| npm | >= 9 | Вместе с Node.js |
| Expo CLI | latest | `npm install -g expo-cli` |
| Expo Go | latest | App Store / Google Play |
| MongoDB Atlas | - | уже настроен в .env |

---

## ⚙️ Шаг 1 — Backend (API сервер)

### 1.1 Установка зависимостей

```bash
cd revivo-marketplace/backend
npm install
```

### 1.2 Проверьте файл `.env`

Файл `backend/.env` уже заполнен. Убедитесь что PORT=5001:

```env
PORT=5001
MONGODB_URI=mongodb+srv://...   ← уже настроен
JWT_ACCESS_SECRET=...           ← уже настроен
JWT_REFRESH_SECRET=...          ← уже настроен
```

### 1.3 Запуск сервера

```bash
# Режим разработки (с авто-перезапуском)
npm run dev

# Или продакшн-сборка:
npm run build && npm start
```

✅ Сервер запустится на: `http://localhost:5001`
✅ Health check: `http://localhost:5001/health`

### 1.4 (Опционально) Загрузка тестовых данных

```bash
npm run seed
```

---

## 📱 Шаг 2 — Mobile (Expo)

### 2.1 Установка зависимостей

```bash
cd revivo-marketplace/mobile
npm install
```

### 2.2 Настройка `.env`

Файл `mobile/.env` уже создан. Нужно указать **IP вашего компьютера**:

#### Как узнать ваш IP:
- **Windows:** откройте CMD → `ipconfig` → найдите "IPv4 Address"
- **Mac/Linux:** `ifconfig | grep inet` или `ip addr`

Пример: если ваш IP `192.168.1.100`, то в `mobile/.env`:

```env
EXPO_PUBLIC_API_URL=http://192.168.1.100:5001/api/v1
EXPO_PUBLIC_SOCKET_URL=http://192.168.1.100:5001
```

> ⚠️ **ВАЖНО:** Телефон и компьютер должны быть в одной Wi-Fi сети!
> `localhost` работает только в симуляторе iOS/Android.

### 2.3 Запуск Expo

```bash
# Стандартный запуск (откроет QR-код)
npx expo start

# Если нужен туннель (для сетей с ограничениями):
npx expo start --tunnel

# Только для Android-эмулятора:
npx expo start --android

# Только для iOS-симулятора (только macOS):
npx expo start --ios
```

### 2.4 Открытие на телефоне

1. Установите **Expo Go** из App Store или Google Play
2. Запустите `npx expo start`
3. **iOS:** отсканируйте QR с камеры
4. **Android:** откройте Expo Go и нажмите "Scan QR code"

---

## 🔧 Частые проблемы и решения

### ❌ "Network Error" / API не отвечает

**Причина:** Неправильный IP или backend не запущен.

```bash
# Убедитесь что backend работает:
curl http://localhost:5001/health

# Проверьте ваш IP:
# Windows:
ipconfig | findstr IPv4
# Mac/Linux:
ifconfig | grep "inet "
```

Обновите `mobile/.env`:
```env
EXPO_PUBLIC_API_URL=http://ВАШ_IP:5001/api/v1
```

После изменения .env — перезапустите Expo: `npx expo start --clear`

### ❌ "Metro bundler error" / ошибки сборки

```bash
cd mobile
npx expo start --clear
```

Или полная очистка кэша:
```bash
npx expo start -c
```

### ❌ "Cannot connect to MongoDB"

Проверьте что MongoDB Atlas доступен. URI в `backend/.env`:
```env
MONGODB_URI=mongodb+srv://vgfgf111_db_user:...@cluster0.a8jobmc.mongodb.net/revivo
```

### ❌ Ошибка "expo-secure-store" / storage

Убедитесь что все зависимости установлены:
```bash
cd mobile
npm install
npx expo install expo-secure-store
```

### ❌ Socket.IO не подключается

По умолчанию сокет использует polling (надёжнее). Убедитесь:
- `EXPO_PUBLIC_SOCKET_URL` совпадает с URL backend
- CORS в backend настроен (уже `*` в dev режиме)

### ❌ Шрифты не загружаются

```bash
cd mobile
npx expo install expo-font
```

---

## 🗂️ Тестовые данные

После запуска `npm run seed` в backend будут созданы:

| Роль | Email | Пароль |
|------|-------|--------|
| Admin | admin@revivo.app | Admin123! |
| User | user@revivo.app | User1234! |
| Seller | seller@revivo.app | Seller123! |

---

## 📦 Полный запуск (два терминала)

### Терминал 1 — Backend:
```bash
cd revivo-marketplace/backend
npm run dev
```

### Терминал 2 — Mobile:
```bash
cd revivo-marketplace/mobile
npx expo start
```

Откройте приложение **Expo Go** на телефоне и отсканируйте QR.

---

## 🏗️ Переменные окружения (сводка)

### backend/.env (ключевые)

```env
NODE_ENV=development
PORT=5001
MONGODB_URI=mongodb+srv://...
JWT_ACCESS_SECRET=your-secret-32-chars
JWT_REFRESH_SECRET=your-secret-32-chars
CORS_ORIGIN=*
```

### mobile/.env (ключевые)

```env
EXPO_PUBLIC_API_URL=http://ВАШ_IP:5001/api/v1
EXPO_PUBLIC_SOCKET_URL=http://ВАШ_IP:5001
EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
```

---

## 📡 API эндпоинты

| Метод | URL | Описание |
|-------|-----|----------|
| GET | `/health` | Проверка сервера |
| POST | `/api/v1/auth/register` | Регистрация |
| POST | `/api/v1/auth/login` | Вход |
| GET | `/api/v1/auth/me` | Текущий пользователь |
| GET | `/api/v1/listings` | Все объявления |
| GET | `/api/v1/listings/trending` | Популярные |
| GET | `/api/v1/listings/categories` | Категории |
| GET | `/api/v1/messages` | Мои чаты |
| GET | `/api/v1/messages/:id` | Сообщения чата |
| POST | `/api/v1/messages/:id` | Отправить сообщение |

---

## 🔌 WebSocket события

| Событие (client → server) | Описание |
|---------------------------|----------|
| `join:conversation` | Войти в комнату чата |
| `leave:conversation` | Выйти из комнаты |
| `message:send` | Отправить сообщение |
| `typing:start` | Начал печатать |
| `typing:stop` | Перестал печатать |
| `message:read` | Прочитал сообщение |

| Событие (server → client) | Описание |
|---------------------------|----------|
| `message:new` | Новое сообщение |
| `typing:update` | Статус печати |
| `user:online` | Пользователь в сети |
| `user:offline` | Пользователь вышел |
