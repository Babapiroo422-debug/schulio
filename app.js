
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const supabase = createClient(
  'https://rjwqohjacgtagepvnrnc.supabase.co',
  'sb_publishable_Vidqkcb7XWjIuhe8HnLIlw_zLLvQGV6'
);

let currentProfile = null;
let currentSchool = null;

const $ = id => document.getElementById(id);

function toast(message) {
  const el = $('toast');
  if (!el) {
    alert(message);
    return;
  }
  el.textContent = message;
  el.classList.add('show');
  setTimeout(() => el.classList.remove('show'), 4000);
}

function showStart() {
  $('login').classList.remove('hidden');
  $('app').classList.add('hidden');

  $('login').innerHTML = `
    <div class="login-card">
      <div class="brand">
        <div class="brand-mark">S.</div>
        <div><b>Schulio</b><small>One platform. Every school.</small></div>
      </div>
      <h1>Willkommen bei Schulio</h1>
      <p class="muted">Deine Schule. Deine Plattform.</p>
      <button class="primary full" id="openCreate">🏫 Schule erstellen</button>
      <button class="outline full" id="openLogin">Anmelden</button>
    </div>
  `;

  $('openCreate').onclick = showCreateForm;
  $('openLogin').onclick = showLoginForm;
}

function showCreateForm() {
  $('login').innerHTML = `
    <div class="login-card">
      <div class="brand">
        <div class="brand-mark">S.</div>
        <div><b>Schulio</b><small>Schulkonto erstellen</small></div>
      </div>

      <h1>Deine Schule erstellen</h1>

      <h3>Schulinformationen</h3>

      <label>Schulname
        <input id="schoolName" placeholder="Gesamtschule Beispiel">
      </label>

      <label>Schul-E-Mail
        <input id="schoolEmail" type="email" placeholder="schule@email.de">
      </label>

      <label>Schulkürzel
        <input id="schoolCode" placeholder="GMS">
      </label>

      <label>Stadt
        <input id="schoolCity" placeholder="Bochum">
      </label>

      <label>Bundesland
        <input id="schoolState" placeholder="NRW">
      </label>

      <h3>Schulleiterkonto</h3>

      <label>Vollständiger Name
        <input id="principalName" placeholder="Vorname Nachname">
      </label>

      <label>Login-E-Mail
        <input id="principalEmail" type="email" placeholder="name@email.de">
      </label>

      <label>Passwort
        <input id="principalPassword" type="password" placeholder="Mindestens 8 Zeichen">
      </label>

      <button class="primary full" id="createAccountBtn">Schule und Konto erstellen</button>
      <button class="outline full" id="backStart">Zurück</button>
    </div>
  `;

  $('createAccountBtn').onclick = createAccount;
  $('backStart').onclick = showStart;
}

function showLoginForm() {
  $('login').innerHTML = `
    <div class="login-card">
      <div class="brand">
        <div class="brand-mark">S.</div>
        <div><b>Schulio</b><small>Willkommen zurück</small></div>
      </div>

      <h1>Anmelden</h1>

      <label>E-Mail
        <input id="loginEmail" type="email" placeholder="name@email.de">
      </label>

      <label>Passwort
        <input id="loginPassword" type="password" placeholder="Passwort">
      </label>

      <button class="primary full" id="loginSubmit">Anmelden</button>
      <button class="outline full" id="backStart">Zurück</button>
    </div>
  `;

  $('loginSubmit').onclick = login;
  $('backStart').onclick = showStart;
}

async function createAccount() {
  const school = {
    name: $('schoolName').value.trim(),
    email: $('schoolEmail').value.trim(),
    code: $('schoolCode').value.trim(),
    city: $('schoolCity').value.trim(),
    state: $('schoolState').value.trim()
  };

  const fullName = $('principalName').value.trim();
  const email = $('principalEmail').value.trim();
  const password = $('principalPassword').value;

  if (
    !school.name || !school.email || !school.code ||
    !school.city || !school.state || !fullName || !email || !password
  ) {
    return toast('Bitte alle Felder ausfüllen.');
  }

  if (password.length < 8) {
    return toast('Das Passwort muss mindestens 8 Zeichen haben.');
  }

  const button = $('createAccountBtn');
  button.disabled = true;

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName }
    }
  });

  button.disabled = false;

  if (error) {
    return alert('Registrierungsfehler: ' + error.message);
  }

  sessionStorage.setItem('pendingSchool', JSON.stringify(school));

  if (!data.session) {
    toast('Konto erstellt. Bitte jetzt anmelden.');
    showLoginForm();
    return;
  }

  await finishSchoolCreation();
}

async function finishSchoolCreation() {
  const saved = sessionStorage.getItem('pendingSchool');

  if (!saved) {
    await loadProfile();
    return;
  }

  const school = JSON.parse(saved);

  const { data, error } = await supabase.rpc('create_my_school', {
    p_name: school.name,
    p_email: school.email,
    p_school_code: school.code,
    p_city: school.city,
    p_bundesland: school.state
  });

  if (error) {
    alert('Schulfehler: ' + error.message);
    return;
  }

  sessionStorage.removeItem('pendingSchool');

  toast('Deine Schule wurde erstellt!');
  await loadProfile();
}

async function login() {
  const email = $('loginEmail').value.trim();
  const password = $('loginPassword').value;

  if (!email || !password) {
    return toast('Bitte E-Mail und Passwort eingeben.');
  }

  const button = $('loginSubmit');
  button.disabled = true;

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password
  });

  button.disabled = false;

  if (error) {
    alert('Supabase Anmeldefehler: ' + error.message);
    return;
  }

  if (sessionStorage.getItem('pendingSchool')) {
    await finishSchoolCreation();
  } else {
    await loadProfile();
  }
}

async function loadProfile() {
  const { data: authData, error: authError } = await supabase.auth.getUser();

  if (authError || !authData.user) {
    alert('Auth Fehler: ' + (authError?.message || 'Kein Benutzer gefunden'));
    showStart();
    return;
  }

  const { data, error } = await supabase
    .from('profiles')
    .select('id, full_name, role, school_id')
    .eq('id', authData.user.id)
    .single();

  if (error) {
    alert('Profil Fehler: ' + error.message);
    return;
  }

  currentProfile = data;
  currentSchool = null;

  if (data.school_id) {
    const { data: school, error: schoolError } = await supabase
      .from('schools')
      .select('id, name, edu_link')
      .eq('id', data.school_id)
      .single();

    if (schoolError) {
      alert('Schul-Ladefehler: ' + schoolError.message);
      return;
    }

    currentSchool = school;
  }

  $('userName').textContent = data.full_name || 'Nutzer';
  $('userRole').textContent = data.role === 'principal'
    ? 'Schulleitung'
    : data.role;

  $('schoolLabel').textContent = currentSchool?.name || 'Keine Schule';

  $('login').classList.add('hidden');
  $('app').classList.remove('hidden');

  renderPage('overview');
}

function renderPage(page) {
  document.querySelectorAll('.nav-item').forEach(button => {
    button.classList.toggle('active', button.dataset.page === page);
  });

  const titles = {
    overview: 'Übersicht',
    schools: 'Meine Schule',
    timetable: 'Stundenplan',
    tasks: 'Aufgaben',
    messages: 'Messenger',
    calendar: 'Kalender',
    files: 'Dateien',
    admin: 'Verwaltung'
  };

  $('pageTitle').textContent = titles[page] || 'Schulio';

  if (page === 'schools') {
    renderSchoolPage();
    return;
  }

  if (!currentSchool) {
    $('content').innerHTML = `
      <div class="welcome">
        <h1>Willkommen bei Schulio!</h1>
        <p>Du hast noch keine Schule erstellt.</p>
        <button class="primary" id="createSchoolNow">Schule erstellen</button>
      </div>
    `;

    $('createSchoolNow').onclick = () => renderPage('schools');
    return;
  }

  if (page === 'overview') {
    $('content').innerHTML = `
      <div class="welcome">
        <h1>Willkommen, ${escapeHTML(currentProfile.full_name)}!</h1>
        <p>${escapeHTML(currentSchool.name)}</p>
        <p>EDU Link: <b>${escapeHTML(currentSchool.edu_link)}</b></p>
      </div>

      <div class="dashboard-grid">
        <div class="panel"><h3>Stundenplan</h3><p>Dein Stundenplan erscheint hier.</p></div>
        <div class="panel"><h3>Aufgaben</h3><p>Deine Aufgaben erscheinen hier.</p></div>
        <div class="panel"><h3>Nachrichten</h3><p>Deine Nachrichten erscheinen hier.</p></div>
      </div>
    `;
    return;
  }

  $('content').innerHTML = `
    <div class="welcome">
      <h1>${titles[page] || 'Schulio'}</h1>
      <p>Dieser Bereich wird noch eingerichtet.</p>
    </div>
  `;
}

function renderSchoolPage() {
  if (currentSchool) {
    $('content').innerHTML = `
      <div class="welcome">
        <h1>${escapeHTML(currentSchool.name)}</h1>
        <p>Deine Schule ist eingerichtet.</p>
        <p>EDU Link: <b>${escapeHTML(currentSchool.edu_link)}</b></p>
      </div>
    `;
    return;
  }

  $('content').innerHTML = `
    <div class="welcome">
      <h1>Schule erstellen</h1>
      <p>Erstelle dein eigenes Schulkonto über die Startseite.</p>
    </div>
  `;
}

function escapeHTML(value) {
  return String(value ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  })[c]);
}

async function logout() {
  await supabase.auth.signOut();
  currentProfile = null;
  currentSchool = null;
  showStart();
}

$('logout').addEventListener('click', logout);

document.querySelectorAll('.nav-item').forEach(button => {
  button.addEventListener('click', () => renderPage(button.dataset.page));
});

async function initialize() {
  const { data } = await supabase.auth.getSession();

  if (data.session) {
    if (sessionStorage.getItem('pendingSchool')) {
      await finishSchoolCreation();
    } else {
      await loadProfile();
    }
  } else {
    showStart();
  }
}

initialize();
