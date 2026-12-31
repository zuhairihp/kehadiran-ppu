/**
 * Sandaran mingguan Google Sheet "Data Kehadiran PPU".
 *
 * Pasang sekali sahaja:
 * 1. Dalam projek Apps Script yang sama: + > Script, namakan Sandaran, tampal fail ini.
 * 2. Pilih fungsi hidupkanSandaran, tekan Run dan benarkan akses.
 * Salinan pertama dibuat serta-merta, kemudian setiap hari Jumaat malam. Web app tidak perlu diterbitkan semula.
 */
var BIL_SANDARAN = 12;
var NAMA_SANDARAN = 'Sandaran Kehadiran PPU ';

function hidupkanSandaran() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'sandaranMingguan') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('sandaranMingguan').timeBased().onWeekDay(ScriptApp.WeekDay.FRIDAY).atHour(23).create();
  sandaranMingguan();
}

/** Simpan salinan baharu; salinan paling lama melebihi BIL_SANDARAN dipindahkan ke tong sampah Drive. */
function sandaranMingguan() {
  var p = PropertiesService.getScriptProperties();
  if (!p.getProperty('SHEET')) throw new Error('Jalankan fungsi persediaan dahulu.');
  if (!p.getProperty('FOLDER_SANDARAN')) p.setProperty('FOLDER_SANDARAN', DriveApp.createFolder('Sandaran Kehadiran PPU').getId());
  var folder = DriveApp.getFolderById(p.getProperty('FOLDER_SANDARAN'));
  var nama = NAMA_SANDARAN + Utilities.formatDate(new Date(), 'Asia/Kuala_Lumpur', 'yyyy-MM-dd HHmm');
  DriveApp.getFileById(p.getProperty('SHEET')).makeCopy(nama, folder);
  var semua = [], f = folder.getFiles();
  while (f.hasNext()) { var x = f.next(); if (x.getName().indexOf(NAMA_SANDARAN) === 0) semua.push(x); }
  semua.sort(function (a, b) { return b.getName() < a.getName() ? -1 : 1; });
  semua.slice(BIL_SANDARAN).forEach(function (x) { x.setTrashed(true); });
  console.log('Sandaran disimpan: ' + nama + '. Folder: ' + folder.getUrl());
}
