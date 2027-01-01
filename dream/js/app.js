/* Dream World 核心應用：本地存儲、路由、各功能頁面 */
(function(){
'use strict';
const D=window.DW_DATA, K=window.DW_KNOWLEDGE||[];
const $=s=>document.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const fmtDate=s=>{if(!s)return'';const d=new Date(s+'T00:00:00');return d.getFullYear()+'年'+(d.getMonth()+1)+'月'+d.getDate()+'日';};

const DEFAULT={dreams:[],rc:{},rcSettings:{enabled:false,times:5,start:'09:00',end:'21:00',method:'nose',goal:5},
 trainings:[],plans:{},stabilizeLogs:[],explore:{},controlGoals:{},
 affirm:{custom:[],fav:[],tonight:'',experiments:[]},xp:0,daily:{date:'',done:[]},
 read:[],rituals:[],bedtime:{goal:'',text:''},mildGoal:null,imageryLog:[]};
let S;
try{S=Object.assign(JSON.parse(JSON.stringify(DEFAULT)),JSON.parse(localStorage.getItem('dreamworld')||'{}'));}
catch(e){S=JSON.parse(JSON.stringify(DEFAULT));}
function save(){try{localStorage.setItem('dreamworld',JSON.stringify(S));}catch(e){toast('存儲空間不足，請導出備份後清理');}}
function toast(msg){const t=$('#toast');t.textContent=msg;t.classList.remove('hidden');clearTimeout(t._h);t._h=setTimeout(()=>t.classList.add('hidden'),2400);}
function gainXP(n,why){S.xp+=n;save();if(why)toast('+'+n+' XP · '+why);}
function levelInfo(){const lv=Math.min(30,Math.floor(Math.sqrt(S.xp/60))+1);const cur=60*(lv-1)*(lv-1),next=lv>=30?cur:60*lv*lv;return{lv,name:D.levels[lv-1],cur,next,pct:lv>=30?100:Math.round((S.xp-cur)/(next-cur)*100)};}
function streak(){const days=new Set();S.dreams.forEach(d=>days.add(d.date));S.trainings.forEach(t=>days.add(t.date));Object.keys(S.rc).forEach(d=>days.add(d));let n=0;const d=new Date();for(;;){const k=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');if(days.has(k)){n++;d.setDate(d.getDate()-1);}else if(n===0){d.setDate(d.getDate()-1);const k2=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');if(days.has(k2)){n++;d.setDate(d.getDate()-1);}else break;}else break;}return n;}
function stats(){const rcTotal=Object.values(S.rc).reduce((a,o)=>a+Object.values(o).reduce((x,y)=>x+y,0),0);
 const trainingCount={};S.trainings.forEach(t=>trainingCount[t.type]=(trainingCount[t.type]||0)+1);
 return{dreams:S.dreams,lucid:S.dreams.filter(d=>d.lucid).length,rcTotal,trainingCount,
  exploreDone:Object.keys(S.explore).filter(k=>S.explore[k].status==='done'),
  readKnowledge:S.read.length,rituals:S.rituals.length,favorites:S.dreams.filter(d=>d.fav).length,
  stabilizeLogs:S.stabilizeLogs.length,streak:streak(),
  plan30done:!!(S.plans.p30&&Object.keys(S.plans.p30.done||{}).length>=30)};}
function splitTags(s){return String(s||'').split(/[,，、\s]+/).map(x=>x.trim()).filter(Boolean);}
function freq(items){const m={};items.forEach(x=>{if(x)m[x]=(m[x]||0)+1;});return Object.entries(m).sort((a,b)=>b[1]-a[1]);}

/* 路由 */
let stack=[{page:'home'}];
const TITLES={home:['Dream World','夢境探索與清明夢訓練'],diary:['夢境日記','記住每一個夢'],training:['訓練中心','覺察 · 清明 · 穩定'],explore:['夢境探索','地圖 · 任務 · 知識'],mine:['我的','成長 · 統計 · 數據']};
function go(page,params){stack.push(Object.assign({page},params||{}));render();}
function back(){if(stack.length>1)stack.pop();render();}
function tab(page){stack=[{page}];render();}
function render(){const cur=stack[stack.length-1];const v=$('#view');
 document.querySelectorAll('.tab').forEach(t=>t.classList.toggle('active',t.dataset.tab===cur.page||(stack[0].page===t.dataset.tab&&stack.length>1)));
 $('#backBtn').classList.toggle('hidden',stack.length<=1);
 const tt=TITLES[cur.page]||[cur.title||'Dream World',''];
 $('#pageTitle').textContent=tt[0];$('#pageSub').textContent=tt[1]||'';
 const fn=PAGES[cur.page]||PAGES.home;v.innerHTML=fn(cur);window.scrollTo(0,0);
 if(fn.after)fn.after(cur);}
document.querySelectorAll('.tab').forEach(t=>t.onclick=()=>tab(t.dataset.tab));
$('#backBtn').onclick=back;
$('#quickBtn').onclick=()=>go('quick');
function modal(html){$('#modalCard').innerHTML=html;$('#modal').classList.remove('hidden');}
function closeModal(){$('#modal').classList.add('hidden');}
$('#modal').addEventListener('click',e=>{if(e.target.id==='modal')closeModal();});

/* 首頁 */
function dailyState(){if(S.daily.date!==today()){S.daily={date:today(),done:[]};save();}return S.daily;}
const PAGES={};
PAGES.home=function(){const li=levelInfo(),st=stats(),ds=dailyState();
 const last=[...S.dreams].sort((a,b)=>b.date.localeCompare(a.date))[0];
 const rcToday=Object.values(S.rc[today()]||{}).reduce((a,b)=>a+b,0);
 const goal=S.rcSettings.goal||5;
 const tips=assistantTips();
 return `
 <div class="card gold"><div class="row"><div><div class="muted">${fmtDate(today())}</div>
 <div style="font-size:19px;font-weight:700;margin-top:2px">今晚，做個好夢 🌙</div></div><div class="spacer"></div>
 <div class="center"><div style="font-size:26px">🔥</div><b>${st.streak} 天</b><div class="muted">連續記錄</div></div></div>
 <div class="row" style="margin-top:12px"><button class="btn gold" onclick="DW.go('quick')">⚡ 快速記夢</button>
 <button class="btn ghost" onclick="DW.go('dreamEdit',{title:'記錄夢境'})">✍️ 完整記錄</button>
 <button class="btn ghost" onclick="DW.go('bedtime',{title:'睡前儀式'})">🛏️ 睡前儀式</button></div></div>

 <div class="card"><div class="row"><b>Lv.${li.lv} ${li.name}</b><div class="spacer"></div><span class="muted">${S.xp} XP</span></div>
 <div class="progress"><i style="width:${li.pct}%"></i></div>
 <div class="muted">${li.lv>=30?'已達最高等級':'距離 Lv.'+(li.lv+1)+' 還差 '+(li.next-S.xp)+' XP'} · 遊戲等級不代表真實清明夢水平</div></div>

 <h2 class="sec">📋 今日任務 <small>完成得經驗</small></h2>
 <div class="card">${D.dailyTasks.map(t=>`<div class="list-item" onclick="DW.toggleDaily('${t.id}',${t.xp})">
   <div class="check ${ds.done.includes(t.id)?'done':''}">✓</div><div><b>${t.icon} ${t.name}</b><small>+${t.xp} XP</small></div></div>`).join('')}</div>

 <h2 class="sec">🎯 今日訓練</h2>
 <div class="grid2">
  <button class="tile" onclick="DW.go('rcList',{title:'現實檢驗'})"><span class="ic">👃</span><b>現實檢驗</b><small>今日 ${rcToday}/${goal} 次</small></button>
  <button class="tile" onclick="DW.go('guide',{type:'mild',title:'MILD 訓練'})"><span class="ic">🎯</span><b>MILD 誘導</b><small>睡前意圖練習</small></button>
  <button class="tile" onclick="DW.go('affirm',{title:'夢境暗示'})"><span class="ic">💬</span><b>睡前暗示</b><small>${S.affirm.tonight?esc(S.affirm.tonight.slice(0,18))+'…':'選擇今晚的暗示語'}</small></button>
  <button class="tile" onclick="DW.go('imagery',{title:'意象排演'})"><span class="ic">🕊️</span><b>意象排演</b><small>預演夢中場景</small></button>
 </div>
 <div class="card"><div class="row"><b>現實檢驗進度</b><div class="spacer"></div><span class="muted">${rcToday}/${goal}</span></div>
 <div class="progress"><i style="width:${Math.min(100,rcToday/goal*100)}%"></i></div></div>

 <h2 class="sec">🌙 昨夜夢境</h2>
 ${last?dreamCard(last):'<div class="card center"><span class="big-emoji">🌌</span><p class="muted">還沒有夢境記錄。醒來後先寫幾個關鍵詞，<br>夢就不會溜走。</p><br><button class="btn" onclick="DW.go(\'quick\')">記錄第一個夢</button></div>'}

 <h2 class="sec">🤖 夢境助手 <small>本地規則推薦</small></h2>
 <div class="card">${tips.map(t=>`<div class="list-item" onclick="DW.go('${t.page}',{title:'${t.title}'})"><div class="ic">${t.icon}</div><div><b>${t.head}</b><small>${t.body}</small></div></div>`).join('')}</div>

 <div class="grid3">
  <div class="card stat"><b>${S.dreams.length}</b><small>累計夢境</small></div>
  <div class="card stat"><b>${st.lucid}</b><small>清明夢</small></div>
  <div class="card stat"><b>${st.rcTotal}</b><small>現實檢驗</small></div>
 </div>`;};

function dreamCard(d){return `<div class="card dream-item" onclick="DW.go('dreamDetail',{id:'${d.id}',title:'夢境詳情'})">
 <h3>${d.fav?'⭐ ':''}${esc(d.title||'無標題的夢')}</h3>
 <div class="meta">${fmtDate(d.date)}${d.wakeTime?' · '+esc(d.wakeTime)+' 醒來':''} · 清晰度 ${d.clarity||'-'}/5 · 完整度 ${d.completeness||'-'}/5</div>
 <div>${d.lucid?'<span class="badge lucid">✨ 清明夢</span>':''}${d.aware?'<span class="badge">👁️ 意識到在做夢</span>':''}${(d.tags||[]).slice(0,4).map(t=>'<span class="badge">'+esc(t)+'</span>').join('')}</div>
 <p style="margin-top:6px">${esc(d.content||(d.keywords||[]).join('、')||'（只有關鍵詞，點開補充）')}</p></div>`;}

function assistantTips(){const st=stats(),tips=[];
 const quick=S.dreams.filter(d=>!d.content&&(d.keywords||[]).length);
 if(quick.length)tips.push({icon:'✍️',head:'補充快速記錄',body:'有 '+quick.length+' 個夢只有關鍵詞，趁記憶還在補全它。',page:'diary',title:'夢境日記'});
 const tried=Object.keys(st.trainingCount);
 const untried=['mild','wbtb','wild','ssild'].filter(t=>!tried.includes(t));
 if(untried.length)tips.push({icon:'🎯',head:'試試新訓練',body:'你還沒試過 '+D.trainings[untried[0]].name+'，今晚可以體驗一次。',page:'training',title:'訓練中心'});
 const rep=freq(S.dreams.flatMap(d=>d.places||[])).filter(x=>x[1]>=2);
 if(rep.length)tips.push({icon:'📍',head:'重複出現的地點',body:'「'+rep[0][0]+'」已在 '+rep[0][1]+' 個夢中出現，下次留意它。',page:'map',title:'夢境地圖'});
 if(!S.affirm.tonight)tips.push({icon:'💬',head:'設定今晚暗示',body:'睡前選一句暗示語，帶着意圖入睡。',page:'affirm',title:'夢境暗示'});
 if(tips.length<3)tips.push({icon:'📖',head:'讀一篇知識',body:'瞭解夢境記憶的原理，記夢會更完整。',page:'knowledge',title:'知識圖書館'});
 return tips.slice(0,3);}

/* 記夢 */
let diaryFilter={q:'',tag:'',fav:false,view:'list'};
PAGES.diary=function(){const tags=freq(S.dreams.flatMap(d=>d.tags||[])).slice(0,12);
 let list=[...S.dreams].sort((a,b)=>b.date.localeCompare(a.date)||(b.created||0)-(a.created||0));
 if(diaryFilter.fav)list=list.filter(d=>d.fav);
 if(diaryFilter.tag)list=list.filter(d=>(d.tags||[]).includes(diaryFilter.tag));
 if(diaryFilter.q){const q=diaryFilter.q.toLowerCase();list=list.filter(d=>JSON.stringify(d).toLowerCase().includes(q));}
 return `<div class="row"><button class="btn gold" onclick="DW.go('quick')">⚡ 快速記夢</button>
 <button class="btn" onclick="DW.go('dreamEdit',{title:'記錄夢境'})">✍️ 完整記錄</button>
 <button class="btn ghost" onclick="DW.go('calendar',{title:'夢境日曆'})">📅 日曆</button></div>
 <div class="card"><input type="text" id="dq" placeholder="🔍 搜索夢境內容、人物、地點…" value="${esc(diaryFilter.q)}" oninput="DW.diarySearch(this.value)">
 <div style="margin-top:10px"><span class="chip ${diaryFilter.fav?'on':''}" onclick="DW.diaryFav()">⭐ 收藏</span>
 ${tags.map(t=>`<span class="chip ${diaryFilter.tag===t[0]?'on':''}" onclick="DW.diaryTag('${esc(t[0])}')">${esc(t[0])} ${t[1]}</span>`).join('')}</div></div>
 <h2 class="sec">🕰️ 夢境時間線 <small>${list.length} 個夢境</small></h2>
 ${list.length?list.map(dreamCard).join(''):'<div class="card center"><span class="big-emoji">🌌</span><p class="muted">沒有符合條件的夢境。</p></div>'}
 <div class="card"><b>🔁 重複元素分析</b><p class="muted" style="margin:6px 0">基於本地標籤統計，識別反覆出現的人物、地點、物品、事件、情緒與主題。</p>
 <button class="btn ghost small" onclick="DW.go('repeat',{title:'重複元素'})">查看分析</button></div>`;};

PAGES.quick=function(){return `<div class="card gold center"><span class="big-emoji">⚡</span>
 <h2>快速記夢</h2><p class="muted">剛醒來先抓住關鍵詞，之後再補全。<br>例如：森林、河流、陌生人、飛行、學校、追逐</p></div>
 <div class="card"><label class="f">關鍵詞（空格或逗號分隔）</label>
 <input type="text" id="qk" placeholder="森林 河流 飛行" autofocus>
 <label class="f">一句話印象（可選）</label><input type="text" id="qt" placeholder="例如：在發光的森林裏飛">
 <label class="f">夢境正文（長文，可選）<span class="muted" id="q_wordcount"></span></label>
 <textarea id="qc" class="longtext" rows="12" placeholder="趁還記得，像寫小說一樣完整描寫這個夢：開頭在哪裏、看見了什麼、誰出現了、發生了什麼、你的感受…寫得越長記得越牢。" oninput="document.getElementById('q_wordcount').textContent=' · '+this.value.replace(/\\s/g,'').length+' 字'"></textarea>
 <div class="row" style="margin-top:14px"><button class="btn gold" onclick="DW.saveQuick()">保存夢境</button>
 <button class="btn ghost" id="voiceBtn" onclick="DW.voice('qc')">🎙️ 語音輸入正文</button></div>
 <p class="muted" style="margin-top:10px">語音輸入取決於設備瀏覽器支持；不支持時會提示。</p></div>`;};

const EMOTIONS=['喜悅','平靜','好奇','興奮','緊張','恐懼','悲傷','憤怒','驚奇','懷念','自由','困惑'];
PAGES.dreamEdit=function(p){const d=p.id?S.dreams.find(x=>x.id===p.id):null;const v=d||{date:today(),clarity:3,completeness:3,emotions:[],tags:[],people:[],places:[],items:[],events:[]};
 return `<div class="card">
 <label class="f">夢境標題</label><input type="text" id="f_title" value="${esc(v.title||'')}" placeholder="給這個夢起個名字">
 <div class="grid2"><div><label class="f">日期</label><input type="date" id="f_date" value="${v.date||today()}"></div>
 <div><label class="f">醒來時間</label><input type="time" id="f_wake" value="${esc(v.wakeTime||'')}"></div></div>
 <label class="f">夢境正文（長文）<span class="muted" id="f_wordcount"></span></label>
 <textarea id="f_content" class="longtext" rows="16" placeholder="像寫小說一樣，完整描寫這個夢：\n\n開頭在哪裏、看見了什麼、誰出現了、發生了什麼轉折、你的感受、夢是怎麼結束的…\n\n不用管文筆，先把細節都寫下來，寫得越長，記得越牢。" oninput="DW.wordCount()">${esc(v.content||'')}</textarea>
 <div class="row"><button class="btn ghost small" onclick="DW.voice('f_content')">🎙️ 語音輸入</button>
 <button class="btn ghost small" onclick="DW.fullWrite()">⛶ 全屏寫作</button>
 <button class="btn ghost small" onclick="DW.insertPara()">＋ 新段落</button></div>
 <p class="muted" style="margin-top:6px">正文支持長文分段，邊寫邊自動暫存草稿，不怕手滑丟失。</p>
 <script>setTimeout(()=>DW.wordCount(),50)</script>
 <label class="f">關鍵詞</label><input type="text" id="f_keywords" value="${esc((v.keywords||[]).join(' '))}" placeholder="森林 河流 飛行">
 <div class="grid2"><div><label class="f">人物</label><input type="text" id="f_people" value="${esc((v.people||[]).join(' '))}"></div>
 <div><label class="f">地點</label><input type="text" id="f_places" value="${esc((v.places||[]).join(' '))}"></div>
 <div><label class="f">物品</label><input type="text" id="f_items" value="${esc((v.items||[]).join(' '))}"></div>
 <div><label class="f">事件</label><input type="text" id="f_events" value="${esc((v.events||[]).join(' '))}"></div></div>
 <label class="f">顏色</label><input type="text" id="f_colors" value="${esc(v.colors||'')}" placeholder="例如：深藍、金色">
 <label class="f">環境氛圍</label><input type="text" id="f_env" value="${esc(v.env||'')}" placeholder="例如：夜晚、霧氣、安靜">
 <label class="f">情緒（可多選）</label><div id="f_emotions">${EMOTIONS.map(e=>`<span class="chip ${(v.emotions||[]).includes(e)?'on':''}" data-e="${e}" onclick="this.classList.toggle('on')">${e}</span>`).join('')}</div>
 <label class="f">標籤</label><input type="text" id="f_tags" value="${esc((v.tags||[]).join(' '))}" placeholder="飛行 學校 追逐">
 <label class="f">清晰程度 <span id="clarityVal">${v.clarity||3}</span>/5</label>
 <input type="range" id="f_clarity" min="1" max="5" value="${v.clarity||3}" oninput="document.getElementById('clarityVal').textContent=this.value">
 <label class="f">記憶完整程度 <span id="compVal">${v.completeness||3}</span>/5</label>
 <input type="range" id="f_comp" min="1" max="5" value="${v.completeness||3}" oninput="document.getElementById('compVal').textContent=this.value">
 <div class="list-item"><div><b>意識到自己在做夢</b><small>夢中曾覺察這是夢</small></div><div class="spacer"></div>
 <label class="switch"><input type="checkbox" id="f_aware" ${v.aware?'checked':''}><i></i></label></div>
 <div class="list-item"><div><b>清明夢體驗</b><small>意識清醒並能主動探索</small></div><div class="spacer"></div>
 <label class="switch"><input type="checkbox" id="f_lucid" ${v.lucid?'checked':''}><i></i></label></div>
 <button class="btn gold block" onclick="DW.saveDream('${p.id||''}')">保存夢境</button></div>`;};

PAGES.dreamDetail=function(p){const d=S.dreams.find(x=>x.id===p.id);if(!d)return '<div class="card">夢境不存在</div>';
 const row=(k,v)=>v?`<div class="list-item"><div><small>${k}</small><b>${esc(v)}</b></div></div>`:'';
 return `<div class="card gold"><h2 style="font-size:21px">${esc(d.title||'無標題的夢')}</h2>
 <p class="muted" style="margin-top:4px">${fmtDate(d.date)}${d.wakeTime?' · '+esc(d.wakeTime)+' 醒來':''}</p>
 <div style="margin-top:8px">${d.lucid?'<span class="badge lucid">✨ 清明夢</span>':''}${d.aware?'<span class="badge">👁️ 意識到在做夢</span>':''}${(d.tags||[]).map(t=>'<span class="badge">'+esc(t)+'</span>').join('')}</div></div>
 <div class="card"><div class="article"><p>${esc(d.content||'（尚未補全內容）').replace(/\n/g,'<br>')}</p></div>
 ${d.keywords&&d.keywords.length?'<p class="muted">關鍵詞：'+d.keywords.map(esc).join('、')+'</p>':''}</div>
 <div class="card">${row('人物',(d.people||[]).join('、'))}${row('地點',(d.places||[]).join('、'))}${row('物品',(d.items||[]).join('、'))}${row('事件',(d.events||[]).join('、'))}${row('情緒',(d.emotions||[]).join('、'))}${row('顏色',d.colors)}${row('環境',d.env)}${row('清晰程度',(d.clarity||'-')+'/5')}${row('記憶完整度',(d.completeness||'-')+'/5')}</div>
 <div class="row"><button class="btn" onclick="DW.go('dreamEdit',{id:'${d.id}',title:'編輯夢境'})">✏️ 編輯</button>
 <button class="btn ghost" onclick="DW.toggleFav('${d.id}')">${d.fav?'⭐ 已收藏':'☆ 收藏'}</button>
 <button class="btn danger" onclick="DW.delDream('${d.id}')">刪除</button></div>`;};

let calMonth=new Date();calMonth.setDate(1);
PAGES.calendar=function(){const y=calMonth.getFullYear(),m=calMonth.getMonth();
 const first=new Date(y,m,1).getDay(),days=new Date(y,m+1,0).getDate();
 const byDate={};S.dreams.forEach(d=>{(byDate[d.date]=byDate[d.date]||[]).push(d);});
 let cells=['日','一','二','三','四','五','六'].map(d=>`<div class="dow">${d}</div>`).join('');
 for(let i=0;i<first;i++)cells+='<div></div>';
 for(let d=1;d<=days;d++){const k=y+'-'+String(m+1).padStart(2,'0')+'-'+String(d).padStart(2,'0');
  const list=byDate[k]||[];const lucid=list.some(x=>x.lucid);
  cells+=`<div class="day ${list.length?'has':''} ${lucid?'lucid':''} ${k===today()?'today':''}" onclick="DW.calDay('${k}')">${d}${list.length?'<small>'+list.length+' 夢</small>':''}</div>`;}
 const monthDreams=S.dreams.filter(d=>d.date&&d.date.startsWith(y+'-'+String(m+1).padStart(2,'0')));
 const weekAgo=new Date();weekAgo.setDate(weekAgo.getDate()-6);
 const weekDreams=S.dreams.filter(d=>new Date(d.date)>=weekAgo);
 return `<div class="card"><div class="row"><button class="btn ghost small" onclick="DW.calMove(-1)">‹ 上月</button>
 <div class="spacer center"><b>${y} 年 ${m+1} 月</b></div>
 <button class="btn ghost small" onclick="DW.calMove(1)">下月 ›</button></div>
 <div class="cal" style="margin-top:12px">${cells}</div>
 <p class="muted" style="margin-top:10px">紫色=有夢境記錄，金色=含清明夢。點擊日期查看當天夢境。</p></div>
 <div class="grid2"><div class="card stat"><b>${weekDreams.length}</b><small>近 7 天夢境</small></div>
 <div class="card stat"><b>${monthDreams.length}</b><small>本月夢境</small></div></div>
 <div id="calDayList"></div>`;};

PAGES.repeat=function(){const cats=[['地點','places'],['人物','people'],['物品','items'],['事件','events'],['標籤/主題','tags']];
 const emo=freq(S.dreams.flatMap(d=>d.emotions||[]));
 return `<div class="card"><p class="muted">基於本地標籤與關鍵詞統計。出現次數越多，越可能是你的夢境信號——下次在夢中遇到它時，記得做現實檢驗。你可以在編輯夢境時手動修正這些元素。</p></div>`+
 cats.map(c=>{const f=freq(S.dreams.flatMap(d=>d[c[1]]||[])).filter(x=>x[1]>=1).slice(0,10);
  return `<h2 class="sec">📍 重複${c[0]}</h2><div class="card">${f.length?f.map(x=>`<div class="list-item"><div><b>${esc(x[0])}</b></div><div class="spacer"></div><span class="badge ${x[1]>=3?'lucid':''}">${x[1]} 次</span></div>`).join(''):'<p class="muted">暫無數據，記錄夢境時填寫'+c[0]+'即可統計。</p>'}</div>`;}).join('')+
 `<h2 class="sec">💗 重複情緒</h2><div class="card">${emo.length?emo.map(x=>`<div class="list-item"><div><b>${esc(x[0])}</b></div><div class="spacer"></div><span class="badge">${x[1]} 次</span></div>`).join(''):'<p class="muted">暫無情緒數據。</p>'}</div>`;};

/* 訓練 */
PAGES.training=function(){const rcToday=Object.values(S.rc[today()]||{}).reduce((a,b)=>a+b,0);
 return `<div class="card gold"><b>訓練閉環</b><p class="muted" style="margin-top:4px">記住夢 → 認識信號 → 白天覺察 → 睡前意圖 → 夢中穩定與探索。每一步都爲下一步打基礎。</p></div>
 <h2 class="sec">👃 現實檢驗 <small>今日 ${rcToday} 次</small></h2>
 <div class="grid2">${D.realityChecks.map(r=>`<button class="tile" onclick="DW.go('rc',{id:'${r.id}',title:'${r.name}'})"><span class="ic">${r.icon}</span><b>${r.name}</b><small>累計 ${Object.values(S.rc).reduce((a,o)=>a+(o[r.id]||0),0)} 次</small></button>`).join('')}
 <button class="tile" onclick="DW.go('rcSettings',{title:'提醒設置'})"><span class="ic">🔔</span><b>提醒設置</b><small>${S.rcSettings.enabled?'已開啓 · 每日目標 '+S.rcSettings.goal+' 次':'未開啓'}</small></button></div>
 <h2 class="sec">🎯 清明夢誘導</h2>
 <div class="grid2">${Object.entries(D.trainings).map(([k,t])=>`<button class="tile" onclick="DW.go('guide',{type:'${k}',title:'${t.name}'})"><span class="ic">${t.icon}</span><b>${t.name}</b><small>已練習 ${S.trainings.filter(x=>x.type===k).length} 次</small></button>`).join('')}</div>
 <h2 class="sec">🕊️ 意象與計劃</h2>
 <div class="grid2">
 <button class="tile" onclick="DW.go('imagery',{title:'意象排演'})"><span class="ic">🎬</span><b>睡前意象排演</b><small>預演希望實現的夢境場景</small></button>
 <button class="tile" onclick="DW.go('plans',{title:'訓練計劃'})"><span class="ic">📅</span><b>訓練計劃</b><small>7 / 14 / 21 / 30 日</small></button>
 <button class="tile" onclick="DW.go('stabilize',{title:'夢境穩定'})"><span class="ic">🙌</span><b>夢境穩定</b><small>讓清明夢持續更久</small></button>
 <button class="tile" onclick="DW.go('affirm',{title:'夢境暗示'})"><span class="ic">💬</span><b>暗示中心</b><small>暗示語庫與倒計時</small></button></div>`;};

PAGES.rcList=PAGES.training;
PAGES.rc=function(p){const r=D.realityChecks.find(x=>x.id===p.id);
 const todayN=(S.rc[today()]||{})[r.id]||0;
 const total=Object.values(S.rc).reduce((a,o)=>a+(o[r.id]||0),0);
 const last7=[];for(let i=6;i>=0;i--){const d=new Date();d.setDate(d.getDate()-i);const k=d.toISOString().slice(0,10);last7.push((S.rc[k]||{})[r.id]||0);}
 return `<div class="card center"><span class="big-emoji">${r.icon}</span><h2>${r.name}</h2>
 <p class="muted" style="text-align:left;margin-top:8px"><b>原理：</b>${r.principle}</p></div>
 <div class="card"><b>訓練步驟</b>${r.steps.map((s,i)=>`<div class="list-item"><div class="ic">${i+1}</div><div>${s}</div></div>`).join('')}
 <p class="muted" style="margin-top:8px">⚠️ ${r.safety}</p></div>
 <div class="grid3"><div class="card stat"><b>${todayN}</b><small>今日次數</small></div>
 <div class="card stat"><b>${total}</b><small>累計次數</small></div>
 <div class="card stat"><b>${last7.reduce((a,b)=>a+b,0)}</b><small>近7天</small></div></div>
 <button class="btn gold block" onclick="DW.doRC('${r.id}')">✓ 我完成了這次檢驗</button>
 <div class="card"><b>訓練建議</b><p class="muted" style="margin-top:4px">把檢驗和日常錨點綁定：開門、看手機、喝水時各做一次，並真心問自己“我在做夢嗎”。認真程度比次數更重要。</p></div>`;};

PAGES.rcSettings=function(){const s=S.rcSettings;
 return `<div class="card"><div class="list-item"><div><b>開啓提醒</b><small>在設定時間段內溫和提醒（應用內）</small></div><div class="spacer"></div>
 <label class="switch"><input type="checkbox" id="rs_enabled" ${s.enabled?'checked':''}><i></i></label></div>
 <label class="f">每日提醒次數</label><input type="number" id="rs_times" min="1" max="20" value="${s.times}">
 <div class="grid2"><div><label class="f">開始時間</label><input type="time" id="rs_start" value="${s.start}"></div>
 <div><label class="f">結束時間</label><input type="time" id="rs_end" value="${s.end}"></div></div>
 <label class="f">默認檢驗方式</label><select id="rs_method">${D.realityChecks.map(r=>`<option value="${r.id}" ${s.method===r.id?'selected':''}>${r.icon} ${r.name}</option>`).join('')}</select>
 <label class="f">每日完成目標</label><input type="number" id="rs_goal" min="1" max="30" value="${s.goal}">
 <p class="muted" style="margin-top:10px">建議從每天 3–5 次開始，不要過於頻繁以免影響日常生活。提醒間隔約 ${s.times>1?'按時間段均分':'—'}。</p>
 <button class="btn gold block" onclick="DW.saveRCSettings()">保存設置</button></div>`;};

let guideStep=0;
PAGES.guide=function(p){const t=D.trainings[p.type];guideStep=Math.min(guideStep,t.steps.length-1);
 const s=t.steps[guideStep];
 return `<div class="card"><div class="row"><span style="font-size:34px">${t.icon}</span><div><b style="font-size:18px">${t.name}</b><div class="muted">${t.en}</div></div></div>
 <p class="muted" style="margin-top:10px">${t.intro}</p></div>
 <div class="card gold center"><div class="muted">第 ${guideStep+1} / ${t.steps.length} 步</div>
 <h2 style="margin:10px 0">${s.t}</h2><p style="line-height:1.8">${s.d}</p>
 <div class="step-dots">${t.steps.map((_,i)=>`<i class="${i===guideStep?'on':''}"></i>`).join('')}</div>
 ${p.type==='ssild'&&guideStep===3?`<label class="f">練習輪次</label><input type="number" id="ssildRounds" value="4" min="1" max="12">
 <div class="timer" id="ssildTimer">--</div><button class="btn ghost" onclick="DW.ssildTimer()">▶ 開始感官循環計時</button>`:''}
 ${p.type==='mild'&&guideStep===5?`<label class="f">今晚的訓練目標</label><input type="text" id="mildGoal" placeholder="例如：看到學校就意識到在做夢" value="${esc(S.mildGoal||'')}">`:''}
 ${p.type==='wbtb'&&guideStep===1?`<label class="f">自定義清醒時長（分鐘）</label><input type="number" id="wbtbMin" value="20" min="5" max="60">`:''}
 <div class="row" style="justify-content:center;margin-top:16px">
 ${guideStep>0?`<button class="btn ghost" onclick="DW.guideMove(-1,'${p.type}')">上一步</button>`:''}
 ${guideStep<t.steps.length-1?`<button class="btn gold" onclick="DW.guideMove(1,'${p.type}')">下一步</button>`
 :`<button class="btn gold" onclick="DW.finishGuide('${p.type}')">✓ 完成訓練</button>`}</div></div>
 <div class="card"><b>次日記錄</b><p class="muted" style="margin-top:4px">明天醒來後記錄實際體驗：是否記得夢、是否意識到做夢、感受如何。無論結果如何，都是有效數據。</p>
 <button class="btn ghost small" onclick="DW.go('dreamEdit',{title:'記錄夢境'})">記錄昨夜體驗</button></div>`;};

PAGES.imagery=function(){return `<div class="card"><p class="muted">選擇一個希望在夢中實現的場景，睡前閉眼跟隨文字引導排演一遍，並把意圖帶進睡眠。</p></div>
 <div class="grid2">${D.imageryScenes.map(s=>`<button class="tile" onclick="DW.imageryDetail('${s.id}')"><span class="ic">${s.icon}</span><b>${s.name}</b></button>`).join('')}</div>
 <div id="imageryBox"></div>`;};

PAGES.plans=function(){return D.plans.map(pl=>{const st=S.plans[pl.id];const done=st?Object.keys(st.done||{}).length:0;
 return `<div class="card dream-item" onclick="DW.go('planDetail',{id:'${pl.id}',title:'${pl.name}'})">
 <div class="row"><b style="font-size:17px">📅 ${pl.name}</b><div class="spacer"></div><span class="badge">${done}/${pl.days} 天</span></div>
 <p class="muted" style="margin-top:6px">${pl.desc}</p>
 <div class="progress"><i style="width:${done/pl.days*100}%"></i></div></div>`;}).join('')+
 `<div class="card"><p class="muted">計劃可自由選擇，不必每天完成所有項目；中斷後從當前進度繼續即可。</p></div>`;};

PAGES.planDetail=function(p){const pl=D.plans.find(x=>x.id===p.id);const st=S.plans[pl.id]||{done:{}};
 const done=Object.keys(st.done).length;
 return `<div class="card gold"><b style="font-size:18px">${pl.name}</b><p class="muted" style="margin-top:4px">${pl.desc}</p>
 <div class="progress"><i style="width:${done/pl.days*100}%"></i></div>
 <div class="muted">已完成 ${done}/${pl.days} 天 · 完成率 ${Math.round(done/pl.days*100)}%</div>
 ${!S.plans[pl.id]?`<button class="btn gold" style="margin-top:10px" onclick="DW.startPlan('${pl.id}')">開始這個計劃</button>`:''}</div>
 <div class="card">${pl.tasks.map((t,i)=>`<div class="list-item" onclick="DW.togglePlanDay('${pl.id}',${i})">
 <div class="check ${st.done[i]?'done':''}">✓</div><div><b>第 ${i+1} 天</b><small>${t}</small></div></div>`).join('')}</div>
 ${done>=pl.days?'<div class="card gold center"><span class="big-emoji">🏆</span><b>計劃完成！</b><p class="muted">回顧這段時間的夢境記錄，看看記憶與覺察的變化。</p></div>':''}`;};

PAGES.stabilize=function(){const counts={};S.stabilizeLogs.forEach(l=>counts[l.method]=(counts[l.method]||0)+1);
 return `<div class="card"><p class="muted">意識到做夢後，興奮或緊張容易讓人醒來。穩定技術的核心是把注意力錨定在夢境感官上。沒有哪種方法保證有效，記錄自己的體驗差異最重要。</p></div>
 <div class="grid2">${D.stabilize.map(s=>`<button class="tile" onclick="DW.go('stabilizeDetail',{id:'${s.id}',title:'${s.name}'})"><span class="ic">${s.icon}</span><b>${s.name}</b><small>已記錄 ${counts[s.id]||0} 次</small></button>`).join('')}</div>
 <h2 class="sec">📝 穩定記錄</h2>
 <div class="card"><label class="f">使用的方法</label><select id="st_method">${D.stabilize.map(s=>`<option value="${s.id}">${s.icon} ${s.name}</option>`).join('')}</select>
 <div class="list-item"><div><b>夢境成功穩定</b></div><div class="spacer"></div><label class="switch"><input type="checkbox" id="st_ok"><i></i></label></div>
 <div class="list-item"><div><b>出現畫面模糊</b></div><div class="spacer"></div><label class="switch"><input type="checkbox" id="st_blur"><i></i></label></div>
 <div class="list-item"><div><b>有即將醒來的感覺</b></div><div class="spacer"></div><label class="switch"><input type="checkbox" id="st_wake"><i></i></label></div>
 <label class="f">夢境持續情況 / 備註</label><input type="text" id="st_note" placeholder="例如：穩定後又探索了約幾分鐘">
 <button class="btn gold block" onclick="DW.saveStabilize()">保存記錄</button></div>
 ${S.stabilizeLogs.length?`<div class="card"><b>個人效果統計</b>${D.stabilize.map(s=>{const logs=S.stabilizeLogs.filter(l=>l.method===s.id);if(!logs.length)return'';const ok=logs.filter(l=>l.ok).length;return `<div class="list-item"><div>${s.icon} ${s.name}</div><div class="spacer"></div><span class="badge">${ok}/${logs.length} 次穩定</span></div>`;}).join('')}</div>`:''}`;};

PAGES.stabilizeDetail=function(p){const s=D.stabilize.find(x=>x.id===p.id);
 return `<div class="card center"><span class="big-emoji">${s.icon}</span><h2>${s.name}</h2>
 <p style="text-align:left;line-height:1.8;margin-top:10px">${s.desc}</p></div>
 <div class="card"><b>練習步驟（清醒時意象排演）</b>${s.steps.map((x,i)=>`<div class="list-item"><div class="ic">${i+1}</div><div>${x}</div></div>`).join('')}</div>
 <button class="btn gold block" onclick="DW.go('stabilize',{title:'夢境穩定'})">去記錄一次練習</button>`;};

/* 探索 */
PAGES.explore=function(){const done=Object.values(S.explore).filter(e=>e.status==='done').length;
 return `<div class="grid2">
 <button class="tile" onclick="DW.go('map',{title:'夢境地圖'})"><span class="ic">🗺️</span><b>夢境地圖</b><small>元素關聯網絡</small></button>
 <button class="tile" onclick="DW.go('knowledge',{title:'知識圖書館'})"><span class="ic">📚</span><b>知識圖書館</b><small>${K.length} 篇夢境知識</small></button>
 <button class="tile" onclick="DW.go('controlList',{title:'夢境控制'})"><span class="ic">🌌</span><b>夢境控制</b><small>飛行 · 場景 · 召喚</small></button>
 <button class="tile" onclick="DW.go('bedtime',{title:'睡前儀式'})"><span class="ic">🛏️</span><b>睡前中心</b><small>儀式 · 呼吸 · 倒計時</small></button></div>
 <h2 class="sec">🧭 自由探索任務 <small>已完成 ${done}/${D.exploreTasks.length}</small></h2>
 <div class="card">${D.exploreTasks.map(t=>{const e=S.explore[t.id]||{};
  return `<div class="list-item"><div class="ic">${t.icon}</div><div style="flex:1"><b>${t.name}</b><small>${t.desc}${e.report?'<br>📝 '+esc(e.report):''}</small></div>
  ${e.status==='done'?'<span class="badge lucid">✓ 已完成</span>':e.status==='active'?`<button class="btn small gold" onclick="DW.exploreReport('${t.id}')">填寫報告</button>`
  :`<button class="btn small ghost" onclick="DW.exploreStart('${t.id}')">領取</button>`}</div>`;}).join('')}</div>
 <div class="card"><p class="muted">這些是夢境體驗目標，不是保證能夠控制夢境的承諾。選一個今晚的目標，睡前意象排演一遍。</p></div>`;};

PAGES.controlList=function(){return `<div class="card"><p class="muted">夢境控制訓練知識庫與目標系統。每個方向都有循序漸進的目標，在清明夢中嘗試，醒來後記錄體驗。</p></div>
 <div class="grid2">${D.control.map(c=>{const done=(S.controlGoals[c.id]||[]).length;
 return `<button class="tile" onclick="DW.go('controlDetail',{id:'${c.id}',title:'${c.name}'})"><span class="ic">${c.icon}</span><b>${c.name}</b><small>目標 ${done}/${c.goals.length}</small></button>`;}).join('')}</div>`;};

PAGES.controlDetail=function(p){const c=D.control.find(x=>x.id===p.id);const done=S.controlGoals[c.id]||[];
 return `<div class="card center"><span class="big-emoji">${c.icon}</span><h2>${c.name}</h2>
 <p style="text-align:left;line-height:1.8;margin-top:10px">${c.desc}</p></div>
 <div class="card"><b>訓練目標</b>${c.goals.map((g,i)=>`<div class="list-item" onclick="DW.toggleControlGoal('${c.id}',${i})">
 <div class="check ${done.includes(i)?'done':''}">✓</div><div>${g}</div></div>`).join('')}</div>
 <div class="card"><b>意象練習</b><p class="muted" style="margin:6px 0">睡前閉眼想象自己在夢中完成下一個未達成的目標，感受細節與情緒，並設定意圖。</p>
 <button class="btn ghost small" onclick="DW.go('imagery',{title:'意象排演'})">去意象排演</button></div>`;};

PAGES.map=function(){const nodes=[];const seen={};
 const add=(name,type)=>{if(!name)return;const k=type+':'+name;if(seen[k]){seen[k].count++;}else{seen[k]={name,type,count:1};nodes.push(seen[k]);}};
 S.dreams.forEach(d=>{(d.places||[]).forEach(x=>add(x,'地點'));(d.people||[]).forEach(x=>add(x,'人物'));
  (d.items||[]).forEach(x=>add(x,'物品'));(d.events||[]).forEach(x=>add(x,'事件'));
  (d.tags||[]).forEach(x=>add(x,'主題'));(d.emotions||[]).forEach(x=>add(x,'情緒'));});
 nodes.sort((a,b)=>b.count-a.count);
 const top=nodes.slice(0,24);
 const colors={'地點':'#6fd3e7','人物':'#f2a7c3','物品':'#f5c86b','事件':'#8b7cf6','主題':'#7fe0b2','情緒':'#ffb37f'};
 const favs=S.dreams.filter(d=>d.fav);
 const goals=freq(S.dreams.flatMap(d=>d.places||[])).filter(x=>x[1]>=2).slice(0,3);
 return `<div class="card"><b>🌌 個人夢境元素圖譜</b>
 <p class="muted" style="margin:6px 0">節點大小代表出現次數。${top.length?'':'記錄夢境並填寫人物/地點/標籤後，這裏會生成你的夢境星圖。'}</p>
 <div id="mapBox"></div>
 <div>${Object.entries(colors).map(([k,v])=>`<span class="chip" style="border-color:${v};color:${v}">${k}</span>`).join('')}</div></div>
 <h2 class="sec">⭐ 夢境收藏空間</h2>
 ${favs.length?favs.map(dreamCard).join(''):'<div class="card"><p class="muted">在夢境詳情裏點收藏，最難忘的夢會出現在這裏。</p></div>'}
 <h2 class="sec">🎯 探索目標建議</h2>
 <div class="card">${goals.length?goals.map(g=>`<div class="list-item"><div class="ic">📍</div><div><b>再次探索「${esc(g[0])}」</b><small>已出現 ${g[1]} 次，留意它的變化（記憶工具，不預測未來夢境）</small></div></div>`).join('')
 :'<p class="muted">當某個地點反覆出現時，這裏會生成探索目標。</p>'}</div>`;
};
PAGES.map.after=function(){const box=$('#mapBox');if(!box)return;
 const nodes=[];const seen={};
 const add=(name,type)=>{if(!name)return;const k=type+':'+name;if(seen[k])seen[k].count++;else{seen[k]={name,type,count:1};nodes.push(seen[k]);}};
 S.dreams.forEach(d=>{(d.places||[]).forEach(x=>add(x,'地點'));(d.people||[]).forEach(x=>add(x,'人物'));(d.items||[]).forEach(x=>add(x,'物品'));(d.events||[]).forEach(x=>add(x,'事件'));(d.tags||[]).forEach(x=>add(x,'主題'));(d.emotions||[]).forEach(x=>add(x,'情緒'));});
 nodes.sort((a,b)=>b.count-a.count);const top=nodes.slice(0,24);
 if(!top.length){box.innerHTML='<div class="center" style="padding:30px"><span class="big-emoji">🌌</span></div>';return;}
 const colors={'地點':'#6fd3e7','人物':'#f2a7c3','物品':'#f5c86b','事件':'#8b7cf6','主題':'#7fe0b2','情緒':'#ffb37f'};
 const W=680,H=460,cx=W/2,cy=H/2;
 top.forEach((n,i)=>{if(i===0){n.x=cx;n.y=cy;}else{const ring=i<7?110:185;const a=(i-1)/(Math.min(top.length,7)-1||1)*Math.PI*2+(i>=7?0.4:0);
  const aa=i<7?a:(i-7)/Math.max(1,top.length-7)*Math.PI*2;n.x=cx+Math.cos(aa)*ring*1.45;n.y=cy+Math.sin(aa)*ring;}});
 let svg=`<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto">`;
 top.slice(1).forEach(n=>{svg+=`<line x1="${cx}" y1="${cy}" x2="${n.x}" y2="${n.y}" stroke="rgba(255,255,255,.18)" stroke-width="1"/>`;});
 top.forEach(n=>{const r=13+Math.min(20,n.count*5);
  svg+=`<circle cx="${n.x}" cy="${n.y}" r="${r}" fill="${colors[n.type]}" fill-opacity=".28" stroke="${colors[n.type]}" stroke-width="1.5"/>
  <text x="${n.x}" y="${n.y+4}" text-anchor="middle" fill="#fff" font-size="12">${esc(n.name.slice(0,6))}</text>
  <text x="${n.x}" y="${n.y+r+14}" text-anchor="middle" fill="#b9b3d9" font-size="10">${n.count} 次</text>`;});
 box.innerHTML=svg+'</svg>';};

/* 暗示 */
PAGES.affirm=function(){const cats=Object.keys(D.affirmations);
 return `<div class="card gold"><b>🌙 今晚暗示</b>
 <div class="affirm">${S.affirm.tonight?esc(S.affirm.tonight):'尚未設定，從下方選擇或自定義'}</div>
 ${S.affirm.tonight?`<div class="row" style="justify-content:center"><button class="btn gold" onclick="DW.go('affirmTimer',{title:'暗示倒計時'})">▶ 開始睡前引導</button></div>`:''}</div>
 <h2 class="sec">💬 暗示語庫</h2>
 ${cats.map(c=>`<div class="card"><b>${c}</b>${D.affirmations[c].map(a=>`<div class="list-item">
   <div style="flex:1">${a}</div>
   <button class="btn small ${S.affirm.fav.includes(a)?'gold':'ghost'}" onclick="DW.affirmFav('${esc(a)}')">${S.affirm.fav.includes(a)?'⭐':'☆'}</button>
   <button class="btn small ghost" onclick="DW.setTonight('${esc(a)}')">設爲今晚</button></div>`).join('')}</div>`).join('')}
 <h2 class="sec">✍️ 自定義暗示</h2>
 <div class="card"><input type="text" id="customAffirm" placeholder="寫下你的暗示語">
 <div class="row" style="margin-top:10px"><button class="btn" onclick="DW.addCustomAffirm()">添加</button></div>
 ${S.affirm.custom.map((a,i)=>`<div class="list-item"><div style="flex:1">${esc(a)}</div>
 <button class="btn small ghost" onclick="DW.setTonight('${esc(a)}')">設爲今晚</button>
 <button class="btn small danger" onclick="DW.delCustomAffirm(${i})">刪</button></div>`).join('')}</div>
 <h2 class="sec">🧪 暗示實驗記錄</h2>
 <div class="card"><p class="muted">比較不同暗示方案的主觀體驗。注意：記錄到的是相關性，不是科學證明的因果關係。</p>
 <label class="f">方案名稱</label><input type="text" id="expName" placeholder="例如：方案A 增強夢境記憶">
 <label class="f">使用後體驗</label><input type="text" id="expNote" placeholder="例如：記住了兩個夢，細節較多">
 <button class="btn ghost block" onclick="DW.addExperiment()">記錄實驗</button>
 ${S.affirm.experiments.map(e=>`<div class="list-item"><div><b>${esc(e.name)}</b><small>${e.date} · ${esc(e.note)}</small></div></div>`).join('')}</div>`;};

let affirmTimerInt=null;
PAGES.affirmTimer=function(){return `<div class="card gold center"><div class="muted">今晚的訓練目標</div>
 <div class="affirm">${esc(S.affirm.tonight||'我在夢中保持覺察')}</div>
 <div class="breath" id="breathCircle">呼吸</div>
 <div class="timer" id="affirmClock">03:00</div>
 <label class="f">重複閱讀次數目標</label>
 <div class="row" style="justify-content:center"><span class="chip" onclick="DW.setAffirmMin(1)">1 分鐘</span>
 <span class="chip on" onclick="DW.setAffirmMin(3)">3 分鐘</span><span class="chip" onclick="DW.setAffirmMin(5)">5 分鐘</span></div>
 <div class="row" style="justify-content:center;margin-top:14px">
 <button class="btn gold" id="affirmStart" onclick="DW.startAffirmTimer()">▶ 開始引導</button></div>
 <p class="muted" style="margin-top:12px">跟隨圓圈的脹縮呼吸，在心裏重複暗示語。結束後帶着意圖入睡。</p></div>`;};

/* 知識庫 */
PAGES.knowledge=function(){const cats=[...new Set(K.map(k=>k.category))];
 return `<div class="card"><p class="muted">區分研究證據、經驗方法與個人觀點；不編造科學結論。已讀 ${S.read.length}/${K.length} 篇。</p></div>`+
 cats.map(c=>`<h2 class="sec">📚 ${c}</h2><div class="card">${K.filter(k=>k.category===c).map(k=>`
 <div class="list-item" onclick="DW.go('article',{id:'${k.id}',title:'${esc(k.title)}'})"><div class="ic">${k.icon}</div>
 <div style="flex:1"><b>${esc(k.title)}</b><small>${esc(k.body.slice(0,42))}…</small></div>
 ${S.read.includes(k.id)?'<span class="badge lucid">已讀</span>':''}</div>`).join('')}</div>`).join('');};

PAGES.article=function(p){const k=K.find(x=>x.id===p.id);if(!k)return '<div class="card">文章不存在</div>';
 if(!S.read.includes(k.id)){S.read.push(k.id);gainXP(10,'閱讀知識');}
 const linkMap={training:['training','訓練中心'],explore:['explore','夢境探索'],diary:['diary','記夢'],bedtime:['bedtime','睡前儀式']};
 const lk=linkMap[k.link]||linkMap.training;
 return `<div class="card"><span class="badge">${esc(k.category)}</span>
 <h2 style="font-size:22px;margin:10px 0">${k.icon} ${esc(k.title)}</h2>
 <div class="article">${k.body.split('\n\n').map(x=>'<p>'+esc(x)+'</p>').join('')}</div></div>
 <div class="card"><b>具體步驟</b>${(k.steps||[]).map((s,i)=>`<div class="list-item"><div class="ic">${i+1}</div><div>${esc(s)}</div></div>`).join('')}</div>
 <div class="card"><b>💡 使用建議</b><p class="muted" style="margin-top:6px">${esc(k.tips||'')}</p>
 <b style="display:block;margin-top:12px">⚠️ 注意事項</b><p class="muted" style="margin-top:6px">${esc(k.caution||'')}</p>
 <button class="btn gold" style="margin-top:14px" onclick="DW.go('${lk[0]}',{title:'${lk[1]}'})">關聯訓練：${lk[1]} →</button></div>`;};

/* 睡前中心 */
PAGES.bedtime=function(){const done=S.rituals.includes(today());
 const checks=['放下手機，調暗燈光','回顧今天的一個夢境片段','設定今晚夢境目標','選擇今晚暗示語','放鬆呼吸 1 分鐘','牀邊放好記錄工具'];
 return `<div class="card gold center"><span class="big-emoji">🛏️</span><h2>睡前儀式</h2>
 <p class="muted">安靜的收尾，是夢境探索的開始。不用夜間通知打斷睡眠。</p></div>
 <div class="card"><b>✅ 睡前準備清單</b>
 ${checks.map((c,i)=>`<div class="list-item" onclick="this.querySelector('.check').classList.toggle('done')">
 <div class="check">✓</div><div>${c}</div></div>`).join('')}</div>
 <div class="card"><label class="f">今日夢境目標</label>
 <input type="text" id="bt_goal" value="${esc(S.bedtime.goal||'')}" placeholder="例如：在夢中飛行 / 意識到在做夢">
 <label class="f">今日暗示語</label><input type="text" id="bt_affirm" value="${esc(S.affirm.tonight||'')}" placeholder="下次我做夢時，我會意識到自己在做夢">
 <label class="f">自定義睡前文字</label><input type="text" id="bt_text" value="${esc(S.bedtime.text||'')}" placeholder="寫給今晚的自己一句話">
 <button class="btn gold block" onclick="DW.saveBedtime()">保存今晚設置</button></div>
 <div class="card center"><b>🌬️ 放鬆呼吸</b><div class="breath" id="breathCircle2">呼吸</div>
 <button class="btn ghost" onclick="DW.breathExercise('breathCircle2')">開始 1 分鐘呼吸練習</button></div>
 <div class="grid2">
 <button class="tile" onclick="DW.go('affirmTimer',{title:'暗示倒計時'})"><span class="ic">⏳</span><b>暗示倒計時</b><small>柔和引導界面</small></button>
 <button class="tile" onclick="DW.go('imagery',{title:'意象排演'})"><span class="ic">🎬</span><b>意象練習</b><small>預演夢境場景</small></button></div>
 <button class="btn gold block" onclick="DW.finishRitual()">${done?'✓ 今日儀式已完成':'完成今日睡前儀式'}</button>
 <div class="card"><p class="muted">明日記夢提醒：醒來後先別看手機，閉眼回憶 30 秒，再打開快速記夢寫關鍵詞。</p></div>`;};

/* 我的 / 成長 / 統計 / 數據 */
PAGES.mine=function(){const li=levelInfo(),st=stats();
 const unlocked=D.achievements.filter(a=>{try{return a.check(st);}catch(e){return false;}});
 return `<div class="card gold center"><span class="big-emoji">☾</span>
 <h2>Lv.${li.lv} ${li.name}</h2><p class="muted">${S.xp} XP · 連續記錄 ${st.streak} 天</p>
 <div class="progress"><i style="width:${li.pct}%"></i></div>
 <p class="muted">遊戲等級用於激勵堅持，不代表真實清明夢水平</p></div>
 <div class="grid3">
 <div class="card stat"><b>${S.dreams.length}</b><small>累計夢境</small></div>
 <div class="card stat"><b>${S.trainings.length}</b><small>訓練次數</small></div>
 <div class="card stat"><b>${st.lucid}</b><small>清明夢</small></div>
 <div class="card stat"><b>${st.exploreDone.length}</b><small>探索任務</small></div>
 <div class="card stat"><b>${unlocked.length}/${D.achievements.length}</b><small>成就徽章</small></div>
 <div class="card stat"><b>${S.read.length}</b><small>已讀知識</small></div></div>
 <div class="card">
 <div class="list-item" onclick="DW.go('stats',{title:'數據統計'})"><div class="ic">📊</div><div><b>數據統計</b><small>趨勢 · 分佈 · 熱力圖</small></div></div>
 <div class="list-item" onclick="DW.go('achievements',{title:'成就徽章'})"><div class="ic">🏅</div><div><b>成就徽章</b><small>已解鎖 ${unlocked.length} 個</small></div></div>
 <div class="list-item" onclick="DW.go('levels',{title:'成長等級'})"><div class="ic">⭐</div><div><b>成長等級</b><small>30 個夢境等級</small></div></div>
 <div class="list-item" onclick="DW.go('weekly',{title:'每週總結'})"><div class="ic">🤖</div><div><b>夢境助手週報</b><small>本地規則生成</small></div></div>
 <div class="list-item" onclick="DW.go('dataManage',{title:'數據管理'})"><div class="ic">💾</div><div><b>數據管理</b><small>導出 · 導入 · 備份 · 清空</small></div></div></div>
 <div class="card"><b>成長報告</b><p class="muted" style="margin-top:6px">
 最常訓練：${(()=>{const f=freq(S.trainings.map(t=>D.trainings[t.type]?D.trainings[t.type].name:t.type));return f.length?f[0][0]+'（'+f[0][1]+' 次）':'暫無';})()}<br>
 現實檢驗累計 ${st.rcTotal} 次 · 睡前儀式 ${st.rituals} 次 · 收藏夢境 ${st.favorites} 個</p></div>`;};

PAGES.levels=function(){const li=levelInfo();
 return `<div class="card">${D.levels.map((n,i)=>`<div class="list-item">
 <div class="ic">${i+1===li.lv?'⭐':i+1<li.lv?'✓':'🔒'}</div>
 <div><b>Lv.${i+1} ${n}</b><small>需要 ${60*i*i} XP</small></div>
 ${i+1===li.lv?'<div class="spacer"></div><span class="badge lucid">當前</span>':''}</div>`).join('')}</div>`;};

PAGES.achievements=function(){const st=stats();
 return `<div class="grid2">${D.achievements.map(a=>{let ok=false;try{ok=a.check(st);}catch(e){}
 return `<div class="card center" style="${ok?'':'opacity:.45'}"><span style="font-size:38px">${ok?a.icon:'🔒'}</span>
 <b style="display:block;margin-top:6px">${a.name}</b><small class="muted">${a.desc}</small></div>`;}).join('')}</div>`;};

PAGES.weekly=function(){const weekAgo=new Date();weekAgo.setDate(weekAgo.getDate()-6);
 const wd=S.dreams.filter(d=>new Date(d.date)>=weekAgo);
 const wt=S.trainings.filter(t=>new Date(t.date)>=weekAgo);
 const rcWeek=Object.entries(S.rc).filter(([k])=>new Date(k)>=weekAgo).reduce((a,[,o])=>a+Object.values(o).reduce((x,y)=>x+y,0),0);
 const rep=freq(S.dreams.flatMap(d=>d.places||[])).filter(x=>x[1]>=2);
 const tips=assistantTips();
 return `<div class="card gold"><b>🤖 本週夢境總結</b><p class="muted" style="margin-top:6px">由本地規則生成，不聯網、不上傳你的夢境。</p></div>
 <div class="grid3"><div class="card stat"><b>${wd.length}</b><small>本週夢境</small></div>
 <div class="card stat"><b>${wt.length}</b><small>本週訓練</small></div>
 <div class="card stat"><b>${rcWeek}</b><small>現實檢驗</small></div></div>
 <div class="card"><b>觀察</b><p class="muted" style="margin-top:6px">
 ${wd.length?'本週記錄了 '+wd.length+' 個夢，平均記憶完整度 '+(wd.reduce((a,d)=>a+(d.completeness||0),0)/wd.length).toFixed(1)+'/5。':'本週還沒有夢境記錄，醒來先寫關鍵詞。'}
 ${rep.length?'<br>重複地點「'+esc(rep[0][0])+'」出現 '+rep[0][1]+' 次，可作爲夢境信號。':''}
 ${wd.some(d=>d.lucid)?'<br>本週有清明夢記錄，恭喜！記得覆盤穩定方法。':''}</p></div>
 <h2 class="sec">下一步建議</h2>
 <div class="card">${tips.map(t=>`<div class="list-item" onclick="DW.go('${t.page}',{title:'${t.title}'})"><div class="ic">${t.icon}</div><div><b>${t.head}</b><small>${t.body}</small></div></div>`).join('')}</div>`;};

function lastNDays(n){const out=[];for(let i=n-1;i>=0;i--){const d=new Date();d.setDate(d.getDate()-i);out.push(d.toISOString().slice(0,10));}return out;}
PAGES.stats=function(){const st=stats();
 const planRates=D.plans.map(pl=>{const s=S.plans[pl.id];return s?Math.round(Object.keys(s.done||{}).length/pl.days*100):0;});
 return `<div class="card"><b>📈 每日夢境記錄（近14天）</b><canvas class="chart" id="chDaily" width="680" height="240"></canvas></div>
 <div class="card"><b>📊 每週夢境記錄（近8周）</b><canvas class="chart" id="chWeekly" width="680" height="240"></canvas></div>
 <div class="card"><b>🌙 記憶完整度趨勢</b><canvas class="chart" id="chComp" width="680" height="240"></canvas></div>
 <div class="grid2"><div class="card"><b>💗 情緒分佈</b><canvas class="chart" id="chEmo" width="330" height="260"></canvas></div>
 <div class="card"><b>✨ 清明夢佔比</b><canvas class="chart" id="chLucid" width="330" height="260"></canvas></div></div>
 <div class="card"><b>🗓️ 記錄熱力圖（近98天）</b><div class="heat" id="heat" style="margin-top:10px"></div>
 <p class="muted" style="margin-top:8px">顏色越亮，當天記錄/訓練越多。</p></div>
 <div class="card"><b>📍 場景出現頻率</b>${freq(S.dreams.flatMap(d=>d.places||[])).slice(0,8).map(x=>`<div class="list-item"><div>${esc(x[0])}</div><div class="spacer"></div><span class="badge">${x[1]} 次</span></div>`).join('')||'<p class="muted">暫無數據</p>'}</div>
 <div class="card"><b>👤 人物出現頻率</b>${freq(S.dreams.flatMap(d=>d.people||[])).slice(0,8).map(x=>`<div class="list-item"><div>${esc(x[0])}</div><div class="spacer"></div><span class="badge">${x[1]} 次</span></div>`).join('')||'<p class="muted">暫無數據</p>'}</div>
 <div class="card"><b>🎯 訓練計劃完成率</b>${D.plans.map((pl,i)=>`<div class="row" style="margin-top:8px"><span style="flex:1">${pl.name}</span><b>${planRates[i]}%</b></div><div class="progress"><i style="width:${planRates[i]}%"></i></div>`).join('')}</div>
 <div class="grid3"><div class="card stat"><b>${st.rcTotal}</b><small>現實檢驗</small></div>
 <div class="card stat"><b>${st.lucid}</b><small>清明夢</small></div>
 <div class="card stat"><b>${st.exploreDone.length}</b><small>探索完成</small></div></div>
 <p class="muted center">所有圖表均來自你的真實記錄，無虛構數據。</p>`;};
PAGES.stats.after=function(){
 const days=lastNDays(14);
 barChart('chDaily',days.map(d=>S.dreams.filter(x=>x.date===d).length),days.map(d=>d.slice(8)));
 const weeks=[];for(let w=7;w>=0;w--){let n=0;for(let i=0;i<7;i++){const d=new Date();d.setDate(d.getDate()-w*7-i);n+=S.dreams.filter(x=>x.date===d.toISOString().slice(0,10)).length;}weeks.push(n);}
 barChart('chWeekly',weeks,weeks.map((_,i)=>'W'+(i+1)));
 const sorted=[...S.dreams].sort((a,b)=>a.date.localeCompare(b.date)).slice(-14);
 lineChart('chComp',sorted.map(d=>d.completeness||0),5);
 pieChart('chEmo',freq(S.dreams.flatMap(d=>d.emotions||[])).slice(0,6));
 pieChart('chLucid',[['清明夢',S.dreams.filter(d=>d.lucid).length],['普通夢',S.dreams.filter(d=>!d.lucid).length]]);
 const heat=$('#heat');if(heat){heat.innerHTML=lastNDays(98).map(d=>{
  const n=S.dreams.filter(x=>x.date===d).length+S.trainings.filter(x=>x.date===d).length+Object.values(S.rc[d]||{}).reduce((a,b)=>a+b,0);
  const c=n===0?'rgba(255,255,255,.07)':n<3?'rgba(139,124,246,.45)':n<6?'rgba(139,124,246,.75)':'#f5c86b';
  return `<i title="${d}: ${n}" style="background:${c}"></i>`;}).join('');}
};
function chartCtx(id){const c=document.getElementById(id);return c?c.getContext('2d'):null;}
function barChart(id,data,labels){const x=chartCtx(id);if(!x)return;const W=680,H=240,max=Math.max(1,...data);
 x.clearRect(0,0,W,H);const bw=W/data.length;
 data.forEach((v,i)=>{const h=(H-50)*v/max;const g=x.createLinearGradient(0,H-30-h,0,H-30);
 g.addColorStop(0,'#f5c86b');g.addColorStop(1,'#8b7cf6');x.fillStyle=g;
 x.beginPath();x.roundRect(i*bw+8,H-30-h,bw-16,Math.max(h,3),6);x.fill();
 x.fillStyle='#b9b3d9';x.font='20px sans-serif';x.textAlign='center';
 x.fillText(labels[i]||'',i*bw+bw/2,H-6);if(v)x.fillText(v,i*bw+bw/2,H-38-h);});}
function lineChart(id,data,max){const x=chartCtx(id);if(!x)return;const W=680,H=240;
 x.clearRect(0,0,W,H);if(!data.length){x.fillStyle='#b9b3d9';x.font='22px sans-serif';x.textAlign='center';x.fillText('暫無數據',W/2,H/2);return;}
 x.strokeStyle='rgba(255,255,255,.15)';for(let i=0;i<=max;i++){const y=20+(H-60)*(1-i/max);x.beginPath();x.moveTo(30,y);x.lineTo(W-20,y);x.stroke();}
 x.strokeStyle='#6fd3e7';x.lineWidth=3;x.beginPath();
 data.forEach((v,i)=>{const px=40+i*(W-80)/Math.max(1,data.length-1),py=20+(H-60)*(1-v/max);i?x.lineTo(px,py):x.moveTo(px,py);});
 x.stroke();data.forEach((v,i)=>{const px=40+i*(W-80)/Math.max(1,data.length-1),py=20+(H-60)*(1-v/max);
 x.fillStyle='#f5c86b';x.beginPath();x.arc(px,py,6,0,7);x.fill();});}
function pieChart(id,pairs){const x=chartCtx(id);if(!x)return;const W=330,H=260;
 const total=pairs.reduce((a,p)=>a+p[1],0);x.clearRect(0,0,W,H);
 if(!total){x.fillStyle='#b9b3d9';x.font='20px sans-serif';x.textAlign='center';x.fillText('暫無數據',W/2,H/2);return;}
 const colors=['#f5c86b','#8b7cf6','#6fd3e7','#f2a7c3','#7fe0b2','#ffb37f'];let a=-Math.PI/2;
 pairs.forEach((p,i)=>{const sweep=p[1]/total*Math.PI*2;x.fillStyle=colors[i%6];
 x.beginPath();x.moveTo(110,120);x.arc(110,120,92,a,a+sweep);x.closePath();x.fill();a+=sweep;});
 x.font='19px sans-serif';x.textAlign='left';
 pairs.forEach((p,i)=>{x.fillStyle=colors[i%6];x.fillRect(218,42+i*36,16,16);
 x.fillStyle='#f2efff';x.fillText(p[0]+' '+p[1],242,57+i*36);});}

PAGES.dataManage=function(){return `<div class="card"><b>🔒 本地優先</b>
 <p class="muted" style="margin-top:6px">無需註冊、無需登錄、無需聯網。所有夢境只保存在這臺設備的瀏覽器本地存儲中，不會上傳。</p></div>
 <div class="card"><b>導出 / 備份</b><p class="muted" style="margin:6px 0">導出完整 JSON 備份文件，可用於換設備恢復。</p>
 <button class="btn gold" onclick="DW.exportData()">⬇️ 導出備份</button></div>
 <div class="card"><b>導入 / 恢復</b><p class="muted" style="margin:6px 0">選擇之前導出的備份文件，將覆蓋當前數據。</p>
 <input type="file" id="importFile" accept=".json,application/json">
 <button class="btn" style="margin-top:10px" onclick="DW.importData()">⬆️ 導入恢復</button></div>
 <div class="card"><b>清空數據</b><p class="muted" style="margin:6px 0">刪除全部夢境與訓練記錄，此操作不可恢復（建議先導出備份）。</p>
 <button class="btn danger" onclick="DW.clearData()">🗑️ 清空全部數據</button></div>`;};

/* 操作 */
let affirmMinutes=3;
window.DW={
 go,back,tab,
 wordCount(){const el=document.getElementById('f_content');if(!el)return;
  const n=el.value.replace(/\s/g,'').length;const w=document.getElementById('f_wordcount');
  if(w)w.textContent=' · '+n+' 字';
  try{localStorage.setItem('dw_draft',el.value)}catch(e){}},
 insertPara(){const el=document.getElementById('f_content');if(!el)return;
  el.value=el.value.replace(/\n*$/,'')+'\n\n';el.focus();
  el.setSelectionRange(el.value.length,el.value.length);this.wordCount();},
 fullWrite(){const el=document.getElementById('f_content');if(!el)return;
  el.classList.toggle('fullscreen-write');el.focus();},
 toggleDaily(id,xp){const ds=dailyState();const i=ds.done.indexOf(id);
  if(i>=0)ds.done.splice(i,1);else{ds.done.push(id);gainXP(xp,'每日任務');}save();render();},
 diarySearch(v){diaryFilter.q=v;const pos=$('#dq').selectionStart;render();const el=$('#dq');el.focus();el.setSelectionRange(pos,pos);},
 diaryFav(){diaryFilter.fav=!diaryFilter.fav;render();},
 diaryTag(t){diaryFilter.tag=diaryFilter.tag===t?'':t;render();},
 saveQuick(){const kw=splitTags($('#qk').value);const body=($('#qc')||{}).value?$('#qc').value.trim():'';
  if(!kw.length&&!body){toast('先寫幾個關鍵詞或正文');return;}
  S.dreams.unshift({id:uid(),title:$('#qt').value.trim()||kw.slice(0,3).join(' · ')||'無標題的夢',date:today(),keywords:kw,
   content:body,tags:kw.slice(0,3),people:[],places:[],items:[],events:[],emotions:[],clarity:3,completeness:body?4:2,created:Date.now()});
  gainXP(15,'快速記夢');save();tab('diary');toast('已保存，稍後記得補全 🌙');},
 voice(id){const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SR){toast('當前瀏覽器不支持語音輸入');return;}
  const r=new SR();r.lang='zh-TW';r.interimResults=false;toast('正在聆聽…');
  r.onresult=e=>{const t=e.results[0][0].transcript;const el=document.getElementById(id);
   el.value=(el.value?el.value+' ':'')+t;};
  r.onerror=()=>toast('語音識別失敗，請手動輸入');r.start();},
 saveDream(id){const g=x=>document.getElementById(x).value.trim();
  const data={title:g('f_title')||'無標題的夢',date:g('f_date')||today(),wakeTime:g('f_wake'),
   content:g('f_content'),keywords:splitTags(g('f_keywords')),people:splitTags(g('f_people')),
   places:splitTags(g('f_places')),items:splitTags(g('f_items')),events:splitTags(g('f_events')),
   colors:g('f_colors'),env:g('f_env'),tags:splitTags(g('f_tags')),
   emotions:[...document.querySelectorAll('#f_emotions .chip.on')].map(c=>c.dataset.e),
   clarity:+document.getElementById('f_clarity').value,completeness:+document.getElementById('f_comp').value,
   aware:document.getElementById('f_aware').checked,lucid:document.getElementById('f_lucid').checked};
  if(id){Object.assign(S.dreams.find(d=>d.id===id),data);toast('夢境已更新');}
  else{S.dreams.unshift(Object.assign({id:uid(),created:Date.now()},data));gainXP(25,'記錄夢境');}
  save();stack.pop();render();},
 toggleFav(id){const d=S.dreams.find(x=>x.id===id);d.fav=!d.fav;save();render();},
 delDream(id){modal(`<h3>刪除這個夢境？</h3><p class="muted" style="margin:10px 0">刪除後無法恢復。</p>
  <div class="row"><button class="btn danger" onclick="DW.confirmDel('${id}')">確認刪除</button>
  <button class="btn ghost" onclick="DW.closeModal()">取消</button></div>`);},
 confirmDel(id){S.dreams=S.dreams.filter(d=>d.id!==id);save();closeModal();stack.pop();render();toast('已刪除');},
 closeModal,
 calMove(n){calMonth.setMonth(calMonth.getMonth()+n);render();},
 calDay(k){const list=S.dreams.filter(d=>d.date===k);
  $('#calDayList').innerHTML='<h2 class="sec">'+fmtDate(k)+'</h2>'+(list.length?list.map(dreamCard).join(''):'<div class="card"><p class="muted">這天沒有夢境記錄。</p></div>');},
 doRC(id){S.rc[today()]=S.rc[today()]||{};S.rc[today()][id]=(S.rc[today()][id]||0)+1;
  gainXP(5,'現實檢驗');save();render();toast('完成一次現實檢驗 👁️');},
 saveRCSettings(){S.rcSettings={enabled:document.getElementById('rs_enabled').checked,
  times:+document.getElementById('rs_times').value||5,start:document.getElementById('rs_start').value,
  end:document.getElementById('rs_end').value,method:document.getElementById('rs_method').value,
  goal:+document.getElementById('rs_goal').value||5};save();toast('提醒設置已保存');back();},
 guideMove(n,type){guideStep+=n;render();},
 finishGuide(type){const g=document.getElementById('mildGoal');if(g&&g.value.trim())S.mildGoal=g.value.trim();
  S.trainings.push({type,date:today(),ts:Date.now()});guideStep=0;gainXP(30,'完成訓練');save();
  toast('訓練完成，今晚好夢 🌙');back();},
 ssildTimer(){const rounds=+document.getElementById('ssildRounds').value||4;
  const senses=['👁️ 視覺：留意眼前的光影','👂 聽覺：留意遠近的聲音','🖐️ 身體：留意呼吸與觸感'];
  let step=0;const total=rounds*3;const el=document.getElementById('ssildTimer');
  clearInterval(affirmTimerInt);
  const tick=()=>{if(step>=total){el.textContent='✓ 完成';clearInterval(affirmTimerInt);toast('感官循環完成，放鬆入睡');return;}
   el.textContent=senses[step%3]+' · 第'+(Math.floor(step/3)+1)+'/'+rounds+'輪';step++;};
  tick();affirmTimerInt=setInterval(tick,15000);},
 imageryDetail(id){const s=D.imageryScenes.find(x=>x.id===id);
  $('#imageryBox').innerHTML=`<div class="card gold center"><span class="big-emoji">${s.icon}</span>
  <h3>${s.name}</h3><p style="line-height:1.9;text-align:left;margin-top:10px">${s.script}</p>
  <button class="btn gold" style="margin-top:14px" onclick="DW.finishImagery('${id}')">✓ 排演完成，帶着意圖入睡</button></div>`;
  $('#imageryBox').scrollIntoView({behavior:'smooth'});},
 finishImagery(id){S.imageryLog.push({id,date:today()});gainXP(20,'意象排演');save();toast('意象已植入，晚安 🌙');},
 startPlan(id){S.plans[id]={start:today(),done:{}};save();render();toast('計劃已開始');},
 togglePlanDay(id,i){if(!S.plans[id])S.plans[id]={start:today(),done:{}};
  const d=S.plans[id].done;if(d[i])delete d[i];else{d[i]=today();gainXP(15,'計劃任務');}save();render();},
 saveStabilize(){S.stabilizeLogs.push({method:document.getElementById('st_method').value,
  ok:document.getElementById('st_ok').checked,blur:document.getElementById('st_blur').checked,
  wake:document.getElementById('st_wake').checked,note:document.getElementById('st_note').value.trim(),date:today()});
  gainXP(15,'穩定記錄');save();render();toast('穩定記錄已保存');},
 exploreStart(id){S.explore[id]={status:'active',date:today()};save();render();toast('任務已領取，今晚試試');},
 exploreReport(id){modal(`<h3>填寫體驗報告</h3>
  <label class="f">發生了什麼？</label><textarea id="expReport" placeholder="記錄夢中的體驗…"></textarea>
  <div class="row" style="margin-top:12px"><button class="btn gold" onclick="DW.saveExploreReport('${id}')">完成任務</button>
  <button class="btn ghost" onclick="DW.closeModal()">取消</button></div>`);},
 saveExploreReport(id){S.explore[id]={status:'done',report:document.getElementById('expReport').value.trim(),date:today()};
  gainXP(40,'探索任務');save();closeModal();render();},
 toggleControlGoal(id,i){S.controlGoals[id]=S.controlGoals[id]||[];const a=S.controlGoals[id];
  const ix=a.indexOf(i);if(ix>=0)a.splice(ix,1);else{a.push(i);gainXP(30,'夢境控制目標');}save();render();},
 affirmFav(a){const i=S.affirm.fav.indexOf(a);if(i>=0)S.affirm.fav.splice(i,1);else S.affirm.fav.push(a);save();render();},
 setTonight(a){S.affirm.tonight=a;save();render();toast('已設爲今晚暗示 🌙');},
 addCustomAffirm(){const v=document.getElementById('customAffirm').value.trim();if(!v)return;
  S.affirm.custom.push(v);save();render();},
 delCustomAffirm(i){S.affirm.custom.splice(i,1);save();render();},
 addExperiment(){const n=document.getElementById('expName').value.trim();if(!n){toast('先寫方案名稱');return;}
  S.affirm.experiments.unshift({name:n,note:document.getElementById('expNote').value.trim(),date:today()});
  gainXP(10,'暗示實驗');save();render();},
 setAffirmMin(m){affirmMinutes=m;document.getElementById('affirmClock').textContent=String(m).padStart(2,'0')+':00';},
 startAffirmTimer(){let sec=affirmMinutes*60;const clock=document.getElementById('affirmClock');
  const circle=document.getElementById('breathCircle');clearInterval(affirmTimerInt);
  let big=false;const breathe=()=>{big=!big;circle.style.transform=big?'scale(1.25)':'scale(1)';
   circle.textContent=big?'吸氣…':'呼氣…';};breathe();
  const breathInt=setInterval(breathe,4000);
  affirmTimerInt=setInterval(()=>{sec--;clock.textContent=String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0');
   if(sec<=0){clearInterval(affirmTimerInt);clearInterval(breathInt);clock.textContent='✓ 完成';
    gainXP(20,'睡前暗示');toast('暗示完成，帶着意圖入睡 🌙');}},1000);},
 breathExercise(id){const circle=document.getElementById(id);let n=0,big=false;
  const iv=setInterval(()=>{big=!big;circle.style.transform=big?'scale(1.25)':'scale(1)';
   circle.textContent=big?'吸氣…':'呼氣…';if(++n>=16){clearInterval(iv);circle.textContent='✓ 放鬆';gainXP(10,'放鬆呼吸');}},4000);
  toast('跟隨圓圈呼吸約 1 分鐘');},
 saveBedtime(){S.bedtime.goal=document.getElementById('bt_goal').value.trim();
  S.affirm.tonight=document.getElementById('bt_affirm').value.trim();
  S.bedtime.text=document.getElementById('bt_text').value.trim();save();toast('今晚設置已保存 🌙');},
 finishRitual(){if(!S.rituals.includes(today())){S.rituals.push(today());gainXP(25,'睡前儀式');}
  save();render();toast('儀式完成，晚安 🌙');},
 exportData(){const blob=new Blob([JSON.stringify(S,null,2)],{type:'application/json'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);
  a.download='dream-world-backup-'+today()+'.json';a.click();URL.revokeObjectURL(a.href);toast('備份已導出');},
 importData(){const f=document.getElementById('importFile').files[0];
  if(!f){toast('先選擇備份文件');return;}
  modal(`<h3>確認導入？</h3><p class="muted" style="margin:10px 0">導入將覆蓋當前全部數據。</p>
  <div class="row"><button class="btn gold" onclick="DW.confirmImport()">確認覆蓋導入</button>
  <button class="btn ghost" onclick="DW.closeModal()">取消</button></div>`);},
 confirmImport(){const f=document.getElementById('importFile').files[0];closeModal();
  const r=new FileReader();r.onload=()=>{try{const data=JSON.parse(r.result);
   if(!data||!Array.isArray(data.dreams))throw new Error('bad');
   S=Object.assign(JSON.parse(JSON.stringify(DEFAULT)),data);save();tab('home');toast('數據恢復成功 ✓');}
   catch(e){toast('文件格式不正確，導入失敗');}};r.readAsText(f);},
 clearData(){modal(`<h3>⚠️ 清空全部數據？</h3><p class="muted" style="margin:10px 0">全部夢境與訓練記錄將被刪除，不可恢復。建議先導出備份。</p>
  <div class="row"><button class="btn danger" onclick="DW.confirmClear()">確認清空</button>
  <button class="btn ghost" onclick="DW.closeModal()">取消</button></div>`);},
 confirmClear(){S=JSON.parse(JSON.stringify(DEFAULT));save();closeModal();tab('home');toast('數據已清空');}
};

/* 星空背景 */
(function(){const c=$('#stars'),x=c.getContext('2d');let stars=[];
 function resize(){c.width=innerWidth;c.height=innerHeight;
  stars=Array.from({length:Math.min(220,innerWidth/4)},()=>({x:Math.random()*c.width,y:Math.random()*c.height,r:Math.random()*1.4+.3,p:Math.random()*Math.PI*2}));}
 resize();addEventListener('resize',resize);
 (function draw(t){x.clearRect(0,0,c.width,c.height);
  stars.forEach(s=>{const a=.35+.65*Math.abs(Math.sin(t/1400+s.p));
   x.fillStyle='rgba(255,248,220,'+a+')';x.beginPath();x.arc(s.x,s.y,s.r,0,7);x.fill();});
  requestAnimationFrame(draw);})(0);})();

/* 現實檢驗應用內提醒 */
setInterval(()=>{const s=S.rcSettings;if(!s.enabled)return;
 const now=new Date(),hm=String(now.getHours()).padStart(2,'0')+':'+String(now.getMinutes()).padStart(2,'0');
 if(hm<s.start||hm>s.end)return;
 const done=Object.values(S.rc[today()]||{}).reduce((a,b)=>a+b,0);
 if(done>=s.goal)return;
 if(now.getMinutes()===0)toast('🔔 現實檢驗時間：問問自己，我在做夢嗎？');},60000);

render();
})();
