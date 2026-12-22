# Chronicle Studio Assignment 2

Репозиторий: https://github.com/kanna228/advanced-front-2-assignment

Performance Profiling and Optimization of a Data Intensive Frontend Application.

Работа Абдиманапа Диаса, CSE-2602. Продолжение предметной области [Assignment 1](https://github.com/kanna228/advanced-front-1-assignment). Тема диссертации: **Development of a Lightweight Temporal Verification Method for Detecting Outdated Knowledge in Retrieval Augmented Generation Systems**.

Отдельный стенд на React и TypeScript содержит 3 000 детерминированных источников, поиск, фильтры, сортировку, временную оценку, карточку источника, экспорт полной выборки в CSV и аналитику. Сохранены исходная и оптимизированная реализации. Искусственных задержек нет.

## Запуск

Нужен Node.js **24 LTS** (или версия не ниже 22.19) и npm. Для браузерных измерений нужен установленный Google Chrome. Путь можно переопределить переменной `CHROME_PATH`.

```powershell
npm ci
npm run dev
```

Оптимизированная версия: http://127.0.0.1:5174. Исходная версия запускается во втором терминале:

```powershell
npm run dev:baseline
```

Исходная версия: http://127.0.0.1:5175. На Windows можно открыть `START.cmd`.

## Проверка и production

```powershell
npm run check
npm run build:profile
npm run bundles
node scripts/serve-all.mjs
```

Последняя команда держит четыре сервера; оставить терминал открытым. Обычные production-сборки: optimized на http://127.0.0.1:4174, baseline на http://127.0.0.1:4175. Profiling-сборки: optimized на http://127.0.0.1:4274, baseline на http://127.0.0.1:4275. Отличие profiling — явный alias `react-dom/client` → `react-dom/profiling`. Эти сборки не используются для оценки размера production-чанков и Lighthouse.

В другом терминале последовательно выполнить:

```powershell
npm run measure
npm run lighthouse
npm run test:browser
```

Не запускать эти команды одновременно: они конкурируют за CPU и память. Render-эксперимент: 5 повторов на вариант, чередование порядка, новый браузер и контекст для каждого наблюдения, CPU ×4, 1440×1100, отключённый HTTP-кэш. Lighthouse: 3 повтора на вариант, desktop, CPU ×4 и одинаковая симуляция сети. Итоговые показатели — медианы. DevTools-трассы собирались отдельно и не включены в числовые повторы. В `rendering.json` сохраняются параметры устройства, все наблюдения, итоговые значения и ошибки страницы.

`npm run bundles` обходит только статические imports entry-чанка в Vite manifest. Динамические imports перечисляются отдельно. Raw и gzip — размеры файлов, а не обещание конкретного сетевого transfer size: сервер preview не обязан применять gzip.

## Что сравнивается

| Область | Baseline | Optimized |
|---|---|---|
| Обработка данных | derive и сводка при каждом рендере | useMemo с полными зависимостями |
| Строки | все 3 000 в DOM | TanStack Virtual, overscan 6 |
| Повторные рендеры | обычный SourceRow, новые callback | React.memo и useCallback |
| Аналитика | статический импорт Recharts | React.lazy и Suspense |
| Фильтры и CSV | полный набор данных | тот же полный набор данных |

Код контейнеров: `src/app/BaselineApp.tsx`, `src/app/OptimizedApp.tsx`. Vite выбирает один из них через `@variant` при сборке. Это два сохраняемых варианта в одном репозитории, каждый можно независимо запустить и собрать.

## Материалы для сдачи

- [Технический отчёт](docs/Technical_Report.docx) — 7 страниц, PDF-копия в той же папке.
- [Сравнение до и после](docs/RESULTS.md) — измерения, формулы, ограничения.
- [Архитектура](docs/ARCHITECTURE.md) и [структура папок](docs/PROJECT_STRUCTURE.md).
- [Покрытие критериев на 20 баллов](docs/RUBRIC.md).
- [Защита на русском](docs/DEFENSE_RU.md).
- `docs/screenshots/` — интерфейс, React DevTools, Lighthouse и сравнение измерений.
- `docs/measurements/` — JSON с исходными наблюдениями, HTML Lighthouse, manifests, сжатые Chrome Performance traces.

## React DevTools Profiler

Запустить нужный dev-вариант и открыть `/scripts/devtools.html` на его порту. Отдельный диагностический стенд встраивает официальную библиотеку `react-devtools-inline`. Он не импортируется обычным приложением и не входит в его production bundle. Выбрать вкладку Profiler, начать запись, изменить Research note во встроенном приложении, остановить запись. Для ручной проверки также можно использовать расширение React Developer Tools на обычной странице приложения.

Числовые production render-замеры получают `actualDuration` из официального `<Profiler>`. Суммируются только записи `id=Root`, чтобы вложенные профайлеры не считались несколько раз. Счётчик rowRenders считает вызовы функции строки, а не число DOM-узлов. Метрики note включают обработку одного controlled-input change, а не имитацию посимвольного набора.

## Ограничения

Данные синтетические. Приложение не подключается к корпоративным сервисам и не проверяет фактическую истинность документов. Виртуализация сокращает DOM, но весь набор остаётся в памяти; при изменении фильтра обработка остаётся O(N log N). Моментальный JS heap без принудительного GC не является полной памятью браузера. Lighthouse score — лабораторная оценка, не field INP. В отчёте нет утверждения о причинном вкладе каждого изменения без отдельного ablation-эксперимента.

## Восстановление скриншотов и отчёта

При запущенных двух dev серверах `npm run capture:devtools` записывает настоящий Profiler и проверяет повторный импорт JSON. `npm run capture:lighthouse` делает снимки уже сохранённых HTML отчётов. Для пересборки DOCX: установить Python пакеты из `scripts/requirements-docs.txt` и выполнить `python scripts/build-report.py`. PDF копия экспортирована через Microsoft Word и визуально проверена на всех 7 страницах.

В этом Windows аккаунте START.cmd автоматически использует доступный Node 24 из runtime Codex; в обычном терминале убедиться, что `node --version` удовлетворяет указанной версии.

## Контрольная проверка

Перед сдачей выполнена независимая проверка требований вторым агентом. Найденные недочёты исправлены: ссылка в отчёте, пустая дата оценки, индексы виртуальных строк и управление фокусом карточки. `npm run test:browser` проверяет ожидаемую сводку после изменения даты, отказ от пустой даты, Escape, возврат фокуса и logical row indices. Сопоставление с каждым пунктом задания — в `docs/FINAL_CHECK.md`. Устную защиту студент проходит лично; конспект подготовлен отдельно.
