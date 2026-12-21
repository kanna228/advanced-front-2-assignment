# Структура проекта

Папки повторяют подход Assignment 1. Assignment 2 размещён рядом, в `2 assignment/chronicle-studio`, и не меняет первый проект.

```text
chronicle-studio/
├── README.md
├── START.cmd
├── package.json                 команды и зависимости
├── package-lock.json            точные версии для npm ci
├── vite.config.ts               два entry-варианта, manifest, profiling alias
├── tsconfig.json                строгая проверка TypeScript
├── eslint.config.js
├── public/favicon.svg
├── src/
│   ├── main.tsx                 корневой Profiler и выбранный App
│   ├── app/
│   │   ├── BaselineApp.tsx       исходный вариант
│   │   ├── OptimizedApp.tsx      оптимизированный вариант
│   │   └── styles/global.css    адаптивный интерфейс
│   ├── widgets/app-shell/       навигация, дата и research note
│   ├── features/
│   │   ├── sources/lib/derive.ts фильтрация, оценка и сортировка
│   │   ├── sources/ui/          каталог, SourceRow, VirtualGrid
│   │   └── analytics/ui/        динамический модуль Recharts
│   ├── entities/source/         типы и временная политика
│   ├── shared/lib/              диагностика рендеров
│   ├── shared/ui/               ErrorBoundary
│   ├── mocks/seed.ts            3 000 воспроизводимых записей
│   └── test/                    12 доменных проверок
├── scripts/
│   ├── build-profile.mjs        production React profiling
│   ├── serve-all.mjs            четыре локальные сборки
│   ├── measure.mjs              пять повторов render-измерений
│   ├── lighthouse.mjs           три повтора Lighthouse
│   ├── bundles.mjs              размер начальных и lazy-чанков
│   ├── devtools.html            отдельный React DevTools стенд
│   └── devtools.tsx             связь frontend/backend DevTools
└── docs/
    ├── Technical_Report.docx    отчёт на 7 страниц
    ├── Technical_Report.pdf
    ├── RESULTS.md
    ├── ARCHITECTURE.md
    ├── PROJECT_STRUCTURE.md
    ├── RUBRIC.md
    ├── DEFENSE_RU.md
    ├── measurements/            наблюдения и трассы
    └── screenshots/             реальные снимки инструментов
```

`dist/`, `node_modules/`, служебные профили сборщика и временная папка `work/` исключены из Git. Для восстановления проекта достаточно `npm ci` и команд из README.
