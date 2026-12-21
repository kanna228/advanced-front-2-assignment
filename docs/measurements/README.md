# Доказательства эксперимента

Все итоговые наблюдения относятся к одному набору из **3 000** источников. Пробные замеры на 10 000 записей не включены в результаты.

| Файл | Назначение |
|---|---|
| rendering.json | Все 10 render наблюдений, медианы, устройство, viewport и CPU throttling |
| bundles.json | Размеры и зависимости начальных и динамических JS чанков |
| lighthouse-summary.json | Шесть Lighthouse наблюдений, по три на вариант |
| lighthouse-variant-N.json | Полный машинный Lighthouse отчёт |
| lighthouse-variant-N.html | Тот же отчёт для открытия в браузере |
| browser-checks.json | Функциональные проверки обеих версий и реальные URL запросов до и после Analytics |
| react-devtools-baseline.json | Профиль дерева исходной dev версии, формат React DevTools v5 |
| react-devtools-optimized.json | Аналогичный профиль оптимизированной dev версии |
| baseline-chrome-trace.json.gz | Отдельная Chrome Performance трасса изменения заметки |
| optimized-chrome-trace.json.gz | Аналогичная трасса оптимизированной profiling версии |

React DevTools JSON можно загрузить через Load profile в Profiler. Экспорт проверен обратной загрузкой в тот же официальный интерфейс. Эти dev записи объясняют состав рендера; их длительности не используются вместо production медиан.

Chrome traces сжаты gzip. Распаковать через 7-Zip, затем открыть Chrome DevTools → Performance → Load profile и выбрать JSON. Эти трассы записаны отдельно, при CPU ×1; числовые render повторы записаны без подробной трассировки при CPU ×4. Не смешивать эти длительности.

`mountReactMs`, `noteReactMs` и `filterReactMs` — actualDuration корневого React Profiler. Это render фаза, а не полная задержка ввода. `readyMs` включает ожидание networkidle и расходы Playwright, поэтому в итоговой таблице не считается Web Vital. `heapBytes` — диагностический снимок без принудительного GC. Source maps и gzip размеры не означают реальный transfer size конкретного сервера.

Небольшие различия хешей имён чанков между записанными отчётами и повторной сборкой возможны после форматирования исходников. Это не меняет набор данных, сценарии и логику оптимизаций. В каждом Lighthouse HTML/JSON сохраняются реальные ресурсы своего запуска.
