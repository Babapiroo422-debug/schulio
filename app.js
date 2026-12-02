
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const supabase = createClient(
  'https://rjwqohjacgtagepvnrnc.supabase.co',
  'sb_publishable_Vidqkcb7XWjIuhe8HnLIlw_zLLvQGV6'
);

let currentUser = null;
let currentProfile = null;
let currentSchool = null;

const $ = (id) => document.getElementById(id);

function toast(message) {
  const element = $('toast');
  if (!element) {
    alert(message);
    return;
  }

  element.textContent = message;
  element.classList.add('show');
  setTimeout(() => element.classList.remove('show'), 3500);
}

function showLogin() {
  $('login').classList.remove('hidden');
  $('app').classList.add('hidden');
}

function showApp() {
  $('login').classList.add('hidden');
  $('app').classList.remove('hidden');
}

$('showSignup').addEventListener('click', () => {
  $('loginForm').classList.add('hidden');
  $('signupForm').classList.remove('hidden');
});

$('showLogin').addEventListener('click', () => {
  $('signupForm').classList.add('hidden');
  $('loginForm').classList.remove('hidden');
});

$('signupBtn').addEventListener('click', signup);
$('loginBtn').addEventListener('click', login);
$('logout').addEventListener('click', logout);

async function signup() {
  const name = $('signupName').value.trim();
  const email = $('signupEmail').value.trim();
  const password = $('signupPassword').value;

  if (!name || !email || !password) {
    return toast('Bitte alle Felder ausfüllen.');
  }

  if (password.length < 8) {
    return toast('Das Passwort muss mindestens 8 Zeichen haben.');
  }

  const button = $('signupBtn');
  button.disabled = true;

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: name
      }
    }
  });

  button.disabled = false;

  if (error) {
    return toast(error.message);
  }

  if (data.session) {
    currentUser = data.user;
    await loadProfile();
  } else {
    toast('Bitte bestätige deine E-Mail und melde dich danach an.');
  }
}

async function login() {
  const email = $('email').value.trim();
  const password = $('password').value;

  if (!email || !password) {
    return toast('Bitte E-Mail und Passwort eingeben.');
  }

  const button = $('loginBtn');
  button.disabled = true;

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password
  });

  button.disabled = false;

  if (error) {
    return toast('Anmeldung fehlgeschlagen: ' + error.message);
  }

  currentUser = data.user;
  await loadProfile();
}

async function loadProfile() {
  const { data: userData } = await supabase.auth.getUser();

  if (!userData.user) {
    return showLogin();
  }

  currentUser = userData.user;

  const { data, error } = await supabase
    .from('profiles')
    .select('id, full_name, role, school_id')
    .eq('id', currentUser.id)
    .single();

  if (error) {
    toast('Profil konnte nicht geladen werden: ' + error.message);
    return;
  }

  currentProfile = data;

  if (data.school_id) {
    const { data: school, error: schoolError } = await supabase
      .from('schools')
      .select('id, name, edu_link')
      .eq('id', data.school_id)
      .single();

    if (schoolError) {
      toast('Schule konnte nicht geladen werden.');
    } else {
      currentSchool = school;
    }
  } else {
    currentSchool = null;
  }

  $('userName').textContent = data.full_name || 'Nutzer';
  $('userRole').textContent = roleName(data.role);
  $('schoolLabel').textContent = currentSchool?.name || 'Keine Schule';

  showApp();
  renderPage('overview');
}

function roleName(role) {
  const names = {
    principal: 'Schulleitung',
    teacher: 'Lehrer',
    student: 'Schüler',
    parent: 'Eltern'
  };

  return names[role] || 'Benutzer';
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
        <p>Erstelle deine eigene Schule oder tritt später einer Schule bei.</p>
        <button class="primary" id="createSchoolOpen">
          Eigene Schule erstellen
        </button>
      </div>
    `;

    $('createSchoolOpen').addEventListener('click', () => {
      renderPage('schools');
    });

    return;
  }

  if (page === 'overview') {
    $('content').innerHTML = `
      <div class="welcome">
        <h1>Willkommen bei ${escapeHTML(currentProfile.full_name)}!</h1>
        <p>Deine Schule: ${escapeHTML(currentSchool.name)}</p>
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
        <p>Deine Schule wurde erstellt.</p>
        <p><b>EDU Link:</b> ${escapeHTML(currentSchool.edu_link)}</p>
        <p>Teile diesen EDU Link mit den Mitgliedern deiner Schule.</p>
      </div>
    `;
    return;
  }

  $('content').innerHTML = `
    <div class="welcome">
      <h1>Eigene Schule erstellen</h1>
      <p>Erstelle deine Schule auf Schulio.</p>
    </div>

    <div class="panel">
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

      <button class="primary full" id="saveSchool">
        Schule erstellen
      </button>
    </div>
  `;

  $('saveSchool').addEventListener('click', createSchool);
}

async function createSchool() {
  if (!currentUser || !currentProfile) {
    return toast('Bitte zuerst anmelden.');
  }

  if (currentSchool) {
    return toast('Du hast bereits eine Schule.');
  }

  const name = $('schoolName').value.trim();
  const email = $('schoolEmail').value.trim();
  const code = $('schoolCode').value.trim();
  const city = $('schoolCity').value.trim();
  const state = $('schoolState').value.trim();

  if (!name || !email || !code || !city || !state) {
    return toast('Bitte alle Felder ausfüllen.');
  }

  const button = $('saveSchool');
  button.disabled = true;

  const { data, error } = await supabase.rpc('create_my_school', {
    p_name: name,
    p_email: email,
    p_school_code: code,
    p_city: city,
    p_bundesland: state
  });

  button.disabled = false;

  if (error) {
    return toast('Fehler: ' + error.message);
  }

  toast('Deine Schule wurde erstellt!');
  await loadProfile();
}

function escapeHTML(value) {
  return String(value ?? '').replace(/[&<>"']/g, character => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  })[character]);
}

async function logout() {
  await supabase.auth.signOut();
  currentUser = null;
  currentProfile = null;
  currentSchool = null;
  showLogin();
}

document.querySelectorAll('.nav-item').forEach(button => {
  button.addEventListener('click', () => {
    renderPage(button.dataset.page);
  });
});

async function initialize() {
  const { data } = await supabase.auth.getSession();

  if (data.session) {
    await loadProfile();
  } else {
    showLogin();
  }
}

initialize();
