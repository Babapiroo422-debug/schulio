
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const supabase = createClient(
  'https://rjwqohjacgtagepvnrnc.supabase.co',
  'sb_publishable_Vidqkcb7XWjIuhe8HnLIlw_zLLvQGV6'
);

const $ = s => document.querySelector(s);

let currentUser = '';
let currentRole = '';
let currentSchool = null;

const MANAGEMENT_EMAIL = 'babapiroo422@gmail.com';

const roleNames = {
  management: 'Management',
  principal: 'Schulleitung',
  teacher: 'Lehrer',
  student: 'Schüler',
  parent: 'Eltern'
};

function toast(message) {
  const el = $('#toast');
  el.textContent = message;
  el.classList.add('show');
  setTimeout(() => el.classList.remove('show'), 3500);
}

function show(element) {
  element.classList.remove('hidden');
}

function hide(element) {
  element.classList.add('hidden');
}

// EDU Link kontrolü
$('#schoolBtn').addEventListener('click', async () => {
  const link = $('#eduLink').value.trim().toLowerCase();

  if (!link) {
    toast('Bitte EDU Link eingeben.');
    return;
  }

  $('#schoolBtn').disabled = true;

  try {
    const { data, error } = await supabase
      .from('schools')
      .select('id,name,edu_link,status')
      .ilike('edu_link', link)
      .maybeSingle();

    if (error) throw error;

    if (!data || data.status !== 'approved') {
      toast('Schule nicht gefunden.');
      return;
    }

    currentSchool = data;
    $('#schoolLabel').textContent = data.name;
    $('#userLogin').classList.remove('hidden');
    $('#schoolBtn').classList.add('hidden');

    toast('Schule gefunden: ' + data.name);
  } catch (error) {
    toast(error.message || 'Fehler beim Suchen der Schule.');
  } finally {
    $('#schoolBtn').disabled = false;
  }
});

// Okul seçim ekranına dön
$('#backBtn').addEventListener('click', () => {
  hide($('#userLogin'));
  show($('#schoolBtn'));
});

// Management ekranı
$('#managementBtn').addEventListener('click', () => {
  hide($('#login'));
  show($('#managementLogin'));
});

$('#managementBackBtn').addEventListener('click', () => {
  hide($('#managementLogin'));
  show($('#login'));
});

// Management giriş
$('#managementLoginBtn').addEventListener('click', async () => {
  const password = $('#managementPassword').value;

  if (!password) {
    toast('Passwort eingeben.');
    return;
  }

  const button = $('#managementLoginBtn');
  button.disabled = true;

  try {
    const { error } = await supabase.auth.signInWithPassword({
      email: MANAGEMENT_EMAIL,
      password
    });

    if (error) throw error;

    await loadProfile('management');
  } catch (error) {
    toast(error.message || 'Management Login fehlgeschlagen.');
  } finally {
    button.disabled = false;
  }
});

// Normal okul kullanıcısı girişi
$('#loginBtn').addEventListener('click', async () => {
  if (!currentSchool) {
    toast('Bitte zuerst deine Schule auswählen.');
    return;
  }

  const username = $('#username').value.trim();
  const password = $('#password').value;

  if (!username || !password) {
    toast('Name und Passwort eingeben.');
    return;
  }

  toast('Der Benutzername-Login benötigt noch die sichere Serverfunktion.');
});

// Profil yükle
async function loadProfile(requiredRole = null) {
  const { data: { user }, error: authError } =
    await supabase.auth.getUser();

  if (authError || !user) {
    toast('Anmeldung fehlgeschlagen.');
    return;
  }

  const { data: profile, error } = await supabase
    .from('profiles')
    .select('full_name,role,school_id')
    .eq('id', user.id)
    .maybeSingle();

  if (error || !profile) {
    toast('Profil konnte nicht geladen werden.');
    await supabase.auth.signOut();
    return;
  }

  if (requiredRole && profile.role !== requiredRole) {
    toast('Keine Berechtigung.');
    await supabase.auth.signOut();
    return;
  }

  currentUser = profile.full_name || user.email;
  currentRole = profile.role;
  openDashboard();
}

// Dashboard
function openDashboard() {
  hide($('#login'));
  hide($('#managementLogin'));
  show($('#app'));

  $('#userName').textContent = currentUser;
  $('#userRole').textContent = roleNames[currentRole] || currentRole;

  renderPage('overview');
}

const pages = {
  overview: 'Übersicht',
  schools: 'Schulen',
  timetable: 'Stundenplan',
  tasks: 'Aufgaben',
  messages: 'Messenger',
  calendar: 'Kalender',
  files: 'Dateien',
  admin: 'Verwaltung'
};

// Sayfa oluşturma
function renderPage(page) {
  $('#pageTitle').textContent = pages[page] || 'Schulio';

  document.querySelectorAll('.nav-item').forEach(button => {
    button.classList.toggle('active', button.dataset.page === page);
  });

  if (page === 'schools' && currentRole === 'management') {
    renderSchools();
    return;
  }

  if (page === 'overview') {
    $('#content').innerHTML = `
      <div class="welcome">
        <div>
          <div class="eyebrow">SCHULIO MANAGEMENT</div>
          <h1>Hallo ${escapeHtml(currentUser)}!</h1>
          <p>Willkommen bei Schulio.</p>
        </div>
      </div>
      <div class="panel">
        <h3>Dein Dashboard</h3>
        <div class="empty">Wähle links einen Bereich aus.</div>
      </div>
    `;
    return;
  }

  $('#content').innerHTML = `
    <div class="page-head">
      <div>
        <h1>${pages[page] || 'Schulio'}</h1>
        <p>Dieser Bereich wird gerade entwickelt.</p>
      </div>
    </div>
    <div class="panel">
      <div class="empty">Noch keine Daten vorhanden.</div>
    </div>
  `;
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

// Okul oluşturma
async function renderSchools() {
  $('#content').innerHTML = `
    <div class="page-head">
      <div>
        <h1>Schulen</h1>
        <p>Neue Schule erstellen und verwalten.</p>
      </div>
    </div>

    <div class="panel">
      <h3>Neue Schule erstellen</h3>

      <label>Schulname
        <input id="newSchoolName" placeholder="Gymnasium Mitte">
      </label>

      <label>Schul-E-Mail
        <input id="newSchoolEmail" type="email" placeholder="info@schule.de">
      </label>

      <label>Schulkürzel
        <input id="newSchoolCode" placeholder="GMS">
      </label>

      <label>Stadt
        <input id="newSchoolCity" placeholder="Bochum">
      </label>

      <label>Bundesland
        <input id="newSchoolState" placeholder="NRW">
      </label>

      <p class="muted">EDU Link Vorschau:</p>
      <strong id="eduPreview">GMS.schulen-Bochum.NRW</strong>

      <button class="primary full" id="createSchoolBtn">
        Schule erstellen
      </button>
    </div>

    <div class="panel">
      <h3>Erstellte Schulen</h3>
      <div id="schoolList">Lade Schulen...</div>
    </div>
  `;

  const updatePreview = () => {
    const code = $('#newSchoolCode').value.trim().toUpperCase() || 'KÜRZEL';
    const city = $('#newSchoolCity').value.trim() || 'ORT';
    const state = $('#newSchoolState').value.trim().toUpperCase() || 'BUNDESLAND';

    $('#eduPreview').textContent =
      `${code}.schulen-${city}.${state}`;
  };

  ['#newSchoolCode', '#newSchoolCity', '#newSchoolState']
    .forEach(id => $(id).addEventListener('input', updatePreview));

  $('#createSchoolBtn').addEventListener('click', createSchool);
  await loadSchools();
}

async function createSchool() {
  const values = {
    p_name: $('#newSchoolName').value.trim(),
    p_email: $('#newSchoolEmail').value.trim(),
    p_school_code: $('#newSchoolCode').value.trim(),
    p_city: $('#newSchoolCity').value.trim(),
    p_bundesland: $('#newSchoolState').value.trim()
  };

  if (Object.values(values).some(value => !value)) {
    toast('Bitte alle Felder ausfüllen.');
    return;
  }

  const button = $('#createSchoolBtn');
  button.disabled = true;

  try {
    const { data, error } = await supabase.rpc('create_school', values);

    if (error) throw error;

    toast('Schule erfolgreich erstellt: ' + data.edu_link);
    await loadSchools();

  } catch (error) {
    toast(error.message || 'Schule konnte nicht erstellt werden.');
  } finally {
    button.disabled = false;
  }
}

async function loadSchools() {
  const { data, error } = await supabase
    .from('schools')
    .select('name,edu_link,city,bundesland,status,created_at')
    .order('created_at', { ascending: false });

  if (error) {
    $('#schoolList').textContent = error.message;
    return;
  }

  if (!data.length) {
    $('#schoolList').textContent = 'Noch keine Schulen erstellt.';
    return;
  }

  $('#schoolList').innerHTML = data.map(school => `
    <div class="panel">
      <b>${escapeHtml(school.name)}</b>
      <p>${escapeHtml(school.edu_link)}</p>
      <small>${escapeHtml(school.status)}</small>
    </div>
  `).join('');
}

// Menü
$('#nav').addEventListener('click', event => {
  const button = event.target.closest('[data-page]');
  if (button) renderPage(button.dataset.page);
});

// Çıkış
$('#logout').addEventListener('click', async () => {
  await supabase.auth.signOut();
  currentUser = '';
  currentRole = '';
  currentSchool = null;

  hide($('#app'));
  show($('#login'));
  hide($('#managementLogin'));

  $('#eduLink').value = '';
  $('#username').value = '';
  $('#password').value = '';
  $('#managementPassword').value = '';
  hide($('#userLogin'));
  show($('#schoolBtn'));

  toast('Du wurdest abgemeldet.');
});

// Mevcut oturum
async function initialize() {
  const { data: { session } } = await supabase.auth.getSession();

  if (session) {
    await loadProfile();
  }
}

initialize();
