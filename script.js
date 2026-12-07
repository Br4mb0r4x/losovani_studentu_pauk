(() => {
"use strict";
const $ = id => document.getElementById(id);
const STORAGE = "pokemon-arena-github-v2";
const pokemon = [
 ["Pikachu",25,"⚡"],["Charizard",6,"🔥"],["Bulbasaur",1,"🌿"],["Squirtle",7,"💧"],
 ["Eevee",133,"✨"],["Gengar",94,"👻"],["Snorlax",143,"💤"],["Lucario",448,"🥊"],
 ["Greninja",658,"💧"],["Jigglypuff",39,"🎵"],["Gyarados",130,"🌊"],["Mewtwo",150,"🔮"],
 ["Arcanine",59,"🔥"],["Dragonite",149,"🐉"],["Psyduck",54,"💦"],["Vulpix",37,"🔥"],
 ["Machamp",68,"💪"],["Umbreon",197,"🌙"],["Lapras",131,"❄️"],["Blaziken",257,"🔥"]
];
const fresh = () => ({students:[], used:[], history:[], battles:0});
let state = load(), currentPair = null, battleTimer = null, audioOn = false, audioCtx = null, drawing = false, lastEliminatedIds = [];
function load(){try{return {...fresh(),...JSON.parse(localStorage.getItem(STORAGE)||"{}")}}catch{return fresh()}}
function save(){try{localStorage.setItem(STORAGE,JSON.stringify(state))}catch{}}
function escapeHTML(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function shuffle(a){let x=[...a];for(let i=x.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[x[i],x[j]]=[x[j],x[i]]}return x}
function randomPokemon(){return pokemon[Math.floor(Math.random()*pokemon.length)]}
function remaining(){return state.students.filter(s=>!state.used.includes(s.id))}
function updateStats(){
 $("totalCount").textContent=state.students.length;$("leftCount").textContent=remaining().length;
 $("battleCount").textContent=state.battles;$("rosterChip").textContent=`${remaining().length} / ${state.students.length}`;
 $("boardCounter").textContent=`${state.students.length} TRENÉRŮ`;
 $("drawBtn").disabled=drawing||remaining().length<2;
 $("drawBtn").innerHTML=remaining().length<2?"◉ NEDOSTATEK TRENÉRŮ":'<span>◉</span> SPUSTIT LOSOVÁNÍ <b>→</b>';
}
function renderRoster(){
 $("rosterList").innerHTML=state.students.length?state.students.map((s,i)=>`<div class="roster-item ${state.used.includes(s.id)?"used":""}"><span class="avatar">${String(i+1).padStart(2,"0")}</span><span class="student-label">${escapeHTML(s.name)}</span>${state.used.includes(s.id)?'<span class="used-label">VYBRÁN</span>':""}<button class="remove-student" data-remove="${s.id}" title="Odebrat studenta">×</button></div>`).join(""):'<p class="tiny-note">Seznam je zatím prázdný. Přidej jména studentů.</p>';
}
function renderBoard(){
 const list=state.students;
 if(!list.length){$("nameBoard").innerHTML='<div class="empty-board"><span>✦</span><b>Aréna čeká na trenéry</b><small>Přidej studenty do seznamu vlevo.</small></div>';return}
 $("nameBoard").innerHTML=list.map((s,i)=>`<div class="name-tile ${state.used.includes(s.id)||lastEliminatedIds.includes(s.id)?"is-out":""}" data-id="${s.id}"><span class="tile-icon">✦</span><span class="tile-name">${escapeHTML(s.name)}</span><span class="tile-number">${String(i+1).padStart(2,"0")}</span></div>`).join("");
}
function renderHistory(){
 $("historyList").innerHTML=state.history.length?state.history.slice(0,12).map(h=>`<div class="history-entry">${h.type==="battle"?"🏆":"🎲"} ${escapeHTML(h.text)}</div>`).join(""):'<p class="tiny-note">Zatím se neodehrál žádný zápas.</p>';
}
function render(){renderRoster();renderBoard();renderHistory();updateStats()}
function addStudent(name){
 name=name.trim();if(!name)return;
 if(state.students.some(s=>s.name.toLocaleLowerCase("cs")===name.toLocaleLowerCase("cs"))){alert("Toto jméno už v seznamu je.");return}
 state.students.push({id:Date.now()+Math.random(),name});save();render();
}
$("addForm").addEventListener("submit",e=>{e.preventDefault();addStudent($("studentName").value);$("studentName").value="";$("studentName").focus()});
$("rosterList").addEventListener("click",e=>{
 const btn=e.target.closest("[data-remove]");if(!btn)return;
 const id=Number(btn.dataset.remove);
 if(currentPair?.some(p=>p.student.id===id)&&battleTimer){clearInterval(battleTimer);battleTimer=null}
 state.students=state.students.filter(s=>s.id!==id);state.used=state.used.filter(x=>x!==id);
 if(currentPair?.some(p=>p.student.id===id)){currentPair=null;resetArena()}
 save();render();
});
$("demoBtn").addEventListener("click",()=>["Ash","Misty","Brock","Serena","Gary","May"].forEach(addStudent));
$("resetRoundBtn").addEventListener("click",()=>{
 if(!confirm("Začít nové losovací kolo? Historie zůstane zachována."))return;
 if(battleTimer){clearInterval(battleTimer);battleTimer=null}
 state.used=[];lastEliminatedIds=[];currentPair=null;drawing=false;resetArena();
 $("selectionResult").hidden=true;$("drawStatus").textContent="PŘIPRAVENO";
 $("drawMessage").lastElementChild.textContent="Nové kolo je připraveno. Kdo bude další?";
 save();render();
});
$("clearHistoryBtn").addEventListener("click",()=>{if(confirm("Opravdu smazat kroniku akademie?")){state.history=[];save();renderHistory()}});
$("fullscreenBtn").addEventListener("click",()=>{if(!document.fullscreenElement)document.documentElement.requestFullscreen?.();else document.exitFullscreen?.()});
$("soundToggle").addEventListener("click",()=>{audioOn=!audioOn;$("soundToggle").classList.toggle("sound-on",audioOn);$("soundToggle").textContent=audioOn?"♫":"♪";if(audioOn)tone(440,.08)});
function tone(freq=440,duration=.12,type="sine"){
 if(!audioOn)return;try{audioCtx=audioCtx||new (window.AudioContext||window.webkitAudioContext)();const o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type=type;o.frequency.value=freq;g.gain.setValueAtTime(.045,audioCtx.currentTime);g.gain.exponentialRampToValueAtTime(.001,audioCtx.currentTime+duration);o.connect(g);g.connect(audioCtx.destination);o.start();o.stop(audioCtx.currentTime+duration)}catch{}
}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
function tileById(id){return [...$("nameBoard").querySelectorAll(".name-tile")].find(el=>Number(el.dataset.id)===Number(id))}
function moveBallTo(tile){
 const runner=$("ballRunner"),board=$("nameBoard"),frame=board.parentElement;
 const r=tile.getBoundingClientRect(),f=frame.getBoundingClientRect();
 runner.style.left=(r.left-f.left+r.width/2)+"px";
 runner.style.top=(r.top-f.top+r.height/2)+"px";
}
async function scanAndSelect(candidate,index){
 const tile=tileById(candidate.id);if(!tile)return;
 moveBallTo(tile);$("ballRunner").classList.add("visible");
 const runner=$("ballRunner");runner.animate([{transform:"translate(-50%,-50%) scale(.65)"},{transform:"translate(-50%,-50%) scale(1.2)"},{transform:"translate(-50%,-50%) scale(1)"}],{duration:480,easing:"ease-out"});
 tile.classList.add("is-scanning");tone(500,.09,"triangle");
 $("drawMessage").lastElementChild.textContent=index===0?"Pokéball hledá prvního soupeře…":"Pokéball hledá posledního finalistu…";
 await wait(750);tile.classList.remove("is-scanning");tile.classList.add("is-selected");tone(780,.2,"sine");
 $("drawMessage").lastElementChild.textContent=`${candidate.name} ${index===0?"je první vybraný trenér!":"postupuje do finále!"}`;
 await wait(650);$("ballRunner").classList.remove("visible");
}
async function startDraw(){
 if(drawing||remaining().length<2)return;
 drawing=true;updateStats();$("drawStatus").textContent="POKÉBALL V AKCI";$("selectionResult").hidden=true;
 $("championBanner").hidden=true;$("battleBtn").disabled=true;
 if(battleTimer){clearInterval(battleTimer);battleTimer=null}
 currentPair=null;resetArena();
 const pool=shuffle(remaining()),chosen=[pool[0],pool[1]];lastEliminatedIds=[];
 $("drawMessage").lastElementChild.textContent="Všichni trenéři na svých místech… losování začíná!";
 const tiles=[...$("nameBoard").querySelectorAll(".name-tile")];
 tiles.forEach(t=>{t.classList.remove("is-out","is-selected","is-scanning")});
 await wait(550);
 // Napínavá jízda po všech políčkách. U každého se Pokéball krátce zastaví.
 const order=shuffle(remaining());
 for(let i=0;i<order.length;i++){
   const t=tileById(order[i].id);if(!t)continue;
   moveBallTo(t);$("ballRunner").classList.add("visible");
   t.classList.add("is-scanning");tone(260+i*13,.035,"triangle");
   await wait(i<order.length-1?105:240);
   t.classList.remove("is-scanning");
   if(chosen.some(c=>c.id===order[i].id))t.classList.add("is-selected");
   else t.classList.add("is-out");
 }
 $("ballRunner").classList.remove("visible");
 // Reveal first, then second finalist explicitly.
 for(let i=0;i<chosen.length;i++){await scanAndSelect(chosen[i],i)}
 state.used.push(...chosen.map(s=>s.id));
 currentPair=chosen.map((student,i)=>({student,pokemon:randomPokemon(),hp:100,maxHp:100,attack:15+Math.floor(Math.random()*9),defense:Math.floor(Math.random()*5),index:i}));
 $("selectedPair").innerHTML=currentPair.map((p,i)=>`<div class="selected-person"><span style="font-size:22px">${i===0?"🔴":"🔵"}</span><div><strong>${escapeHTML(p.student.name)}</strong><small>POSTUPUJE DO FINÁLE</small></div></div>`).join("");
 $("selectionResult").hidden=false;$("drawStatus").textContent="FINALISTÉ VYBRÁNI";
 $("drawMessage").lastElementChild.textContent="Máme dva finalisty! Ať začne Pokémoní souboj.";
 $("arenaStatus").innerHTML="<i></i> SOUPEŘI PŘIPRAVENI";setupArena();$("battleBtn").disabled=false;
 drawing=false;save();render();$("arenaSection").scrollIntoView({behavior:"smooth",block:"center"});
}
$("drawBtn").addEventListener("click",startDraw);
function resetArena(){
 $("championBanner").hidden=true;$("battleLog").innerHTML='<p class="log-placeholder">Zde se objeví průběh finálního souboje…</p>';
 $("battleInfo").innerHTML="<b>⚡ Aréna je připravena</b><small>Po vylosování dvou trenérů začne automatický souboj.</small>";
 $("arenaStatus").innerHTML="<i></i> ČEKÁ NA SOUPEŘE";$("battleBtn").disabled=true;$("battleBtn").textContent="⚔ ZAČÍT SOUBOJ";
 for(let i=0;i<2;i++){
  $("name"+i).textContent="???";$("pokemon"+i).textContent="Čeká na trenéra";$("art"+i).innerHTML='<span class="silhouette">?</span>';
  $("hpText"+i).textContent="— / 100";$("hpBar"+i).style.width="100%";$("state"+i).textContent="PŘIPRAVEN";
  $("fighter"+i).classList.remove("defeated","attacking-left","attacking-right","hit");
 }
}
function setupArena(){
 currentPair.forEach((p,i)=>{
  $("name"+i).textContent=p.student.name;$("pokemon"+i).textContent=p.pokemon[0];
  $("art"+i).innerHTML=`<img src="https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${p.pokemon[1]}.png" alt="${p.pokemon[0]}">`;
  $("hpText"+i).textContent="100 / 100";$("hpBar"+i).style.width="100%";$("hpBar"+i).style.background="linear-gradient(90deg,#55e39c,#b3f36d)";
  $("state"+i).textContent="READY TO BATTLE";$("fighter"+i).classList.remove("defeated");
 });
 $("battleLog").innerHTML="";addLog("🎺 Trenéři nastupují do arény!");addLog(`⚔️ ${currentPair[0].pokemon[0]} vs. ${currentPair[1].pokemon[0]} — souboj může začít!`);
 $("battleInfo").innerHTML="<b>⚡ Finále je připraveno!</b><small>Automatický souboj se spustí po kliknutí. Dál už učitel nemusí nic ovládat.</small>";
}
function addLog(text){const p=document.createElement("p");p.textContent=text;$("battleLog").appendChild(p);$("battleLog").scrollTop=$("battleLog").scrollHeight}
function updateHp(i){
 const p=currentPair[i];$("hpText"+i).textContent=`${p.hp} / ${p.maxHp}`;
 $("hpBar"+i).style.width=(p.hp/p.maxHp*100)+"%";
 $("hpBar"+i).style.background=p.hp<30?"linear-gradient(90deg,#ff5475,#ff9a72)":p.hp<55?"linear-gradient(90deg,#ffb347,#ffe16a)":"linear-gradient(90deg,#55e39c,#b3f36d)";
}
function animateAttack(attacker,defender,damage,special){
 const fighter=$("fighter"+attacker),target=$("fighter"+defender);
 fighter.classList.remove("attacking-left","attacking-right");void fighter.offsetWidth;
 fighter.classList.add(attacker===0?"attacking-left":"attacking-right");
 setTimeout(()=>{target.classList.remove("hit");void target.offsetWidth;target.classList.add("hit");$("battleFlash").classList.remove("flash");void $("battleFlash").offsetWidth;$("battleFlash").classList.add("flash")},180);
 const call=$("attackCallout");call.textContent=special?"✦ SPECIÁLNÍ ÚTOK!":"⚡ ÚTOK!";call.classList.remove("show");void call.offsetWidth;call.classList.add("show");
 tone(special?190:320,.16,special?"sawtooth":"triangle");
}
function battleStep(turn){
 if(!currentPair)return;
 const a=turn%2,d=1-a,att=currentPair[a],def=currentPair[d];
 const special=Math.random()<.24,base=special?27+Math.floor(Math.random()*15):att.attack+Math.floor(Math.random()*10);
 const damage=Math.max(8,base-def.defense);
 def.hp=Math.max(0,def.hp-damage);
 animateAttack(a,d,damage,special);updateHp(d);
 $("state"+a).textContent=special?"SPECIAL MOVE!":"ATTACKING";$("state"+d).textContent=def.hp<30?"CRITICAL HP!":"UNDER ATTACK";
 addLog(`${special?"✦ SPECIÁLNÍ ÚTOK":"⚡ "+att.pokemon[0]}: ${att.student.name} způsobuje ${damage} HP poškození.`);
 $("battleInfo").innerHTML=`<b>${escapeHTML(att.student.name)} útočí!</b><small>${att.pokemon[0]} zasahuje soupeře. Zbývá mu ${def.hp} HP.</small>`;
 if(def.hp<=0){finishBattle(a,d);return true}
 return false;
}
function startBattle(){
 if(!currentPair||battleTimer)return;
 $("battleBtn").disabled=true;$("battleBtn").textContent="⚔ SOUBOJ PROBÍHÁ";$("arenaStatus").innerHTML="<i></i> LIVE BATTLE";
 $("battleInfo").innerHTML="<b>🔥 SOUBOJ ZAČAL!</b><small>Automatické útoky probíhají… sleduj arénu!</small>";
 addLog("🔔 ROZHODČÍ ZAHÁJIL ZÁPAS!");
 let turn=0;
 // Short dramatic countdown, then autonomous alternating attacks.
 $("battleInfo").innerHTML="<b>3… 2… 1… BOJ!</b><small>Trenéři, připravte své Pokémony!</small>";
 let countdown=3;
 const countTimer=setInterval(()=>{
  countdown--;tone(350+countdown*80,.12);
  if(countdown<=0){clearInterval(countTimer);addLog("💥 FIGHT! Pokémonové vyrážejí do útoku!");battleTimer=setInterval(()=>{const ended=battleStep(turn++);if(ended){clearInterval(battleTimer);battleTimer=null}},1150)}
  else $("battleInfo").innerHTML=`<b>${countdown}…</b><small>Aréna se otřásá napětím!</small>`;
 },650);
 $("battleBtn").dataset.countdown="1";
}
function finishBattle(winner,loser){
 if(battleTimer){clearInterval(battleTimer);battleTimer=null}
 const win=currentPair[winner],lose=currentPair[loser];
 $("fighter"+loser).classList.add("defeated");$("state"+winner).textContent="CHAMPION";$("state"+loser).textContent="FAINTED";
 $("arenaStatus").innerHTML="<i></i> ZÁPAS UKONČEN";
 $("battleInfo").innerHTML=`<b>🏆 ${escapeHTML(win.student.name)} vítězí!</b><small>${escapeHTML(lose.student.name)} prohrává finální souboj.</small>`;
 $("championBanner").hidden=false;$("winnerName").textContent=win.student.name+" · "+win.pokemon[0];$("loserName").textContent=lose.student.name+" jde k tabuli na zkoušení.";
 $("battleBtn").textContent="✓ SOUboj UKONČEN";$("battleBtn").disabled=true;
 addLog(`🏆 ${win.pokemon[0]} vítězí! ${win.student.name} vyhrává arénu.`);
 addLog(`📚 ${lose.student.name} prohrává a pokračuje ke zkoušení.`);
 state.battles++;state.history.unshift({type:"battle",text:`${win.student.name} (${win.pokemon[0]}) porazil/a ${lose.student.name} (${lose.pokemon[0]}). ${lose.student.name} jde k tabuli.`});
 save();updateStats();renderRoster();renderHistory();tone(880,.35);
}
$("battleBtn").addEventListener("click",startBattle);
render();resetArena();
})();