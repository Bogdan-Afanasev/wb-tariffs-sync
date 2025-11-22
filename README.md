# WB Tariffs Sync

Сервис для регулярного получения тарифов Wildberries и синхронизации их с Google Sheets.

---

## 🚀 Быстрый старт

1. **Склонируйте репозиторий**:

```bash
git clone https://github.com/Bogdan-Afanasev/wb-tariffs-sync.git
cd wb-tariffs-sync
```

2. **Создайте `.env` на основе примера**:

```bash
cp example.env .env
```

3. **Заполните `.env`**:

- `WB_API_TOKEN` — ваш токен Wildberries API.
- `GOOGLE_SERVICE_ACCOUNT_JSON` — JSON сервисного аккаунта (в одну строку или путь к файлу).
- Остальные переменные можно оставить по умолчанию (DB — postgres/postgres/postgres, порты 5432/5000).

> ⚠️ Не добавляйте реальные секреты в репозиторий.

---

## ⚡ Настройка Google Sheets

1. Создайте Google Sheets для выгрузки тарифов.
2. Создайте сервисный аккаунт в Google Cloud и скачайте JSON.
3. Поделитесь каждой таблицей с email сервисного аккаунта (настройка доступа `Editor`).
4. Добавьте путь к JSON или сам JSON в `.env`:

```env
GOOGLE_SERVICE_ACCOUNT_JSON=<ваш JSON или путь к файлу>
```

---

## ⚠️ Важный шаг перед запуском

Перед запуском контейнеров необходимо подставить реальные Google Sheet ID:

1. В **src/postgres/seeds/spreadsheets_multiple.js**:

```js
const spreadsheets = [
  { spreadsheet_id: "SHEET_ID_1" },
  { spreadsheet_id: "SHEET_ID_2" },
  { spreadsheet_id: "SHEET_ID_3" },
];
```

2. В **src/app.ts**:

```ts
await knex("spreadsheets")
  .insert([
    { spreadsheet_id: "SHEET_ID_1" },
    { spreadsheet_id: "SHEET_ID_2" },
    { spreadsheet_id: "SHEET_ID_3" },
  ])
  .onConflict(["spreadsheet_id"])
  .ignore();
```

Только после подстановки реальных ID запускаем контейнеры.

---

## 🐳 Запуск контейнеров Docker

```bash
docker compose up --build
```

- Поднимает два контейнера: `postgres` и `app`.
- Выполняются миграции: создаются таблицы `spreadsheets` и `tariffs_daily`.
- Seed с Google Sheet ID выполняется автоматически.
- Scheduler запускается для cron-задач.

---

## 📊 Проверка работы

### 1. Вставка тестовых данных вручную

Подключаемся к PostgreSQL:

```bash
docker exec -it postgres psql -U postgres -d postgres
```

Добавляем тестовые строки:

```sql
INSERT INTO tariffs_daily(box_id, tariff_json, coef, valid_date, updated_at)
VALUES
('TEST_BOX_1', '{"price":100}', 1.1, CURRENT_DATE, NOW()),
('TEST_BOX_2', '{"price":200}', 0.9, CURRENT_DATE, NOW())
ON CONFLICT(box_id, valid_date) DO UPDATE
SET tariff_json = EXCLUDED.tariff_json,
    coef = EXCLUDED.coef,
    updated_at = NOW();
```

Проверяем:

```sql
SELECT * FROM tariffs_daily ORDER BY valid_date DESC;
```

### 2. Ручная синхронизация в Google Sheets

```bash
docker exec -it app node dist/services/sheetsSyncRunner.js
```

- Новые строки попадут в лист `stocks_coefs`.
- Существующие строки обновятся при изменении `coef` или `tariff_json`.
- Дубликатов не будет (ключ уникальности — `box_id + valid_date`).

### 3. Проверка изменений

- Измените `coef` или `tariff_json` у одной из коробок в БД.
- Запустите `sheetsSyncRunner.js` повторно.
- В Google Sheet должны обновиться соответствующие строки.

---

## ⏱ Автоматизация

- Используется cron:

| Переменная   | Значение по умолчанию | Описание                          |
| ------------ | --------------------- | --------------------------------- |
| `FETCH_CRON` | `0 * * * *`           | Запрос тарифов WB ежечасно        |
| `SYNC_CRON`  | `0 * * * *`           | Обновление Google Sheets ежечасно |

- Scheduler запускается автоматически при старте контейнера `app`.

---

## 🧱 Структура таблиц

### spreadsheets

| Поле           | Тип    | Описание                  |
| -------------- | ------ | ------------------------- |
| spreadsheet_id | string | Google Sheet ID (primary) |

### tariffs_daily

| Поле        | Тип                      | Описание                        |
| ----------- | ------------------------ | ------------------------------- |
| id          | serial PK                | Уникальный идентификатор записи |
| box_id      | character varying(255)   | Идентификатор коробки           |
| tariff_json | jsonb                    | JSON с тарифами                 |
| coef        | numeric(18,8)            | Коэффициент (для сортировки)    |
| valid_date  | date                     | Дата тарифов                    |
| updated_at  | timestamp with time zone | Время последнего обновления     |

---

## ✅ Итоговая проверка

1. Таблица `spreadsheets` заполнена фиктивными или реальными ID.
2. Таблица `tariffs_daily` заполняется через `fetchAndStore()` или вручную.
3. Google Sheets обновляются через `syncAllSheets()` или вручную.
4. Cron обеспечивает ежечасное обновление данных.

---

## ⚠️ Безопасность

- В репозитории **нет** реальных Google Sheet ID и секретов WB API.
- Все секреты хранятся в `.env` или CI/CD secrets.
- Seed содержит **только фиктивные значения**.
