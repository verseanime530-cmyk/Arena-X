
const SUPABASE_URL = 'https://klyukiaicuxamfmxpyau.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_Zhz3ULm4Htdba2-SykYuxw_5iXeuuh_';
const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const KEY='arenaX_v44_local';
let state={coins:0,joined:[],teams:[],events:[],registrations:[],results:[],notifications:[],leaderboard:[],adminPlayers:[],adminPlayersLoaded:false,name:'Player',handle:'player',user:null,isAdmin:false};
let filter='All', matchTab='upcoming', selectedGameMode=null, matchStatusTab='upcoming';
function syncSlotOptions(){
 const gameMode=$('#newGameMode').value;
 const options=gameMode==='Full Map'?[48]:gameMode==='CS'?[2,4,8]:[2,4];
 const select=$('#newSlots');
 const previous=Number(select.value);
 select.innerHTML=options.map(n=>`<option value="${n}">${n}</option>`).join('');
 select.value=options.includes(previous)?String(previous):String(options[0]);
}
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function toast(t){let x=$('#toast');x.textContent=t;x.classList.add('show');setTimeout(()=>x.classList.remove('show'),2600)}
function nav(p){
 if(p==='admin')p='profile';
 if(!state.user && p!=='auth'){
   p='auth';
 }
 if(p==='matches'){selectedGameMode=null;showGameModeSelect()}
 $$('.page').forEach(x=>x.classList.toggle('active',x.id==='page-'+p));
 $$('.nav-item').forEach(x=>x.classList.toggle('selected',x.dataset.nav===p));
 window.scrollTo({top:0,behavior:'smooth'});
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
 state.registrations=regs; await loadTeams();
 state.events=rows.map(row=>asEvent(row,regs.filter(r=>r.tournament_id===row.id).map(r=>r.player_name)));
 state.joined=state.user?regs.filter(r=>r.user_id===state.user.id).map(r=>r.tournament_id):[]; await loadNotifications(); await loadLeaderboard();
 renderAdmin();
 render();
}
function showGameModeSelect(){if($('#modeSelectView'))$('#modeSelectView').hidden=false;if($('#modeTournamentView'))$('#modeTournamentView').hidden=true}
function showModeTournaments(mode){selectedGameMode=mode;matchStatusTab='upcoming';$('#modeSelectView').hidden=true;$('#modeTournamentView').hidden=false;$('#selectedModeLabel').textContent=mode.toUpperCase();$('#modePageTitle').textContent=mode;renderStatusTabs();renderEvents();renderMatches()}
function getMatchStatus(e,now=Date.now()){
 const start=new Date(e.starts_at).getTime();
 if(!Number.isFinite(start))return 'upcoming';
 if(now<start)return 'upcoming';
 if(now<start+20*60*1000)return 'ongoing';
 return 'completed';
}
function isTodayMatch(e){
 const d=new Date(e.starts_at),now=new Date();
 return Number.isFinite(d.getTime())&&d.getFullYear()===now.getFullYear()&&d.getMonth()===now.getMonth()&&d.getDate()===now.getDate();
}
function renderStatusTabs(){
 $$('.match-status-tab').forEach(b=>{const active=b.dataset.matchStatus===matchStatusTab;b.classList.toggle('active',active);b.setAttribute('aria-selected',String(active))});
}
function renderEvents(){
 const now=Date.now();
 let list=state.events.filter(e=>e.status!=='cancelled'&&(e.game_mode||'Full Map')===selectedGameMode);
 list=list.filter(e=>matchStatusTab==='completed'?(getMatchStatus(e,now)==='completed'&&isTodayMatch(e)):getMatchStatus(e,now)===matchStatusTab);
 $('#tournamentList').innerHTML=list.map(e=>{
  const status=getMatchStatus(e,now),completed=status==='completed',ongoing=status==='ongoing';
  const label=completed?'COMPLETED':ongoing?'LIVE NOW':'STARTS IN';
  const timing=completed?'Match completed':ongoing?'Match is live':countdown(e);
  return `<article class="tournament-card">${banner(e)}<div class="event-body"><h3>${esc(e.title)}</h3><div class="countdown-row"><span class="countdown-label">${label}</span><strong>${esc(timing)}</strong></div><div class="event-meta"><span>◷ ${esc(e.date)} · ${esc(e.time)}</span><span>FREE ENTRY</span></div><div class="event-meta"><span>◉ ${esc(e.game_mode||'Full Map')} · ${esc(e.mode)}</span><span>${e.players.length}/${e.slots} players</span></div><div class="event-footer"><span class="slots">${completed?'RESULTS':ongoing?'ONGOING':Math.max(0,e.slots-e.players.length)+' slots left'}</span><button class="join-btn" data-details="${e.id}">${completed?'VIEW DETAILS':'VIEW DETAILS'}</button></div></div></article>`;
 }).join('')||`<div class="panel empty-match-state">${matchStatusTab==='upcoming'?'No upcoming matches in this mode.':matchStatusTab==='ongoing'?'No matches are live right now.':'No completed matches today in this mode.'}</div>`;
 $('#heroCount').textContent=String(state.events.length).padStart(2,'0');
}
function tickCountdowns(){$$('[data-countdown]').forEach(el=>{let e=state.events.find(x=>String(x.id)===el.dataset.countdown);if(e)el.textContent=countdown(e)})}
function renderMatches(){let a=state.events.filter(e=>state.joined.includes(e.id));$('#myMatches').innerHTML=a.length?a.map(e=>`<div class="panel">${banner(e)}<h3 style="margin-top:14px">${esc(e.title)}</h3><p class="muted">${esc(e.date)} · ${esc(e.time)} · ${esc(e.mode)}</p><button class="outline-btn" data-details="${e.id}">View details</button></div>`).join(''):'<div class="panel">No matches joined yet. Open Matches to explore tournaments.</div>'}
function render(){
 renderEvents();
 state.coins=state.results.reduce((sum,r)=>sum+(Number(r.coins_awarded)||0),0);
 $('#heroCoins').textContent=state.coins;
 $('#profileNameDisplay').textContent=state.name;$('#profileHandle').textContent='@'+state.handle;$('#profileInitial').textContent=(state.name[0]||'P').toUpperCase();$('#profileCoins').textContent=state.coins;$('#profileMatchesPlayed').textContent=state.results.length;$('#profileTeams').textContent=state.teams.length;
 $('#rankPoints').textContent=state.coins+' COINS';$('#rankPosition').textContent='Coins are awarded from admin-confirmed match results.';
 $('#badges').innerHTML=`<span class="badge-item">✦ First steps</span>${state.results.length?'<span class="badge-item">⚔ Match played</span>':''}${state.teams.length?'<span class="badge-item">♧ Team founder</span>':''}`;
 const rankHtml=state.leaderboard.map((r,i)=>`<div class="leader-row"><span class="rank-num">${String(i+1).padStart(2,'0')}</span><span class="rank-name">${esc(r.player_name)}<small style="display:block;color:#9ba8bc;margin-top:4px">${r.matches_played} matches · ${r.total_kills} kills</small></span><span class="rank-score">${Number(r.coins).toLocaleString('en-IN')} coins</span></div>`).join('')||'<p class="muted">No verified results yet.</p>';$('#leaderboardPreview').innerHTML=rankHtml;$('#fullLeaderboard').innerHTML=rankHtml;
 $('#profileEditName').value=state.name;$('#profileEditHandle').value=state.handle;
 $('#teamList').innerHTML=state.teams.map(t=>`<div class="panel"><h3>${esc(t.name)} <span class="level-pill">${esc(t.tag)}</span></h3><p class="muted">${t.member_count||1}/4 members · ${t.owner_id===state.user?.id?'Owner':'Community team'}</p>${t.owner_id===state.user?.id?'<button class="outline-btn" data-team-delete="'+t.id+'">Delete</button>':(t.joined?'<button class="outline-btn" data-team-leave="'+t.id+'">Leave team</button>':'<button class="outline-btn" data-team-join="'+t.id+'">Join</button>')}</div>`).join('')||'<div class="panel">No teams yet.</div>';
 $('#matchHistory').innerHTML=state.results.length?state.results.map(r=>{let e=state.events.find(x=>String(x.id)===String(r.tournament_id));return `<div class="leader-row"><span class="rank-name">${esc(e?.title||'Tournament')}<small style="display:block;color:#9ba8bc;margin-top:4px">Placement #${r.placement} · ${r.kills} kills</small></span><span class="rank-score">+${r.coins_awarded} coins</span></div>`}).join(''):'<p class="muted">Your completed match results will appear here.</p>';
 renderMatches();$('#notificationList').innerHTML=state.notifications.map(n=>`<div class="panel notification-item ${n.read_at?'is-read':'is-unread'}"><p>♢ ${esc(n.message)}</p><small class="muted">${new Date(n.created_at).toLocaleString()}</small>${n.read_at?'<span class="level-pill">READ</span>':`<button class="outline-btn" data-notif-read="${n.id}">Mark as read</button>`}</div>`).join('')||'<div class="panel">No notifications yet.</div>';renderAdmin();
}
async function openDetails(id){
 let e=state.events.find(x=>String(x.id)===String(id));if(!e)return;
 let registered=state.joined.includes(e.id), room={room_id:'',room_password:''};
 if((registered||state.isAdmin)&&state.user){let q=await db.from('tournament_room_secrets').select('room_id,room_password').eq('tournament_id',e.id).maybeSingle();if(!q.error&&q.data)room=q.data}
 let players=e.players||[];
 $('#dialogContent').innerHTML=`${banner(e)}<h2 style="margin:18px 0 5px">${esc(e.title)}</h2><p class="muted">${esc(e.mode)} · ${esc(e.date)} · ${esc(e.time)}</p><section class="detail-section prize-pool-banner"><small>🏆 TOTAL PRIZE POOL</small><strong>🪙 ${Number(e.prize_pool||0).toLocaleString("en-IN")} COINS</strong></section><div class="details-grid"><div><small>PLAYER SLOTS</small><b>${players.length}/${e.slots}</b></div><div><small>ENTRY</small><b>FREE</b></div><div><small>MODE</small><b>${esc(e.mode)}</b></div></div><section class="detail-section"><h3>Match rules</h3><p>${esc(e.rules||'Rules will be announced by the organiser.')}</p></section><section class="detail-section"><h3>Room ID & password</h3>${registered||state.isAdmin?`<p><b>Room ID:</b> ${esc(room.room_id||'Not announced yet')}<br><b>Password:</b> ${esc(room.room_password||'Not announced yet')}</p>`:'<p>Only registered players can view the room details. ID & Pass will be updated 10 minutes before the match starts.</p>'}</section>${registered?(()=>{const result=state.results.find(r=>String(r.tournament_id)===String(e.id)&&r.user_id===state.user?.id);return result?`<section class="detail-section player-performance"><h3>Your performance</h3><p><b>Placement:</b> #${result.placement}<br><b>Kills:</b> ${result.kills}<br><b>Coins earned:</b> 🪙 ${result.coins_awarded}</p></section>`:'<section class="detail-section"><h3>Your performance</h3><p>Admin has not submitted your result yet.</p></section>'})():''}<section class="detail-section"><h3>Registered players (${players.length})</h3>${players.length?`<ol class="player-list">${players.map(n=>`<li>${esc(n)}</li>`).join('')}</ol>`:'<p>No players registered yet.</p>'}</section>${registered?'<button class="outline-btn full" disabled>✓ You are registered</button>':state.user?`<label class="join-name-label">Player name<input id="joinPlayerName" maxlength="32" placeholder="Enter your in-game name" value="${esc(state.name)}"></label><button class="primary-btn full" id="confirmJoin" data-confirm-join="${e.id}">Register for tournament</button>`:'<button class="primary-btn full" id="needLogin">Login to register</button>'}<p class="security-note">Room credentials are protected by Supabase database access policies.</p>`;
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
  $('#adminEvents').innerHTML=state.events.map(e=>`<div class="leader-row"><span class="rank-name">${esc(e.title)}<small style="display:block;color:#8d96aa;margin-top:4px">${esc(e.game_mode||'Full Map')} · ${esc(e.mode)} · ${e.players.length}/${e.slots} registered · ${e.status==='cancelled'?'CANCELLED':'ACTIVE'}</small></span><div class="admin-event-actions"><button class="outline-btn" data-edit-event="${e.id}">Edit</button><button class="outline-btn" data-admin-edit="${e.id}">Update ID & Pass</button><button class="outline-btn" data-toggle-event="${e.id}">${e.status==='cancelled'?'Restore':'Cancel'}</button><button class="outline-btn" data-delete="${e.id}">Remove</button></div></div>`).join('')||'<p>No tournaments yet.</p>';
  const t=$('#resultTournament');if(t){let prev=t.value;t.innerHTML=state.events.map(e=>`<option value="${e.id}">${esc(e.title)}</option>`).join('');if(state.events.some(e=>String(e.id)===prev))t.value=prev;renderResultPlayers()}
  if(!state.adminPlayersLoaded)loadAdminPlayers();
 }
}
async function loadAdminPlayers(){
 const box=$('#adminPlayers');if(!box||!state.isAdmin)return;
 box.innerHTML='<p class="muted">Loading player accounts...</p>';
 const {data,error}=await db.functions.invoke('admin-players',{body:{action:'list'}});
 if(error){box.innerHTML='<p class="muted">Could not load players: '+esc(error.message)+'</p>';return}
 state.adminPlayers=data?.players||[];state.adminPlayersLoaded=true;renderAdminPlayers();
}
function renderAdminPlayers(){
 const box=$('#adminPlayers');if(!box)return;
 box.innerHTML=state.adminPlayers.map(p=>{const banned=!!p.banned_until&&new Date(p.banned_until)>new Date();return `<div class="leader-row"><span class="rank-name">${esc(p.name)}<small style="display:block;color:#9ba8bc;margin-top:4px">${esc(p.email)} · Joined ${new Date(p.created_at).toLocaleDateString()}</small><small style="display:block;color:${banned?'#ff8585':'#79d9a9'};margin-top:4px">${banned?'BANNED':'ACTIVE'}</small></span><button class="outline-btn" data-player-ban="${p.id}" data-ban-action="${banned?'unban':'ban'}">${banned?'Unban':'Ban player'}</button></div>`}).join('')||'<p class="muted">No player accounts found.</p>';
}
$('#refreshAdminPlayers')?.addEventListener('click',()=>{state.adminPlayersLoaded=false;loadAdminPlayers()});
$('#adminPlayers')?.addEventListener('click',async ev=>{
 const b=ev.target.closest('[data-player-ban]');if(!b)return;
 const action=b.dataset.banAction;
 if(!confirm(action==='ban'?'Ban this player from ARENA X until you unban them?':'Restore this player\'s access to ARENA X?'))return;
 b.disabled=true;b.textContent='Please wait...';
 const {data,error}=await db.functions.invoke('admin-players',{body:{action,user_id:b.dataset.playerBan}});
 if(error||data?.error){b.disabled=false;b.textContent=action==='ban'?'Ban player':'Unban';return toast(data?.error||error.message||'Action failed')}
 state.adminPlayersLoaded=false;await loadAdminPlayers();toast(action==='ban'?'Player banned':'Player access restored');
});
function renderResultPlayers(){
 const t=$('#resultTournament'),p=$('#resultPlayer');if(!t||!p)return;
 const regs=state.registrations.filter(r=>String(r.tournament_id)===String(t.value));
 p.innerHTML=regs.map(r=>`<option value="${r.user_id}">${esc(r.player_name)}</option>`).join('')||'<option value="">No registered players</option>';
}
async function doLogin(email,password){
 const {data,error}=await db.auth.signInWithPassword({email,password});
 if(error) throw error;
 if(!data.session || !data.user) throw new Error('Login failed: no authenticated session returned.');
 await refreshSession();
 if(!state.user) throw new Error('Login failed: session could not be verified.');
 await loadResults();render();
 nav('profile');
}
$$('[data-nav]').forEach(b=>b.addEventListener('click',()=>nav(b.dataset.nav)));
$$('[data-game-mode]').forEach(b=>b.addEventListener('click',()=>showModeTournaments(b.dataset.gameMode)));
$('#backToGameModes').onclick=()=>showGameModeSelect();
$('#modeTournamentView').addEventListener('click',ev=>{const tab=ev.target.closest('[data-match-status]');if(!tab)return;matchStatusTab=tab.dataset.matchStatus;renderStatusTabs();renderEvents()});
$$('[data-scroll]').forEach(b=>b.addEventListener('click',()=>nav('matches')));
$('#tournamentList').addEventListener('click',ev=>{let b=ev.target.closest('[data-details]');if(b)openDetails(b.dataset.details)});
$('#myMatches').addEventListener('click',ev=>{let b=ev.target.closest('[data-details]');if(b)openDetails(b.dataset.details)});
$('#dialogContent').addEventListener('click',async ev=>{const b=ev.target.closest('[data-confirm-join]');if(!b)return;try{const e=state.events.find(x=>String(x.id)===String(b.dataset.confirmJoin));const name=$('#joinPlayerName')?.value.trim();if(!name)return toast('Enter your player name first');if(!state.user)return toast('Please login first');if(!e)return toast('Tournament not found. Close and reopen it.');if(state.joined.some(id=>String(id)===String(e.id)))return toast('You are already registered.');if((e.players||[]).length>=Number(e.slots))return toast('Tournament is full');b.disabled=true;b.textContent='Registering...';const {error}=await db.from('tournament_registrations').insert({tournament_id:e.id,user_id:state.user.id,player_name:name});if(error){b.disabled=false;b.textContent='Register for tournament';console.error('Tournament registration failed:',error);let msg=error.message||'Registration failed. Please try again.';let note=$('#registrationError');if(!note){note=document.createElement('p');note.id='registrationError';note.style.cssText='color:#ff8b8b;margin:10px 0;font-size:13px;overflow-wrap:anywhere';b.insertAdjacentElement('afterend',note)}note.textContent='Registration failed: '+msg;return}state.notifications.unshift(`Registered for ${e.title}.`);state.name=name;await loadEvents();$('#detailsDialog').close();toast('Registered successfully!')}catch(err){console.error('Registration handler error:',err);b.disabled=false;b.textContent='Register for tournament';let msg=err?.message||'Registration failed. Please try again.';let note=$('#registrationError');if(!note){note=document.createElement('p');note.id='registrationError';note.style.cssText='color:#ff8b8b;margin:10px 0;font-size:13px;overflow-wrap:anywhere';b.insertAdjacentElement('afterend',note)}note.textContent='Registration failed: '+msg}});
$('#createTeam').onclick=async()=>{if(!state.user)return nav('auth');let n=$('#teamName').value.trim(),t=$('#teamTag').value.trim().toUpperCase();if(n.length<2||n.length>22||t.length<2||t.length>5)return toast('Team name must be 2–22 characters and tag 2–5 characters');const b=$('#createTeam');b.disabled=true;const {error}=await db.from('teams').insert({owner_id:state.user.id,name:n,tag:t});b.disabled=false;if(error)return toast(error.message);$('#teamName').value='';$('#teamTag').value='';await loadTeams();render();toast('Team created successfully')};
$('#teamList').addEventListener('click',async ev=>{const j=ev.target.closest('[data-team-join]'),l=ev.target.closest('[data-team-leave]'),d=ev.target.closest('[data-team-delete]');if(j){const {error}=await db.rpc('join_team',{p_team_id:j.dataset.teamJoin});if(error)return toast(error.message);await loadTeams();render();toast('Joined team');}else if(l){const {error}=await db.rpc('leave_team',{p_team_id:l.dataset.teamLeave});if(error)return toast(error.message);await loadTeams();render();toast('Left team');}else if(d){if(!confirm('Delete this team and its memberships?'))return;const {error}=await db.from('teams').delete().eq('id',d.dataset.teamDelete);if(error)return toast(error.message);await loadTeams();render();toast('Team deleted');}});
$('#showLogin').onclick=()=>{$('#playerLoginForm').hidden=false;$('#playerSignupForm').hidden=true;$('#showLogin').classList.add('active');$('#showSignup').classList.remove('active')};
$('#showSignup').onclick=()=>{$('#playerLoginForm').hidden=true;$('#playerSignupForm').hidden=false;$('#showSignup').classList.add('active');$('#showLogin').classList.remove('active')};
$('#showAdminLogin').onclick=()=>{$('#authAdminPanel').hidden=false;$('#authAdminPanel').scrollIntoView({behavior:'smooth',block:'center'})};
$('#playerLoginForm').addEventListener('submit',async ev=>{ev.preventDefault();try{await doLogin($('#playerLoginEmail').value.trim(),$('#playerLoginPassword').value)}catch(e){toast(e.message)}});
$('#forgotPasswordToggle').addEventListener('click',()=>{
 const panel=$('#forgotPasswordPanel');panel.hidden=!panel.hidden;
 $('#resetEmail').value=$('#playerLoginEmail').value.trim();
 $('#resetEmail').focus();
});
$('#passwordResetForm').addEventListener('submit',async ev=>{
 ev.preventDefault();
 const email=$('#resetEmail').value.trim(),token=$('#resetOtp').value.trim(),password=$('#resetNewPassword').value;
 const btn=$('#resetPasswordSubmit');
 if(!email)return toast('Enter your registered email address.');
 if(!/^\d{6}$/.test(token))return toast('Enter the 6-digit OTP from your email.');
 if(password.length<8)return toast('New password must be at least 8 characters.');
 btn.disabled=true;btn.textContent='Verifying OTP…';
 try{
  const {data,error}=await db.auth.verifyOtp({email,token,type:'recovery'});
  if(error)throw error;
  if(!data?.session)throw new Error('OTP verified but recovery session was not created. Please request a new code.');
  const {error:updateError}=await db.auth.updateUser({password});
  if(updateError)throw updateError;
  await db.auth.signOut();
  $('#passwordResetForm').reset();
  $('#forgotPasswordPanel').hidden=true;
  $('#playerLoginEmail').value=email;
  $('#playerLoginPassword').value='';
  toast('Password updated successfully. Login with your new password.');
 }catch(err){toast(err.message||'Password reset failed. Please try again.')}
 finally{btn.disabled=false;btn.textContent='Verify OTP & set new password'}
});
$('#sendResetOtp').addEventListener('click',async()=>{
 const email=$('#resetEmail').value.trim(),btn=$('#sendResetOtp');
 if(!email)return toast('Enter your registered email address.');
 btn.disabled=true;btn.textContent='Sending…';
 try{
  const {error}=await db.auth.resetPasswordForEmail(email,{redirectTo:'https://verseanime530-cmyk.github.io/Arena-X/'});
  if(error)throw error;
  toast('If the account exists, a recovery code has been sent to its registered email.');
 }catch(err){toast(err.message||'Could not send recovery email.')}
 finally{btn.disabled=false;btn.textContent='Send OTP'}
});
$('#playerSignupForm').addEventListener('submit',async ev=>{ev.preventDefault();let name=$('#signupName').value.trim(),handle=$('#signupHandle').value.trim();try{let {data,error}=await db.auth.signUp({email:$('#signupEmail').value.trim(),password:$('#signupPassword').value,options:{emailRedirectTo:'https://verseanime530-cmyk.github.io/Arena-X/',data:{player_name:name,username:handle}}});if(error)throw error;if(data.session){await refreshSession();await loadResults();render();nav('profile')}else toast('Signup submitted. Check your email to confirm, then login.')}catch(e){toast(e.message)}});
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
$('#newGameMode').addEventListener('change',syncSlotOptions);syncSlotOptions();
$('#publishTournament').onclick=async()=>{
 if(!state.isAdmin)return toast('Admin access required');
 let title=$('#newTitle').value.trim(),date=$('#newDate').value,time=$('#newTime').value,prizePool=Number($('#newPrizePool').value);
 if(!title||!date||!time)return toast('Enter title, date and time');
 if(!Number.isInteger(prizePool)||prizePool<0||prizePool>1000000)return toast('Enter a valid prize pool (0–1,000,000 coins)');
 let starts_at=new Date(`${date}T${time}:00`).toISOString();
 let {data,error}=await db.from('tournaments').insert({title,game_mode:$('#newGameMode').value,mode:$('#newMode').value,slots:+$('#newSlots').value,starts_at,rules:$('#newRules').value.trim(),prize_pool:prizePool}).select().single();
 if(error)return toast(error.message);
 ['newTitle','newRules'].forEach(id=>$('#'+id).value='');$('#newPrizePool').value='1000';await loadEvents();toast('Tournament published. Add room ID & password 10 minutes before start.');
};
$('#resultTournament').addEventListener('change',renderResultPlayers);
$('#saveMatchResult').onclick=async()=>{
 if(!state.isAdmin)return toast('Admin access required');
 const tournament_id=$('#resultTournament').value,user_id=$('#resultPlayer').value;
 const placement=Number($('#resultPlacement').value),kills=Number($('#resultKills').value);
 if(!tournament_id||!user_id)return toast('Select a tournament and registered player');
 if(!Number.isInteger(placement)||placement<1||placement>999||!Number.isInteger(kills)||kills<0||kills>99)return toast('Enter a valid placement and kills');
 const reg=state.registrations.find(r=>String(r.tournament_id)===String(tournament_id)&&r.user_id===user_id);
 if(!reg)return toast('Only registered players can receive results');
 const {error}=await db.from('player_match_results').upsert({tournament_id:Number(tournament_id),user_id,player_name:reg.player_name,placement,kills,submitted_by:state.user.id},{onConflict:'tournament_id,user_id'});
 if(error)return toast('Could not save result: '+error.message);
 await loadResults();render();toast('Result saved. Coins updated!');
};
$('#playerLogout').onclick=async()=>{const b=$('#playerLogout');b.disabled=true;b.textContent='Signing out...';try{const {error}=await db.auth.signOut();if(error)throw error;state.user=null;state.isAdmin=false;state.joined=[];state.notifications=[];state.results=[];state.teams=[];state.events=[];state.name='Player';state.handle='player';state.coins=0;render();nav('auth');toast('Signed out successfully.')}catch(e){b.disabled=false;b.textContent='Sign out';toast(e.message||'Could not sign out.')}};
$('#saveProfile').onclick=async()=>{if(!state.user)return nav('auth');const name=$('#profileEditName').value.trim(),handle=$('#profileEditHandle').value.trim().replace(/^@/,'');if(name.length<2||handle.length<3||!/^[a-zA-Z0-9_]+$/.test(handle))return toast('Invalid name or username');const {error}=await db.auth.updateUser({data:{player_name:name,username:handle}});if(error)return toast(error.message);state.name=name;state.handle=handle;render();toast('Profile updated')};
$('#adminEvents').addEventListener('click',async ev=>{
 const ef=ev.target.closest('[data-edit-event]');if(ef){const e=state.events.find(x=>String(x.id)===ef.dataset.editEvent);if(!e)return;const title=prompt('Tournament title',e.title);if(title===null)return;const rules=prompt('Rules',e.rules||'');if(rules===null)return;const p=prompt('Prize pool coins',String(e.prize_pool||0));if(p===null)return;const prize=Number(p);if(!title.trim()||!Number.isInteger(prize)||prize<0||prize>1000000)return toast('Invalid details');const {error}=await db.from('tournaments').update({title:title.trim(),rules,prize_pool:prize}).eq('id',e.id);if(error)return toast(error.message);await loadEvents();toast('Tournament updated');return}
 const ce=ev.target.closest('[data-cancel-event]');if(ce){if(!confirm('Cancel this tournament?'))return;const {error}=await db.from('tournaments').update({status:'cancelled'}).eq('id',ce.dataset.cancelEvent);if(error)return toast(error.message);await loadEvents();toast('Tournament cancelled');return}
 const toggle=ev.target.closest('[data-toggle-event]');if(toggle){const e=state.events.find(x=>String(x.id)===toggle.dataset.toggleEvent);if(!e)return;const status=e.status==='cancelled'?'active':'cancelled';if(!confirm(status==='cancelled'?'Cancel this tournament?':'Restore this tournament?'))return;const {error}=await db.from('tournaments').update({status}).eq('id',e.id);if(error)return toast(error.message);await loadEvents();toast(status==='active'?'Tournament restored':'Tournament cancelled');return}
 let edit=ev.target.closest('[data-admin-edit]');if(edit){let e=state.events.find(x=>String(x.id)===edit.dataset.adminEdit);if(!e)return;let roomId=prompt('Room ID for '+e.title,'');if(roomId===null)return;let pass=prompt('Room password','');if(pass===null)return;let {error}=await db.from('tournament_room_secrets').upsert({tournament_id:e.id,room_id:roomId.trim(),room_password:pass.trim()});if(error)return toast(error.message);toast('Room details updated');return}
 let b=ev.target.closest('[data-delete]');if(!b)return;if(!confirm('Remove this tournament and its registrations?'))return;let {error}=await db.from('tournaments').delete().eq('id',b.dataset.delete);if(error)return toast(error.message);await loadEvents();toast('Tournament removed');
});
$('#clearNotifications').onclick=async()=>{if(!state.user)return;const {error}=await db.from('player_notifications').delete().eq('user_id',state.user.id);if(error)return toast(error.message);await loadNotifications();render()};$('#notificationList').addEventListener('click',async ev=>{const b=ev.target.closest('[data-notif-read]');if(!b)return;const {error}=await db.from('player_notifications').update({read_at:new Date().toISOString()}).eq('id',b.dataset.notifRead);if(error)return toast(error.message);await loadNotifications();render()});$('#closeDialog').onclick=()=>$('#detailsDialog').close();
async function loadTeams(){state.teams=[];if(!state.user)return;const {data,error}=await db.from('teams').select('id,owner_id,name,tag,created_at,team_members(user_id,role)').order('created_at',{ascending:false});if(error){console.error(error.message);return}state.teams=(data||[]).map(t=>({...t,member_count:t.team_members?.length||0,joined:t.team_members?.some(m=>m.user_id===state.user.id)||false}));}
async function loadNotifications(){state.notifications=[];if(!state.user)return;const {data,error}=await db.from('player_notifications').select('id,message,created_at,read_at').eq('user_id',state.user.id).order('created_at',{ascending:false}).limit(50);if(error){console.error(error.message);return}state.notifications=data||[];}
async function loadLeaderboard(){const {data,error}=await db.rpc('get_leaderboard');if(error){console.error(error.message);state.leaderboard=[];return}state.leaderboard=data||[];}
async function loadResults(){
 if(!state.user){state.results=[];state.coins=0;return}
 const {data,error}=await db.from('player_match_results').select('id,tournament_id,user_id,player_name,placement,kills,coins_awarded,created_at').eq('user_id',state.user.id).order('created_at',{ascending:false});
 if(error){console.error('Match results unavailable:',error.message);state.results=[];return}
 state.results=data||[];
}
setInterval(()=>{tickCountdowns();if(!$('#modeTournamentView').hidden){renderStatusTabs();renderEvents()}},1000);setInterval(()=>{if(state.isAdmin)renderAdmin()},60000);$('#intro')?.classList.add('hide');
if('serviceWorker'in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
(async()=>{
 try{
   await refreshSession();
   await loadEvents();
   await loadResults();
   render();
   nav(state.user?'home':'auth');
 }catch(e){
   console.error('Startup session check failed:',e);
   nav('auth');
   toast('Please sign in to continue.');
 }finally{
   document.body.classList.remove('auth-pending');
 }
})();
