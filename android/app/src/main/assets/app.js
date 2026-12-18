'use strict';
var $ = function (id) { return document.getElementById(id); };
var state = { entries: [], original: null, fileName: '', selected: '', descXml: '' };
var LANG = {
 bn: { import:'📥 MTZ ফাইল ইমপোর্ট', importSub:'MIUI/HyperOS থিম (.mtz) খুলে প্রিভিউ, এডিট ও এক্সপোর্ট করো। ফাইল ফোনেই থাকে, কোথাও আপলোড হয় না।',
  choose:'MTZ বেছে নাও', sample:'স্যাম্পল থিম বানাও', preview:'👁️ প্রিভিউ', images:'ওয়ালপেপার ও আইকন',
  repWall:'ওয়ালপেপার বদলাও', repIcon:'সিলেক্ট আইকন বদলাও', recent:'🕘 সাম্প্রতিক ফাইল',
  editInfo:'✏️ থিমের তথ্য এডিট', tName:'থিমের নাম (title)', tDesigner:'ডিজাইনার', tAuthor:'লেখক (author)',
  tVersion:'ভার্সন', tDesc:'বর্ণনা (description)', export:'💾 পরিবর্তিত MTZ এক্সপোর্ট', backup:'অরিজিনাল ব্যাকআপ',
  exportNote:'এক্সপোর্ট Downloads ফোল্ডারে সেভ হবে (অ্যাপে) অথবা ডাউনলোড হবে (ব্রাউজারে)।',
  contents:'📂 ফাইলের ভিতরে যা আছে', guide:'📱 MIUI / HyperOS-এ থিম লাগানোর নিয়ম', openThemes:'Themes অ্যাপ খোলো',
  guideNote:'কিছু HyperOS ভার্সনে থার্ড-পার্টি MTZ ইমপোর্ট সীমিত থাকতে পারে। থিম না লাগলে অরিজিনাল ব্যাকআপ থেকে আগের থিমে ফিরে যাও। নিজের বানানো/অনুমতিপ্রাপ্ত থিমই এডিট করো।',
  settings:'⚙️ সেটিংস', lang:'ভাষা / Language', accent:'অ্যাকসেন্ট রঙ', keepBackup:'এক্সপোর্টের আগে ব্যাকআপ মনে করিয়ে দাও',
  developer:'👨‍💻 ডেভেলপার', update:'আপডেট চেক', nHome:'হোম', nEdit:'এডিট', nGuide:'গাইড', nSettings:'সেটিংস',
  guideSteps:['এই অ্যাপ থেকে পরিবর্তিত .mtz এক্সপোর্ট করো (Downloads ফোল্ডারে যাবে)।','Themes অ্যাপ খোলো → নিচে Profile/My page → Themes → Import (⋯ মেনুতে থাকতে পারে)।','Downloads থেকে .mtz ফাইলটা বেছে নাও।','ইমপোর্ট হলে থিমটা সিলেক্ট করে Apply দাও।','সমস্যা হলে আগের অফিসিয়াল থিম Apply করে ফিরে যাও।'] },
 en: { import:'📥 Import MTZ file', importSub:'Open a MIUI/HyperOS theme (.mtz) to preview, edit and export. Files stay on your phone, nothing is uploaded.',
  choose:'Choose MTZ', sample:'Create sample theme', preview:'👁️ Preview', images:'Wallpaper & icons',
  repWall:'Replace wallpaper', repIcon:'Replace selected icon', recent:'🕘 Recent files',
  editInfo:'✏️ Edit theme info', tName:'Theme name (title)', tDesigner:'Designer', tAuthor:'Author',
  tVersion:'Version', tDesc:'Description', export:'💾 Export modified MTZ', backup:'Original backup',
  exportNote:'Export saves to Downloads (in app) or downloads (in browser).',
  contents:'📂 Inside the file', guide:'📱 Apply on MIUI / HyperOS', openThemes:'Open Themes app',
  guideNote:'Some HyperOS versions limit third-party MTZ import. If it fails, re-apply your previous official theme. Only edit themes you made or may modify.',
  settings:'⚙️ Settings', lang:'Language / ভাষা', accent:'Accent color', keepBackup:'Remind me to back up before export',
  developer:'👨‍💻 Developer', update:'Check update', nHome:'Home', nEdit:'Edit', nGuide:'Guide', nSettings:'Settings',
  guideSteps:['Export the modified .mtz from this app (goes to Downloads).','Open Themes app → Profile/My page → Themes → Import (may be in the ⋯ menu).','Pick the .mtz file from Downloads.','Select the imported theme and tap Apply.','If anything looks wrong, re-apply your previous official theme.'] }
};
function lang() { return localStorage.getItem('mtzLang') || 'bn'; }
function applyLang() {
  var d = LANG[lang()];
  document.querySelectorAll('[data-i]').forEach(function (el) { if (d[el.dataset.i]) el.textContent = d[el.dataset.i]; });
  $('guideList').innerHTML = d.guideSteps.map(function (s) { return '<li>' + s + '</li>'; }).join('');
  $('langSel').value = lang();
}
function toast(msg) { var t = $('toast'); t.textContent = msg; t.style.display = 'block';
  setTimeout(function () { t.style.display = 'none'; }, 3200); }
function fmtSize(n) { return n > 1048576 ? (n / 1048576).toFixed(2) + ' MB' : (n / 1024).toFixed(1) + ' KB'; }
function isImage(name) { return /\.(png|jpe?g|webp)$/i.test(name); }
function mime(name) { return /\.png$/i.test(name) ? 'image/png' : /\.webp$/i.test(name) ? 'image/webp' : 'image/jpeg'; }

document.querySelectorAll('nav button').forEach(function (b) {
  b.onclick = function () {
    document.querySelectorAll('nav button').forEach(function (x) { x.classList.remove('on'); });
    b.classList.add('on');
    document.querySelectorAll('.page').forEach(function (p) { p.classList.remove('on'); });
    $('page-' + b.dataset.page).classList.add('on');
  };
});

function renderRecent() {
  var list = JSON.parse(localStorage.getItem('mtzRecent') || '[]');
  $('recentList').innerHTML = list.length ? list.map(function (r) {
    return '<div class="file"><span>' + r.name + '</span><span>' + r.size + ' · ' + r.date + '</span></div>';
  }).join('') : '—';
}
function addRecent(name, size) {
  var list = JSON.parse(localStorage.getItem('mtzRecent') || '[]');
  list.unshift({ name: name, size: fmtSize(size), date: new Date().toLocaleDateString() });
  localStorage.setItem('mtzRecent', JSON.stringify(list.slice(0, 10))); renderRecent();
}

function renderAll() {
  var imgs = state.entries.filter(function (e) { return isImage(e.name); });
  var wall = imgs.find(function (e) { return /wallpaper/i.test(e.name); }) || imgs[0];
  $('previewCard').style.display = state.entries.length ? 'block' : 'none';
  if (wall) $('heroImg').src = URL.createObjectURL(new Blob([wall.data], { type: mime(wall.name) }));
  var d = MtzZip.parseDescription(state.descXml || '');
  $('fTitle').value = d.title; $('fDesigner').value = d.designer; $('fAuthor').value = d.author;
  $('fVersion').value = d.version; $('fDesc').value = d.description;
  $('metaPills').innerHTML = [d.title, d.designer || d.author, d.version && ('v' + d.version),
    state.entries.length + ' files', imgs.length + ' images'].filter(Boolean)
    .map(function (x) { return '<span class="pill">' + x + '</span>'; }).join('');
  $('imgGrid').innerHTML = '';
  imgs.slice(0, 60).forEach(function (e) {
    var div = document.createElement('div');
    div.className = 'thumb' + (state.selected === e.name ? ' sel' : '');
    var img = document.createElement('img');
    img.src = URL.createObjectURL(new Blob([e.data], { type: mime(e.name) }));
    var cap = document.createElement('div'); cap.textContent = e.name;
    div.appendChild(img); div.appendChild(cap);
    div.onclick = function () { state.selected = e.name; renderAll(); };
    $('imgGrid').appendChild(div);
  });
  renderFiles();
}
function renderFiles() {
  var q = ($('search').value || '').toLowerCase();
  var list = state.entries.filter(function (e) { return e.name.toLowerCase().indexOf(q) >= 0; });
  $('fileList').innerHTML = list.length ? list.map(function (e) {
    return '<div class="file"><span>' + e.name + '</span><span>' + fmtSize(e.data.length) + '</span></div>';
  }).join('') : '—';
}
$('search').oninput = renderFiles;

async function loadMtz(name, buffer) {
  state.entries = await MtzZip.parseZip(buffer);
  state.original = new Uint8Array(buffer); state.fileName = name; state.selected = '';
  var desc = state.entries.find(function (e) { return /(^|\/)description\.xml$/i.test(e.name); });
  state.descXml = desc ? new TextDecoder().decode(desc.data)
    : '<theme>\n<title></title>\n<designer></designer>\n<author></author>\n<version>1.0</version>\n<description></description>\n</theme>';
  $('fileInfo').textContent = name + ' · ' + fmtSize(buffer.byteLength) + ' · ' + state.entries.length + ' files';
  addRecent(name, buffer.byteLength); renderAll();
  toast(lang() === 'bn' ? 'থিম লোড হয়েছে ✅' : 'Theme loaded ✅');
}
$('mtzFile').onchange = async function () {
  var f = this.files[0]; if (!f) return;
  try { await loadMtz(f.name, await f.arrayBuffer()); }
  catch (e) { toast('❌ ' + e.message); }
};

function saveBytes(name, bytes) {
  if (window.AndroidBridge && AndroidBridge.saveBase64) {
    var useBg = $('bgExport') && $('bgExport').checked && AndroidBridge.saveBase64Background;
    var bin = '', chunk = 0x8000;
    for (var i = 0; i < bytes.length; i += chunk)
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    if (useBg) AndroidBridge.saveBase64Background(name, btoa(bin)); else AndroidBridge.saveBase64(name, btoa(bin));
    toast(lang() === 'bn' ? 'Downloads-এ সেভ হয়েছে: ' + name : 'Saved to Downloads: ' + name);
  } else {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([bytes], { type: 'application/octet-stream' }));
    a.download = name; a.click();
  }
}
function currentEntries() {
  var xml = MtzZip.applyDescription(state.descXml, {
    title: $('fTitle').value, designer: $('fDesigner').value, author: $('fAuthor').value,
    version: $('fVersion').value, description: $('fDesc').value });
  var found = false;
  var out = state.entries.map(function (e) {
    if (/(^|\/)description\.xml$/i.test(e.name)) { found = true;
      return { name: e.name, data: new TextEncoder().encode(xml) }; }
    return e;
  });
  if (!found) out.unshift({ name: 'description.xml', data: new TextEncoder().encode(xml) });
  return out;
}
$('exportBtn').onclick = function () {
  if (!state.entries.length) return toast(lang() === 'bn' ? 'আগে MTZ ইমপোর্ট করো' : 'Import an MTZ first');
  if ($('keepBackup').checked && !confirm(lang() === 'bn'
    ? 'অরিজিনাল ব্যাকআপ রেখেছো তো? OK দিলে এক্সপোর্ট হবে।' : 'Original backed up? OK to export.')) return;
  var base = (state.fileName || 'theme.mtz').replace(/\.mtz$/i, '');
  saveBytes(base + '-CTH.mtz', MtzZip.writeZip(currentEntries()));
};
$('backupBtn').onclick = function () {
  if (!state.original) return toast(lang() === 'bn' ? 'আগে MTZ ইমপোর্ট করো' : 'Import an MTZ first');
  saveBytes((state.fileName || 'theme.mtz').replace(/\.mtz$/i, '') + '-original-backup.mtz', state.original);
};

async function replaceEntry(matchFn, createName, file) {
  if (!file) return;
  var data = new Uint8Array(await file.arrayBuffer());
  var target = state.entries.find(matchFn);
  if (target) target.data = data;
  else state.entries.push({ name: createName, data: data });
  renderAll(); toast(lang() === 'bn' ? 'বদলানো হয়েছে ✅ এক্সপোর্ট করলেই সেভ হবে' : 'Replaced ✅ export to save');
}
$('wallFile').onchange = function () {
  replaceEntry(function (e) { return /wallpaper/i.test(e.name) && isImage(e.name); },
    'wallpaper/default_wallpaper.jpg', this.files[0]); };
$('iconFile').onchange = function () {
  if (!state.selected) return toast(lang() === 'bn' ? 'আগে একটা আইকন সিলেক্ট করো' : 'Select an icon first');
  var sel = state.selected;
  replaceEntry(function (e) { return e.name === sel; }, sel, this.files[0]); };

$('sampleBtn').onclick = async function () {
  // 1x1 orange PNG + simple SVG-like preview entries, all generated here
  var png = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg=='),
    function (c) { return c.charCodeAt(0); });
  var entries = [
    { name: 'description.xml', data: new TextEncoder().encode(
      '<theme>\n<title>CTH Sample</title>\n<designer>MEHEBUB HASAN SHIMUL</designer>\n<author>CYBER TEAM HELP</author>\n<version>1.0</version>\n<description>Sample theme made in CTH MTZ Tester</description>\n</theme>') },
    { name: 'wallpaper/default_wallpaper.png', data: png },
    { name: 'icons/com.android.settings.png', data: png },
    { name: 'preview/preview.png', data: png }
  ];
  await loadMtz('CTH-Sample.mtz', MtzZip.writeZip(entries).buffer);
};
$('openThemes').onclick = function () {
  if (window.AndroidBridge && AndroidBridge.openThemes) AndroidBridge.openThemes();
  else toast(lang() === 'bn' ? 'ফোনের Themes অ্যাপ নিজে খোলো' : 'Open the Themes app on your phone');
};
var APP_VERSION='1.1.0', updateUrl='';
function cmpVer(a,b){var x=a.split('.').map(Number),y=b.split('.').map(Number);
 for(var i=0;i<3;i++){if((x[i]||0)>(y[i]||0))return 1;if((x[i]||0)<(y[i]||0))return -1;}return 0;}
$('updateBtn').onclick = async function () {
  $('updateInfo').textContent = lang()==='bn' ? 'আপডেট চেক হচ্ছে…' : 'Checking…';
  try {
    var r = await fetch('https://api.github.com/repos/mehebubhasanshimul/cth-mtz-tester/releases/latest');
    if (!r.ok) throw new Error('HTTP '+r.status);
    var j = await r.json();
    var latest = (j.tag_name||'').replace(/^v/,'');
    var apk = (j.assets||[]).find(function(x){return /\.apk$/i.test(x.name);});
    updateUrl = apk ? apk.browser_download_url : j.html_url;
    if (latest && cmpVer(latest, APP_VERSION) > 0) {
      $('updateInfo').textContent = (lang()==='bn'?'নতুন আপডেট আছে: v':'Update available: v')+latest;
      $('downloadUpdateBtn').style.display='inline-block';
    } else $('updateInfo').textContent = (lang()==='bn'?'তুমি সর্বশেষ ভার্সনে আছো: v':'You are on latest: v')+APP_VERSION;
  } catch(e) {
    $('updateInfo').textContent = (lang()==='bn'?'আপডেট চেক হয়নি (ইন্টারনেট/Release নেই): ':'Update check failed: ')+e.message;
  }
};
$('downloadUpdateBtn').onclick=function(){
  if(!updateUrl)return;
  if(window.AndroidBridge&&AndroidBridge.downloadUpdate)AndroidBridge.downloadUpdate(updateUrl);
  else window.open(updateUrl,'_blank');
};
// permissions / developer / animation
function refreshPerms(){
  if(window.AndroidBridge&&AndroidBridge.permissionStatus){
    try{var p=JSON.parse(AndroidBridge.permissionStatus());
      $('permInfo').textContent='Notifications: '+(p.notifications?'✅':'❌')+' · Media images: '+(p.mediaImages?'✅':'❌')+' · Internet: ✅ · Foreground service: ✅';
    }catch(e){$('permInfo').textContent='—';}
    try{var d=JSON.parse(AndroidBridge.deviceInfo());
      $('devInfo').innerHTML='<b>'+d.brand+' '+d.model+'</b><br>Android '+d.android+' (SDK '+d.sdk+')<br>WebView '+d.webview+'<br>'+d.package+' v'+d.version;
    }catch(e){}
  } else { $('permInfo').textContent='Browser mode — permissions apply in the Android app.';
    $('devInfo').textContent='Browser mode · CTH MTZ Tester v'+APP_VERSION; }
}
$('permBtn').onclick=function(){ if(window.AndroidBridge&&AndroidBridge.requestPermissions){AndroidBridge.requestPermissions();setTimeout(refreshPerms,1200);} else toast('Android app only'); };
$('appSettingsBtn').onclick=function(){ if(window.AndroidBridge&&AndroidBridge.openAppSettings)AndroidBridge.openAppSettings(); else toast('Android app only'); };
$('logsBtn').onclick=function(){ var b=$('logBox'); b.style.display=b.style.display==='none'?'block':'none';
  b.textContent=(window.AndroidBridge&&AndroidBridge.getLogs)?AndroidBridge.getLogs():'No native logs in browser mode.'; };
$('clearCacheBtn').onclick=function(){ if(window.AndroidBridge&&AndroidBridge.clearCache)AndroidBridge.clearCache(); localStorage.removeItem('mtzRecent'); renderRecent(); toast('Cache cleared ✅'); };
$('testNotifBtn').onclick=function(){ if(window.AndroidBridge&&AndroidBridge.testNotification)AndroidBridge.testNotification(); else toast('Android app only'); };
$('repoBtn').onclick=function(){ var u='https://github.com/mehebubhasanshimul/cth-mtz-tester';
  if(window.AndroidBridge&&AndroidBridge.openUrl)AndroidBridge.openUrl(u); else window.open(u,'_blank'); };
var animSaved=localStorage.getItem('mtzAnim');
if(animSaved==='0'){document.body.classList.add('noanim');$('animToggle').checked=false;}
$('animToggle').onchange=function(){ document.body.classList.toggle('noanim',!this.checked);
  localStorage.setItem('mtzAnim',this.checked?'1':'0'); };
var bgSaved=localStorage.getItem('mtzBgExport');
if(bgSaved==='0')$('bgExport').checked=false;
$('bgExport').onchange=function(){localStorage.setItem('mtzBgExport',this.checked?'1':'0');};
refreshPerms();
$('langSel').onchange = function () { localStorage.setItem('mtzLang', this.value); applyLang(); };

var COLORS = ['#ff6a00', '#2f81f7', '#2ecc71', '#e84393', '#9b59b6', '#f1c40f'];
COLORS.forEach(function (c) {
  var d = document.createElement('div'); d.className = 'sw'; d.style.background = c;
  d.onclick = function () { document.documentElement.style.setProperty('--accent', c);
    localStorage.setItem('mtzAccent', c); };
  $('swatches').appendChild(d);
});
var savedAccent = localStorage.getItem('mtzAccent');
if (savedAccent) document.documentElement.style.setProperty('--accent', savedAccent);
applyLang(); renderRecent();
