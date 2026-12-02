import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

// Supabase public publishable key. Never put a service_role/secret key in browser code.
const supabase = createClient(
  'https://rjwqohjacgtagepvnrnc.supabase.co',
  'sb_publishable_Vidqkcb7XWjIuhe8HnLIlw_zLLvQGV6'
);

let currentProfile = null;
let currentSchool = null;
const $ = id => document.getElementById(id);
const roleLabels = { principal: 'Admin / Schulleitung', teacher: 'Lehrkraft', student: 'Schüler/in', parent: 'Eltern' };
const pages = {
  overview: ['Übersicht','Dein persönlicher Schul-Arbeitsplatz','⌂'],
  messenger: ['Messenger','Nachrichten und Kommunikation','▤'],
  email: ['E-Mail','Dein schulisches Postfach','✉'],
  files: ['Dateien','Dokumente und Lernmaterialien','▱'],
  timetable: ['Stundenplan','Unterricht und Termine im Überblick','▦'],
  classbook: ['Klassenbuch','Unterricht dokumentieren','▣'],
  absences: ['Abwesenheiten','Fehlzeiten und Entschuldigungen','◷'],
  users: ['Benutzer','Konten und Mitglieder deiner Schule','♙'],
  roles: ['Rollen & Rechte','Zugriffsrechte der Schulmitglieder','♢'],
  settings: ['Einstellungen','Schulweite Einstellungen','⚙']
};

function toast(message) {
  const el = $('toast');
  if (!el) return alert(message);
  el.textContent = message;
  el.classList.add('show');
  setTimeout(() => el.classList.remove('show'), 3500);
}
function escapeHTML(value) {
  return String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]));
}
function isAdmin() { return currentProfile?.role === 'principal'; }
function showStart() {
  $('login').classList.remove('hidden'); $('app').classList.add('hidden');
  $('login').innerHTML = `
    <div class="login-card"><div class="brand"><div class="brand-mark">S.</div><div><b>Schulio</b><small>One platform. Every school.</small></div></div>
    <h1>Willkommen bei Schulio</h1><p class="muted">Deine Schule. Deine Plattform.</p>
    <button class="primary full" id="openCreate">🏫 Schule erstellen</button>
    <button class="outline full" id="openLogin">Anmelden</button></div>`;
  $('openCreate').onclick = showCreateForm; $('openLogin').onclick = showLoginForm;
}
function showCreateForm() {
  $('login').innerHTML = `
    <div class="login-card"><div class="brand"><div class="brand-mark">S.</div><div><b>Schulio</b><small>Schulkonto erstellen</small></div></div>
    <h1>Deine Schule erstellen</h1><h3>Schulinformationen</h3>
    <label>Schulname<input id="schoolName" placeholder="Gesamtschule Beispiel" autocomplete="organization"></label>
    <label>Schul-E-Mail<input id="schoolEmail" type="email" placeholder="schule@email.de"></label>
    <label>Schulkürzel<input id="schoolCode" placeholder="GMS"></label>
    <label>Stadt<input id="schoolCity" placeholder="Bochum"></label>
    <label>Bundesland<input id="schoolState" placeholder="NRW"></label>
    <h3>Schulleiterkonto</h3>
    <label>Vollständiger Name<input id="principalName" placeholder="Vorname Nachname" autocomplete="name"></label>
    <label>Login-E-Mail<input id="principalEmail" type="email" placeholder="name@email.de" autocomplete="email"></label>
    <label>Passwort<input id="principalPassword" type="password" placeholder="Mindestens 8 Zeichen" autocomplete="new-password"></label>
    <button class="primary full" id="createAccountBtn">Schule und Konto erstellen</button><button class="outline full" id="backStart">Zurück</button></div>`;
  $('createAccountBtn').onclick = createAccount; $('backStart').onclick = showStart;
}
function showLoginForm() {
  $('login').innerHTML = `
    <div class="login-card"><div class="brand"><div class="brand-mark">S.</div><div><b>Schulio</b><small>Willkommen zurück</small></div></div>
    <h1>Anmelden</h1><label>E-Mail<input id="loginEmail" type="email" placeholder="name@email.de" autocomplete="username"></label>
    <label>Passwort<input id="loginPassword" type="password" placeholder="Passwort" autocomplete="current-password"></label>
    <button class="primary full" id="loginSubmit">Anmelden</button><button class="outline full" id="backStart">Zurück</button></div>`;
  $('loginSubmit').onclick = login; $('backStart').onclick = showStart;
}
async function createAccount() {
  const school = { name:$('schoolName').value.trim(), email:$('schoolEmail').value.trim(), code:$('schoolCode').value.trim(), city:$('schoolCity').value.trim(), state:$('schoolState').value.trim() };
  const fullName = $('principalName').value.trim(), email = $('principalEmail').value.trim(), password = $('principalPassword').value;
  if (!Object.values(school).every(Boolean) || !fullName || !email || !password) return toast('Bitte alle Felder ausfüllen.');
  if (password.length < 8) return toast('Das Passwort muss mindestens 8 Zeichen haben.');
  const button = $('createAccountBtn'); button.disabled = true;
  const { data, error } = await supabase.auth.signUp({ email, password, options:{ data:{ full_name:fullName } } });
  button.disabled = false;
  if (error) return alert('Registrierungsfehler: ' + error.message);
  sessionStorage.setItem('pendingSchool', JSON.stringify(school));
  if (!data.session) { toast('Konto erstellt. Bitte jetzt anmelden.'); showLoginForm(); return; }
  await finishSchoolCreation();
}
async function finishSchoolCreation() {
  const saved = sessionStorage.getItem('pendingSchool');
  if (!saved) { await loadProfile(); return; }
  let school;
  try { school = JSON.parse(saved); } catch { sessionStorage.removeItem('pendingSchool'); return alert('Gespeicherte Schuldaten sind ungültig. Bitte den Vorgang neu starten.'); }
  const { error } = await supabase.rpc('create_my_school', {
    p_name:school.name, p_email:school.email, p_school_code:school.code, p_city:school.city, p_bundesland:school.state
  });
  if (error) return alert('Schulfehler: ' + error.message);
  sessionStorage.removeItem('pendingSchool'); toast('Deine Schule wurde erstellt!'); await loadProfile();
}
async function login() {
  const email = $('loginEmail').value.trim(), password = $('loginPassword').value;
  if (!email || !password) return toast('Bitte E-Mail und Passwort eingeben.');
  const button = $('loginSubmit'); button.disabled = true;
  const { error } = await supabase.auth.signInWithPassword({ email, password }); button.disabled = false;
  if (error) return alert('Supabase Anmeldefehler: ' + error.message);
  if (sessionStorage.getItem('pendingSchool')) await finishSchoolCreation(); else await loadProfile();
}
async function loadProfile() {
  const { data:authData, error:authError } = await supabase.auth.getUser();
  if (authError || !authData.user) { alert('Auth Fehler: ' + (authError?.message || 'Kein Benutzer gefunden')); showStart(); return; }
  const { data, error } = await supabase.from('profiles').select('id,full_name,role,school_id').eq('id', authData.user.id).single();
  if (error) return alert('Profil Fehler: ' + error.message);
  currentProfile = data; currentSchool = null;
  if (data.school_id) {
    const result = await supabase.from('schools').select('id,name,edu_link').eq('id', data.school_id).single();
    if (result.error) return alert('Schul-Ladefehler: ' + result.error.message);
    currentSchool = result.data;
  }
  $('userName').textContent = data.full_name || 'Nutzer';
  $('userRole').textContent = roleLabels[data.role] || data.role;
  $('schoolLabel').textContent = currentSchool?.name || 'Keine Schule';
  document.querySelectorAll('.admin-nav').forEach(el => el.classList.toggle('hidden', !isAdmin()));
  $('login').classList.add('hidden'); $('app').classList.remove('hidden'); renderPage('overview');
}
function pageIntro(page) {
  const [title,desc,icon] = pages[page];
  return `<div class="page-intro"><div><div class="eyebrow">SCHULIO WORKSPACE</div><h1>${title}</h1><p>${desc}</p></div><div class="page-icon">${icon}</div></div>`;
}
function tile(page) {
  const [title,desc,icon] = pages[page];
  return `<button class="module-tile" data-open-page="${page}"><span class="tile-icon">${icon}</span><b>${title}</b><small>${desc}</small></button>`;
}
function bindPageButtons() { document.querySelectorAll('[data-open-page]').forEach(b => b.addEventListener('click', () => renderPage(b.dataset.openPage))); }
function renderPage(page) {
  if (!pages[page] || (['users','roles','settings'].includes(page) && !isAdmin())) page = 'overview';
  document.querySelectorAll('.nav-item').forEach(b => b.classList.toggle('active', b.dataset.page === page));
  $('pageTitle').textContent = pages[page][0];
  if (!currentSchool) {
    $('content').innerHTML = `<div class="page-card"><h2>Willkommen bei Schulio</h2><p>Dein Konto ist angemeldet, aber noch keiner Schule zugeordnet.</p><button class="primary" id="goSchool">Schule erstellen</button></div>`;
    $('goSchool').onclick = renderSchoolPage; return;
  }
  const name = escapeHTML(currentProfile.full_name), school = escapeHTML(currentSchool.name);
  if (page === 'overview') {
    $('content').innerHTML = `
      <div class="welcome"><div><div class="eyebrow">DEIN SCHUL-ARBEITSPLATZ</div><h1>Guten Tag, ${name}</h1><p>${school} · <span class="role-chip">${escapeHTML(roleLabels[currentProfile.role] || currentProfile.role)}</span></p></div><div class="date-chip">Schulio Workspace</div></div>
      <div class="stats"><div class="stat"><span class="label">Schule</span><strong>01</strong><small>Verbunden</small></div><div class="stat"><span class="label">Deine Rolle</span><strong style="font-size:17px">${escapeHTML(roleLabels[currentProfile.role] || currentProfile.role)}</strong><small>Zugriffsprofil</small></div><div class="stat"><span class="label">Module</span><strong>07</strong><small>Arbeitsbereiche</small></div><div class="stat"><span class="label">EDU Link</span><strong style="font-size:14px">${escapeHTML(currentSchool.edu_link || '—')}</strong><small>Schulkennung</small></div></div>
      <div class="page-card"><h3>Deine Module</h3><div class="module-grid">${['messenger','email','files','timetable','classbook','absences'].map(tile).join('')}${isAdmin() ? tile('users') + tile('roles') : ''}</div></div>
      <div class="notice">Die Anmeldedaten und Schuldaten sind verbunden. Die einzelnen Module benötigen noch ihre eigenen Datenbanktabellen und sicheren Zugriffsregeln.</div>`;
    bindPageButtons(); return;
  }
  if (page === 'users') {
    $('content').innerHTML = pageIntro(page) + `<div class="page-card"><div class="page-head"><div><h3>Benutzerverwaltung</h3><p>Schulmitglieder und Konten verwalten</p></div><button class="primary" id="addUser">+ Benutzer hinzufügen</button></div><div class="empty-state"><div class="empty-symbol">♙</div><b>Benutzerverwaltung wird vorbereitet</b><p>Hier erscheinen Lehrkräfte, Schüler und Eltern deiner Schule. Die sichere Erstellung weiterer Auth-Konten benötigt eine Serverfunktion.</p></div></div>`;
    $('addUser').onclick = () => toast('Die sichere Benutzeranlage benötigt noch eine Supabase-Serverfunktion.'); return;
  }
  if (page === 'roles') {
    $('content').innerHTML = pageIntro(page) + `<div class="notice">Nur Admins sehen diesen Bereich. Die endgültige Durchsetzung der Rechte muss zusätzlich über Supabase RLS erfolgen.</div><div class="page-card"><h3>Rollenübersicht</h3><table class="table"><thead><tr><th>Rolle</th><th>Berechtigung</th><th>Status</th></tr></thead><tbody><tr><td><b>Admin</b></td><td>Verwaltungsfunktionen</td><td><span class="pill ok">Admin</span></td></tr><tr><td>Lehrkraft</td><td>Unterricht, Klassenbuch, Abwesenheiten</td><td><span class="pill">Vorgesehen</span></td></tr><tr><td>Schüler/in</td><td>Stundenplan, Dateien, Kommunikation</td><td><span class="pill">Vorgesehen</span></td></tr><tr><td>Eltern</td><td>Informationen zum eigenen Kind</td><td><span class="pill">Vorgesehen</span></td></tr></tbody></table></div>`; return;
  }
  if (page === 'settings') {
    $('content').innerHTML = pageIntro(page) + `<div class="page-card"><h3>Schuldaten</h3><p><b>${school}</b></p><p class="muted">EDU Link: ${escapeHTML(currentSchool.edu_link || '—')}</p><div class="notice">Weitere Einstellungen werden nach dem Einrichten der Datenbankmodule freigeschaltet.</div></div>`; return;
  }
  const descriptions = {
    messenger:'Schulische Einzel- und Gruppennachrichten.', email:'Nachrichten und schulische E-Mail-Postfächer.',
    files:'Gemeinsame Dateien, Unterrichtsmaterialien und Dokumente.', timetable:'Stunden- und Vertretungspläne für Klassen und Lehrkräfte.',
    classbook:'Themen, Unterrichtsinhalte und Einträge pro Unterrichtsstunde.', absences:'Abwesenheiten melden, prüfen und entschuldigen.'
  };
  const nextSteps = {
    messenger:'Messenger-Tabellen, Konversationen und Empfängerrechte verbinden.', email:'Für echte Schul-E-Mail ist eine Maildienst- oder Mailserver-Anbindung notwendig.',
    files:'Geschützten Supabase Storage mit schulbezogenen Zugriffsregeln einrichten.', timetable:'Klassen, Räume, Lehrkräfte und Unterrichtszeiten als Datenbank verbinden.',
    classbook:'Klassenbucheinträge dauerhaft speichern und Lehrkraftrechte absichern.', absences:'Abwesenheitsmeldungen und Freigabe durch zuständige Lehrkräfte einrichten.'
  };
  $('content').innerHTML = pageIntro(page) + `<div class="page-layout"><div class="page-card"><h3>${pages[page][0]}</h3><div class="empty-state"><div class="empty-symbol">${pages[page][2]}</div><b>Noch keine Einträge vorhanden</b><p>${descriptions[page]}</p></div></div><div><div class="page-card"><h3>Nächster Einrichtungsschritt</h3><p style="font-size:12px;line-height:1.7;color:var(--muted)">${nextSteps[page]}</p></div><div class="notice">Dieser Bereich ist im aktuellen Paket eine vorbereitete Oberfläche und speichert noch keine Modul-Daten.</div></div></div>`;
}
function renderSchoolPage() {
  $('content').innerHTML = `<div class="page-card"><h2>Schule erstellen</h2><p>Bitte erstelle deine Schule über den Startbildschirm oder melde dich mit einem Konto an, das noch keiner Schule zugeordnet ist.</p></div>`;
}
async function logout() {
  const { error } = await supabase.auth.signOut();
  if (error) return alert('Abmeldefehler: ' + error.message);
  currentProfile = null; currentSchool = null; showStart();
}
$('logout').addEventListener('click', logout);
document.querySelectorAll('.nav-item').forEach(button => button.addEventListener('click', () => renderPage(button.dataset.page)));
async function initialize() {
  const { data, error } = await supabase.auth.getSession();
  if (error) return alert('Sitzungsfehler: ' + error.message);
  if (data.session) {
    if (sessionStorage.getItem('pendingSchool')) await finishSchoolCreation();
    else await loadProfile();
  } else showStart();
}
initialize();

// Register the service worker only on a secure origin (HTTPS / localhost).
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(err => console.warn('Service worker:', err)));
}
