(() => {
  const STORAGE_KEY = "roadmap-ege.diagnostic.v1";
  const LEVELS = { B:{short:"Б",name:"Базовый",className:"base"}, P:{short:"П",name:"Повышенный",className:"raised"}, V:{short:"В",name:"Высокий",className:"high"} };
  const STATUSES = [
    {value:"not_studied",label:"Не изучал(а)",category:"С нуля"},
    {value:"studied",label:"Знаю теорию, но сам(а) не решаю",category:"Сложно"},
    {value:"inconsistent",label:"Решаю, но часто ошибаюсь",category:"Средне"},
    {value:"confident",label:"Решаю самостоятельно",category:"Легко"}
  ];
  const CATEGORY_ORDER = [
    {key:"not_studied",title:"С нуля",description:"Тему ещё нужно изучить",tone:"red"},
    {key:"studied",title:"Сложно",description:"Теория знакома, но нужна отработка",tone:"amber"},
    {key:"inconsistent",title:"Средне",description:"База есть — нужна практика",tone:"blue"},
    {key:"confident",title:"Легко",description:"Решается самостоятельно",tone:"green"}
  ];
  let subjects=[],answers={},activeSubject="informatics",activeLevel="all",hasSubmitted=false;
  const $=id=>document.getElementById(id);
  const escapeHtml=value=>String(value).replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
  const allTasks=()=>subjects.flatMap(subject=>subject.tasks.map(task=>({id:subject.id+"-"+task[0],subject,number:task[0],title:task[1],level:task[2]})));
  const currentSubject=()=>subjects.find(subject=>subject.id===activeSubject);
  const subjectAnswered=subject=>subject.tasks.filter(task=>answers[subject.id+"-"+task[0]]).length;
  const setText=(id,value)=>{const el=$(id);if(el)el.textContent=value;};
  function loadSavedAnswers(){
    try{const saved=JSON.parse(localStorage.getItem(STORAGE_KEY)||"{}");if(saved&&saved.answers&&typeof saved.answers==="object")answers=saved.answers;hasSubmitted=saved&&saved.hasSubmitted===true;}
    catch(error){console.warn("Не удалось прочитать ответы диагностики:",error);answers={};}
  }
  function save(){
    try{localStorage.setItem(STORAGE_KEY,JSON.stringify({version:1,answers,hasSubmitted,savedAt:new Date().toISOString()}));document.querySelector(".save-indicator")?.classList.remove("save-error");}
    catch(error){console.warn("Не удалось сохранить ответы:",error);document.querySelector(".save-indicator")?.classList.add("save-error");}
  }
  function renderSubjectTabs(){
    document.querySelectorAll("[data-subject]").forEach(button=>{
      const active=button.dataset.subject===activeSubject;button.classList.toggle("active",active);button.setAttribute("aria-selected",active?"true":"false");
      const subject=subjects.find(item=>item.id===button.dataset.subject),count=button.querySelector(".subject-progress");
      if(subject&&count)count.textContent=subjectAnswered(subject)+"/"+subject.tasksCount;
    });
  }
  function visibleTasks(){const subject=currentSubject();return subject?subject.tasks.filter(task=>activeLevel==="all"||task[2]===activeLevel):[];}
  function renderOverview(){
    const tasks=allTasks(),total=tasks.length,answered=tasks.filter(task=>answers[task.id]).length;
    const confident=tasks.filter(task=>answers[task.id]==="confident").length;
    const practice=tasks.filter(task=>answers[task.id]==="inconsistent"||answers[task.id]==="studied").length;
    const fromZero=tasks.filter(task=>answers[task.id]==="not_studied").length,percent=total?Math.round(answered/total*100):0;
    setText("answeredTotal",answered);setText("readyCount",confident);setText("practiceCount",practice);setText("newCount",fromZero);
    setText("overallPercent",percent+"%");setText("overallProgressText",answered===0?"Пока не отмечено ни одного задания":answered===total?"Все задания оценены":"Осталось оценить "+(total-answered)+" заданий");
    $("overallProgressFill").style.width=percent+"%";
    subjects.forEach(subject=>{const el=$("tabCount-"+subject.id);if(el)el.textContent=subjectAnswered(subject)+"/"+subject.tasksCount;});
    const subject=currentSubject();
    if(subject){const count=subjectAnswered(subject);setText("subjectTitle",subject.name);setText("subjectExamMeta",subject.tasksCount+" заданий · "+subject.primaryPoints+" первичных баллов · "+subject.durationMinutes+" минут");setText("subjectProgressText",count+" из "+subject.tasksCount);$("subjectProgressFill").style.width=Math.round(count/subject.tasksCount*100)+"%";}
    renderSubjectTabs();$("showResultButton").disabled=answered===0;
    setText("actionHintTitle",answered===total?"Диагностика заполнена":"Отмечено "+answered+" из "+total);
    setText("actionHintText",answered===total?"Можно сформировать итоговую карту сложности.":"Можешь продолжить позже — ответы останутся в браузере.");
    setText("visibleTaskCount","Показано "+visibleTasks().length+" заданий");
  }
  function renderTasks(){
    const subject=currentSubject(),grid=$("taskGrid");if(!subject||!grid)return;
    const options='<option value="">Выбери свой уровень</option>'+STATUSES.map(s=>'<option value="'+s.value+'">'+escapeHtml(s.label)+'</option>').join("");
    const tasks=subject.tasks.map(task=>({id:subject.id+"-"+task[0],number:task[0],title:task[1],level:task[2]})).filter(task=>activeLevel==="all"||task.level===activeLevel);
    if(!tasks.length){grid.innerHTML='<div class="empty-state">В этом фильтре пока нет заданий.</div>';return;}
    grid.innerHTML=tasks.map(task=>{
      const level=LEVELS[task.level],selected=answers[task.id]||"",status=STATUSES.find(item=>item.value===selected);
      const htmlOptions=options.replace('<option value="'+selected+'">','<option value="'+selected+'" selected>');
      return '<article class="task-card '+(selected?"is-rated":"")+'" data-task-card="'+task.id+'">'+
        '<div class="task-card-top"><span class="task-number">№ '+task.number+'</span><span class="official-level '+level.className+'" title="Официальный уровень сложности по ФИПИ">'+level.short+' · '+level.name+'</span></div>'+
        '<div class="task-title">'+escapeHtml(task.title)+'</div><label class="answer-label" for="answer-'+task.id+'">ТВОЙ ТЕКУЩИЙ УРОВЕНЬ</label>'+
        '<select class="answer-select '+(selected?"has-value status-"+selected:"")+'" id="answer-'+task.id+'" data-answer-id="'+task.id+'" aria-label="Текущий уровень задания '+task.number+'">'+htmlOptions+'</select>'+
        (status?'<div class="personal-level"><span class="personal-level-dot '+status.value+'"></span>Личная оценка: <strong>'+status.category+'</strong></div>':'<div class="personal-level placeholder">Личная сложность появится после ответа</div>')+'</article>';
    }).join("");
    grid.querySelectorAll("[data-answer-id]").forEach(select=>select.addEventListener("change",()=>{
      const id=select.dataset.answerId;if(select.value)answers[id]=select.value;else delete answers[id];
      save();renderTasks();renderOverview();if(hasSubmitted)renderResult();
    }));
  }
  function renderResult(){
    const result=$("diagnosticResult");if(!result||!hasSubmitted)return;
    const tasks=allTasks(),assessed=tasks.filter(task=>answers[task.id]),missing=tasks.length-assessed.length;
    const groups=CATEGORY_ORDER.map(category=>({...category,tasks:assessed.filter(task=>answers[task.id]===category.key)}));
    $("resultGrid").innerHTML=groups.map(group=>'<article class="result-card '+group.tone+'"><div class="result-card-top"><span>'+escapeHtml(group.title)+'</span><strong>'+group.tasks.length+'</strong></div><p>'+escapeHtml(group.description)+'</p><div class="result-subject-counts">'+subjects.map(subject=>'<span>'+escapeHtml(subject.shortName)+' <b>'+group.tasks.filter(task=>task.subject.id===subject.id).length+'</b></span>').join("")+'</div></article>').join("");
    const priority=groups.filter(group=>group.key==="not_studied"||group.key==="studied").flatMap(group=>group.tasks.map(task=>({...task,personalCategory:group.title,personalTone:group.tone}))).sort((a,b)=>{
      const x=a.personalCategory==="С нуля"?0:1,y=b.personalCategory==="С нуля"?0:1;
      return x-y||a.subject.id.localeCompare(b.subject.id)||a.number-b.number;
    });
    setText("priorityCount",priority.length+" тем");
    $("priorityList").innerHTML=priority.length?priority.slice(0,12).map(task=>'<div class="priority-row"><span class="priority-number">'+task.number+'</span><div class="priority-copy"><strong>'+escapeHtml(task.title)+'</strong><span>'+escapeHtml(task.subject.name)+'</span></div><span class="priority-status '+task.personalTone+'">'+escapeHtml(task.personalCategory)+'</span></div>').join(""):'<div class="priority-empty">Пока нет заданий, отмеченных как «С нуля» или «Сложно». Проверь, не завысил ли ты себе оценку.</div>';
    setText("resultSubtitle","Оценено "+assessed.length+" из "+tasks.length+" заданий. Личная сложность определена по твоей самооценке.");
    setText("resultCompleteness",missing?"ПРЕДВАРИТЕЛЬНО · "+missing+" НЕ ОЦЕНЕНО":"ВСЕ 73 ЗАДАНИЯ ОЦЕНЕНЫ");
    result.classList.toggle("is-preliminary",Boolean(missing));result.hidden=false;
  }
  function switchSubject(id){
    if(!subjects.some(subject=>subject.id===id))return;activeSubject=id;activeLevel="all";
    document.querySelectorAll("[data-level]").forEach(button=>button.classList.toggle("active",button.dataset.level==="all"));
    renderSubjectTabs();renderTasks();renderOverview();
  }
  function bindEvents(){
    $("subjectTabs").addEventListener("click",event=>{const button=event.target.closest("[data-subject]");if(button)switchSubject(button.dataset.subject);});
    document.querySelectorAll("[data-level]").forEach(button=>button.addEventListener("click",()=>{
      activeLevel=button.dataset.level;document.querySelectorAll("[data-level]").forEach(item=>item.classList.toggle("active",item===button));renderTasks();renderOverview();
    }));
    $("showResultButton").addEventListener("click",()=>{hasSubmitted=true;save();renderResult();$("diagnosticResult").scrollIntoView({behavior:"smooth",block:"start"});});
    $("backToTestButton").addEventListener("click",()=>{$("diagnostic").scrollIntoView({behavior:"smooth",block:"start"});$("diagnosticResult").hidden=true;});
    window.addEventListener("storage",event=>{if(event.key===STORAGE_KEY){loadSavedAnswers();renderTasks();renderOverview();if(hasSubmitted)renderResult();}});
  }
  async function init(){
    try{
      const response=await fetch("/js/ege-tasks-2027.json",{cache:"no-store"});
      if(!response.ok)throw new Error("Не удалось загрузить список заданий (HTTP "+response.status+").");
      const payload=await response.json();if(!payload||!Array.isArray(payload.subjects))throw new Error("Файл заданий имеет неверный формат.");
      subjects=payload.subjects;const expected={informatics:27,russian:27,math:19};
      for(const [id,count] of Object.entries(expected)){const subject=subjects.find(item=>item.id===id);if(!subject||subject.tasks.length!==count)throw new Error("Неверное количество заданий в списке: "+id);}
      loadSavedAnswers();bindEvents();renderTasks();renderOverview();if(hasSubmitted)renderResult();
    }catch(error){console.error("Не удалось запустить диагностику ЕГЭ:",error);$("taskGrid").innerHTML='<div class="load-error"><strong>Не удалось загрузить тест.</strong><span>'+escapeHtml(error.message)+'</span><button type="button" onclick="location.reload()">Перезагрузить страницу</button></div>';}
  }
  document.addEventListener("DOMContentLoaded",init);
})();
