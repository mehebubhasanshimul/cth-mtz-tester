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
var APP_VERSION='1.4.0', updateUrl='';
function cmpVer(a,b){var x=a.split('.').map(Number),y=b.split('.').map(Number);
 for(var i=0;i<3;i++){if((x[i]||0)>(y[i]||0))return 1;if((x[i]||0)<(y[i]||0))return -1;}return 0;}
function setUpdateInfo(msg){$('updateInfo').textContent=msg;
 var u2=$('updateInfo2');if(u2)u2.textContent=msg;}
function handleUpdateJson(j){
 var latest=(j.tag_name||'').replace(/^v/,'');
 var apk=(j.assets||[]).find(function(x){return /\.apk$/i.test(x.name);});
 updateUrl=apk?apk.browser_download_url:j.html_url;
 if(latest&&cmpVer(latest,APP_VERSION)>0){
  setUpdateInfo((lang()==='bn'?'নতুন আপডেট আছে: v':'Update available: v')+latest);
  $('downloadUpdateBtn').style.display='inline-block';
 }else setUpdateInfo((lang()==='bn'?'তুমি সর্বশেষ ভার্সনে আছো: v':'You are on latest: v')+APP_VERSION+' (GitHub: v'+(latest||'?')+')');}
window.__updateResult=function(payload){
 try{var r=JSON.parse(payload);
  if(r.status===200){handleUpdateJson(JSON.parse(r.body));return;}
  if(r.status===404){setUpdateInfo(lang()==='bn'?'GitHub-এ এখনো কোনো Release নেই (HTTP 404) — workflow বিল্ড শেষ হলে আপডেট আসবে।':'No GitHub Release yet (HTTP 404).');return;}
  if(r.status===403){setUpdateInfo('GitHub rate limit (HTTP 403) — কিছুক্ষণ পরে আবার চেক করো।');return;}
  setUpdateInfo((lang()==='bn'?'আপডেট চেক হয়নি: ':'Update check failed: ')+(r.error||('HTTP '+r.status)));
 }catch(e){setUpdateInfo('Update check failed: '+e.message);}};
async function doUpdateCheck(){
 setUpdateInfo(lang()==='bn'?'আপডেট চেক হচ্ছে… (GitHub)':'Checking GitHub…');
 if(window.AndroidBridge&&AndroidBridge.checkUpdate){AndroidBridge.checkUpdate();return;}
 try{var r=await fetch('https://api.github.com/repos/mehebubhasanshimul/cth-mtz-tester/releases/latest');
  if(r.status===404){setUpdateInfo('No GitHub Release yet (HTTP 404).');return;}
  if(!r.ok)throw new Error('HTTP '+r.status);
  handleUpdateJson(await r.json());
 }catch(e){setUpdateInfo((lang()==='bn'?'আপডেট চেক হয়নি (ইন্টারনেট?): ':'Update check failed: ')+e.message);}}
$('updateBtn').onclick=doUpdateCheck;
var ub2=$('updateBtn2');if(ub2)ub2.onclick=doUpdateCheck;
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

// ---- v1.3 Apply / System / Lock / Live wallpaper ----
function goPage(name){document.querySelectorAll('nav button').forEach(function(x){x.classList.toggle('on',x.dataset.page===name);});
 document.querySelectorAll('.page').forEach(function(p){p.classList.remove('on');});
 $('page-'+name).classList.add('on');window.scrollTo(0,0);}
$('gearBtn').onclick=function(){goPage('settings');};
function bytesB64(bytes){var bin='',chunk=0x8000;
 for(var i=0;i<bytes.length;i+=chunk)bin+=String.fromCharCode.apply(null,bytes.subarray(i,i+chunk));
 return btoa(bin);}
function wallEntry(){var imgs=state.entries.filter(function(e){return isImage(e.name);});
 return imgs.find(function(e){return /wallpaper/i.test(e.name)&&!/lock/i.test(e.name);})||imgs[0];}
function applyStatus(msg,err){var el=$('applyStatus');if(!el)return;el.style.display='block';
 el.className=err?'err':'';el.textContent=msg;}
window.__applyResult=function(ok,msg){applyStatus(msg,!ok);toast(msg);};
function themeBytes(){var base=(state.fileName||'theme.mtz').replace(/\.mtz$/i,'')+'-CTH.mtz';
 return{name:base,bytes:MtzZip.writeZip(currentEntries())};}
$('applyThemeBtn').onclick=function(){
 if(!state.entries.length){applyStatus(lang()==='bn'?'আগে MTZ ইমপোর্ট করো, তারপর Apply দাও।':'Import an MTZ first, then tap Apply.',true);
  return toast(lang()==='bn'?'আগে MTZ ইমপোর্ট করো':'Import an MTZ first');}
 var t=themeBytes();
 applyStatus(lang()==='bn'?'⏳ Apply হচ্ছে… ফাইল সেভ করে Themes খোলা হচ্ছে':'⏳ Applying… saving file and opening Themes');
 if(window.AndroidBridge&&AndroidBridge.applyTheme)AndroidBridge.applyTheme(t.name,bytesB64(t.bytes));
 else{saveBytes(t.name,t.bytes);applyStatus('✅ Saved: '+t.name+' — Themes অ্যাপে Import করো।');}};
$('shareThemeBtn').onclick=function(){
 if(!state.entries.length)return applyStatus(lang()==='bn'?'আগে MTZ ইমপোর্ট করো।':'Import an MTZ first.',true);
 var t=themeBytes();applyStatus('⏳ Share/Open হচ্ছে…');
 if(window.AndroidBridge&&AndroidBridge.shareTheme)AndroidBridge.shareTheme(t.name,bytesB64(t.bytes));
 else{saveBytes(t.name,t.bytes);applyStatus('✅ Saved: '+t.name);}};
$('openDownloadsBtn').onclick=function(){
 if(window.AndroidBridge&&AndroidBridge.openDownloads)AndroidBridge.openDownloads();
 else toast('Downloads folder phone-e kholo');};
$('openThemes2').onclick=function(){$('openThemes').click();};
function applyWall(target){var w=wallEntry();
 if(!w)return toast(lang()==='bn'?'ওয়ালপেপার পাওয়া যায়নি':'No wallpaper found');
 if(window.AndroidBridge&&AndroidBridge.applyWallpaper)AndroidBridge.applyWallpaper(bytesB64(w.data),target);
 else{var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([w.data],{type:mime(w.name)}));
  a.download='wallpaper.jpg';a.click();toast('Wallpaper downloaded');}}
$('applyWallHome').onclick=function(){applyWall('home');};
$('applyWallLock').onclick=function(){applyWall('lock');};
$('applyWallBoth').onclick=function(){applyWall('both');};
$('addWallFile').onchange=function(){replaceEntry(function(e){return /wallpaper/i.test(e.name)&&!/lock/i.test(e.name)&&isImage(e.name);},
 'wallpaper/default_wallpaper.jpg',this.files[0]);};
$('addLockFile').onchange=function(){replaceEntry(function(e){return /lock/i.test(e.name)&&isImage(e.name);},
 'wallpaper/lockscreen_wallpaper.jpg',this.files[0]);};
$('bumpBtn').onclick=function(){var v=parseFloat($('fVersion').value)||1;
 $('fVersion').value=(Math.round((v+0.1)*10)/10).toFixed(1);toast('Version '+$('fVersion').value);};
$('addFile').onchange=async function(){var f=this.files[0];if(!f)return;
 var data=new Uint8Array(await f.arrayBuffer());
 var ex=state.entries.find(function(e){return e.name===f.name;});
 if(ex)ex.data=data;else state.entries.push({name:f.name,data:data});
 renderAll();toast('Added: '+f.name);};
$('deleteSelBtn').onclick=function(){if(!state.selected)return toast('Select a file first');
 if(!confirm('Delete '+state.selected+'?'))return;
 state.entries=state.entries.filter(function(e){return e.name!==state.selected;});
 state.selected='';renderAll();toast('Deleted');};
$('renameSelBtn').onclick=function(){if(!state.selected)return toast('Select a file first');
 var n=prompt('New path/name',state.selected);if(!n)return;
 var e=state.entries.find(function(x){return x.name===state.selected;});
 if(e){e.name=n;state.selected=n;}renderAll();toast('Renamed: '+n);};
$('liveWallBtn').onclick=function(){
 if(window.AndroidBridge&&AndroidBridge.setLiveWallpaper)AndroidBridge.setLiveWallpaper();
 else toast(lang()==='bn'?'লাইভ ওয়ালপেপার শুধু Android অ্যাপে':'Live wallpaper needs the Android app');};
$('sysThemesBtn').onclick=function(){$('openThemes').click();};
$('sysSettingsBtn').onclick=function(){$('appSettingsBtn').click();};
if(window.AndroidBridge&&AndroidBridge.deviceInfo){try{var sd=JSON.parse(AndroidBridge.deviceInfo());
 $('sysInfo').innerHTML='<b>'+sd.brand+' '+sd.model+'</b><br>Android '+sd.android+' · SDK '+sd.sdk+'<br>Fullscreen locked portrait · v'+sd.version;}catch(e){}}
else $('sysInfo').textContent='Browser mode · CTH MTZ Tester v'+APP_VERSION;

// live canvas preview animation
(function(){var cv=$('liveCanvas');if(!cv)return;var ctx=cv.getContext('2d');var t=0;
 var stars=[];for(var i=0;i<70;i++)stars.push({x:Math.random(),y:Math.random(),s:Math.random()*2+0.6});
 function proj(x,y,z,cx,cy,sc){var ay=t*0.7,ax=-0.45+Math.sin(t*0.4)*0.18;
  var x1=x*Math.cos(ay)+z*Math.sin(ay),z1=-x*Math.sin(ay)+z*Math.cos(ay);
  var y1=y*Math.cos(ax)-z1*Math.sin(ax),z2=y*Math.sin(ax)+z1*Math.cos(ax);
  var f=3.2/(3.2+z2);return[cx+x1*sc*f,cy+y1*sc*f];}
 function frame(){t+=0.033;var w=cv.width,h=cv.height;
  var g=ctx.createLinearGradient(0,0,0,h);g.addColorStop(0,'#0a1428');g.addColorStop(1,'#070b12');
  ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
  ctx.fillStyle='rgba(0,229,255,.8)';
  stars.forEach(function(s){var y=((s.y-t*0.01)%1+1)%1;ctx.beginPath();ctx.arc(s.x*w,y*h,s.s,0,7);ctx.fill();});
  var cx=w/2,cy=h*0.46,sc=w*0.20;
  ctx.strokeStyle='rgba(0,229,255,.35)';ctx.lineWidth=2;
  for(var r=0;r<3;r++){ctx.beginPath();ctx.ellipse(cx,cy,sc*(1.3+r*0.3),sc*(0.42+r*0.1),0,0,7);ctx.stroke();}
  var v=[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]];
  var pts=v.map(function(p){return proj(p[0],p[1],p[2],cx,cy,sc);});
  var edges=[[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]];
  ctx.lineWidth=3;edges.forEach(function(e,i){ctx.strokeStyle=i%2?'#00e5ff':'#ff8c00';
   ctx.beginPath();ctx.moveTo(pts[e[0]][0],pts[e[0]][1]);ctx.lineTo(pts[e[1]][0],pts[e[1]][1]);ctx.stroke();});
  ctx.fillStyle='#fff';pts.forEach(function(p){ctx.beginPath();ctx.arc(p[0],p[1],4,0,7);ctx.fill();});
  ctx.fillStyle='rgba(255,255,255,.85)';ctx.textAlign='center';ctx.font='bold 20px system-ui';
  ctx.fillText('CTH HOLOGRAM',cx,h*0.88);
  if(!document.body.classList.contains('noanim'))requestAnimationFrame(frame);}
 frame();})();

// PIN + biometric app lock (salted SHA-256 hash in localStorage)
var pinEntry='';
async function sha256(txt){var b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(txt));
 return Array.from(new Uint8Array(b)).map(function(x){return x.toString(16).padStart(2,'0');}).join('');}
function lockEnabled(){return localStorage.getItem('mtzLockOn')==='1'&&!!localStorage.getItem('mtzPinHash');}
function showLock(){if(!lockEnabled())return;pinEntry='';drawPin();$('lock').classList.add('on');}
function hideLock(){$('lock').classList.remove('on');pinEntry='';}
function drawPin(){var n=pinEntry.length;$('pinDots').textContent='●'.repeat(n)+'○'.repeat(Math.max(0,4-n));}
(function(){var pad=$('pinPad');['1','2','3','4','5','6','7','8','9','C','0','⌫'].forEach(function(k){
 var b=document.createElement('button');b.textContent=k;
 b.onclick=async function(){if(k==='C')pinEntry='';else if(k==='⌫')pinEntry=pinEntry.slice(0,-1);
  else if(pinEntry.length<8)pinEntry+=k;drawPin();
  if(pinEntry.length>=4){var h=await sha256('cth-mtz-'+pinEntry);
   if(h===localStorage.getItem('mtzPinHash')){hideLock();toast('Unlocked ✅');}
   else if(pinEntry.length>=8||(pinEntry.length>=4&&localStorage.getItem('mtzPinLen')==pinEntry.length)){
    pinEntry='';drawPin();toast('❌ Wrong PIN');}}};
 pad.appendChild(b);});})();
window.__bioResult=function(ok){if(ok){hideLock();toast('Unlocked ✅');}};
$('bioBtn').onclick=function(){if(window.AndroidBridge&&AndroidBridge.biometricUnlock)AndroidBridge.biometricUnlock();
 else toast('Biometric needs the Android app');};
$('lockToggle').checked=lockEnabled();
$('bioToggle').checked=localStorage.getItem('mtzBio')!=='0';
$('autoLockToggle').checked=localStorage.getItem('mtzAutoLock')!=='0';
$('lockToggle').onchange=function(){localStorage.setItem('mtzLockOn',this.checked?'1':'0');
 if(this.checked&&!localStorage.getItem('mtzPinHash'))toast('আগে PIN সেট করো');};
$('bioToggle').onchange=function(){localStorage.setItem('mtzBio',this.checked?'1':'0');};
$('autoLockToggle').onchange=function(){localStorage.setItem('mtzAutoLock',this.checked?'1':'0');};
$('setPinBtn').onclick=async function(){var pin=$('newPin').value.trim();
 if(!/^\d{4,8}$/.test(pin))return toast('PIN 4-8 সংখ্যা দাও');
 localStorage.setItem('mtzPinHash',await sha256('cth-mtz-'+pin));
 localStorage.setItem('mtzPinLen',String(pin.length));
 localStorage.setItem('mtzLockOn','1');$('lockToggle').checked=true;$('newPin').value='';
 toast('PIN সেট হয়েছে ✅');};
$('removePinBtn').onclick=function(){localStorage.removeItem('mtzPinHash');
 localStorage.setItem('mtzLockOn','0');$('lockToggle').checked=false;hideLock();toast('PIN সরানো হয়েছে');};
$('lockNowBtn').onclick=function(){if(lockEnabled())showLock();else toast('আগে PIN সেট করো');};
window.__onResume=function(){if(localStorage.getItem('mtzAutoLock')!=='0')showLock();};
showLock();

// ---- v1.4 Background auto-restart ----
function refreshBg(){
 var t1=$('bgAutoToggle'),t2=$('bgAutoToggle2'),st=$('bgStatus');if(!t1)return;
 if(window.AndroidBridge&&AndroidBridge.backgroundStatus){
  try{var b=JSON.parse(AndroidBridge.backgroundStatus());
   t1.checked=!!b.enabled;if(t2)t2.checked=!!b.enabled;
   st.textContent=(b.enabled?'✅ Auto-Restart ON':'⏸️ Auto-Restart OFF')+
    ' · Service: '+(b.running?'চলছে':'বন্ধ')+
    ' · Battery restriction: '+(b.batteryExempt?'সরানো আছে ✅':'আছে ⚠️ (সরালে ভালো চলবে)');
  }catch(e){st.textContent='—';}
 }else{var on=localStorage.getItem('mtzBgAuto')==='1';t1.checked=on;if(t2)t2.checked=on;
  st.textContent='Browser mode — background service শুধু Android অ্যাপে চলবে।';}
}
function setBg(on){
 if(window.AndroidBridge&&AndroidBridge.setBackgroundEnabled){
  AndroidBridge.setBackgroundEnabled(on);
  toast(on?'🔄 Background auto-restart ON — notification-e Stop ache':'Background OFF');
  setTimeout(refreshBg,800);
 }else{localStorage.setItem('mtzBgAuto',on?'1':'0');refreshBg();
  toast('Android app only');}
}
$('bgAutoToggle').onchange=function(){setBg(this.checked);};
var bgT2=$('bgAutoToggle2');if(bgT2)bgT2.onchange=function(){setBg(this.checked);};
$('batteryBtn').onclick=function(){
 if(window.AndroidBridge&&AndroidBridge.openBatterySettings)AndroidBridge.openBatterySettings();
 else toast('Android app only');setTimeout(refreshBg,1500);};
$('miuiAutoBtn').onclick=function(){
 if(window.AndroidBridge&&AndroidBridge.openMiuiAutostart)AndroidBridge.openMiuiAutostart();
 else toast('Android app only');};
window.__onResume=function(){refreshBg();refreshPerms();
 if(localStorage.getItem('mtzAutoLock')!=='0')showLock();};
refreshBg();
