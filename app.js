
const SUPABASE_URL = 'https://klyukiaicuxamfmxpyau.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_Zhz3ULm4Htdba2-SykYuxw_5iXeuuh_';
const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const KEY='arenaX_v44_local';
let state={points:120,joined:[],teams:[],events:[],notifications:['Welcome to ARENA X!'],name:'Player',handle:'player',user:null,isAdmin:false};
let filter='All', matchTab='upcoming', selectedGameMode=null;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function toast(t){let x=$('#toast');x.textContent=t;x.classList.add('show');setTimeout(()=>x.classList.remove('show'),2600)}
function nav(p){
 if(!state.user && p!=='auth'){
   p='auth';
 }
 if(p==='matches'){selectedGameMode=null;showGameModeSelect()}
 if(p==='admin' && !state.isAdmin){
   p='auth';
   toast('Admin access denied. Sign in with the authorised admin account.');
 }
 $$('.page').forEach(x=>x.classList.toggle('active',x.id==='page-'+p));
 $$('.nav-item').forEach(x=>x.classList.toggle('selected',x.dataset.nav===p));
 window.scrollTo({top:0,behavior:'smooth'});
 if(p==='admin')p='profile';
 if(p==='profile')renderAdmin();
}
function asEvent(row, players=[]){let d=new Date(row.starts_at);return {...row,date:Number.isNaN(d.getTime())?'Date TBA':d.toLocaleDateString('en-CA'),time:Number.isNaN(d.getTime())?'TBA':d.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'}),players,roomId:'',roomPass:''}}
function banner(e){let sub=e.mode==='Solo'?'SOLO FULL MAP':e.mode==='Duo'?'DUO FULL MAP':'SQUAD FULL MAP';return `<div class="event-banner ${String(e.mode||'Solo').toLowerCase()}"><div class="banner-label">ARENA X · COMMUNITY SERIES</div><div class="banner-title">${esc(e.title||'Untitled Tournament')}</div><div class="banner-mark">${e.mode==='Solo'?'01':e.mode==='Duo'?'02':'04'}</div><span class="banner-mode">${sub}</span></div>`}
function countdown(e){let target=new Date(e.starts_at).getTime(),diff=target-Date.now();if(Number.isNaN(target))return 'TIME TBA';if(diff<=0)return 'MATCH STARTED';let d=Math.floor(diff/86400000),h=Math.floor(diff%86400000/3600000),m=Math.floor(diff%3600000/60000),sec=Math.floor(diff%60000/1000);return `${d?d+'d ':''}${String(h).padStart(2,'0')}h ${String(m).padStart(2,'0')}m ${String(sec).padStart(2,'0')}s LEFT`}
async function loadEvents(){
 const {data,error}=await db.from('tournaments').select('*').order('starts_at',{ascending:true});
 if(error){console.error(error);toast('Could not load tournaments: '+error.message);return}
 const rows=data||[];
 const ids=rows.map(x=>x.id);
 let regs=[];
 if(ids.length){const r=await db.from('tournament_registrations').select('id,tournament_id,user_id,player_name').in('tournament_id',ids);if(r.error){console.error(r.error)}else regs=r.data||[]}
 state.events=rows.map(row=>asEvent(row,regs.filter(r=>r.tournament_id===row.id).map(r=>r.player_name)));
 state.joined=state.user?regs.filter(r=>r.user_id===state.user.id).map(r=>r.tournament_id):[];
 render();
}
function showGameModeSelect(){if($('#modeSelectView'))$('#modeSelectView').hidden=false;if($('#modeTournamentView'))$('#modeTournamentView').hidden=true}
function showModeTournaments(mode){selectedGameMode=mode;$('#modeSelectView').hidden=true;$('#modeTournamentView').hidden=false;$('#selectedModeLabel').textContent=mode.toUpperCase();$('#modePageTitle').textContent=mode;renderEvents();renderMatches()}
function renderEvents(){let list=state.events.filter(e=>(e.game_mode||'Full Map')===selectedGameMode);$('#tournamentList').innerHTML=list.map(e=>`<article class="tournament-card">${banner(e)}<div class="event-body"><h3>${esc(e.title)}</h3><div class="countdown-row"><span class="countdown-label">STARTS IN</span><strong data-countdown="${e.id}">${countdown(e)}</strong></div><div class="event-meta"><span>◷ ${esc(e.date)} · ${esc(e.time)}</span><span>FREE ENTRY</span></div><div class="event-meta"><span>◉ ${esc(e.game_mode||'Full Map')} · ${esc(e.mode)}</span><span>${e.players.length}/${e.slots} players</span></div><div class="event-footer"><span class="slots">${Math.max(0,e.slots-e.players.length)} slots left</span><button class="join-btn" data-details="${e.id}">VIEW DETAILS</button></div></div></article>`).join('')||'<div class="panel">No tournaments published yet.</div>';$('#heroCount').textContent=String(state.events.length).padStart(2,'0')}
function tickCountdowns(){$$('[data-countdown]').forEach(el=>{let e=state.events.find(x=>String(x.id)===el.dataset.countdown);if(e)el.textContent=countdown(e)})}
function renderMatches(){let a=state.events.filter(e=>state.joined.includes(e.id));$('#myMatches').innerHTML=a.length?a.map(e=>`<div class="panel">${banner(e)}<h3 style="margin-top:14px">${esc(e.title)}</h3><p class="muted">${esc(e.date)} · ${esc(e.time)} · ${esc(e.mode)}</p><button class="outline-btn" data-details="${e.id}">View details</button></div>`).join(''):'<div class="panel">No matches joined yet. Open Matches to explore tournaments.</div>'}
function render(){
 renderEvents();
 $('#heroPoints').textContent=state.points;$('#heroRank').textContent=state.points>=500?'VETERAN':'ROOKIE';
 $('#profileNameDisplay').textContent=state.name;$('#profileHandle').textContent='@'+state.handle;$('#profileInitial').textContent=(state.name[0]||'P').toUpperCase();$('#profilePoints').textContent=state.points;$('#profileJoined').textContent=state.joined.length;$('#profileTeams').textContent=state.teams.length;
 $('#rankPoints').textContent=state.points+' XP';$('#rankPosition').textContent=state.points>=500?'You are climbing the veteran tier.':'Play more events to climb the board.';
 $('#badges').innerHTML=`<span class="badge-item">✦ First steps</span>${state.joined.length?'<span class="badge-item">⚔ Match joiner</span>':''}${state.teams.length?'<span class="badge-item">♧ Team founder</span>':''}`;
 let ranks=[['01','Community Leader','980 XP'],['02','NovaRush','840 XP'],['03',esc(state.name),state.points+' XP']];
 $('#leaderboardPreview').innerHTML=ranks.map(r=>`<div class="leader-row"><span class="rank-num">${r[0]}</span><span class="rank-name">${r[1]}</span><span class="rank-score">${r[2]}</span></div>`).join('');$('#fullLeaderboard').innerHTML=$('#leaderboardPreview').innerHTML;
 $('#teamList').innerHTML=state.teams.map(t=>`<div class="panel"><h3>${esc(t.name)} <span class="level-pill">${esc(t.tag)}</span></h3><p class="muted">Team saved on this device.</p></div>`).join('');
 renderMatches();$('#notificationList').innerHTML=state.notifications.map(n=>`<div class="panel">♢ ${esc(n)}</div>`).join('')||'<div class="panel">No notifications yet.</div>';renderAdmin();
}
async function openDetails(id){
 let e=state.events.find(x=>String(x.id)===String(id));if(!e)return;
 let registered=state.joined.includes(e.id), room={room_id:'',room_password:''};
 if(registered&&state.user){let q=await db.from('tournament_room_secrets').select('room_id,room_password').eq('tournament_id',e.id).maybeSingle();if(!q.error&&q.data)room=q.data}
 let players=e.players||[];
 $('#dialogContent').innerHTML=`${banner(e)}<h2 style="margin:18px 0 5px">${esc(e.title)}</h2><p class="muted">${esc(e.mode)} · ${esc(e.date)} · ${esc(e.time)}</p><div class="details-grid"><div><small>PLAYER SLOTS</small><b>${players.length}/${e.slots}</b></div><div><small>ENTRY</small><b>FREE</b></div><div><small>MODE</small><b>${esc(e.mode)}</b></div></div><section class="detail-section"><h3>Match rules</h3><p>${esc(e.rules||'Rules will be announced by the organiser.')}</p></section><section class="detail-section"><h3>Room ID & password</h3>${registered?`<p><b>Room ID:</b> ${esc(room.room_id||'Not announced yet')}<br><b>Password:</b> ${esc(room.room_password||'Not announced yet')}</p>`:'<p>Room details are visible only to registered players after joining.</p>'}</section><section class="detail-section"><h3>Registered players (${players.length})</h3>${players.length?`<ol class="player-list">${players.map(n=>`<li>${esc(n)}</li>`).join('')}</ol>`:'<p>No players registered yet.</p>'}</section>${registered?'<button class="outline-btn full" disabled>✓ You are registered</button>':state.user?`<label class="join-name-label">Player name<input id="joinPlayerName" maxlength="32" placeholder="Enter your in-game name" value="${esc(state.name)}"></label><button class="primary-btn full" id="confirmJoin" data-confirm-join="${e.id}">Register for tournament</button>`:'<button class="primary-btn full" id="needLogin">Login to register</button>'}<p class="security-note">Room credentials are protected by Supabase database access policies.</p>`;
 $('#detailsDialog').showModal();$('#needLogin')?.addEventListener('click',()=>{$('#detailsDialog').close();nav('auth')});
}
async function refreshSession(){
 const {data:{session}}=await db.auth.getSession();state.user=session?.user||null;state.isAdmin=false;
 if(state.user){
   const {data,error}=await db.from('user_roles').select('role').eq('user_id',state.user.id).maybeSingle();
   state.isAdmin=!error&&data?.role==='admin';
   state.name=state.user.user_metadata?.player_name||state.user.email?.split('@')[0]||'Player';
   state.handle=state.user.user_metadata?.username||state.name.toLowerCase().replace(/[^a-z0-9]/g,'');
   $('#authAdminPanel').hidden=true;
   toast(state.isAdmin?'Admin account verified.':'Signed in successfully.');
 }else{state.name='Player';state.handle='player';}
 renderAdmin();render();
}
function renderAdmin(){
 if(!$('#adminConsole'))return;
 $('#adminGate').hidden=!!state.isAdmin;$('#adminConsole').hidden=!state.isAdmin;
 if($('#playerProfileContent'))$('#playerProfileContent').hidden=!!state.isAdmin;
 if($('#adminProfileContent'))$('#adminProfileContent').hidden=!state.isAdmin;
 if(state.isAdmin){
  $('#adminEventCount').textContent=state.events.length;
  $('#adminJoinCount').textContent=state.events.reduce((n,e)=>n+e.players.length,0);
  $('#adminTeamCount').textContent=state.teams.length;
  $('#adminEvents').innerHTML=state.events.map(e=>`<div class="leader-row"><span class="rank-name">${esc(e.title)}<small style="display:block;color:#8d96aa;margin-top:4px">${esc(e.mode)} · ${e.players.length}/${e.slots} registered</small></span><button class="outline-btn" data-admin-edit="${e.id}">Edit room</button><button class="outline-btn" data-delete="${e.id}">Remove</button></div>`).join('')||'<p>No tournaments yet.</p>';
 }
}
async function doLogin(email,password){
 // Clear any previously cached/authenticated session before testing new credentials.
 const signedOut=await db.auth.signOut();
 state.user=null;state.isAdmin=false;
 renderAdmin();
 if(signedOut.error) throw signedOut.error;
 const {data,error}=await db.auth.signInWithPassword({email,password});
 if(error) throw error;
 if(!data.session || !data.user) throw new Error('Login failed: no authenticated session returned.');
 await refreshSession();
 if(!state.user) throw new Error('Login failed: session could not be verified.');
 nav('profile');
}
$$('[data-nav]').forEach(b=>b.addEventListener('click',()=>nav(b.dataset.nav)));
$$('[data-game-mode]').forEach(b=>b.addEventListener('click',()=>showModeTournaments(b.dataset.gameMode)));
$('#backToGameModes').onclick=()=>showGameModeSelect();
$$('[data-scroll]').forEach(b=>b.addEventListener('click',()=>nav('matches')));
$('#tournamentList').addEventListener('click',ev=>{let b=ev.target.closest('[data-details]');if(b)openDetails(b.dataset.details)});
$('#myMatches').addEventListener('click',ev=>{let b=ev.target.closest('[data-details]');if(b)openDetails(b.dataset.details)});
$('#dialogContent').addEventListener('click',async ev=>{let b=ev.target.closest('[data-confirm-join]');if(!b)return;let e=state.events.find(x=>String(x.id)===b.dataset.confirmJoin),name=$('#joinPlayerName').value.trim();if(!name)return toast('Enter your player name first');if(!state.user)return toast('Please login first');if(!e||state.joined.includes(e.id))return toast('Already registered');if(e.players.length>=e.slots)return toast('Tournament is full');b.disabled=true;let {error}=await db.from('tournament_registrations').insert({tournament_id:e.id,user_id:state.user.id,player_name:name});if(error){b.disabled=false;return toast(error.message.includes('duplicate')?'You are already registered.':error.message)}state.notifications.unshift(`Registered for ${e.title}.`);state.name=name;await loadEvents();$('#detailsDialog').close();toast('Registered successfully!')});
$('#createTeam').onclick=()=>{let n=$('#teamName').value.trim(),t=$('#teamTag').value.trim().toUpperCase();if(!n||!t)return toast('Enter a team name and tag');state.teams.push({name:n,tag:t});state.notifications.unshift(`Your team ${n} was created.`);$('#teamName').value='';$('#teamTag').value='';render();toast('Team created')};
$('#showLogin').onclick=()=>{$('#playerLoginForm').hidden=false;$('#playerSignupForm').hidden=true;$('#showLogin').classList.add('active');$('#showSignup').classList.remove('active')};
$('#showSignup').onclick=()=>{$('#playerLoginForm').hidden=true;$('#playerSignupForm').hidden=false;$('#showSignup').classList.add('active');$('#showLogin').classList.remove('active')};
$('#showAdminLogin').onclick=()=>{$('#authAdminPanel').hidden=false;$('#authAdminPanel').scrollIntoView({behavior:'smooth',block:'center'})};
$('#playerLoginForm').addEventListener('submit',async ev=>{ev.preventDefault();try{await doLogin($('#playerLoginEmail').value.trim(),$('#playerLoginPassword').value)}catch(e){toast(e.message)}});
$('#playerSignupForm').addEventListener('submit',async ev=>{ev.preventDefault();let name=$('#signupName').value.trim(),handle=$('#signupHandle').value.trim();try{let {data,error}=await db.auth.signUp({email:$('#signupEmail').value.trim(),password:$('#signupPassword').value,options:{data:{player_name:name,username:handle}}});if(error)throw error;if(data.session){await refreshSession();nav('profile')}else toast('Signup submitted. Check your email to confirm, then login.')}catch(e){toast(e.message)}});
$('#adminDemoLogin').onclick=async()=>{
 try{
   await doLogin($('#adminEmail').value.trim(),$('#adminPassword').value);
   if(!state.isAdmin){
     await db.auth.signOut();
     state.user=null;state.isAdmin=false;
     renderAdmin();nav('auth');
     throw new Error('This account does not have the admin role.');
   }
 }catch(e){
   await db.auth.signOut();
   state.user=null;state.isAdmin=false;
   renderAdmin();nav('auth');
   toast(e.message);
 }
};
$('#adminLogout').onclick=async()=>{await db.auth.signOut();state.user=null;state.isAdmin=false;renderAdmin();nav('auth');toast('Signed out')};
$('#publishTournament').onclick=async()=>{
 if(!state.isAdmin)return toast('Admin access required');
 let title=$('#newTitle').value.trim(),date=$('#newDate').value,time=$('#newTime').value;
 if(!title||!date||!time)return toast('Enter title, date and time');
 let starts_at=new Date(`${date}T${time}:00`).toISOString();
 let {data,error}=await db.from('tournaments').insert({title,game_mode:$('#newGameMode').value,mode:$('#newMode').value,slots:+$('#newSlots').value,starts_at,rules:$('#newRules').value.trim()}).select().single();
 if(error)return toast(error.message);
 let room_id=$('#newRoomId').value.trim(),room_password=$('#newRoomPass').value.trim();
 if(room_id||room_password){let q=await db.from('tournament_room_secrets').upsert({tournament_id:data.id,room_id,room_password});if(q.error)toast('Tournament created, but room details failed: '+q.error.message)}
 ['newTitle','newRules','newRoomId','newRoomPass'].forEach(id=>$('#'+id).value='');await loadEvents();toast('Tournament published');
};
$('#adminEvents').addEventListener('click',async ev=>{
 let edit=ev.target.closest('[data-admin-edit]');if(edit){let e=state.events.find(x=>String(x.id)===edit.dataset.adminEdit);if(!e)return;let roomId=prompt('Room ID for '+e.title,'');if(roomId===null)return;let pass=prompt('Room password','');if(pass===null)return;let {error}=await db.from('tournament_room_secrets').upsert({tournament_id:e.id,room_id:roomId.trim(),room_password:pass.trim()});if(error)return toast(error.message);toast('Room details updated');return}
 let b=ev.target.closest('[data-delete]');if(!b)return;if(!confirm('Remove this tournament and its registrations?'))return;let {error}=await db.from('tournaments').delete().eq('id',b.dataset.delete);if(error)return toast(error.message);await loadEvents();toast('Tournament removed');
});
$('#clearNotifications').onclick=()=>{state.notifications=[];render()};$('#closeDialog').onclick=()=>$('#detailsDialog').close();
setInterval(tickCountdowns,1000);setTimeout(()=>$('#intro').classList.add('hide'),1700);
if('serviceWorker'in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
(async()=>{
 try{
   await refreshSession();
   await loadEvents();
   nav(state.user?'home':'auth');
 }catch(e){
   console.error('Startup session check failed:',e);
   nav('auth');
   toast('Please sign in to continue.');
 }finally{
   document.body.classList.remove('auth-pending');
 }
})();
