/**
 * Kehadiran PPU: pelayan Google Apps Script. Data dalam Google Sheet, surat dalam Google Drive.
 *
 * Pasang:
 * 1. script.google.com > New project, tampal fail ini ke Code.gs.
 * 2. Pilih fungsi "persediaan", tekan Run dan benarkan akses. Google Sheet dan folder surat
 *    dicipta dalam Drive anda. Alamat Sheet, kod admin dan kod cikgu dipaparkan dalam Execution log.
 * 3. Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone.
 * 4. Salin alamat yang berakhir dengan /exec ke dalam config.js (versi GitHub).
 * Setiap permintaan disemak dengan kod akses. Tukar kod: Project Settings > Script Properties
 * (KOD_ADMIN, KOD_GURU).
 */
/** Pilihan: ID fail JSON dalam Drive anda yang mengandungi data awal; dibaca oleh masukkanData. */
var FAIL_DATA_AWAL = '';
var LAJUR = {
  guru: ['nama'],
  kohort: ['nama', 'kelas', 'mula', 'tamat'],
  pelajar: ['nama', 'kp', 'sk', 'kohort', 'aktif'],
  tetapan: ['paras'],
  kehadiran: ['kohort', 'modul', 'tarikh', 'jam', 'guruNama', 'jumlah', 'hadir', 'lewat', 'ponteng', 'sakit', 'kebenaran', 'aktiviti'],
  markah: ['kohort', 'modul', 'guruNama', 'masa']
};
var HAD_FAIL = 10 * 1024 * 1024;
var JENIS_FAIL = { 'image/jpeg': 1, 'image/png': 1, 'application/pdf': 1 };

function doGet() {
  if (!adaHalaman_()) return HtmlService.createHtmlOutput('<p>Pelayan Kehadiran PPU aktif.</p>').setTitle('Kehadiran PPU');
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('Kehadiran PPU')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

function adaHalaman_() {
  try { HtmlService.createHtmlOutputFromFile('Index'); return true; } catch (x) { return false; }
}

/** Untuk halaman di GitHub Pages. Isi permintaan: {kod, op, a}. */
function doPost(e) {
  var t;
  try {
    var b = JSON.parse(e.postData.contents);
    t = '{"r":' + api(b.kod, b.op, JSON.stringify(b.a || {})) + '}';
  } catch (x) {
    t = JSON.stringify({ ralat: String(x && x.message || x) });
  }
  return ContentService.createTextOutput(t).setMimeType(ContentService.MimeType.JSON);
}

function persediaan() {
  var p = PropertiesService.getScriptProperties();
  var ss = p.getProperty('SHEET') ? SpreadsheetApp.openById(p.getProperty('SHEET')) : SpreadsheetApp.getActiveSpreadsheet() || SpreadsheetApp.create('Data Kehadiran PPU');
  p.setProperty('SHEET', ss.getId());
  Object.keys(LAJUR).forEach(function (k) { helaian_(k); });
  if (!p.getProperty('FOLDER')) p.setProperty('FOLDER', DriveApp.createFolder('Surat Kehadiran PPU').getId());
  if (!p.getProperty('KOD_ADMIN')) p.setProperty('KOD_ADMIN', kodRawak_());
  if (!p.getProperty('KOD_GURU')) p.setProperty('KOD_GURU', kodRawak_());
  console.log('Google Sheet: ' + ss.getUrl());
  if (FAIL_DATA_AWAL) masukkanData();
  console.log('Kod admin: ' + p.getProperty('KOD_ADMIN') + '   Kod cikgu: ' + p.getProperty('KOD_GURU'));
}

/** Masukkan data awal dari Drive. Selamat diulang: rekod yang sudah ada tidak disentuh. */
function masukkanData() {
  var d = JSON.parse(DriveApp.getFileById(FAIL_DATA_AWAL).getBlob().getDataAsString('UTF-8'));
  ['tetapan', 'kohort', 'pelajar', 'guru'].forEach(function (kol) {
    var baru = [];
    kunci_(function () {
      var s = helaian_(kol), ada = baca_(kol), kp = {};
      kemasKiniLajur_(s, kol);
      for (var i in ada) if (ada[i].kp) kp[ada[i].kp] = 1;
      for (var id in d[kol] || {}) if (!ada[id] && !kp[d[kol][id].kp]) baru.push(baris_(kol, id, d[kol][id], JSON.stringify(d[kol][id])));
      if (baru.length) s.getRange(s.getLastRow() + 1, 1, baru.length, baru[0].length).setNumberFormat('@').setValues(baru);
    });
    console.log(kol + ': ' + baru.length + ' dimasukkan');
  });
}

function kodRawak_() {
  return Utilities.getUuid().replace(/-/g, '').slice(0, 10);
}

/** Satu pintu masuk untuk halaman. Setiap panggilan disemak semula dengan kod akses. */
function api(kod, op, teks) {
  var p = PropertiesService.getScriptProperties();
  var peranan = kod && kod === p.getProperty('KOD_ADMIN') ? 'admin' : kod && kod === p.getProperty('KOD_GURU') ? 'guru' : '';
  if (!peranan) throw new Error('KOD_SALAH');
  var a = JSON.parse(teks || '{}'), r;
  if (op === 'muat') {
    r = { peranan: peranan };
    ['guru', 'kohort', 'pelajar', 'tetapan', 'markah'].forEach(function (k) { r[k] = baca_(k); });
  } else if (op === 'rekod') {
    r = baca_('kehadiran', String(a.kohort));
  } else if (op === 'markah') {
    r = baca_('markah', String(a.kohort));
  } else if (op === 'simpan') {
    bolehTulis_(peranan, a.kol); simpan_(a.kol, a.id, a.data); r = 1;
  } else if (op === 'padam') {
    bolehTulis_(peranan, a.kol);
    if (peranan !== 'admin') throw new Error('Hanya admin boleh memadam.');
    padam_(a.kol, a.id); r = 1;
  } else if (op === 'surat') {
    if (!JENIS_FAIL[a.jenis]) throw new Error('Guna gambar JPG, PNG atau fail PDF.');
    var b = Utilities.base64Decode(a.data);
    if (b.length > HAD_FAIL) throw new Error('Fail melebihi 10 MB.');
    var f = DriveApp.getFolderById(p.getProperty('FOLDER')).createFile(Utilities.newBlob(b, a.jenis, String(a.nama).slice(0, 120)));
    r = { id: f.getId(), nama: f.getName(), jenis: a.jenis };
  } else if (op === 'bacaSurat') {
    var bl = failSurat_(a.id).getBlob();
    r = { jenis: bl.getContentType(), data: Utilities.base64Encode(bl.getBytes()) };
  } else if (op === 'buangSurat') {
    failSurat_(a.id).setTrashed(true); r = 1;
  } else throw new Error('Operasi tidak dikenali.');
  return JSON.stringify(r);
}

function bolehTulis_(peranan, kol) {
  if (!Object.prototype.hasOwnProperty.call(LAJUR, kol)) throw new Error('Data tidak dikenali.');
  if (kol !== 'kehadiran' && kol !== 'markah' && peranan !== 'admin') throw new Error('Hanya admin boleh mengubah tetapan.');
}

/** Hanya fail di dalam folder surat boleh dibaca atau dibuang. */
function failSurat_(id) {
  var folder = PropertiesService.getScriptProperties().getProperty('FOLDER');
  var f = DriveApp.getFileById(String(id)), i = f.getParents();
  while (i.hasNext()) if (i.next().getId() === folder) return f;
  throw new Error('Surat tidak dijumpai.');
}

function helaian_(kol) {
  var ss = SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('SHEET'));
  var s = ss.getSheetByName(kol);
  if (!s) {
    s = ss.insertSheet(kol);
    var kepala = ['id'].concat(LAJUR[kol], ['data']);
    s.getRange(1, 1, s.getMaxRows(), kepala.length).setNumberFormat('@');
    s.getRange(1, 1, 1, kepala.length).setValues([kepala]).setFontWeight('bold');
    s.setFrozenRows(1);
  }
  return s;
}

function baca_(kol, kohort) {
  var v = helaian_(kol).getDataRange().getValues(), o = {}, akhir = v[0].indexOf('data');
  for (var i = 1; i < v.length; i++) {
    if (!v[i][0] || (kohort !== undefined && String(v[i][1]) !== kohort)) continue;
    o[v[i][0]] = JSON.parse(v[i][akhir]);
  }
  return o;
}

function barisId_(s, id) {
  var n = s.getLastRow();
  if (n < 2) return 0;
  var v = s.getRange(2, 1, n - 1, 1).getValues();
  for (var i = 0; i < v.length; i++) if (String(v[i][0]) === id) return i + 2;
  return 0;
}

/** Elakkan teks yang bermula dengan = + - @ daripada menjadi formula. */
function sel_(x) {
  x = String(x === undefined || x === null ? '' : x);
  return /^[=+\-@]/.test(x) ? "'" + x : x;
}

function simpan_(kol, id, d) {
  id = String(id);
  if (!/^[\w-]{1,120}$/.test(id) || !d || typeof d !== 'object') throw new Error('Data tidak sah.');
  var json = JSON.stringify(d);
  if (json.length > 49000) throw new Error('Rekod terlalu besar.');
  var baris = baris_(kol, id, d, json);
  kunci_(function () {
    var s = helaian_(kol);
    kemasKiniLajur_(s, kol);
    var n = barisId_(s, id) || s.getLastRow() + 1;
    if (n > s.getMaxRows()) s.insertRowsAfter(s.getMaxRows(), 100);
    s.getRange(n, 1, 1, baris.length).setNumberFormat('@').setValues([baris]);
  });
}

function baris_(kol, id, d, json) {
  var x = {}; for (var k in d) x[k] = d[k];
  if (kol === 'kehadiran') {
    var c = { L: 0, P: 0, S: 0, K: 0, A: 0 }, r = d.rekod || {};
    for (var p in r) c[r[p].s]++;
    x.jumlah = (d.senarai || []).length; x.ponteng = c.P; x.sakit = c.S; x.kebenaran = c.K; x.lewat = c.L; x.aktiviti = c.A;
    x.hadir = x.jumlah - c.P - c.S - c.K - c.A;
  }
  return [id].concat(LAJUR[kol].map(function (k) { return sel_(x[k]); }), [json]);
}

/** Helaian daripada versi lama disusun semula mengikut lajur baharu tanpa kehilangan rekod. */
function kemasKiniLajur_(s, kol) {
  var v = s.getDataRange().getValues(), kepala = ['id'].concat(LAJUR[kol], ['data']);
  if (v[0].join() === kepala.join()) return;
  var akhir = v[0].indexOf('data');
  if (akhir < 0) throw new Error('Lajur "data" tiada dalam helaian ' + kol + '.');
  var baru = [kepala].concat(v.slice(1).filter(function (b) { return b[0]; }).map(function (b) {
    return baris_(kol, b[0], JSON.parse(b[akhir]), b[akhir]);
  }));
  s.getRange(1, 1, s.getMaxRows(), kepala.length).setNumberFormat('@');
  s.getRange(1, 1, baru.length, kepala.length).setValues(baru);
}

function padam_(kol, id) {
  kunci_(function () {
    var s = helaian_(kol), n = barisId_(s, String(id));
    if (n) s.deleteRow(n);
  });
}

function kunci_(f) {
  var l = LockService.getScriptLock();
  l.waitLock(20000);
  try { f(); SpreadsheetApp.flush(); } finally { l.releaseLock(); }
}
