// icons: check x moon sun circle-help book-open layout-grid chart-pie arrow-right arrow-left chevron-right search list-filter circle-check circle-x rotate-ccw pen-line eraser undo-2 trash-2 plus eye eye-off file-text external-link download upload triangle-alert list-restart info play chevron-down bookmark bookmark-check keyboard target history
'use strict'
const {questions:all,topics,icons}=BANK
const $=sel=>document.querySelector(sel)
const main=$('main'), dialog=$('dialog')
const byId=Object.fromEntries(all.map(q=>[q.id,q]))
const tests=all.filter(q=>!q.page), oral=all.filter(q=>q.page)
const key='mo.practice.v1'
const initial=()=>({history:{},runs:{},stars:[],dark:false})
let data=initial(), active, screen='home',current, back='home', filter={}, timer
const icon=name=>`<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`
const safe=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const btn=(a,t,c='quiet',attr='')=>`<button class="${c}" data-action="${a}" ${attr}>${t}</button>`
const tool=(a,i,t,on=false)=>btn(a,icon(i),'tool'+(on?' on':''),`title="${t}" aria-label="${t}"`)
const type=q=>q.page?'Коллоквиум':'Тест'
const label=b=>b?'Верно':'Неверно'
const pct=(n,total)=>total?Math.floor(n/total*100):0
const status=q=>data.history[q.id]?.ok
const known=list=>list.filter(status).length
const errors=list=>list.filter(q=>status(q)===false)
const bar=list=>`<div class="bar"><i style="width:${100*known(list)/list.length}%"></i></div>`
const short=(list)=>`${known(list)} <span>/ ${list.length}</span>`
const tagged=q=>q.uncertain||q.note||q.extra||q.missing||q.ref==='-'||q.ref?.includes('?')
const keyword=s=>s.toLowerCase().replaceAll('ё','е')
function toast(msg){
 const el=$('#toast')
 el.textContent=msg
 el.hidden=false
 clearTimeout(timer)
 timer=setTimeout(()=>el.hidden=true,4000)
}
try{data=JSON.parse(localStorage.getItem(key))||data}catch{toast('Не удалось загрузить прогресс в этом браузере')}
// Keep the current position and grades when new questions extend the bank.
if(data.runs.marathon){
 const ids=data.runs.marathon.ids
 const seen=new Set(ids)
 for(const q of tests)if(!seen.has(q.id))ids.push(q.id)
}
function save(){
 try{localStorage.setItem(key,JSON.stringify(data))}
 catch{toast('Не удалось сохранить данные. Скачайте прогресс во вкладке «Прогресс».')}
}
function modal(title,body){
 dialog.innerHTML=`<div class="line"><h2>${title}</h2>${tool('close','x','Закрыть')}</div>${body}`
 if(!dialog.open)dialog.showModal()
}
function header(){
 document.documentElement.dataset.theme=data.dark?'dark':'light'
 $('.top').innerHTML=`<a class="brand" data-action="home" href="#home"><img src="assets/logo.svg" width="36" alt="">МО Тренажёр</a>
 <nav>${[['home','layout-grid','Тренировка'],['bank','book-open','Банк вопросов'],['stats','chart-pie','Прогресс']].map(([a,i,t])=>btn(a,icon(i)+t,screen===a?'active':'')).join('')}</nav>
 <div class="tools">${tool('help','circle-help','Как пользоваться')}${tool('theme',data.dark?'sun':'moon','Сменить тему')}</div>`
}
const modes=[
 ['ticket','Случайный билет','10 вопросов из теста','Начать билет'],
 ['marathon','Марафон',`Весь тест · ${tests.length} вопросов`,'Начать марафон'],
 ['oral','Коллоквиум','2 вопроса · ответ от руки','Взять билет']
]
const tickets={
 ticket:{pool:tests,limit:10},
 oral:{pool:oral,limit:2}
}
const baseMode=mode=>mode.replace(/Pending$/,'')
const selectedTopics=id=>data.ticketTopics?.[id]??[]
const runKey=mode=>[mode,...selectedTopics(baseMode(mode))].join('.')
const ticketPool=(id,pending,selection=selectedTopics(id))=>tickets[id].pool.filter(q=>
 (!selection.length||selection.includes(q.topic))&&(!pending||status(q)!==true))
const topicLabel=ids=>!ids.length?'Все темы':ids.length===1?topics[ids[0]][0]:'Выбрано тем · '+ids.length
function chooseTopics(id){
 const {pool,limit}=tickets[id]
 const pending=data.onlyPending?.[id]
 const selected=selectedTopics(id)
 const rows=topics.map(([title],n)=>{
  const questions=pool.filter(q=>q.topic===n)
  if(!questions.length)return ''
  const count=questions.length-(pending?known(questions):0)
  return `<label class="topicOption"><input type="checkbox" value="${n}" ${selected.includes(n)?'checked':''}><span>${title}</span><b>${count}</b></label>`
 }).join('')
 modal('Темы билета',`<div class="picker">
  <div class="muted">${type(pool[0])} · ${pending?'Только невыученные':'Все вопросы'}</div>
  <div class="line"><strong>Выберите одну или несколько тем</strong><button class="quiet" id="clearTopics">Все темы</button></div>
  <div class="topicOptions">${rows}</div>
  <div class="line pickerFooter"><span aria-live="polite"></span><button class="primary" id="applyTopics">Применить</button></div>
 </div>`)
 const options=$('.topicOptions')
 const selection=()=>Array.from(options.querySelectorAll('input:checked'),el=>+el.value)
 function update(){
  const ids=selection()
  const count=ticketPool(id,pending,ids).length
  $('.pickerFooter span').textContent=count?'В билете '+Math.min(count,limit)+' из '+count:'Нет невыученных вопросов'
  $('#clearTopics').disabled=!ids.length
 }
 options.onchange=update
 $('#clearTopics').onclick=()=>{
  options.querySelectorAll('input').forEach(el=>el.checked=false)
  update()
 }
 $('#applyTopics').onclick=()=>{
  data.ticketTopics??={}
  const ids=selection()
  data.ticketTopics[id]=ids.length===options.children.length?[]:ids
  save()
  dialog.close()
  home()
  $('[data-action="topics:'+id+'"]').focus({preventScroll:true})
 }
 update()
}
function modeCard([id,name,desc,text],i){
 const config=tickets[id]
 const pending=config && data.onlyPending?.[id]
 const mode=pending?id+'Pending':id
 const run=data.runs[runKey(mode)]
 const left=config?ticketPool(id,true).length:0
 const total=config?ticketPool(id,false).length:0
 const available=pending?left:total
 const empty=config && !available
 const selected=selectedTopics(id)
 let description=desc
 if(run)description='Отвечено '+Object.keys(run.answers).length+' из '+run.ids.length
 else if(empty)description='Все вопросы выучены'
 else if(config && available<config.limit)description='В билете '+available+' '+(available===1?'вопрос':available<5?'вопроса':'вопросов')
 const choose=config?btn('topics:'+id,
  icon('list-filter')+`<span>${topicLabel(selected)}</span><b>${total}</b>`+icon('chevron-down'),
  'topicSelect'+(selected.length?' chosen':''),`aria-haspopup="dialog" title="Выбрать темы · ${name}"`):''
 const toggle=config?btn('pending:'+id,
  `<span class="track"></span>Только невыученные <b>${left}</b>`,
  'pendingToggle',`role="switch" aria-checked="${!!pending}" aria-label="Только невыученные · ${name} · осталось ${left}"`):''
 return `<section class="panel mode m${i}">${drawing(i)}<span class="tag">${i===2?'Самопроверка':'Тест'}</span><h3>${name}</h3>
 <div class="muted">${description}</div>
 ${choose}${toggle}
 <div class="row">${btn('go:'+mode,(run?'Продолжить':empty?'Всё выучено':text)+icon(empty&&!run?'check':'arrow-right'),'start',empty&&!run?'disabled':'')}${run&&!empty?tool('new:'+mode,'rotate-ccw','Начать заново'):''}</div></section>`
}
function banner(){
 const n=known(all), percent=pct(n,all.length)
 return `<section class="banner">
 <canvas id="waves" width="1480" height="500" aria-hidden="true"></canvas>
 <div class="intro"><h1>Машинное обучение</h1>
 <div class="sub">Выучено <strong>${n} из ${all.length}</strong> вопросов</div>
 <div class="metrics">${[tests,oral].map(l=>`<div><div class="line">${type(l[0])}<b>${short(l)}</b></div>${bar(l)}</div>`).join('')}</div></div>
 <div class="ring" style="--value:${percent}%"><b>${percent}%</b><span>Общий прогресс</span></div></section>`
}
function home(){
 main.innerHTML=banner()+`<div class="line heading"><h2>Режим тренировки</h2>${errors(all).length?btn('errors',icon('list-restart')+'Повторить ошибки · '+errors(all).length):''}</div>
 <div class="modes">${modes.map(modeCard).join('')}</div>
 ${data.runs.focus?`<div class="line panel resume"><strong>${safe(data.runs.focus.name)}</strong>${btn('go:focus','Продолжить '+icon('arrow-right'))}</div>`:''}
 <div class="line heading"><h2>Темы <small>${topics.length}</small></h2>${btn('bank','Все вопросы '+icon('arrow-right'))}</div>
 ${topicTable()}`
 landscape()
}
function topicTable(){
 return `<section class="panel topics"><div class="topicRow cap"><span>Тема</span><span>Тест</span><span>Коллоквиум</span><span>Прогресс</span></div>${topics.map(([title,i],n)=>{
 const qs=all.filter(q=>q.topic===n)
 const nums=[qs.filter(q=>!q.page),qs.filter(q=>q.page)]
 return btn('topic:'+n,`<span class="name"><span class="mini tint${n%5}">${icon(i)}</span>${title}</span>${nums.map((l,j)=>`<span class="count"><small>${j?'Коллоквиум':'Тест'} </small>${l.length?short(l):'—'}</span>`).join('')}<span class="combined">${bar(qs)}${pct(known(qs),qs.length)}%</span>${icon('chevron-right')}`,'topicRow')
 }).join('')}</section>`
}
function stats(){
 main.innerHTML=`<h1>Прогресс</h1>${banner()}
 <div class="heading line"><h2>Все вопросы</h2>${btn('help','Как считается прогресс?')}</div>
 <div class="modes">${[['done','Выучено',known(all)],['wrong','Повторить',errors(all).length],['fresh','Без ответа',all.filter(q=>status(q)==null).length]].map(([k,t,n],i)=>btn('filter:'+k,`<strong>${n}</strong> ${t} ${icon('chevron-right')}`,'panel stat m'+i)).join('')}</div>
 <h2 class="heading">По темам</h2>${topicTable()}
 <h2 class="heading">Мои данные</h2><section class="panel pad"><p>Результаты и текущие билеты хранятся в этом браузере. Для переноса на другое устройство сохраните файл с прогрессом и загрузите его на новом устройстве. В файл входят оценки и закладки без черновиков.</p>
 <div class="row wrapRow">${btn('export',icon('download')+'Скачать','primary')}${btn('import',icon('upload')+'Загрузить','outline')}${btn('reset','Сбросить прогресс','quiet bad')}</div></section>`
 landscape()
}
const filters={all:'Все статусы',fresh:'Без ответа',wrong:'Повторить',done:'Выучено',star:'Закладки',notes:'С оговорками',uncertain:'Без подтверждения ключа'}
function bank(){
 const opts=(arr,v)=>arr.map(([k,t])=>`<option value="${k}" ${String(k)===String(v)?'selected':''}>${t}</option>`).join('')
 main.innerHTML=`<h1>Банк вопросов</h1>
 <div class="filters"><label>${icon('search')}<input id="query" placeholder="Поиск по тексту или номеру" aria-label="Поиск" value="${safe(filter.text||'')}"></label>
 <select aria-label="Тема" id="topic">${opts([['','Все темы'],...topics.map(([t],i)=>[i,t])],filter.topic)}</select>
 <select aria-label="Тип" id="kind">${opts([['','Все виды'],['t','Тест'],['k','Коллоквиум']],filter.kind)}</select>
 <select aria-label="Статус" id="status">${opts(Object.entries(filters),filter.status)}</select></div>
 <div id="results"></div>`
 $('#query').oninput=()=>{filter.text=$('#query').value;results()}
 for(const k of ['topic','kind','status'])$('#'+k).onchange=e=>{filter[k]=e.target.value;results()}
 results()
}
let matches=[]
function results(){
 const s=filter.status, query=keyword((filter.text||'').trim())
 matches=all.filter(q=>(filter.topic==null||filter.topic===''||q.topic===+filter.topic)&&(!filter.kind||q.id.startsWith(filter.kind))&&
 (keyword(q.title).includes(query)||String(q.n)===query||keyword(topics[q.topic][0]).includes(query))&&
 (!s||s==='all'||({fresh:status(q)==null,wrong:status(q)===false,done:status(q),notes:tagged(q),uncertain:q.uncertain,star:data.stars.includes(q.id)})[s]))
 const t=matches.filter(q=>!q.page).length,k=matches.length-t
 $('#results').innerHTML=`<div class="line heading wrapRow"><h2>Найдено <small>${matches.length}</small></h2><div class="row wrapRow">
 ${t?btn('practice:t','Тест · '+t,'primary'):''}${k?btn('practice:k','Коллоквиум · '+k,'outline'):''}${btn('bank','Сбросить фильтры')}</div></div>
 <section class="panel">${matches.map(q=>'<div class="bankItem">'+btn('one:'+q.id,`<div class="qtext"><small>${type(q)} №${q.n} · ${topics[q.topic][0]}${tagged(q)?' · Есть примечания':''}</small>${safe(q.title)}</div>${data.stars.includes(q.id)?icon('bookmark-check'):''}<span class="state ${status(q)==null?'':status(q)?'good':'bad'}">${status(q)==null?'Без ответа':status(q)?'Выучено':'Повторить'}</span>${icon('chevron-right')}`,'bankRow')+tool('read:'+q.id,'book-open','Разбор · '+type(q)+' №'+q.n)+'</div>').join('')||'<p class="pad">По этому запросу вопросов нет. Попробуйте снять фильтры.</p>'}</section>`
}
function shuffle(arr){
 const a=arr.slice()
 for(let n=a.length-1;n>0;n--){
  const j=Math.floor(Math.random()*(n+1))
  ;[a[n],a[j]]=[a[j],a[n]]
 }
 return a
}
function start(mode,qs,name,force=false){
 const slot=runKey(mode)
 if(!force&&data.runs[slot]){
  modal('Начать заново?',`<p>Текущий сеанс «${safe(data.runs[slot].name)}» и его черновики заменятся. Оценки по вопросам сохранятся.</p>${btn('confirm','Начать заново','primary','id="confirm"')} ${btn('go:'+mode,'Продолжить текущий')}`)
  $('#confirm').onclick=()=>{dialog.close();start(mode,qs,name,true)}
  return
 }
 const ids=qs.map(q=>q.id)
 current=data.runs[slot]={ids,name,index:0,answers:{},drafts:{}}
 active=mode
 openRun()
}
function launch(mode,renew=false){
 const saved=data.runs[runKey(mode)]
 if(saved&&!renew){
  active=mode;current=saved;openRun()
 }else{
  const id=baseMode(mode), pending=mode!==id, config=tickets[id]
  const qs=config?shuffle(ticketPool(id,pending)).slice(0,config.limit):tests
  if(!qs.length)return toast('Все вопросы выучены')
  const selected=selectedTopics(id)
  const title=modes.find(m=>m[0]===id)[1]+(selected.length?' · '+topicLabel(selected):'')
  start(mode,qs,title+(pending?' · Только невыученные':''))
 }
}
function openRun(){
 back=screen==='bank'?'bank':'home'
 save();show('run')
}
function grade(ok){
 const id=current.ids[current.index]
 if(id in current.answers||current.finished)return
 current.answers[id]=ok
 const old=data.history[id]
 data.history[id]={ok,attempts:(old?.attempts||0)+1,hits:(old?.hits||0)+Number(ok)}
 save()
 run()
 if(!byId[id].page && $('#detail h3').getBoundingClientRect().bottom>window.innerHeight){
  $('.choices').scrollIntoView({block:'start'})
 }
}
function next(){
 const {ids,index,answers}=current
 if(current.finished){
  if(index===ids.length-1)summary()
  else jump(index+1)
 }else if(ids.every(id=>id in answers)){
  current.finished=true
  delete data.runs[runKey(active)]
  save();summary()
 }else{
  let i=(index+1)%ids.length
  while(ids[i] in answers)i=(i+1)%ids.length
  jump(i)
 }
}
function jump(i){
 current.index=i
 save()
 show('run')
}
function summary(){
 screen='summary'
 const {ids,answers}=current, wrong=ids.filter(id=>!answers[id]), correct=ids.length-wrong.length
 const score=correct-wrong.length
 const hasTest=ids.every(id=>!byId[id].page)
 const id=baseMode(active)
 const left=id!==active?ticketPool(id,true).length:null
 main.innerHTML=`<section class="panel score"><div class="mini">${icon('target')}</div><h1>${safe(current.name)} · итог</h1>
 <h2>${correct} из ${ids.length} ${hasTest?'правильно':'выучено'}</h2>
 <p>${hasTest?'Счёт '+(score>0?'+':'')+score+' · ':''}Повторить · ${wrong.length}</p>
 ${left===null?'':left?`<p>Осталось выучить · ${left}</p>`:'<p class="good">Все вопросы по выбранным темам выучены!</p>'}
 <div class="row wrapRow">${btn('jump:0',icon('book-open')+'Разбор ответов','outline')}
 ${wrong.length?btn('retry','Повторить ошибки','primary'):''}
 ${left===0?'':btn('again',tickets[id]?'Новый билет':'Пройти ещё раз','outline')}${btn(back,'Вернуться')}</div></section>`
 window.scrollTo(0,0)
}

function theory(q){
 const urls={
  svm:'https://scikit-learn.org/stable/modules/svm.html',
  tree:'https://scikit-learn.org/stable/modules/tree.html',
  cv:'https://scikit-learn.org/stable/modules/cross_validation.html',
  bayes:'https://scikit-learn.org/stable/modules/naive_bayes.html',
  distance:'https://docs.scipy.org/doc/scipy/reference/generated/scipy.spatial.distance.mahalanobis.html',
  means:'https://theory.stanford.edu/~sergei/papers/kMeansPP-soda.pdf',
  hebb:'https://neuronaldynamics.epfl.ch/online/Ch19.S2.html'
 }
 const ref=q.page?({9:'cv',11:'bayes',13:'distance',15:'distance',17:'tree',23:'means'})[q.n]:
 [63,64].includes(q.n)?'tree':[168,170,171].includes(q.n)?'bayes':[5,6,11].includes(q.n)?'svm':q.n===275?'hebb':''
 return q.note?`<div class="notice"><b>${icon('triangle-alert')} ${q.note.startsWith('Прямое')?'Расхождение с лекцией':'Уточнение по теории'}</b>${q.note}
 ${ref?`<a href="${urls[ref]}" target="_blank" rel="noopener">${ref==='means'?'Статья о k-means++':ref==='distance'?'SciPy':ref==='hebb'?'Neuronal Dynamics · § 19.2':'scikit-learn'} ${icon('external-link')}</a>`:''}</div>`:''
}
function explanation(q){
 if(q.page)return `<div class="answer oralAnswer">
 <div class="line wrapRow">
 <div class="switch" role="group" aria-label="Объём ответа">
 ${btn('section:core','Ядро ответа','','aria-pressed="true"')}
 ${btn('section:reference','Теоретическая справка','','aria-pressed="false"')}
 </div>
 <a href="materials/answers.pdf#page=${q.page}" target="_blank" rel="noopener">PDF · стр. ${q.page} ${icon('external-link')}</a></div>
 <section data-part="core">
 <h3>Что написать в билете</h3>
 <article class="core">${q.core}</article>
 <div class="source">Рекомендуемый минимум по конспекту. ${q.missing?'Л03 не приложена. ':''}${q.note?btn('section:reference',icon('triangle-alert')+'Уточнение по теории','noteLink'):''}</div>
 </section>
 <section data-part="reference" hidden>
 <h3>Полный ответ из конспекта</h3>
 ${q.missing||q.extra||q.record?`<p class="source">${q.missing?'Л03 отсутствует среди приложенных презентаций. ':''}${q.record?'Расшифровки записей отдельно не приложены. ':''}${q.extra?'Пометки «доп.» в оригинале обозначают дополнения вне лекций.':''}</p>`:''}
 ${theory(q)}<article>${q.html}</article>
 ${btn('section:core',icon('arrow-left')+'К ядру ответа')}</section></div>`
 const ref=q.ref.replace('?','').split(' ').map(v=>'Л0'+v.replace('.',' · сл. ')).join(' / ')
 return `<div class="answer"><h3>Ответ по банку — ${label(q.value).toLowerCase()}</h3>
 ${q.uncertain?'<div class="notice">Ответ отмечен ⚠ в банке. Подтверждение по ключу Moodle не найдено.</div>':''}
 ${q.comment?`<p class="source">Пометка в банке ${safe(q.comment)}</p>`:''}
 <p>${q.why}</p>${theory(q)}
 <div class="source">${q.ref==='-'?'Прямого подтверждения в приложенных слайдах не найдено. Пояснение по теории.':q.ref.endsWith('?')?'Прямого ответа на слайдах не найдено. Близкий материал — '+ref:'См. '+ref}</div></div>`
}
const star=q=>tool('star:'+q.id,data.stars.includes(q.id)?'bookmark-check':'bookmark','Закладка',data.stars.includes(q.id))
function run(){
 const {ids,index,answers,finished}=current
 const q=byId[ids[index]],ok=answers[q.id],answered=ok!=null
 const count=Object.keys(answers).length
 const points=Object.values(answers).reduce((a,b)=>a+(b?1:-1),0)
 const isTest=ids.every(id=>!byId[id].page)
 const end=finished?index===ids.length-1:count===ids.length
 const nextButton=btn('next',(end?'К итогам':'Дальше')+icon('arrow-right'),'primary')
 main.innerHTML=`<div class="session">
 <div class="line wrapRow">${btn(finished?'summary':back,icon('arrow-left')+(finished?'К итогам':back==='bank'?'В банк':'К тренировкам'))}
 <span class="muted">${count} из ${ids.length} · ${isTest?'Счёт '+(points>0?'+':'')+points:'Выучено '+Object.values(answers).filter(Boolean).length}</span></div>
 <div class="line heading"><h2>${safe(current.name)}</h2><span>Вопрос ${index+1} / ${ids.length}</span></div>
 ${ids.length>1?`<div class="numbers">${ids.map((id,i)=>btn('jump:'+i,`${i+1}${id in answers?(answers[id]?' +':' −'):''}`,'num '+(id in answers?(answers[id]?'yes':'no'):'')+(i===index?' here':''))).join('')}</div>`:''}
 <section class="panel question">
 <div class="line"><small>${type(q)} №${q.n} · ${topics[q.topic][0]}</small>${star(q)}</div>
 <h2>${safe(q.title)}</h2>
 ${q.page?writing(q,answered,ok,nextButton):`<div class="choices">${[true,false].map((v,i)=>btn('answer:'+Number(v),icon(i?'x':'check')+label(v)+`<kbd>${i+1}</kbd>`,'choice '+(answered?(v===q.value?'yes':!ok?'no':''):''),answered?'disabled':'')).join('')}</div>
 ${answered?`<div class="line wrapRow feedback"><b class="${ok?'good':'bad'}">${ok?'Правильно · +1':'Ошибка · −1'} · Вы ответили «${label(ok===q.value)}»</b>
 <div class="row">${btn('explain',icon('book-open')+'Скрыть разбор','outline','aria-controls="detail" aria-expanded="true"')}${nextButton}</div></div>
 <div id="detail">${explanation(q)}</div>`:'<div class="hint">За правильный ответ +1, за ошибку −1</div>'}`}
 </section>
 <div class="line lower">${index>0?btn('jump:'+(index-1),icon('arrow-left')+'Назад'):'<span></span>'}
 ${!answered&&count<ids.length-1?btn('next','Пропустить'+icon('arrow-right')):''}</div></div>`
 const here=$('.here')
 if(here)here.parentElement.scrollTop=here.offsetTop>105?here.offsetTop-48:0
 if(q.page)setupPad(q,answered)
}
function writing(q,answered,ok,nextButton){
 const draft=current.drafts[q.id]??={lines:[],text:'',sheets:1}
 const reveal=draft.reveal||answered
 return `<section class="paper">
 <div class="line"><div class="tools">${tool('pen','pen-line','Ручка',true)}${tool('erase','eraser','Ластик')}${tool('undo','undo-2','Отменить штрих')}${tool('clear','trash-2','Очистить лист')}</div>${btn('paper',icon('plus')+'Лист')}</div>
 <div id="sheet"><canvas aria-label="Поле для рукописного ответа" id="pad"></canvas></div>
 <textarea placeholder="Можно также напечатать ответ…" aria-label="Печатный ответ" rows="2">${safe(draft.text)}</textarea></section>
 <div class="line wrapRow feedback">${btn('reveal',icon(reveal?'eye-off':'eye')+(reveal?'Скрыть ответ':'Посмотреть ответ'),'outline')}
 ${answered?`<b class="${ok?'good':'bad'}">${ok?'Выучено':'Повторить'}</b>${nextButton}`:'<span class="muted">Сверьте ответ и оцените себя</span>'}</div>
 <div id="detail" ${reveal?'':'hidden'}>${explanation(q)}
 ${!answered?`<div class="row self">${btn('mark:0',icon('rotate-ccw')+'Повторить','outline bad')}${btn('mark:1',icon('check')+'Знаю','primary')}</div>`:''}</div>`
}
function setupPad(q,answered){
 const canvas=$('#pad'), sheet=$('#sheet'), draft=current.drafts[q.id]
 const ctx=canvas.getContext('2d')
 let erase=false,line
 function draw(points){
  const [radius,x,y]=points
  ctx.globalCompositeOperation=radius<0?'destination-out':'source-over'
  ctx.strokeStyle='#263770'
  ctx.lineWidth=Math.abs(radius)
  ctx.lineCap=ctx.lineJoin='round'
  ctx.beginPath()
  ctx.moveTo(x,y)
  ctx.lineTo(x+.01,y)
  for(let i=3;i<points.length;i+=2)ctx.lineTo(points[i],points[i+1])
  ctx.stroke()
 }
 function redraw(){
  canvas.width=1800
  canvas.height=900*draft.sheets
  ctx.scale(2,2)
  draft.lines.forEach(draw)
 }
 redraw()
 function point(e){
  const r=canvas.getBoundingClientRect()
  return [Math.round((e.clientX-r.left)*900/r.width),Math.round((e.clientY-r.top)*450*draft.sheets/r.height)]
 }
 canvas.onpointerdown=e=>{
  if(line||e.button!==0)return
  canvas.setPointerCapture(e.pointerId)
  line=[erase?-28:2.6,...point(e)]
  draft.lines.push(line)
  draw(line)
 }
 canvas.onpointermove=e=>{
  if(!line||!canvas.hasPointerCapture(e.pointerId))return
  const p=point(e)
  draw([line[0],...line.slice(-2),...p])
  line.push(...p)
 }
 canvas.onlostpointercapture=()=>{line=null;save()}
 $('.paper textarea').oninput=e=>{draft.text=e.target.value;save()}
 for(const a of ['pen','erase','undo','clear','paper']){
  const b=$('[data-action="'+a+'"]')
  b.disabled=answered
  b.onclick=()=>{
   if(a==='pen'||a==='erase'){
    erase=a==='erase'
    canvas.style.cursor=erase?'cell':'crosshair'
    for(const k of ['pen','erase'])$('[data-action="'+k+'"]').classList.toggle('on',k===a)
    return
   }
   if(a==='clear'&&confirm('Очистить рукописный ответ?'))draft.lines=[]
   if(a==='undo')draft.lines.pop()
   if(a==='paper'){
    if(draft.sheets>=6)return toast('Доступно шесть листов на вопрос')
    draft.sheets++
   }
   redraw();save()
   if(a==='paper')sheet.scrollTop=sheet.scrollHeight
  }
 }
 if(answered){
  $('.paper textarea').readOnly=true
  canvas.style.pointerEvents='none'
 }
}
function help(){
 modal('Как заниматься',`<p>В билете 10 случайных утверждений без повторов. В марафоне все ${tests.length} идут по порядку. Выберите «Верно» или «Неверно» клавишами 1 и 2. Enter после ответа открывает следующий вопрос. Правильный ответ даёт +1, ошибка −1.</p>
 <p>В коллоквиуме два вопроса. Пишите мышью, пальцем или на клавиатуре. Откройте ответ и под ним нажмите «Знаю» или «Повторить». Просмотр сам по себе ничего не засчитывает.</p>
 <p>Нажмите «Все темы» на карточке билета и отметьте нужные темы. Вопросы выбираются случайно из их общего списка. Чтобы снять ограничение, в окне выбора нажмите «Все темы» и «Применить». Для каждого набора тем сохраняется свой билет.</p>
 <p>«Только невыученные» берёт вопросы без ответа и со статусом «Повторить». Число рядом с переключателем показывает, сколько их осталось. Если вопросов меньше размера билета, в него попадут все оставшиеся. Обычный билет и билет с фильтром сохраняются отдельно.</p>
 <p>Каждый вопрос учитывается один раз по последней оценке. Ошибка возвращает его в «Повторить». Сводный процент округляется вниз. Прогресс сохраняется в этом браузере.</p>
 <h3>Материалы</h3>
 <p>Оценки следуют исходному банку. Знак ⚠ означает, что авторы банка не нашли подтверждения по ключу. Разбор составлен отдельно. Кнопка с книгой в банке показывает разбор без изменения оценок. Ссылки на слайды относятся к презентациям Л01, Л02 и Л04–Л08. Л00, Л03 и записи к комплекту не приложены. Спорные формулировки отмечены в разборе.</p>
 <p><a href="materials/questions.md" download>Банк теста (MD)</a> · <a href="materials/answers.md" download>Конспект (MD)</a> · <a href="materials/answers.pdf" target="_blank" rel="noopener">Ответы (PDF)</a></p>`)
}
function transfer(upload){
 if(!upload){
  const link=document.createElement('a')
  link.download='mo-progress.json'
  link.href=URL.createObjectURL(new Blob([JSON.stringify({version:1,history:data.history,stars:data.stars})],{type:'application/json'}))
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),1000)
  return
 }
 const file=document.createElement('input')
 file.type='file';file.accept='.json'
 file.onchange=async()=>{
  try{
   const obj=JSON.parse(await file.files[0].text())
   if(obj.version!==1||!Array.isArray(obj.stars)||!obj.stars.every(id=>Object.hasOwn(byId,id))||
    !Object.entries(obj.history).every(([id,a])=>Object.hasOwn(byId,id)&&typeof a.ok==='boolean'&&Number.isInteger(a.attempts)&&Number.isInteger(a.hits)&&a.hits>=0&&a.hits<=a.attempts))throw Error()
   if(confirm('Заменить текущие оценки и закладки данными из файла? Незавершённые билеты будут закрыты.')){
    data={...initial(),history:obj.history,stars:obj.stars,dark:data.dark}
    save();stats();toast('Прогресс загружен')
   }
  }catch{toast('Не удалось открыть файл прогресса')}
 }
 file.click()
}
function show(view){
 dialog.close()
 screen=view;header()
 ;({home,bank,stats,run,summary})[view]()
 window.scrollTo(0,0)
}
document.addEventListener('click',e=>{
 const button=e.target.closest('[data-action]')
 if(!button)return
 e.preventDefault()
 const [a,v]=button.dataset.action.split(':')
 if(a==='section'){
  const box=button.closest('.oralAnswer')
  for(const section of box.querySelectorAll('[data-part]'))section.hidden=section.dataset.part!==v
  for(const tab of box.querySelectorAll('.switch button')){
   const selected=tab.dataset.action===button.dataset.action
   tab.setAttribute('aria-pressed',String(selected))
   if(selected)tab.focus({preventScroll:true})
  }
  if(!button.closest('.switch'))box.scrollIntoView({block:'start'})
  return
 }
 if(a==='bank')filter={}
 if(['home','stats','bank','summary'].includes(a))return show(a)
 if(a==='topic'||a==='filter'){filter={[a==='topic'?'topic':'status']:v};return show('bank')}
 if(a==='theme'){data.dark=!data.dark;save();header()}
 if(a==='help')help()
 if(a==='topics')return chooseTopics(v)
 if(a==='pending'){
  data.onlyPending??={}
  data.onlyPending[v]=!data.onlyPending[v]
  save()
  home()
  $('[data-action="pending:'+v+'"]').focus({preventScroll:true})
  return
 }
 if(a==='close')dialog.close()
 if(a==='go'||a==='new'){dialog.close();launch(v,a==='new')}
 if(a==='errors')start('focus',shuffle(errors(all)),'Работа над ошибками')
 if(a==='read'){
  const q=byId[v]
  modal(type(q)+' №'+q.n,'<h3>'+safe(q.title)+'</h3>'+explanation(q))
  dialog.scrollTop=0
 }
 if(a==='one')start('focus',[byId[v]],type(byId[v])+' №'+byId[v].n)
 if(a==='practice')start('focus',shuffle(matches.filter(q=>q.id.startsWith(v))),topics[filter.topic]?.[0]||'Выбранные вопросы')
 if(a==='jump')jump(+v)
 if(a==='next')next()
 if(a==='answer')grade(byId[current.ids[current.index]].value===!!+v)
 if(a==='mark'){grade(!!+v);window.scrollTo(0,0)}
 if(a==='retry')start('focus',current.ids.filter(id=>!current.answers[id]).map(id=>byId[id]),'Работа над ошибками')
 if(a==='again')active==='focus'?start('focus',shuffle(current.ids.map(id=>byId[id])),current.name):launch(active)
 if(a==='explain'||a==='reveal'){
  const detail=$('#detail')
  detail.hidden=!detail.hidden
  if(a==='explain'){
   button.setAttribute('aria-expanded',String(!detail.hidden))
   button.innerHTML=icon('book-open')+(detail.hidden?'Разбор ответа':'Скрыть разбор')
  }
  if(a==='reveal'){
   if(!detail.hidden)detail.querySelector('.switch button').click()
   current.drafts[current.ids[current.index]].reveal=!detail.hidden
   button.innerHTML=icon(detail.hidden?'eye':'eye-off')+(detail.hidden?'Посмотреть ответ':'Скрыть ответ')
   save()
  }
  if(!detail.hidden)button.scrollIntoView({block:'start'})
 }
 if(a==='star'){
  data.stars=data.stars.includes(v)?data.stars.filter(id=>id!==v):[...data.stars,v]
  save();button.outerHTML=star(byId[v])
 }
 if(a==='export'||a==='import')transfer(a==='import')
 if(a==='reset'&&confirm('Удалить все оценки, закладки и черновики в этом браузере?')){
  data={...initial(),dark:data.dark};save();show('stats')
 }
})
document.addEventListener('keydown',e=>{
 if(screen!=='run'||dialog.open||e.target.matches('textarea,input,select')||e.ctrlKey||e.altKey||e.metaKey||e.repeat)return
 if(e.key==='1'||e.key==='2')$('.choice:nth-child('+e.key+')')?.click()
 if(e.key==='Enter'&&current.ids[current.index] in current.answers&&!e.target.matches('button')){
  e.preventDefault();next()
 }
})
show('home')


