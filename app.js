
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const supabase = createClient(
  'https://rjwqohjacgtagepvnrnc.supabase.co',
  'sb_publishable_Vidqkcb7XWjIuhe8HnLIlw_zLLvQGV6'
);

const $ = selector => document.querySelector(selector);

let currentUser = '';
let currentRole = 'student';

const MANAGEMENT_EMAIL = 'babapiroo422@gmail.com';

const roleNames = {
  management: 'Management',
  student: 'Schüler',
  teacher: 'Lehrer',
  principal: 'Schulleitung',
  parent: 'Eltern'
};

const pageNames = {
  overview: 'Übersicht',
  timetable: 'Stundenplan',
  tasks: 'Aufgaben',
  messages: 'Messenger',
  calendar: 'Kalender',
  files: 'Dateien',
  email: 'E-Mail',
  classbook: 'Klassenbuch',
  absence: 'Abwesenheiten',
  admin: 'Verwaltung'
};

const descriptions = {
  timetable: 'Dein persönlicher Stunden- und Vertretungsplan.',
  tasks: 'Aufgaben ansehen und bearbeiten.',
  messages: 'Nachrichten und Klassenräume.',
  calendar: 'Schultermine und Veranstaltungen.',
  files: 'Deine persönlichen und schulischen Dateien.',
  email: 'Schulische E-Mails.',
  classbook: 'Unterricht, Inhalte und Einträge.',
  absence: 'Abwesenheiten und Entschuldigungen.',
  admin: 'Verwaltung deiner Schulplattform.'
};

function toast(message) {
  const element = $('#toast');
  if (!element) {
    alert(message);
    return;
  }

  element.textContent = message;
  element.classList.add('show');

  setTimeout(() => element.classList.remove('show'), 3000);
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[char]);
}

// Giriş / kayıt ekranı
let authMode = 'login';

$('#switchAuthBtn').addEventListener('click', () => {
  authMode = authMode === 'login' ? 'signup' : 'login';

  $('#nameField').classList.toggle('hidden', authMode !== 'signup');
  $('#loginBtn').classList.toggle('hidden', authMode !== 'login');
  $('#signupBtn').classList.toggle('hidden', authMode !== 'signup');

  $('#switchAuthBtn').textContent =
    authMode === 'login'
      ? 'Noch kein Konto? Registrieren'
      : 'Du hast schon ein Konto? Anmelden';
});

// Management ekranını aç
$('#managementBtn').addEventListener('click', () => {
  $('#login').classList.add('hidden');
  $('#managementLogin').classList.remove('hidden');
  $('#managementPassword').value = '';
});

// Normal giriş ekranına dön
$('#backToLoginBtn').addEventListener('click', () => {
  $('#managementLogin').classList.add('hidden');
  $('#login').classList.remove('hidden');
  $('#managementPassword').value = '';
});

// Profil yükle ve rolü kontrol et
async function loadProfile(requiredRole = null) {
  const {
    data: { user },
    error: authError
  } = await supabase.auth.getUser();

  if (authError || !user) {
    toast('Anmeldung fehlgeschlagen.');
    return false;
  }

  const { data: profile, error } = await supabase
    .from('profiles')
    .select('full_name, role, school_id')
    .eq('id', user.id)
    .maybeSingle();

  if (error || !profile) {
    toast('Profil konnte nicht geladen werden.');
    return false;
  }

  if (requiredRole && profile.role !== requiredRole) {
    await supabase.auth.signOut();
    toast('Keine Berechtigung für diesen Bereich.');
    return false;
  }

  currentUser = profile.full_name || user.email;
  currentRole = profile.role;

  openDashboard();
  return true;
}

// Management girişi
$('#managementLoginBtn').addEventListener('click', async () => {
  const password = $('#managementPassword').value;

  if (!password) {
    toast('Bitte Passwort eingeben.');
    return;
  }

  const button = $('#managementLoginBtn');
  button.disabled = true;
  button.textContent = 'Bitte warten...';

  try {
    const { error } = await supabase.auth.signInWithPassword({
      email: MANAGEMENT_EMAIL,
      password
    });

    if (error) throw error;

    const success = await loadProfile('management');

    if (success) {
      toast('Willkommen im Management!');
    }
  } catch (error) {
    toast('Management-Anmeldung fehlgeschlagen.');
  } finally {
    button.disabled = false;
    button.textContent = 'Anmelden';
  }
});

// Enter tuşuyla Management girişi
$('#managementPassword').addEventListener('keydown', event => {
  if (event.key === 'Enter') {
    $('#managementLoginBtn').click();
  }
});

// Normal kullanıcı kaydı
$('#signupBtn').addEventListener('click', async () => {
  const fullName = $('#fullName').value.trim();
  const email = $('#email').value.trim();
  const password = $('#password').value;

  if (!fullName || !email || !password) {
    toast('Bitte alle Felder ausfüllen.');
    return;
  }

  if (password.length < 8) {
    toast('Das Passwort muss mindestens 8 Zeichen haben.');
    return;
  }

  const button = $('#signupBtn');
  button.disabled = true;

  try {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName }
      }
    });

    if (error) throw error;

    if (data.session) {
      await loadProfile();
    } else {
      toast('Bitte bestätige deine E-Mail-Adresse.');
    }
  } catch (error) {
    toast(error.message || 'Registrierung fehlgeschlagen.');
  } finally {
    button.disabled = false;
  }
});

// Normal kullanıcı girişi
$('#loginBtn').addEventListener('click', async () => {
  const email = $('#email').value.trim();
  const password = $('#password').value;

  if (!email || !password) {
    toast('Bitte E-Mail und Passwort eingeben.');
    return;
  }

  const button = $('#loginBtn');
  button.disabled = true;

  try {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password
    });

    if (error) throw error;

    await loadProfile();
  } catch (error) {
    toast(error.message || 'Anmeldung fehlgeschlagen.');
  } finally {
    button.disabled = false;
  }
});

// Dashboard
function openDashboard() {
  $('#login').classList.add('hidden');
  $('#managementLogin').classList.add('hidden');
  $('#app').classList.remove('hidden');

  $('#userName').textContent = currentUser;
  $('#userRole').textContent = roleNames[currentRole] || 'Nutzer';

  renderPage('overview');
}

// Ana sayfa
function renderOverview() {
  $('#content').innerHTML = `
    <div class="welcome">
      <div>
        <div class="eyebrow">DEIN SCHULALLTAG, AN EINEM ORT</div>
        <h1>Hallo ${escapeHtml(currentUser)}!</h1>
        <p>Hier ist deine aktuelle Schulübersicht.</p>
      </div>
      <div class="date-chip">
        ${new Date().toLocaleDateString('de-DE', {
          weekday: 'long',
          day: '2-digit',
          month: 'long',
          year: 'numeric'
        })}
      </div>
    </div>

    <div class="stats">
      <div class="stat">
        <span class="label">Offene Aufgaben</span>
        <strong>—</strong>
        <small>Deine Aufgaben im Blick</small>
      </div>
      <div class="stat">
        <span class="label">Heutige Stunden</span>
        <strong>—</strong>
        <small>Stundenplan wird verbunden</small>
      </div>
      <div class="stat">
        <span class="label">Nachrichten</span>
        <strong>0</strong>
        <small>Keine neuen Nachrichten</small>
      </div>
      <div class="stat">
        <span class="label">Abwesenheiten</span>
        <strong>0</strong>
        <small>Aktueller Überblick</small>
      </div>
    </div>

    <div class="dashboard-grid">
      <div class="panel">
        <h3>Dein Tag</h3>
        <div class="empty">Noch kein Stundenplan hinterlegt.</div>
      </div>
      <div class="panel">
        <h3>Mitteilungen</h3>
        <div class="empty">Du bist auf dem neuesten Stand.</div>
      </div>
    </div>

    <div style="height:16px"></div>

    <div class="panel">
      <h3>Schnellzugriff</h3>
      <div class="quick-grid">
        ${[
          ['▦', 'Stundenplan', 'timetable'],
          ['☑', 'Aufgaben', 'tasks'],
          ['▤', 'Messenger', 'messages'],
          ['▱', 'Dateien', 'files'],
          ['✉', 'E-Mail', 'email'],
          ['▣', 'Klassenbuch', 'classbook']
        ].map(item => `
          <button class="module-card" data-go="${item[2]}">
            <span class="symbol">${item[0]}</span>
            <b>${item[1]}</b>
            <small>Modul öffnen</small>
          </button>
        `).join('')}
      </div>
    </div>
  `;

  $('#content').querySelectorAll('[data-go]').forEach(button => {
    button.addEventListener('click', () => renderPage(button.dataset.go));
  });
}

// Sayfalar
function renderPage(page) {
  if (!pageNames[page]) return;

  document.querySelectorAll('.nav-item').forEach(button => {
    button.classList.toggle('active', button.dataset.page === page);
  });

  $('#pageTitle').textContent = pageNames[page];

  if (page === 'overview') {
    renderOverview();
    return;
  }

  $('#content').innerHTML = `
    <div class="page-head">
      <div>
        <h1>${pageNames[page]}</h1>
        <p>${descriptions[page] || ''}</p>
      </div>
    </div>

    <div class="panel">
      <div class="empty">
        Dieses Modul wird gerade entwickelt.
        <br><br>
        <b>${pageNames[page]}</b>
      </div>
    </div>
  `;
}

// Menü
$('#nav').addEventListener('click', event => {
  const button = event.target.closest('[data-page]');
  if (button) renderPage(button.dataset.page);
});

// Çıkış
$('#logout').addEventListener('click', async () => {
  const { error } = await supabase.auth.signOut();

  if (error) {
    toast(error.message);
    return;
  }

  currentUser = '';
  currentRole = 'student';

  $('#app').classList.add('hidden');
  $('#login').classList.remove('hidden');
  $('#managementLogin').classList.add('hidden');

  $('#email').value = '';
  $('#password').value = '';
  $('#fullName').value = '';
  $('#managementPassword').value = '';

  toast('Du wurdest abgemeldet.');
});

// Oturum kontrolü
async function initialize() {
  const {
    data: { session },
    error
  } = await supabase.auth.getSession();

  if (error) {
    toast(error.message);
    return;
  }

  if (session) {
    await loadProfile();
  }
}

initialize();
