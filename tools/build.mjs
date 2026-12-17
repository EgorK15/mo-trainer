import fs from 'node:fs'
import assert from 'node:assert/strict'
import {marked} from 'marked'
import katex from 'katex'
const read = f=>fs.readFileSync(f,'utf8').replace(/\r/g,'')
const write = fs.writeFileSync
const copy = fs.copyFileSync
const topics = [
 ['Основы МО и распознавание образов','brain','213-214,240,242,246-248,253-255,257-260,267,269-274','1-3'],
 ['Вероятность и распределения','chart-no-axes-combined','189-196,199-208',''],
 ['Риск, метрики и переобучение','gauge','209-210,215-234','4-10'],
 ['Байесовские классификаторы','scale','150-188,197-198,243,251-252','11-13'],
 ['Регрессия и МНК','chart-spline','116-141','14'],
 ['Ближайшие соседи и расстояния','scatter-chart','97-115,142-149','15-16'],
 ['Деревья решений и случайный лес','network','23-96','17'],
 ['Метод опорных векторов (SVM)','split','1-22','18'],
 ['Признаки и снижение размерности','layers','241,256,265-266','19-21'],
 ['Кластеризация и обучение без учителя','group','211-212,235-239,249-250,261-262,268','22-26'],
 ['Нейронные сети','circuit-board','244-245,263-264,275','27-32']
]
const pages = [1,1,2,3,3,4,5,5,6,7,7,8,9,10,10,11,12,13,13,14,15,16,17,17,18,19,20,20,21,22,23,24]
const roles = 'В конспекте названия выборок поменяны местами относительно распространённой практики. Обычно параметры подбирают на валидационной выборке, а итоговое качество измеряют на отложенной тестовой.'
const distance = 'Квадратичная форма без корня — квадрат расстояния Махаланобиса. В стандартном определении из неё извлекают квадратный корень.'
const oralNotes = {
 1:'В ряде трактовок универсальность интеллекта и наличие сознания — разные вопросы. Способность решать многие задачи сама по себе не доказывает самосознание.',
 2:'Обучение с подкреплением обычно выделяют в самостоятельную категорию. Среда даёт награду, которая не обязательно указывает верное действие.',
 6:'Precision зависит от доли положительных примеров. Если при том же числе TP увеличить число FP, точность снизится. При β > 1 F-мера сильнее учитывает полноту.',
 7:'FP и FN в матрице — количества ошибок. Для перехода к условным вероятностям делят FP на число отрицательных примеров, а FN на число положительных. В многоклассовых суммах исключают диагональ.',
 8:'Диагональ соответствует случайному ранжированию. Возможен и AUC ниже 0,5. При равных оценках учитывают половину совпадений. Знаменатели TPR и FPR берут по всей выборке. Ближайшая к (0, 1) точка не гарантирует FP = FN. Порог зависит от цены ошибок.',
 9:roles,
 10:'Неудачное разбиение может завысить или занизить оценку. При повторном удерживании вероятность ни разу не попасть в контроль уменьшается с числом независимых повторов.',
 11:'«Наивность» — условная независимость признаков при известном классе. Априорные вероятности могут отличаться. MAP при потерях 0–1 минимизирует условный ожидаемый риск, что не тождественно эмпирическому риску. На границу влияют также априорные вероятности.',
 12:'Независимость гипотез для правила Байеса не обязательна. Оценку ошибки Гиббса при соответствующих условиях следует понимать как верхнюю границу, а не точное равенство.',
 13:distance+' Если матрица учитывает дисперсии на диагонали, это ковариационная матрица.',
 14:'Сходство с нормальной функцией распределения требует подбора масштаба. Близость качества к байесовскому правилу зависит от данных.',
 15:distance,
 16:'Поиск по всем точкам описывает полный перебор. Индексы могут ускорять поиск. Большое k не гарантирует точности.',
 17:'Деревья не всегда двоичные. Числовой признак можно повторно проверять с другими порогами. Выбор способа обработки категорий и пропусков зависит от алгоритма.',
 18:'Выпуклость сама по себе не гарантирует единственность всех параметров. В мягком SVM опорные векторы могут оказаться внутри полосы. Оценка риска не равна истинному риску.',
 19:'В курсе p − n названо Accuracy. Для фиксированных P и N максимизация p − n эквивалентна максимизации доли верных ответов (p + N − n)/(P + N). Вероятность одной таблицы не равна в общем случае p-значению точного теста Фишера.',
 20:'Для стандартизации делят на стандартное отклонение. Корень из σ уместен, если σ обозначает дисперсию. PCA допускает и одно центрирование. Порог объяснённой дисперсии — эвристика.',
 21:'Норма S_W⁻¹ S_B без переменной проекции не задаёт оптимизацию по w. В многоклассовом LDA ищут обобщённые собственные векторы матриц рассеяния. Коэффициенты зависят от масштаба признаков.',
 22:'Конспект называет целью оптимальное разбиение, а ключ №239 отвергает эту формулировку. Оптимальность можно определить только относительно выбранного критерия. Бывают также перекрывающиеся и мягкие кластеры.',
 23:'В лекционном описании смешаны повторные запуски и k-means++. Классический k-means++ — способ инициализации с весами D². Голосование в его определение не входит. На каждой итерации k-means нужно также пересчитывать центры.',
 24:'Встречается и обратная запись статистики Хопкинса с расстояниями искусственных точек в числителе. Тогда направление интерпретации меняется. Фиксированный порог не даёт универсальной гарантии достоверности.',
 25:'Минимум внутрикластерной суммы квадратов сам по себе не выбирает число групп. При k = n можно получить ноль. Метод локтя ищет замедление убывания.',
 26:'На обычной дендрограмме расстояние слияния читают по высоте соединения ветвей. Длина отдельного ребра показывает разность высот. Разные методы могут дать разные разбиения.',
 28:'В Л07 на слайде 7 есть описание исходного персептрона, которое банк №263 отвергает. Линейна взвешенная сумма, а пороговая функция нелинейна.',
 29:'Для гарантии сходимости классического персептрона нужна линейная разделимость обучающей выборки. Теорема Цыбенко относится к непрерывным функциям на компакте и допускает достаточную ширину скрытого слоя.',
 31:'Для обратного распространения допустимы отдельные точки недифференцируемости, как у ReLU. Маску dropout обычно обновляют на прямом проходе. Ускорение сходимости не гарантировано.',
 32:'Softmax нормирует экспоненты логитов. Числа о скорости и доле неактивных ReLU зависят от эксперимента. В GAN генератор и дискриминатор обычно оптимизируют разные цели.'
}
function expand(str) {
 return str ? str.split(',').flatMap(s=>{
  const [a,b=a]=s.split('-').map(Number)
  return Array.from({length:b-a+1},(_,i)=>a+i)
 }) : []
}
const reviews={}
for(const file of ['review','review2']){
 for(const row of read('tools/'+file+'.txt').trim().split('\n')){
  const [nums,ref,why,note]=row.split('|')
  assert(why,row)
  for(const n of expand(nums)){
   assert(!reviews[n],n)
   reviews[n]={ref,why,note}
  }
 }
}
const tests = [...read('materials/questions.md').matchAll(/^(\d+)\. (.+) — \*\*(Верно|Неверно)\*\*(.*)$/gm)].map(([,id,title,value,tail],i)=>{
 const n=+id
 assert(n===i+1 && reviews[n],id)
 return {id:'t'+n,n,title,value:value==='Верно',uncertain:tail.includes('⚠'),comment:tail.replace('⚠','').trim(),...reviews[n]}
})
let formulas=0
function render(md) {
 const math=[]
 const plain=md.replace(/\$\$([\s\S]*?)\$\$|\$([^$\n]+?)\$/g,(_,block,inline)=>{
  formulas++
  const html=katex.renderToString(block??inline,{displayMode:!!block,strict:'ignore',throwOnError:true,output:'htmlAndMathml'})
  return 'MATHFORMULA'+(math.push(html)-1)+'END'
 })
 assert(!plain.includes('$'),plain)
 return marked.parse(plain,{gfm:true}).replace(/MATHFORMULA(\d+)END/g,(_,idx)=>math[idx])
}
const cores=read('materials/core.md').split(/^## /m).slice(1).map((part,i)=>{
 const [id,...body]=part.split('\n')
 assert.equal(id,String(i+1),'Нарушена нумерация кратких ответов')
 const md=body.join('\n').trim()
 assert(md.length>100,'Пустое ядро '+id)
 return render(md)
})
const oral=read('materials/answers.md').split(/^## /m).slice(1).map((part,i)=>{
 const n=i+1
 const [line,...body]=part.split('\n')
 assert(line.startsWith(n+'. '))
 const md=body.join('\n').replace(/\n---\s*$/,'').trim()
 assert(md.includes('*Источник:'),line)
 return {id:'k'+n,n,title:line.slice(line.indexOf(' ')+1),page:pages[i],core:cores[i],html:render(md),note:oralNotes[n],missing:md.includes('Л03'),extra:md.includes('(доп.'),record:md.includes('зап.')}
})
assert.equal(tests.length,275)
assert.equal(oral.length,32)
assert.equal(cores.length,oral.length)
for (const [k,d] of [[2,tests],[3,oral]]) {
 topics.forEach((t,index)=>expand(t[k]).forEach(n=>{
  assert.equal(d[n-1].topic,undefined,n)
  d[n-1].topic=index
 }))
 assert(d.every(q=>q.topic!==undefined))
}
fs.mkdirSync('assets/fonts',{recursive:true})
const icons={}
for(const icon of new Set([...topics.map(t=>t[1]),...read('app.js').split('// icons: ')[1].split('\n')[0].split(' ')])){
 icons[icon]=read('node_modules/lucide-static/icons/'+icon+'.svg').split(/<svg[^>]*>/)[1].split('</svg>')[0]
}
const font='node_modules/@fontsource-variable/manrope/'

for(const f of fs.readdirSync(font+'files'))if(f.endsWith('.woff2'))copy(font+'files/'+f,'assets/fonts/'+f)
write('assets/manrope.css',read(font+'wght.css').replaceAll('./files/','fonts/'))
for(const pkg of ['lucide-static','katex','@fontsource-variable/manrope'])copy('node_modules/'+pkg+'/LICENSE','assets/'+pkg.split('/').pop()+'-LICENSE.txt')
const kd='node_modules/katex/dist/'
copy(kd+'katex.min.css','assets/katex.min.css')
for(const f of fs.readdirSync(kd+'fonts'))if(f.endsWith('.woff2'))copy(kd+'fonts/'+f,'assets/fonts/'+f)
write('assets/data.js','const BANK = '+JSON.stringify({questions:[...tests,...oral],topics:topics.map(t=>t.slice(0,2)),icons}))
console.log({tests:tests.length,oral:oral.length,formulas,uncertain:tests.filter(t=>t.uncertain).length,notes:[...tests,...oral].filter(q=>q.note).length})
