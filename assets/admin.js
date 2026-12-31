const cfg = window.APP_CONFIG;
const $ = id => document.getElementById(id);

let db = null;
let editingThumb = null;

if (
window.supabase &&
cfg?.SUPABASE_URL?.startsWith('https://') &&
cfg?.SUPABASE_ANON_KEY
) {
db = window.supabase.createClient(
cfg.SUPABASE_URL,
cfg.SUPABASE_ANON_KEY
);
}

const msg = (id, text) => {
$(id).textContent = text;
};

const allowed = email =>
(email || '').toLowerCase() ===
(cfg?.ADMIN_EMAIL || '').toLowerCase();

function showDash(on) {
$('loginPanel').classList.toggle('hidden', on);
$('dashboard').classList.toggle('hidden', !on);
}

async function check() {
if (!db) {
msg('loginMessage', 'Supabase configuration missing.');
return;
}

const { data: { session }, error } =
await db.auth.getSession();

if (error) {
msg('loginMessage', error.message);
return;
}

if (session && allowed(session.user.email)) {
showDash(true);
await loadAdmin();
} else {
if (session) await db.auth.signOut();
showDash(false);
}
}

$('googleLogin').onclick = async () => {
if (!db) {
return msg('loginMessage', 'Configure Supabase first.');
}

const { error } = await db.auth.signInWithOAuth({
provider: 'google',
options: {
redirectTo: location.href
}
});

if (error) msg('loginMessage', error.message);
};

$('emailLogin').onclick = async () => {
if (!db) {
return msg('loginMessage', 'Configure Supabase first.');
}

const { data, error } = await db.auth.signInWithPassword({
email: $('email').value.trim(),
password: $('password').value
});

if (error) {
return msg('loginMessage', error.message);
}

if (!allowed(data.user.email)) {
await db.auth.signOut();
return msg('loginMessage', 'This Gmail account is not authorized.');
}

await check();
};

$('logout').onclick = async () => {
await db.auth.signOut();
showDash(false);
};

async function loadAdmin() {
const { data, error } = await db
.from('videos')
.select('id,title,thumbnail_url,aspect_ratio,views,shares,downloads,has_watch')
.order('created_at', { ascending: false });

if (error) {
$('adminVideos').textContent = error.message;
return;
}

$('adminVideos').innerHTML = '';

(data || []).forEach(v => {
const el = document.createElement('div');
el.className = 'admin-item';

const img = document.createElement('img');
img.src = v.thumbnail_url;
img.alt = '';

const content = document.createElement('div');

const heading = document.createElement('h3');
heading.textContent = v.title;

const stats = document.createElement('div');
stats.className = 'stats';
stats.textContent =
  `${v.aspect_ratio} · ${v.views} views · ${v.shares} shares · ${v.downloads} downloads`;

const actions = document.createElement('div');
actions.className = 'admin-actions';

const editBtn = document.createElement('button');
editBtn.className = 'btn btn-ghost';
editBtn.textContent = 'Edit';
editBtn.onclick = () => edit(v);

const deleteBtn = document.createElement('button');
deleteBtn.className = 'btn btn-ghost';
deleteBtn.textContent = 'Delete';
deleteBtn.onclick = () => remove(v.id);

actions.append(editBtn, deleteBtn);
content.append(heading, stats, actions);
el.append(img, content);

$('adminVideos').appendChild(el);

});

if (!data?.length) {
$('adminVideos').textContent = 'No videos yet.';
}
}

function edit(v) {
$('videoId').value = v.id;
$('title').value = v.title;
$('downloadUrl').value = '';
$('watchUrl').value = '';
$('aspectRatio').value = v.aspect_ratio;

editingThumb = v.thumbnail_url;

$('formHeading').textContent = 'Edit video';
$('cancelEdit').classList.remove('hidden');

window.scrollTo({
top: 0,
behavior: 'smooth'
});

msg(
'formMessage',
'Existing thumbnail and links are kept unless replaced. Enter new links only if changing them.'
);
}

$('cancelEdit').onclick = () => {
$('videoForm').reset();
$('videoId').value = '';
editingThumb = null;

$('formHeading').textContent = 'Publish a video';
$('cancelEdit').classList.add('hidden');

msg('formMessage', '');
};

async function upload(file) {
const ext = (file.name.split('.').pop() || 'jpg').toLowerCase();
const path = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

const { error } = await db.storage
.from('thumbnails')
.upload(path, file, {
upsert: false,
contentType: file.type
});

if (error) throw error;

return db.storage
.from('thumbnails')
.getPublicUrl(path).data.publicUrl;
}

$('videoForm').onsubmit = async e => {
e.preventDefault();

if (!db) return;

const submitButton = $('videoForm').querySelector('[type="submit"]');

try {
if (submitButton) submitButton.disabled = true;

const id = $('videoId').value;
let thumb = editingThumb;

const file = $('thumbnail').files[0];

if (file) {
  thumb = await upload(file);
}

if (!thumb) {
  throw Error('Please choose a thumbnail.');
}

const downloadUrl = $('downloadUrl').value.trim();
const watchUrl = $('watchUrl').value.trim();

const payload = {
  title: $('title').value.trim(),
  thumbnail_url: thumb,
  watch_url: watchUrl || null,
  aspect_ratio: $('aspectRatio').value
};

// IMPORTANT: has_watch is a generated database column.
// Never insert or update it manually.

if (id) {
  const updates = { ...payload };

  if (downloadUrl) {
    updates.download_url = downloadUrl;
  }

  const { error } = await db
    .from('videos')
    .update(updates)
    .eq('id', id);

  if (error) throw error;

} else {
  if (!downloadUrl) {
    throw Error('Download link is required.');
  }

  payload.download_url = downloadUrl;

  const { error } = await db
    .from('videos')
    .insert(payload);

  if (error) throw error;
}

msg('formMessage', 'Saved successfully.');

$('cancelEdit').click();

await loadAdmin();

} catch (err) {
msg('formMessage', err.message || 'Could not save.');

} finally {
if (submitButton) submitButton.disabled = false;
}
};

async function remove(id) {
if (!confirm('Delete this video?')) return;

const { error } = await db
.from('videos')
.delete()
.eq('id', id);

if (error) {
alert(error.message);
} else {
await loadAdmin();
}
}

check();
