const initialTournaments = [
 {id:"solo-cup",name:"Solo Survival Cup",mode:"Solo",slots:48,joined:17,reward:100,description:"A solo-format community competition. Play fairly, follow the match rules and submit your result for review."},
 {id:"squad-cup",name:"Squad Champions Cup",mode:"Squad",slots:12,joined:5,reward:250,description:"Bring your team together for a squad-format community competition. Team roster and results are reviewed by the admin."}
];
const defaultRanks=[{name:"ShadowX",points:980},{name:"ProHunter",points:850},{name:"FireKing",points:720},{name:"Player One",points:120}];
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}};
let tournaments=read("ax_tournaments",initialTournaments);
let joined=read("ax_joined",[]);
let points=read("ax_points",120);
let filter="All";
const $=s=>document.querySelector(s);
function save(){localStorage.setItem("ax_tournaments",JSON.stringify(tournaments));localStorage.setItem("ax_joined",JSON.stringify(joined));localStorage.setItem("ax_points",String(points));}
function toast(msg){const el=$("#toast");el.textContent=msg;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2100)}
function updateStats(){$("#heroPoints").textContent=points;$("#heroJoined").textContent=joined.length;$("#heroRank").textContent=points>=700?"ELITE":points>=300?"VETERAN":"ROOKIE"}
function renderTournaments(){
 const list=$("#tournamentList");const visible=tournaments.filter(t=>filter==="All"||t.mode===filter);
 list.innerHTML=visible.length?"":"<div class='empty'>No tournaments in this category yet.</div>";
 visible.forEach(t=>{const isJoined=joined.includes(t.id);const card=document.createElement("article");card.className="tournament-card";
 card.innerHTML=`<div class="card-top"><span class="mode-tag ${t.mode.toLowerCase()}">${t.mode.toUpperCase()}</span><span class="sample">COMMUNITY EVENT</span></div><h3></h3><div class="meta"><div><small>REGISTERED</small><strong>${t.joined}/${t.slots}</strong></div><div><small>REWARD</small><strong>${t.reward} pts</strong></div><div><small>ENTRY</small><strong>FREE</strong></div></div><div class="card-actions"><button class="primary" ${isJoined?"disabled":""}>${isJoined?"REGISTERED ✓":"View & join"}</button><button class="secondary">Details</button></div>`;
 card.querySelector("h3").textContent=t.name;
 card.querySelector(".primary").addEventListener("click",()=>joinTournament(t.id));
 card.querySelector(".secondary").addEventListener("click",()=>showDetails(t));
 list.append(card);
 });
 updateStats();
}
function renderRanks(){
 const ranks=[...defaultRanks];ranks[3].points=points;ranks.sort((a,b)=>b.points-a.points);
 $("#leaderboardPreview").innerHTML=ranks.slice(0,4).map((p,i)=>`<div class="rank-row"><span class="rank-number">${i+1}</span><span class="rank-name">${escapeHTML(p.name)}</span><span class="rank-points">${p.points} PTS</span></div>`).join("");
}
function escapeHTML(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function joinTournament(id){const t=tournaments.find(x=>x.id===id);if(!t||joined.includes(id))return;if(t.joined>=t.slots){toast("This tournament is full");return}joined.push(id);t.joined++;save();renderTournaments();renderRanks();toast("You're registered in the demo!")}
function showDetails(t){$("#dialogContent").innerHTML=`<span class="mode-tag ${t.mode.toLowerCase()}">${t.mode.toUpperCase()}</span><h2>${escapeHTML(t.name)}</h2><p>${escapeHTML(t.description)}</p><ul><li>Free entry — no deposits or paid entry.</li><li>Maximum slots: ${t.slots}</li><li>Demo reward: ${t.reward} points for eligible results.</li><li>Follow the organizer's fair-play rules.</li></ul><div class="notice">Demo only: no real game-room integration, prizes, or match verification is connected yet.</div>`;$("#detailsDialog").showModal()}
function page(name){
 document.querySelectorAll(".nav-item").forEach(b=>b.classList.toggle("selected",b.dataset.page===name));
 const main=document.querySelector("main");main.dataset.page=name;
 if(name==="home"||name==="matches"){document.querySelector(".hero").hidden=name==="matches";document.querySelector(".leaderboard-head").hidden=name==="matches";document.querySelector(".leaderboard-preview").hidden=name==="matches";document.querySelector(".section-head").hidden=false;$("#tournamentList").hidden=false;document.querySelector(".filters").hidden=false;document.querySelector(".section-head h2").textContent=name==="matches"?"All tournaments":"Featured tournaments";return}
 document.querySelector(".hero").hidden=true;document.querySelector(".section-head").hidden=true;document.querySelector(".filters").hidden=true;$("#tournamentList").hidden=true;document.querySelector(".leaderboard-head").hidden=true;document.querySelector(".leaderboard-preview").hidden=true;
 let panel=document.querySelector(".page-panel");if(panel)panel.remove();panel=document.createElement("section");panel.className="page-panel";main.append(panel);
 if(name==="leaderboard"){panel.innerHTML="<p class='eyebrow'>SEASON STANDINGS</p><h2>Leaderboard</h2>";panel.append($("#leaderboardPreview").cloneNode(true));panel.lastChild.style.display="block"}
 if(name==="profile"){panel.innerHTML=`<p class="eyebrow">PLAYER CARD</p><h2>Player One</h2><p>Community member · Rookie tier</p><h2 style="color:var(--orange)">${points} points</h2><p>${joined.length} demo tournament registrations</p><div class="notice">Profile is stored on this device for this prototype. Account login and cloud sync will be added later.</div>`}
 if(name==="admin"){panel.innerHTML=`<p class="eyebrow">ORGANIZER TOOLS</p><h2>Create a tournament</h2><label class="field-label" for="tName">Tournament name</label><input class="field" id="tName" maxlength="40" placeholder="e.g. Friday Night Cup"><label class="field-label" for="tMode">Mode</label><select class="field" id="tMode"><option>Solo</option><option>Squad</option></select><label class="field-label" for="tSlots">Maximum slots</label><input class="field" id="tSlots" type="number" min="2" max="100" value="24"><label class="field-label" for="tReward">Demo points reward</label><input class="field" id="tReward" type="number" min="1" max="1000" value="100"><button class="primary" id="publishBtn">Publish demo tournament</button><div class="notice">This prototype has no secure admin login. Do not use it to manage real competitions yet.</div>`;$("#publishBtn").onclick=()=>{const name=$("#tName").value.trim(),mode=$("#tMode").value,slots=Number($("#tSlots").value),reward=Number($("#tReward").value);if(!name||!Number.isInteger(slots)||slots<2||slots>100||!Number.isInteger(reward)||reward<1||reward>1000){toast("Check the tournament details");return}tournaments.unshift({id:"custom-"+Date.now(),name,mode,slots,joined:0,reward,description:"Organizer-created demo tournament. Details and match rules will be provided by the organizer."});save();filter="All";renderTournaments();page("matches");toast("Demo tournament published")}}
}
document.querySelectorAll(".filter").forEach(b=>b.addEventListener("click",()=>{filter=b.dataset.filter;document.querySelectorAll(".filter").forEach(x=>x.classList.toggle("active",x===b));renderTournaments()}));
document.querySelectorAll("[data-page]").forEach(b=>b.addEventListener("click",()=>page(b.dataset.page)));
$("#profileShortcut").onclick=()=>page("profile");
renderTournaments();renderRanks();updateStats();
if("serviceWorker" in navigator && location.protocol.startsWith("http"))navigator.serviceWorker.register("./sw.js").catch(()=>{});
