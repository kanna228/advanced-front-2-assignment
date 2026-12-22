from pathlib import Path
import json, statistics, math
from docx import Document
from docx.shared import Cm, Pt, RGBColor
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_CELL_VERTICAL_ALIGNMENT
from docx.opc.constants import RELATIONSHIP_TYPE
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt

root=Path(__file__).resolve().parents[1]
docs=root/'docs'; data=docs/'measurements'; shots=docs/'screenshots'
render=json.loads((data/'rendering.json').read_text(encoding='utf-8-sig'))
bundle=json.loads((data/'bundles.json').read_text(encoding='utf-8-sig'))
lh=json.loads((data/'lighthouse-summary.json').read_text(encoding='utf-8-sig'))
a,b=render['summary']['baseline'],render['summary']['optimized']
env=render['environment']
def med(variant,key):return statistics.median(s[key] for s in lh['samples'] if s['variant']==variant)
def pct(x,y):return (x-y)/x*100 if x else None
def f(x,d=1):return f'{x:,.{d}f}'.replace(',',' ')
metrics=[
 ('Строки в DOM',a['mountedRows'],b['mountedRows'],'',0),
 ('DOM узлы',a['domNodes'],b['domNodes'],'',0),
 ('Первичный рендер React',a['mountReactMs'],b['mountReactMs'],'мс',1),
 ('Рендер при вводе заметки',a['noteReactMs'],b['noteReactMs'],'мс',1),
 ('Вызовы строк при заметке',a['noteRowRenders'],b['noteRowRenders'],'',0),
 ('Вызовы строк при выборе',a['selectionRowRenders'],b['selectionRowRenders'],'',0),
 ('Рендер после фильтра',a['filterReactMs'],b['filterReactMs'],'мс',1),
 ('Начальный JavaScript raw',bundle['baseline']['initialJsRawBytes']/1000,bundle['optimized']['initialJsRawBytes']/1000,'КБ',2),
 ('Начальный JavaScript gzip',bundle['baseline']['initialJsGzipBytes']/1000,bundle['optimized']['initialJsGzipBytes']/1000,'КБ',2),
 ('Lighthouse LCP',med('baseline','lcpMs'),med('optimized','lcpMs'),'мс',1),
 ('Lighthouse TBT',med('baseline','tbtMs'),med('optimized','tbtMs'),'мс',1),
]

# Publication style exported chart; every number comes from the captured observations.
fig,axs=plt.subplots(1,3,figsize=(11,3.0),dpi=180)
for ax,(title,vals,unit) in zip(axs,[('Mounted rows',[a['mountedRows'],b['mountedRows']],'rows'),('Note update React render',[a['noteReactMs'],b['noteReactMs']],'ms'),('Initial JavaScript gzip',[bundle['baseline']['initialJsGzipBytes']/1000,bundle['optimized']['initialJsGzipBytes']/1000],'kB')]):
 ax.bar(['Baseline','Optimized'],vals,color=['#b5c29e','#60834c'],width=.55)
 ax.set_title(title,fontsize=10,pad=15);ax.set_ylabel(unit,fontsize=9);ax.spines[['top','right']].set_visible(False);ax.grid(axis='y',alpha=.12);ax.set_axisbelow(True);ax.tick_params(labelsize=8)
 ax.set_ylim(0,max(vals)*1.22)
 for i,v in enumerate(vals):ax.text(i,v+max(vals)*.04,f'{v:,.1f}' if unit!='rows' else f'{v:,.0f}',ha='center',fontsize=9)
fig.tight_layout(pad=2);fig.savefig(shots/'performance-comparison.png',facecolor='white');plt.close(fig)

lines=['# Результаты Assignment 2','', 'Данные: 3 000 синтетических источников. Все числа ниже получены локальными измерениями; raw JSON и HTML Lighthouse находятся в `measurements/`.','', '| Метрика | Baseline | Optimized | Уменьшение |','|---|---:|---:|---:|']
for label,x,y,unit,d in metrics:lines.append(f'| {label} | {f(x,d)} {unit} | {f(y,d)} {unit} | {f(pct(x,y),2)}% |')
lines += ['',f"Lighthouse Performance: {med('baseline','score'):.0f} → {med('optimized','score'):.0f} баллов, изменение {med('optimized','score')-med('baseline','score'):+.0f} пунктов. Это разница в пунктах, не процент ускорения.", '', '## Протокол', '',f"Время UTC: {env['timestamp']}. {env['os']}, Chrome {env['browser']}, {env['cpu']}, {env['logicalCpus']} logical CPU, {env['totalMemoryGB']:.1f} GiB RAM. Viewport {env['viewport']}, CPU ×{env['cpuSlowdown']}. Пять повторов каждого render-сценария; новый браузер и контекст для каждого наблюдения, порядок чередуется, HTTP cache отключён. Для Lighthouse по три повтора, desktop, симуляция CPU ×4 и сети 40 ms / 10 240 Kbit/s. Значения в таблице — медианы.", '', 'React actualDuration получен из production profiling и суммирован только по Root. Это время render-фазы React, не весь input latency, commit, layout или paint. Playwright fill меняет controlled input одним действием. Полная трасса Chrome записывается отдельно от числовых повторов. Для Lighthouse и размеров файлов использована обычная production-сборка.', '', '## Все повторения', '', '| Вариант | Повтор | React mount мс | React note мс | React filter мс | Строки при заметке |', '|---|---:|---:|---:|---:|---:|']
for s in render['samples']:lines.append(f"| {s['variant']} | {s['round']} | {f(s['mount']['root'])} | {f(s['note']['reactMs'])} | {f(s['filter']['reactMs'])} | {s['note']['rows']} |")
lines += ['', '## Lighthouse', '', '| Вариант | Повтор | Score | FCP мс | LCP мс | TBT мс | CLS |', '|---|---:|---:|---:|---:|---:|---:|']
for s in lh['samples']:lines.append(f"| {s['variant']} | {s['run']} | {s['score']:.0f} | {f(s['fcpMs'])} | {f(s['lcpMs'])} | {f(s['tbtMs'])} | {s['cls']:.4f} |")
lines += ['', '## Интерпретация и ограничения', '', 'Формула для метрик, где меньше лучше: `(baseline - optimized) / baseline * 100%`. Нулевой baseline не даёт определённого процента. Сильнее всего меняется объём DOM; memo/useMemo/useCallback дополнительно убирают повторную обработку и вызовы строк при изменении независимого состояния. Отложенный модуль аналитики объясняет разницу начального JavaScript. Итоговый эксперимент включает несколько изменений одновременно, поэтому проценты не устанавливают изолированный причинный вклад каждого приёма.', '',f"JSHeapUsedSize после сценариев: baseline {a['heapBytes']/1024**2:.1f} MiB, optimized {b['heapBytes']/1024**2:.1f} MiB. Это диагностические снимки без принудительного GC, не весь расход Chrome и не строгий memory benchmark. Все 3 000 исходных записей остаются в памяти в обоих вариантах.", '', 'Lighthouse измерен на localhost. Его результаты зависят от нагрузки устройства и не заменяют field INP. readyMs из raw JSON включает Playwright и ожидание networkidle: он не используется как Web Vital. Виртуализация осложняет accessibility и поиск браузера по невидимым строкам; CSV экспортирует полную отфильтрованную выборку. Lazy loading переносит часть затрат на первый переход в Analytics и требует fallback и обработки ошибки чанка.']
(docs/'RESULTS.md').write_text('\n'.join(lines),encoding='utf-8')

doc=Document();sec=doc.sections[0];sec.page_height=Cm(29.7);sec.page_width=Cm(21);sec.top_margin=Cm(1.7);sec.bottom_margin=Cm(1.6);sec.left_margin=Cm(2);sec.right_margin=Cm(2)
for name in ['Normal','Title','Subtitle','Heading 1','Heading 2']:
 st=doc.styles[name];st.font.name='Times New Roman';st.font.color.rgb=RGBColor(0,0,0);st.font.size=Pt(11)
 st.paragraph_format.space_after=Pt(7);st.paragraph_format.line_spacing=1.08
doc.styles['Title'].font.size=Pt(23);doc.styles['Title'].font.bold=True
doc.styles['Heading 1'].font.size=Pt(16);doc.styles['Heading 1'].paragraph_format.space_before=Pt(8)
doc.styles['Heading 2'].font.size=Pt(12);doc.styles['Heading 2'].font.bold=True
doc.core_properties.author='Dias Abdimanap';doc.core_properties.title='Chronicle Studio Performance Profiling and Optimization';doc.core_properties.subject='Assignment 2 Advanced Frontend CSE-2602'
footer=sec.footer.paragraphs[0];footer.alignment=WD_ALIGN_PARAGRAPH.RIGHT
run=footer.add_run('Chronicle Studio · Assignment 2 · ');run.font.size=Pt(8)
field=OxmlElement('w:fldSimple');field.set(qn('w:instr'),'PAGE');footer._p.append(field)
def p(s):return doc.add_paragraph(s)
def h(s):doc.add_heading(s,level=1)
def h2(s):doc.add_heading(s,level=2)
def repository_link():
 url='https://github.com/kanna228/advanced-front-2-assignment'
 paragraph=doc.add_paragraph('Код и материалы работы  ')
 relationship=paragraph.part.relate_to(url,RELATIONSHIP_TYPE.HYPERLINK,is_external=True)
 hyperlink=OxmlElement('w:hyperlink');hyperlink.set(qn('r:id'),relationship)
 run=OxmlElement('w:r');properties=OxmlElement('w:rPr')
 color=OxmlElement('w:color');color.set(qn('w:val'),'000000');properties.append(color)
 size=OxmlElement('w:sz');size.set(qn('w:val'),'18');properties.append(size)
 underline=OxmlElement('w:u');underline.set(qn('w:val'),'single');properties.append(underline)
 run.append(properties);text=OxmlElement('w:t');text.text=url;run.append(text);hyperlink.append(run);paragraph._p.append(hyperlink)
 for item in paragraph.runs:item.font.size=Pt(9)
def page():doc.add_page_break()
def pic(name,width=16):
 path=shots/name
 if path.exists():doc.add_picture(str(path),width=Cm(width))
def caption(s):
 x=p(s);x.paragraph_format.space_before=Pt(2);x.paragraph_format.space_after=Pt(10)
 for run in x.runs:run.font.size=Pt(9);run.italic=True
def table(headers,rows,widths=None):
 t=doc.add_table(rows=1,cols=len(headers));t.alignment=WD_TABLE_ALIGNMENT.CENTER;t.autofit=False
 for i,text in enumerate(headers):t.rows[0].cells[i].text=text
 for row in rows:
  cells=t.add_row().cells
  for i,text in enumerate(row):cells[i].text=str(text)
 for ri,row in enumerate(t.rows):
  for ci,c in enumerate(row.cells):
   if widths:c.width=Cm(widths[ci])
   c.vertical_alignment=WD_CELL_VERTICAL_ALIGNMENT.CENTER
   pr=c._tc.get_or_add_tcPr();borders=OxmlElement('w:tcBorders')
   for side in ['top','left','bottom','right']:
    edge=OxmlElement('w:'+side);edge.set(qn('w:val'),'single');edge.set(qn('w:sz'),'5');edge.set(qn('w:color'),'D9D9D9');borders.append(edge)
   pr.append(borders)
   mar=OxmlElement('w:tcMar')
   for side in ['top','left','bottom','right']:
    v=OxmlElement('w:'+side);v.set(qn('w:w'),'85');v.set(qn('w:type'),'dxa');mar.append(v)
   pr.append(mar)
   if ri==0:
    shade=OxmlElement('w:shd');shade.set(qn('w:fill'),'E8EDE3');pr.append(shade)
   for pa in c.paragraphs:
    pa.paragraph_format.space_after=Pt(2);pa.paragraph_format.line_spacing=1.0
    for run in pa.runs:run.font.size=Pt(9);run.bold=ri==0
 header=OxmlElement('w:tblHeader');t.rows[0]._tr.get_or_add_trPr().append(header)
 sp=doc.add_paragraph();sp.paragraph_format.line_spacing=Pt(1);sp.paragraph_format.space_after=Pt(4);sp.add_run(' ').font.size=Pt(1)
 return t

p('ASTANA IT UNIVERSITY\nAdvanced Frontend Development · CSE-2602')
doc.add_paragraph('Performance Profiling and Optimization of Chronicle Studio',style='Title')
p('Технический отчёт по Assignment 2\nАбдиманап Диас · Астана · 2026')
repository_link()
h('1 Цель и исследовательский контекст')
p('В работе исследована производительность интерфейса Chronicle Studio для 3 000 источников знаний. Сохранены исходная и оптимизированная версии с одинаковыми данными и функциями. В оптимизированной версии уменьшен объём DOM, исключена повторная обработка массива при независимых обновлениях интерфейса и отложена загрузка аналитики. Результаты подтверждены повторными измерениями React Profiler, Chrome и Lighthouse.')
p('Предметная область продолжает Assignment 1 и тему диссертации Development of a Lightweight Temporal Verification Method for Detecting Outdated Knowledge in Retrieval Augmented Generation Systems. Источник, подходящий по содержанию вопроса, может иметь истёкший срок действия или заменённую редакцию. Исследователю нужен быстрый каталог, где можно найти такой источник, посмотреть причину статуса и оценить состояние базы на выбранную дату.')
p('Этот эксперимент оценивает frontend, а не научную эффективность метода обнаружения устаревших знаний. Использованы синтетические документы и правила метаданных без вызовов LLM и внешнего API. Статус current означает прохождение временной политики и не доказывает истинность текста.')
h2('Набор данных и одинаковое поведение')
p('Детерминированный генератор создаёт 3 000 записей с уникальными ID, названием, коллекцией, автором и датами публикации, действия и проверки. На 21 декабря 2026 года 1 200 записей current, 900 outdated, 600 uncertain и 300 not_yet_valid. Доступны поиск по полному набору, фильтры, сортировка, выбор строки, карточка, CSV и аналитика. Независимая Research note используется как контролируемое изменение состояния, не связанное с источниками.')
p('Первичная нагрузочная проба на 10 000 записях выявила чрезмерную стоимость полного DOM на текущем устройстве. Для итогового сравнения обе версии зафиксированы на 3 000 записях, что превышает требование 2 000. Доменные тесты дополнительно проверяют обработку массива из 10 000 записей.')

page();h('2 Поиск исходных узких мест')
p('В BaselineApp массив обрабатывается при каждом рендере. derive оценивает метаданные, фильтрует и сортирует результаты; отдельный проход строит сводку. Обычный список создаёт все SourceRow независимо от видимости. Inline callback и новые объекты строк препятствуют пропуску повторного рендера. Аналитика статически импортирует Recharts, хотя стартовая вкладка показывает каталог.')
pic('baseline-catalog.png',16)
caption('Рисунок 1. Исходный каталог. Одинаковый viewport сам по себе не показывает число невидимых DOM строк.')
table(['Наблюдение','Проверяемая причина','Инструмент'],[
 ('Изменение заметки вызывает строки','Состояние родителя обновляет весь каталог','React DevTools Profiler'),
 ('Большой DOM и дорогой layout','Все 3 000 строк смонтированы','Chrome CDP и Performance trace'),
 ('Графики в initial bundle','AnalyticsPage импортирован статически','Vite manifest и Lighthouse')],[4.5,6.5,6])
p('Начальные значения сняты до применения оптимизированного entry. Трассы Chrome сохранены отдельно от итоговых числовых повторов, поскольку сама подробная запись событий добавляет нагрузку. DevTools использован для объяснения дерева рендеров; количественное сравнение выполнено в production profiling.')

page();h('3 Оптимизация обработки и рендера')
h2('Мемоизация вычислений и ссылок')
p('useMemo сохраняет обработанную выборку при неизменных query, status, category, sort и asOf. Своя мемоизация сводки зависит только от даты оценки: фильтрация каталога не должна менять общую статистику базы. При изменении заметки или выбранного ID повторная обработка не нужна. При настоящем изменении фильтра вычисление выполняется заново, что обеспечивает корректность и исключает устаревший кэш [1].')
p('useCallback сохраняет onSelect с функциональным обновлением selected. Поэтому callback не захватывает устаревшее значение состояния и не требует selected в зависимостях. React.memo оборачивает VirtualGrid и MemoSourceRow. Неизменная строка получает прежний объект source и callback; изменение выбранного ID меняет selected только у затронутых строк. memo является оптимизацией, а не гарантией отсутствия всех рендеров [2].')
h2('Виртуализация списка')
p('TanStack Virtual оценивает высоту строки в 68 px и оставляет запас overscan по 6 строк. Контейнер хранит полную высоту прокрутки, но в DOM создаётся только видимая область с запасом. Стабильный ключ — ID источника. После фильтра или сортировки прокрутка сбрасывается к началу. Данные не обрезаются: фильтры, счётчик и CSV продолжают работать со всеми результатами [3].')
table(['Операция','Исходный вариант','Оптимизированный вариант'],[
 ('Начальный DOM','O(N) строк','O(V + overscan) строк'),
 ('Обработка при заметке','O(N log N) и рендер строк','Кэш выборки и пропуск строк'),
 ('Новый фильтр','O(N log N)','O(N log N), DOM только viewport'),
 ('Хранение данных','O(N)','O(N) плюс кэш результатов')],[4.5,6,6.5])
p('Мемоизация и виртуализация решают разные проблемы. memo не устраняет стоимость первоначального создания тысяч строк, а виртуализация сама по себе не избавляет от повторной сортировки полного массива. React Compiler и StrictMode не включены, чтобы эксперимент показывал ручные оптимизации без двойных диагностических вызовов.')
h2('Сохранение корректности')
p('Проверены границы validUntil и supersededAt, включённая граница 90 дней, будущая дата начала действия, отсутствие проверки и старый документ с недавним review. Дополнительные тесты проверяют 10 000 уникальных записей, известное распределение статусов, комбинированные фильтры, поиск и отсутствие мутации при сортировке.')

page();h('4 Загрузка модулей и анализ bundle')
p('В OptimizedApp AnalyticsPage объявлен через React.lazy с динамическим import. Suspense показывает состояние загрузки при первом переходе в Analytics, а ErrorBoundary предлагает перезагрузить страницу при ошибке чанка. Условие задания допускает component-level lazy loading, поэтому для двух вкладок используется hash навигация без дополнительного маршрутизатора [4].')
table(['Размер','Baseline','Optimized','Уменьшение'],[
 ('Начальный JavaScript raw',f(bundle['baseline']['initialJsRawBytes']/1000,2)+' КБ',f(bundle['optimized']['initialJsRawBytes']/1000,2)+' КБ',f(pct(bundle['baseline']['initialJsRawBytes'],bundle['optimized']['initialJsRawBytes']))+'%'),
 ('Начальный JavaScript gzip',f(bundle['baseline']['initialJsGzipBytes']/1000,2)+' КБ',f(bundle['optimized']['initialJsGzipBytes']/1000,2)+' КБ',f(pct(bundle['baseline']['initialJsGzipBytes'],bundle['optimized']['initialJsGzipBytes']))+'%'),
 ('Отдельный модуль аналитики','Нет','452,33 КБ raw','Загружается по запросу')],[5.6,3.8,3.8,3.8])
p('Размер начальной загрузки вычисляет scripts/bundles.mjs: берёт entry из Vite manifest, рекурсивно обходит только статические imports и суммирует размеры JS файлов. dynamicImports показаны отдельно. Для gzip каждый файл сжат через Node zlib; это воспроизводимая оценка размера, а не измеренный transfer size сервера. Source maps не учитываются в initial JS.')
pic('network-lazy.png',16)
caption('Рисунок 2. Проверка запросов production сборки. Модуль AnalyticsPage отсутствует до перехода в Analytics и появляется после него.')
p('Перенос кода в lazy chunk не удаляет его из приложения. При открытии аналитики пользователь оплачивает его загрузку и выполнение; при повторном переходе модуль используется из кэша. Baseline и optimized выбираются alias на этапе сборки, поэтому исходный entry не попадает в оптимизированную production сборку. Профилируемые сборки с react-dom/profiling используются отдельно и не подменяют размеры этой таблицы.')

page();h('5 Повторный эксперимент и результаты')
p(f"Устройство: {env['cpu']}, {env['logicalCpus']} логических CPU, {env['totalMemoryGB']:.1f} GiB RAM; {env['os']}; Chrome {env['browser']}. Дата UTC: {env['timestamp'][:10]}. Для React использованы production profiling, viewport 1440×1100 и замедление CPU ×4. На вариант приходится пять повторов, новый браузер и контекст, отключённый HTTP cache. Порядок baseline/optimized чередуется. В таблице представлены медианы.")
rows=[]
for label,x,y,unit,d in metrics:rows.append((label,f(x,d)+' '+unit,f(y,d)+' '+unit,f(pct(x,y),2)+'%'))
table(['Метрика','Baseline','Optimized','Снижение'],rows,[6.8,3.5,3.5,3.2])
caption('Таблица 3. Медианы повторных наблюдений. КБ = 1 000 байт. Сырые данные и все повторы приведены в docs/measurements и RESULTS.md.')
p(f"Lighthouse Performance score: {med('baseline','score'):.0f} → {med('optimized','score'):.0f}, изменение {med('optimized','score')-med('baseline','score'):+.0f} пунктов. Для Lighthouse выполнено по три запуска обычной production сборки: desktop, CPU ×4, симуляция сети 40 ms и 10 240 Kbit/s. Score является агрегированной оценкой и не выражает процент ускорения [5].")
p('Для показателей, где меньше лучше, использована формула (baseline − optimized) / baseline × 100%. actualDuration суммируется только по корневому Profiler, чтобы вложенные профайлеры не учитывались дважды. Время React render не включает весь commit, layout и paint. Сценарий заметки использует один controlled-input change через Playwright fill; результаты нельзя выдавать за полевой INP [6].')

page();h('6 Профилирование и интерпретация')
pic('performance-comparison.png',16.8)
caption('Рисунок 3. Сопоставление числа DOM строк, стоимости обновления заметки и начального gzip bundle.')
pic('react-profiler-baseline.png',16.8)
caption('Рисунок 4. Настоящий React DevTools Profiler исходной реализации после изменения Research note. Числа этого диагностического dev запуска не смешиваются с production медианами.')
pic('react-profiler-optimized.png',16.8)
caption('Рисунок 5. React DevTools Profiler оптимизированной реализации. Неизменные дочерние строки пропускают рендер.')
p(f"В исходном варианте изменение заметки вызывает {a['noteRowRenders']:.0f} строк и {a['noteDerivations']:.0f} прохода derive; в оптимизированном — {b['noteRowRenders']:.0f} строк и {b['noteDerivations']:.0f} проходов. Выбор одной строки вызывает соответственно {a['selectionRowRenders']:.0f} и {b['selectionRowRenders']:.0f} строк. Это подтверждает именно устранение ненужной работы, а не только сокращение времени одной удачной попытки.")
p('Самое крупное структурное изменение — сокращение DOM посредством виртуализации. Мемоизация делает независимые обновления дешёвыми, а lazy loading сокращает стартовый код. Эксперимент сравнивает сочетание техник; без раздельных ablation запусков нельзя корректно приписать весь выигрыш только memo или только виртуализации.')

page();h('7 Компромиссы и выводы')
p('Оптимизированный каталог сохраняет функциональность исходного и выполняет условия по memo, useMemo, useCallback, виртуализации и lazy loading. Итоговая стоимость независимого обновления и объём начального кода уменьшились. Важный практический результат — отрисовывается видимая область, а не весь набор, при сохранении обработки всех 3 000 записей.')
h2('Цена оптимизаций')
p('useMemo удерживает объекты обработанной выборки в памяти, а корректность зависит от полного списка зависимостей. React.memo добавляет сравнение props и полезен прежде всего для компонентов с заметной стоимостью рендера. useCallback повышает сложность чтения кода и требует внимания к замыканиям. Виртуальная таблица сложнее обычного списка: нужны фиксированная высота, стабильные ключи, overscan, прокрутка и дополнительные проверки доступности. Поиск браузера по странице не охватывает несмонтированные строки.')
p('Lazy loading переносит задержку на первое открытие аналитики. Нужны fallback и обработка ошибки после изменения deployment. Все исходные данные остаются в памяти, а новый фильтр по-прежнему обрабатывается за O(N log N). Для значительно больших массивов следующий шаг — серверная фильтрация, worker и измерение долгой прокрутки, а не дальнейшее увеличение числа строк в DOM.')
h2('Границы доказательств')
p(f"Диагностический JS heap после сценариев: {a['heapBytes']/1024**2:.1f} MiB и {b['heapBytes']/1024**2:.1f} MiB. Снимки не нормализованы принудительным GC, не отражают всю память Chrome и не доказывают отсутствие утечек. Lighthouse на localhost и CPU throttling дают лабораторное сравнение; нагрузка Windows и оборудования влияет на разброс. Нужны field измерения на устройстве пользователя, чтобы утверждать улучшение p95 интеракций. Полные наблюдения сохраняются, поэтому вывод проверяется без опоры на единственный score.")
p('Проверка качества включает TypeScript strict, ESLint, 12 доменных тестов и браузерные сценарии одинакового поведения. Исходная и оптимизированная реализации сохранены в одном репозитории как отдельные entry. README содержит команды воспроизведения, а DEFENSE_RU.md — порядок демонстрации и ответы на вопросы.')
h2('Источники')
refs=[
 '[1] React useMemo. https://react.dev/reference/react/useMemo',
 '[2] React memo and useCallback. https://react.dev/reference/react/memo ; https://react.dev/reference/react/useCallback',
 '[3] TanStack Virtual introduction. https://tanstack.com/virtual/latest/docs/introduction',
 '[4] React lazy and Suspense. https://react.dev/reference/react/lazy ; https://react.dev/reference/react/Suspense',
 '[5] Lighthouse performance scoring. https://developer.chrome.com/docs/lighthouse/performance/performance-scoring',
 '[6] React Profiler actualDuration and production profiling. https://react.dev/reference/react/Profiler',
 '[7] Project evidence. docs/measurements/rendering.json, lighthouse-summary.json, bundles.json; scripts/measure.mjs and lighthouse.mjs.'
]
for ref in refs:
 x=p(ref);x.paragraph_format.space_after=Pt(3)
 for rr in x.runs:rr.font.size=Pt(8)
# Remove inherited Word Title rules and theme overrides deterministically.
for part in [doc._element,doc.styles._element]:
 for border in list(part.iter(qn('w:pBdr'))):border.getparent().remove(border)
for name in ['Title','Heading 1','Heading 2']:
 style=doc.styles[name];rf=style.element.get_or_add_rPr().get_or_add_rFonts()
 for key in list(rf.attrib):
  if 'Theme' in key:del rf.attrib[key]
 rf.set(qn('w:ascii'),'Arial');rf.set(qn('w:hAnsi'),'Arial')
doc.save(docs/'Technical_Report.docx')
print('Report and RESULTS.md written')

