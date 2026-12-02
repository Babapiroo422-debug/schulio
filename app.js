
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const supabase = createClient(
  'https://rjwqohjacgtagepvnrnc.supabase.co',
  'sb_publishable_Vidqkcb7XWjIuhe8HnLIlw_zLLvQGV6'
);

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];

let currentUser = '';
let currentRole = 'student';

function toast(message) {
  const el = $('#toast');
  el.textContent = message;
  el.classList.add('show');
  setTimeout(() => el.classList.remove('show'), 3500);
}

// Kayıt ve giriş modu
let authMode = 'login';

$('#switchAuthBtn').onclick = () => {
  authMode = authMode === 'login' ? 'signup' : 'login';

  $('#nameField').classList.toggle('hidden', authMode !== 'signup');
  $('#loginBtn').classList.toggle('hidden', authMode !== 'login');
  $('#signupBtn').classList.toggle('hidden', authMode !== 'signup');

  $('#switchAuthBtn').textContent =
    authMode === 'login'
      ? 'Noch kein Konto? Registrieren'
      : 'Du hast schon ein Konto? Anmelden';
};

// Gerçek giriş
$('#loginBtn').onclick = async () => {
  const email = $('#email').value.trim();
  const password = $('#password').value;

  if (!email || !password) {
    toast('Bitte E-Mail und Passwort eingeben.');
    return;
  }

  const { error } = await supabase.auth.signInWithPassword({
    email,
    password
  });

  if (error) {
    toast(error.message);
    return;
  }

  await loadProfile();
};

// Gerçek kayıt
$('#signupBtn').onclick = async () => {
  const fullName = $('#fullName').value.trim();
  const email = $('#email').value.trim();
  const password = $('#password').value;

  if (!fullName || !email || !password) {
    toast('Bitte alle Felder ausfüllen.');
    return;
  }

  if (password.length < 8) {
    toast('Passwort muss mindestens 8 Zeichen haben.');
    return;
  }

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName }
    }
  });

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
};

// Kullanıcı profilini yükle
async function loadProfile() {
  const { data: { user }, error: authError } =
    await supabase.auth.getUser();

  if (authError || !user) {
    toast('Anmeldung fehlgeschlagen.');
    return;
  }

  const { data: profile, error } = await supabase
    .from('profiles')
    .select('full_name, role')
    .eq('id', user.id)
    .maybeSingle();

  if (error || !profile) {
    toast('Profil konnte nicht geladen werden.');
    return;
  }

  currentUser = profile.full_name || user.email;
  currentRole = profile.role;

  start();
}

// Uygulamayı aç
function start() {
  $('#login').classList.add('hidden');
  $('#app').classList.remove('hidden');

  $('#userName').textContent = currentUser;

  const roles = {
    student: 'Schüler',
    teacher: 'Lehrer',
    principal: 'Schulleitung',
    parent: 'Eltern'
  };

  $('#userRole').textContent = roles[currentRole] || 'Nutzer';

  render('overview');
}

// Çıkış
$('#logout').onclick = async () => {
  await supabase.auth.signOut();
  $('#app').classList.add('hidden');
  $('#login').classList.remove('hidden');
};

// Sayfa başlıkları
const titles = {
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

function render(page) {
  $$('.nav-item').forEach(button => {
    button.classList.toggle('active', button.dataset.page === page);
  });

  $('#pageTitle').textContent = titles[page] || 'Übersicht';

  const content = $('#content');

  if (page === 'overview') {
    content.innerHTML = `
      <div class="welcome">
        <div>
          <div class="eyebrow">SCHULIO</div>
          <h1>Hallo ${escapeHtml(currentUser)} 👋</h1>
          <p>Willkommen auf deiner Schulplattform.</p>
        </div>
      </div>
      <div class="panel">
        <h3>Dein Schulio-Dashboard</h3>
        <div class="empty">
          Dein persönlicher Schulbereich ist bereit.
        </div>
      </div>
    `;
    return;
  }

  content.innerHTML = `
    <div class="page-head">
      <div>
        <h1>${titles[page] || 'Schulio'}</h1>
        <p>Dieses Modul wird eingerichtet.</p>
      </div>
    </div>
    <div class="panel">
      <div class="empty">
        ${titles[page] || 'Schulio'} kommt bald.
      </div>
    </div>
  `;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[char]);
}

// Menü
$('#nav').addEventListener('click', event => {
  const button = event.target.closest('[data-page]');
  if (button) render(button.dataset.page);
});

// Önceden giriş yapılmışsa oturumu aç
(async () => {
  const { data: { session } } = await supabase.auth.getSession();
  if (session) await loadProfile();
})();
