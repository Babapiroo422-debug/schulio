
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const supabase = createClient(
  'https://rjwqohjacgtagepvnrnc.supabase.co',
  'sb_publishable_Vidqkcb7XWjIuhe8HnLIlw_zLLvQGV6'
);

const $ = (selector) => document.querySelector(selector);

let currentUser = null;
let currentRole = 'student';

const roleNames = {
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

// Bildirim
function toast(message) {
  const element = $('#toast');

  if (!element) {
    alert(message);
    return;
  }

  element.textContent = message;
  element.classList.add('show');

  setTimeout(() => {
    element.classList.remove('show');
  }, 3500);
}

// XSS koruması
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({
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

  $('#nameField').classList.toggle(
    'hidden',
    authMode !== 'signup'
  );

  $('#loginBtn').classList.toggle(
    'hidden',
    authMode !== 'login'
  );

  $('#signupBtn').classList.toggle(
    'hidden',
    authMode !== 'signup'
  );

  $('#switchAuthBtn').textContent =
    authMode === 'login'
      ? 'Noch kein Konto? Registrieren'
      : 'Du hast schon ein Konto? Anmelden';
});

// Kullanıcı kaydı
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

  $('#signupBtn').disabled = true;

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: fullName
      }
    }
  });

  $('#signupBtn').disabled = false;

  if (error) {
    toast(error.message);
    return;
  }

  if (data.session) {
    toast('Konto erfolgreich erstellt!');
    await loadProfile();
  } else {
    toast('Bitte bestätige deine E-Mail-Adresse.');
  }
});

// Kullanıcı girişi
$('#loginBtn').addEventListener('click', async () => {
  const email = $('#email').value.trim();
  const password = $('#password').value;

  if (!email || !password) {
    toast('Bitte E-Mail und Passwort eingeben.');
    return;
  }

  $('#loginBtn').disabled = true;

  const { error } = await supabase.auth.signInWithPassword({
    email,
    password
  });

  $('#loginBtn').disabled = false;

  if (error) {
    toast(error.message);
    return;
  }

  await loadProfile();
});

// Profil bilgilerini yükle
async function loadProfile() {
  const {
    data: { user },
    error: authError
  } = await supabase.auth.getUser();

  if (authError || !user) {
    toast('Anmeldung fehlgeschlagen.');
    return;
  }

  const { data: profile, error } = await supabase
    .from('profiles')
    .select('full_name, role, school_id')
    .eq('id', user.id)
    .maybeSingle();

  if (error || !profile) {
    toast('Profil konnte nicht geladen werden.');
    return;
  }

  currentUser = profile.full_name || user.email;
  currentRole = profile.role;

  openDashboard();
}

// Paneli aç
function openDashboard() {
  $('#login').classList.add('hidden');
  $('#app').classList.remove('hidden');

  $('#userName').textContent = currentUser;
  $('#userRole').textContent =
    roleNames[currentRole] || 'Nutzer';

  renderPage('overview');
}

// Sayfa değiştirme
function renderPage(page) {
  if (!pageNames[page]) return;

  document.querySelectorAll('.nav-item').forEach(button => {
    button.classList.toggle(
      'active',
      button.dataset.page === page
    );
  });

  $('#pageTitle').textContent = pageNames[page];

  const content = $('#content');

  if (page === 'overview') {
    content.innerHTML = `
      <div class="welcome">
        <div>
          <div class="eyebrow">SCHULIO WORKSPACE</div>
          <h1>Hallo ${escapeHtml(currentUser)}!</h1>
          <p>Willkommen zurück auf deiner Schulplattform.</p>
        </div>
      </div>

      <div class="panel">
        <h3>Dein Schulio-Dashboard</h3>
        <p>Alle wichtigen Bereiche deiner Schule an einem Ort.</p>
      </div>
    `;
    return;
  }

  content.innerHTML = `
    <div class="page-head">
      <div>
        <h1>${pageNames[page]}</h1>
        <p>Willkommen im Bereich ${pageNames[page]}.</p>
      </div>
    </div>

    <div class="panel">
      <h3>${pageNames[page]}</h3>
      <p>Dieses Modul wird gerade entwickelt.</p>
    </div>
  `;
}

// Menü
$('#nav').addEventListener('click', event => {
  const button = event.target.closest('[data-page]');

  if (button) {
    renderPage(button.dataset.page);
  }
});

// Çıkış
$('#logout').addEventListener('click', async () => {
  const { error } = await supabase.auth.signOut();

  if (error) {
    toast(error.message);
    return;
  }

  currentUser = null;

  $('#app').classList.add('hidden');
  $('#login').classList.remove('hidden');

  $('#email').value = '';
  $('#password').value = '';

  toast('Du wurdest abgemeldet.');
});

// Sayfa açıldığında oturumu kontrol et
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
