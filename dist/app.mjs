import {q,matrix,operate,nextMove,solution,notation,lessons,generate} from './math.mjs';

const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const state={mode:'learn',previousMode:'learn',lesson:0,level:'first',original:matrix(lessons[0].a),a:matrix(lessons[0].a),history:[],completed:new Set(),op:null,hints:0,pending:null,feedback:'',error:false};
state.op=nextMove(state.a);
const rows=()=>state.a.length;
const cols=()=>state.a[0].length;
const variables=()=>['x','y','z'].slice(0,cols()-1);
const num=v=>{const s=String(v);return s.includes('/')?`<span class="fraction" aria-label="${esc(s.replace('/',' over '))}"><span>${esc(s.split('/')[0])}</span><span>${esc(s.split('/')[1])}</span></span>`:esc(s).replace('-','−');};
const safeOp=op=>({type:op.type,target:op.target,...(op.source===undefined?{}:{source:op.source}),...(op.factor===undefined?{}:{factor:String(op.factor)})});
const defaultOp=()=>{const op=nextMove(state.a);return op?safeOp(op):{type:'add',target:0,source:1,factor:'1'};};

function equation(row){
  let result='';
  variables().forEach((v,j)=>{const n=row[j];if(n.zero)return;const abs=n.n<0n?n.neg():n;result+=(result?(n.n<0n?' − ':' + '):(n.n<0n?'−':''))+(abs.eq(1)?'':String(abs))+v;});
  return `${result||'0'} = ${row.at(-1)}`;
}
function matrixHTML(){
  const next=nextMove(state.a),done=!next;
  return `<div class="matrix-layout" style="--cols:${cols()}"><div class="row-labels" aria-hidden="true">${state.a.map((_,i)=>`<span>R${i+1}</span>`).join('')}</div><div class="column-labels" aria-hidden="true">${[...variables(),'='].map(v=>`<span>${v}</span>`).join('')}</div><div class="matrix" role="table" aria-label="Current augmented matrix">${state.a.map((r,i)=>r.map((v,j)=>`<span role="cell" aria-label="Row ${i+1}, ${j===cols()-1?'constant':variables()[j]}: ${esc(v)}" class="cell ${j===cols()-1?'constant':''} ${v.zero?'zero':''} ${next&&i===(next.type==='add'?next.source:next.target)&&j===next.col?'pivot':''} ${next&&next.type==='add'&&i===next.target&&j===next.col?'target':''}">${num(v)}</span>`).join('')).join('')}</div></div>`;
}
function nav(){
  document.querySelectorAll('[data-mode]').forEach(b=>{const active=b.dataset.mode===state.mode;b.classList.toggle('active',active);if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});
  $('#lesson-nav').innerHTML=state.mode==='learn'?`<p class="tiny-label nav-caption">YOUR LEARNING PATH</p><div class="lesson-list">${lessons.map((l,i)=>`<button class="lesson-button ${i===state.lesson?'selected':''}" data-lesson="${i}" ${i===state.lesson?'aria-current="step"':''}><span class="lesson-num ${state.completed.has(i)?'done':''}">${state.completed.has(i)?'✓':String(i+1).padStart(2,'0')}</span><span>${esc(l.name)}</span></button>`).join('')}</div><label class="mobile-course">Lesson<select id="mobile-lesson">${lessons.map((l,i)=>`<option value="${i}" ${i===state.lesson?'selected':''}>${i+1}. ${esc(l.name)}</option>`).join('')}</select></label>`:'';
  document.querySelectorAll('[data-lesson]').forEach(b=>b.onclick=()=>startLesson(Number(b.dataset.lesson)));
  if($('#mobile-lesson'))$('#mobile-lesson').onchange=e=>startLesson(Number(e.target.value));
}
function coach(){
  const n=nextMove(state.a),practice=state.mode==='practice';
  if(!n)return `<div class="coach"><span class="tiny-label">✓ REDUCED ROW ECHELON FORM</span><h2>You made it.</h2><p>Every pivot is 1, and each pivot column is zero everywhere else. Now read what the rows tell you.</p></div>`;
  const title=n.type==='swap'?'Bring a pivot into place.':n.type==='scale'?'Make that pivot a 1.':'Make the other entry zero.';
  const content=practice&&state.hints===0?`<h2>Your move.</h2><p>Find the next pivot, make it 1, then clear its column. Any valid row operation is allowed.</p><button class="secondary" id="hint">Give me a hint</button>`:`<h2>${title}</h2><p>${esc(n.why)}</p>${!practice||state.hints>=2?`<div class="move-example">${esc(notation(n))}</div><button class="secondary" id="use-hint">Use this move</button>`:`<button class="secondary" id="hint">Show a suggested move</button>`}${!practice?'<button class="text-button" id="demo">Show this step & explain</button>':''}`;
  return `<div class="coach"><span class="tiny-label">✦ ${practice?'A HINT WHEN YOU NEED IT':'YOUR ROW COACH'}</span>${content}</div><div class="goal-note"><h3>What you’re working toward</h3><p>${state.level==='infinite'||state.level==='none'?'Look for zero rows or contradictions.':'For a unique solution, each row should describe just one variable.'}</p><div class="mini-goal">${cols()===3?'[ 1  0 │ x ]\n[ 0  1 │ y ]':'[ 1  0  0 │ x ]\n[ 0  1  0 │ y ]\n[ 0  0  1 │ z ]'}</div></div>`;
}
function editor(){
  const op=state.op,options=i=>state.a.map((_,j)=>`<option value="${j}" ${i===j?'selected':''}>Row ${j+1}</option>`).join('');
  return `<section class="card editor" aria-label="Row operation builder"><div class="section-title"><h2>Make your move</h2><span>Three moves. That’s all you need.</span></div><div class="operation-tabs" aria-label="Operation type">${[['add','Add a row multiple'],['scale','Scale'],['swap','Swap']].map(([type,text])=>`<button data-operation="${type}" class="${op.type===type?'selected':''}" aria-pressed="${op.type===type}">${text}</button>`).join('')}</div><form id="operation-form"><div class="row-fields"><label>${op.type==='swap'?'First row':'Change this row'}<select name="target" id="target">${options(op.target)}</select></label>${op.type!=='swap'?`<label>Multiplier<input id="factor" name="factor" value="${esc(op.factor||'1')}" placeholder="e.g. -2 or 1/3" autocomplete="off" spellcheck="false" maxlength="32" required></label>`:''}${op.type!=='scale'?`<label>${op.type==='swap'?'Second row':'Using this row'}<select name="source" id="source">${options(op.source??1)}</select></label>`:''}</div><div class="formula-preview" id="formula" aria-live="polite">${esc(notation(op))}</div><div class="editor-actions"><button class="text-button" type="button" id="undo" ${state.history.length?'':'disabled'}>↶ Undo</button><button class="primary" type="submit">${state.mode==='practice'?'Predict the result →':'Apply row operation →'}</button></div></form><div id="prediction-area">${state.pending?predictionHTML():''}</div><div id="feedback" class="feedback ${state.error?'error':''}" role="status">${state.feedback}</div></section>`;
}
function predictionHTML(){
  const op=state.pending.op,targets=op.type==='swap'?[op.target,op.source]:[op.target];
  return `<form class="prediction" id="prediction-form"><h3>What will the new ${targets.length===1?`row ${op.target+1}`:'rows'} be?</h3><p>Calculate every entry, including the constant. Equivalent fractions count as correct.</p>${targets.map(t=>`<div class="answer-row">${Array.from({length:cols()},(_,j)=>`<label>R${t+1} · ${j===cols()-1?'constant':variables()[j]}<input name="a-${t}-${j}" aria-label="New row ${t+1}, ${j===cols()-1?'constant':variables()[j]}" autocomplete="off" spellcheck="false" placeholder="?" maxlength="32" required></label>`).join('')}</div>`).join('')}<button class="primary" type="submit">Check & apply</button><button class="text-button" type="button" id="cancel-prediction">Cancel</button></form>`;
}
function practiceSetup(){return `<div class="practice-setup"><label>Choose your practice<select id="level">${[['first','2 × 2 · Whole numbers'],['fractions','2 × 2 · Fractions'],['swap','2 × 2 · Row swaps'],['three','3 × 3 · Three variables'],['infinite','Infinitely many solutions'],['none','No solution']].map(([v,t])=>`<option value="${v}" ${v===state.level?'selected':''}>${t}</option>`).join('')}</select></label><button class="secondary" id="new-problem">New problem ↗</button></div><details class="custom-box"><summary>Have your own problem? Enter a matrix</summary><p>Enter the coefficients in order, followed by the constant. For x + 2y = 5, enter 1, 2, 5.</p><label>Size<select id="custom-size"><option value="2">2 equations, 2 variables</option><option value="3">3 equations, 3 variables</option></select></label><form id="custom-form"><div id="custom-grid"></div><button class="secondary" type="submit">Practice this matrix</button><p id="custom-error" role="status"></p></form></details>`;}
function success(){
  const s=solution(state.a),title=s.kind==='unique'?'Solved. Each variable stands alone.':s.kind==='infinite'?'Reduced. A variable is free.':'Reduced. These equations contradict.';
  const why=s.kind==='unique'?'The last column is your answer. Substituting these values into every original equation gives the original constants.':s.kind==='infinite'?'A zero row is true for every value. With fewer pivots than variables and no contradiction, infinitely many solutions remain.':'The row with zero coefficients and a nonzero constant cannot be true. No values satisfy all the original equations.';
  return `<section class="success-panel" aria-live="polite"><span class="tiny-label">✓ EXERCISE COMPLETE</span><h2 style="margin-top:14px">${title}</h2><div class="solution-lines">${s.lines.map(l=>`<div>${esc(l)}</div>`).join('')}</div><p>${why}</p><button class="text-button" id="undo" ${state.history.length?'':'disabled'}>↶ Undo last move</button><button class="primary" id="next-exercise">${state.mode==='learn'?(state.lesson<lessons.length-1?'Next lesson →':'Try independent practice →'):'Another problem →'}</button></section>`;
}
function render(){
  nav();
  if(state.mode==='reference'){renderReference();return;}
  const learn=state.mode==='learn',l=lessons[state.lesson],done=!nextMove(state.a);
  $('#workspace').innerHTML=`<div class="page-heading"><div><p class="eyebrow">${learn?`LESSON ${String(state.lesson+1).padStart(2,'0')} / ${String(lessons.length).padStart(2,'0')}`:'INDEPENDENT PRACTICE'}</p><h1>${learn?l.title:'Think it through. Row by row.'}</h1><p class="lead">${learn?l.intro:'Choose a move, predict the resulting row, and check your work. Use a hint whenever you need one.'}</p></div>${learn?`<span class="lesson-badge">${esc(l.topic)}</span>`:''}</div>${learn?'':practiceSetup()}<div class="exercise-grid"><div class="work-column"><section class="card matrix-card"><div class="card-head"><h2>Your augmented matrix</h2><span class="step-count">${String(state.history.length).padStart(2,'0')} ${state.history.length===1?'move':'moves'}</span></div><div class="equations" aria-label="Original system of equations">${state.original.map(r=>`<span class="equation">${esc(equation(r))}</span>`).join('')}</div><div class="matrix-area">${matrixHTML()}</div><div class="matrix-legend">${done?'<span class="completion-label">✓ In reduced row echelon form</span>':'<span><i class="key"></i>Pivot position</span><span><i class="key target"></i>Entry to clear</span>'}</div><div class="matrix-footer"><span>${cols()-1} variables · ${rows()} equations</span><button class="text-button" id="restart">↺ Restart</button></div></section>${done?success():editor()}${state.history.length?`<details class="history" open><summary>Your working · ${state.history.length} ${state.history.length===1?'move':'moves'}</summary><ol>${state.history.map((h,i)=>`<li><span>${String(i+1).padStart(2,'0')}</span><span>${esc(notation(h.op))}</span></li>`).join('')}</ol></details>`:''}</div><aside class="coach-column" aria-label="Guidance">${coach()}</aside></div>`;
  bind();
}
function message(text,error=false,html=false){state.feedback=html?text:esc(text);state.error=error;const el=$('#feedback');if(el){el.className=`feedback ${error?'error':''}`;el.innerHTML=state.feedback;}}
function readOp(){return {type:state.op.type,target:Number($('#target').value),...($('#source')?{source:Number($('#source').value)}:{}),...($('#factor')?{factor:$('#factor').value}:{})};}
function bindPrediction(){
  if(!$('#prediction-form'))return;
  $('#cancel-prediction').onclick=()=>{state.pending=null;$('#prediction-area').innerHTML='';};
  $('#prediction-form').onsubmit=e=>{
    e.preventDefault();const {op,result}=state.pending;let errors=[];
    const fields=[...e.target.querySelectorAll('input')];
    for(const field of fields){const [,i,j]=field.name.split('-').map(Number);try{const good=q(field.value).eq(result[i][j]);field.setAttribute('aria-invalid',String(!good));if(!good)errors.push(field);}catch{field.setAttribute('aria-invalid','true');errors.push(field);}}
    if(errors.length){message(`${errors.length===1?'One entry needs':'A few entries need'} another look. ${op.type==='add'?`For each column: old R${op.target+1} entry + (${op.factor}) × R${op.source+1} entry. Watch the signs and include the constant.`:op.type==='scale'?`Multiply every entry by ${op.factor}, including the constant.`:'The two whole rows trade places; their values do not change.'}`,true);errors[0].focus();return;}
    apply(op,true);
  };
}
function bind(){
  $('#restart').onclick=()=>restart();
  if($('#next-exercise'))$('#next-exercise').onclick=()=>state.mode==='learn'?(state.lesson<lessons.length-1?startLesson(state.lesson+1):switchMode('practice')):newProblem();
  if($('#undo'))$('#undo').onclick=()=>undo();
  if($('#hint'))$('#hint').onclick=()=>{state.hints++;$('.coach-column').innerHTML=coach();bindCoach();};
  bindCoach();
  document.querySelectorAll('[data-operation]').forEach(b=>b.onclick=()=>{state.op={type:b.dataset.operation,target:state.op.target,source:state.op.source??(state.op.target===0?1:0),factor:state.op.factor||'1'};state.pending=null;state.feedback='';render();$(`[data-operation="${state.op.type}"]`).focus();});
  if($('#operation-form')){
    $('#operation-form').onsubmit=e=>{e.preventDefault();try{state.op=readOp();const result=operate(state.a,state.op);if(state.mode==='practice'){state.pending={op:{...state.op},result};$('#prediction-area').innerHTML=predictionHTML();message('');bindPrediction();$('#prediction-form input').focus();}else apply(state.op,false);}catch(err){message(err.message,true);}};
    $('#operation-form').oninput=()=>{state.op=readOp();state.pending=null;$('#prediction-area').innerHTML='';try{$('#formula').textContent=notation(state.op);}catch{$('#formula').textContent='Enter a multiplier to see your move.';}};
  }
  bindPrediction();
  if($('#new-problem')){
    $('#new-problem').onclick=()=>newProblem();
    $('#level').onchange=e=>{state.level=e.target.value;newProblem();};
    $('#custom-size').onchange=renderCustom;
    renderCustom();
    $('#custom-form').onsubmit=e=>{e.preventDefault();try{const n=Number($('#custom-size').value),inputs=[...$('#custom-grid').querySelectorAll('input')];const a=Array.from({length:n},(_,i)=>Array.from({length:n+1},(_,j)=>q(inputs[i*(n+1)+j].value)));load(a);render();}catch(err){$('#custom-error').textContent=err.message;}};
  }
}
function bindCoach(){
  if($('#use-hint'))$('#use-hint').onclick=()=>{state.op=defaultOp();state.pending=null;state.feedback='';render();$('#target')?.focus();};
  if($('#demo'))$('#demo').onclick=()=>{try{apply(nextMove(state.a),false);}catch(err){message(err.message,true);}};
  if($('#hint'))$('#hint').onclick=()=>{state.hints++;$('.coach-column').innerHTML=coach();bindCoach();};
}
function renderCustom(){
  const n=Number($('#custom-size').value);
  $('#custom-grid').className='custom-grid';$('#custom-grid').style.setProperty('--cols',n+1);
  $('#custom-grid').innerHTML=Array.from({length:n},(_,i)=>Array.from({length:n+1},(_,j)=>`<label>R${i+1} · ${j===n?'constant':['x','y','z'][j]}<input aria-label="Custom row ${i+1}, ${j===n?'constant':['x','y','z'][j]}" value="${j===n?i+1:i===j?1:0}" required maxlength="32" autocomplete="off"></label>`).join('')).join('');
}
function explanation(before,after,op){
  const names=[...variables(),'constant'];
  if(op.type==='swap')return `Rows ${op.target+1} and ${op.source+1} traded places. Swapping their order leaves the system’s solutions unchanged.`;
  return names.map((v,j)=>`${v}: ${op.type==='scale'?`(${before[op.target][j]}) × (${op.factor})`:`(${before[op.target][j]}) + (${op.factor}) × (${before[op.source][j]})`} = ${after[op.target][j]}`).join('\n');
}
function apply(op,checked){
  if(!op)throw Error('This matrix is already reduced.');
  if(state.history.length>=100)throw Error('You have reached 100 moves. Undo a few moves or restart this exercise.');
  const before=state.a,after=operate(before,op);
  state.history.push({before:before.map(r=>[...r]),op:safeOp(op)});state.a=after;state.pending=null;state.hints=0;
  state.feedback=`<strong>${checked?'Correct.':'Move applied.'}</strong> ${esc(notation(op))}<div class="arithmetic">${esc(explanation(before,after,op)).replaceAll('\n','<br>')}</div>`;state.error=false;
  if(!nextMove(state.a)&&state.mode==='learn')state.completed.add(state.lesson);
  state.op=defaultOp();render();
}
function load(a){state.original=a.map(r=>[...r]);state.a=a.map(r=>[...r]);state.history=[];state.pending=null;state.hints=0;state.feedback='';state.error=false;state.op=defaultOp();}
function startLesson(i){if(!Number.isInteger(i)||i<0||i>=lessons.length)throw Error('Choose a lesson from 1 to 7.');state.mode='learn';state.lesson=i;state.level=lessons[i].key;load(matrix(lessons[i].a));render();}
function newProblem(){load(generate(state.level));render();}
function restart(){load(state.original);render();}
function undo(){const h=state.history.pop();if(!h)return;state.a=h.before;state.op=safeOp(h.op);state.pending=null;state.feedback='Last move undone. You can try a different operation.';state.error=false;state.hints=0;render();}
function switchMode(mode){if(!['learn','practice','reference'].includes(mode))throw Error('Choose Learn, Practice, or Field notes.');const old=state.mode==='reference'?state.previousMode:state.mode;if(mode==='reference')state.previousMode=old;state.mode=mode;if(mode==='practice'&&old!=='practice'){if(state.level==='scale')state.level='first';load(generate(state.level));}else if(mode==='learn'&&old!=='learn'){state.level=lessons[state.lesson].key;load(matrix(lessons[state.lesson].a));}render();}

function renderReference(){
  $('#workspace').innerHTML=`<div class="reference"><div class="reference-intro"><p class="eyebrow">KEEP THESE CLOSE</p><h1>Your field notes.</h1><p class="lead">The method, the moves, and what the answers mean.</p></div><section class="card note-card"><h2>First: what is a matrix?</h2><p>A matrix is a tidy way to write the numbers from a system of equations. Each row is one equation. Each variable gets a column. The column after the divider holds the constants.</p><div class="step-line"><p><code>x + y = 5</code> becomes <code>[ 1  1 | 5 ]</code><br><code>2x − y = 1</code> becomes <code>[ 2 −1 | 1 ]</code></p></div><p>The divider acts like the equals sign. A missing variable has a coefficient of 0.</p></section><section class="card note-card"><h2>Three legal row operations</h2><ol><li><strong>Swap:</strong> exchange two complete rows. <code>R₁ ↔ R₂</code></li><li><strong>Scale:</strong> multiply every entry of a row by the same <strong>nonzero</strong> number. Dividing by 2 is multiplying by 1/2.</li><li><strong>Add a row multiple:</strong> replace one row with itself plus a multiple of a <strong>different</strong> row. <code>R₂ ← R₂ + (−2) × R₁</code> changes only R₂. Use the old row values for every column.</li></ol><p>These operations are reversible, so the solutions stay the same. Always include the constant. Never multiply a row by zero.</p></section><section class="card note-card"><h2>The Gauss–Jordan recipe</h2><ol><li>Start at the leftmost column and the top available row.</li><li>Find a nonzero entry in that column at or below your row. Swap it into place if needed. If none exists, skip the column.</li><li>Make that entry (the <strong>pivot</strong>) equal to 1 by scaling its row.</li><li>Use that row to make every other entry in its column 0, both <strong>above and below</strong>.</li><li>Move one row down and one column right. Repeat.</li></ol><p>Finish with any all-zero rows at the bottom. Pivot positions step to the right as you go down. This is <strong>reduced row echelon form (RREF)</strong>. Gaussian elimination stops at echelon form and then uses back substitution; Gauss–Jordan keeps clearing above the pivots too.</p></section><div class="reference-grid"><section class="card note-card"><h2>One solution</h2><p>Every variable has a pivot and there is no contradiction.</p><p><code>[ 1 0 | 2 ]</code><br><code>[ 0 1 | 3 ]</code></p><p>This means <strong>x = 2, y = 3</strong>.</p></section><section class="card note-card"><h2>Infinitely many</h2><p>No contradiction, but at least one variable is free.</p><p><code>[ 1 2 | 5 ]</code><br><code>[ 0 0 | 0 ]</code></p><p>Let y be any real number. Then <strong>x = 5 − 2y</strong>.</p></section></div><section class="card note-card"><h2>No solution</h2><p><code>[ 0 0 | 1 ]</code> means <strong>0 = 1</strong>. That is impossible. A zero coefficient row with any nonzero constant means the system has no solution.</p></section><section class="card note-card"><h2>Signs and fractions, without the guesswork</h2><p>To clear an entry of −3 using a pivot of 1, add +3 times the pivot row. To clear +3, add −3 times it.</p><p><code>−1 + (−2 × 1) = −3</code><br><code>1/2 + 1/3 = 3/6 + 2/6 = 5/6</code></p><p>Type fractions as <code>-2/3</code>. Decimals like <code>0.5</code> also work. The tutor compares exact values, so equivalent fractions are accepted.</p></section><button class="primary" id="back-to-learn">Try the first lesson →</button></div>`;
  $('#back-to-learn').onclick=()=>startLesson(0);
}
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>switchMode(b.dataset.mode));
render();

// Same state and actions as the visible interface, for browsers that support WebMCP.
const context=document.modelContext;
if(context?.registerTool){
  const lifecycle=new AbortController();
  const readState=()=>({mode:state.mode,lesson:state.lesson+1,matrix:state.a.map(r=>r.map(String)),moves:state.history.length,complete:!nextMove(state.a),suggestedMove:nextMove(state.a)});
  const tools=[
    {name:'read_elimination_exercise',description:'Read the current matrix, progress, and suggested next move without changing the exercise.',inputSchema:{type:'object',properties:{},additionalProperties:false},annotations:{readOnlyHint:true},execute:()=>readState()},
    {name:'start_elimination_lesson',description:'Start a guided Gauss–Jordan lesson numbered 1 through 7, resetting the current exercise.',inputSchema:{type:'object',properties:{lesson:{type:'integer',minimum:1,maximum:7}},required:['lesson'],additionalProperties:false},annotations:{readOnlyHint:false},execute:input=>{if(!input||!Number.isInteger(input.lesson)||input.lesson<1||input.lesson>7)throw Error('lesson must be an integer from 1 to 7.');startLesson(input.lesson-1);return readState();}}
  ];
  for(const tool of tools){try{Promise.resolve(context.registerTool(tool,{signal:lifecycle.signal})).catch(()=>{});}catch{}}
  addEventListener('pagehide',()=>lifecycle.abort(),{once:true});
}
