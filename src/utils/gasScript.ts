export const GOOGLE_APPS_SCRIPT_CODE = `/**
 * SIPRESENSI — Google Apps Script Database Bridge
 * Tempel kode ini di Extensions -> Apps Script pada Google Spreadsheet Anda.
 * Lalu Deploy -> New Deployment -> Web App -> Execute as: Me -> Who has access: Anyone.
 */

const SHEETS = {
  EMPLOYEES: 'Pegawai',
  ATTENDANCE: 'Absensi',
  ANNOUNCEMENTS: 'Pengumuman',
  SETTINGS: 'Pengaturan',
};

const HEADERS = {
  Pegawai: ['id', 'nama', 'nip', 'golRuang', 'jabatan', 'level', 'username', 'createdAt'],
  Absensi: ['id', 'employeeId', 'nama', 'nip', 'golRuang', 'jabatan', 'level', 'tanggal', 'jamDatang', 'jamPulang', 'parafDatang', 'parafPulang', 'keterangan', 'catatan', 'updatedBy', 'updatedAt'],
  Pengumuman: ['id', 'judul', 'isi', 'targetType', 'targetEmployeeIds', 'targetNames', 'authorName', 'authorLevel', 'createdAt'],
  Pengaturan: ['key', 'value'],
};

function getOrCreateSheet(ss, name) {
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
  }
  const headers = HEADERS[name];
  if (sheet.getLastRow() === 0 && headers) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#E0F2FE');
    sheet.setFrozenRows(1);
  } else if (headers && sheet.getLastColumn() > 0) {
    const existingHeaders = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map(String);
    headers.forEach(function(h) {
      if (existingHeaders.indexOf(h) === -1) {
        const nextCol = sheet.getLastColumn() + 1;
        sheet.getRange(1, nextCol).setValue(h).setFontWeight('bold').setBackground('#E0F2FE');
        existingHeaders.push(h);
      }
    });
  }
  return sheet;
}

function sheetToObjects(sheet, sheetName) {
  const data = sheet.getDataRange().getValues();
  if (data.length <= 1) return [];
  const headers = data[0];
  const rows = [];
  for (let i = 1; i < data.length; i++) {
    const row = data[i];
    if (!row[0] && row[0] !== 0) continue;
    const obj = {};
    for (let j = 0; j < headers.length; j++) {
      const key = String(headers[j]);
      let val = row[j];
      if (val instanceof Date) {
        if (key === 'tanggal') {
          val = Utilities.formatDate(val, Session.getScriptTimeZone(), 'yyyy-MM-dd');
        } else if (key === 'jamDatang' || key === 'jamPulang') {
          val = Utilities.formatDate(val, Session.getScriptTimeZone(), 'HH:mm');
        } else {
          val = val.toISOString();
        }
      }
      if ((key === 'targetEmployeeIds' || key === 'targetNames') && typeof val === 'string') {
        try { val = JSON.parse(val || '[]'); } catch (e) { val = []; }
      }
      obj[key] = val !== undefined && val !== null ? val : '';
    }
    rows.push(obj);
  }
  return rows;
}

function getAllData() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const empSheet = getOrCreateSheet(ss, SHEETS.EMPLOYEES);
  const attSheet = getOrCreateSheet(ss, SHEETS.ATTENDANCE);
  const annSheet = getOrCreateSheet(ss, SHEETS.ANNOUNCEMENTS);
  const setSheet = getOrCreateSheet(ss, SHEETS.SETTINGS);

  const settingsRows = sheetToObjects(setSheet, SHEETS.SETTINGS);
  let settings = null;
  const kopRow = settingsRows.find(r => r.key === 'kopSettings');
  if (kopRow && kopRow.value) {
    try { settings = JSON.parse(kopRow.value); } catch (e) {}
  }

  return {
    ok: true,
    employees: sheetToObjects(empSheet, SHEETS.EMPLOYEES),
    attendance: sheetToObjects(attSheet, SHEETS.ATTENDANCE),
    announcements: sheetToObjects(annSheet, SHEETS.ANNOUNCEMENTS),
    settings: settings,
    lastUpdated: new Date().toISOString(),
  };
}

function upsertRow(sheet, sheetName, item, idField) {
  const data = sheet.getDataRange().getValues();
  const headers = data.length > 0 && data[0].length > 0
    ? data[0].map(String)
    : HEADERS[sheetName];
  const rowValues = headers.map(h => {
    let v = item[h];
    if (Array.isArray(v)) v = JSON.stringify(v);
    if (v === undefined || v === null) v = '';
    return String(v);
  });

  let foundRowIndex = -1;
  for (let i = 1; i < data.length; i++) {
    if (String(data[i][0]) === String(item[idField])) {
      foundRowIndex = i + 1;
      break;
    }
  }

  if (foundRowIndex > 0) {
    sheet.getRange(foundRowIndex, 1, 1, headers.length).setValues([rowValues]);
  } else {
    sheet.appendRow(rowValues);
  }
}

function deleteRowById(sheet, id) {
  const data = sheet.getDataRange().getValues();
  for (let i = data.length - 1; i >= 1; i--) {
    if (String(data[i][0]) === String(id)) {
      sheet.deleteRow(i + 1);
      return true;
    }
  }
  return false;
}

function jsonResponse(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  try {
    const action = (e && e.parameter && e.parameter.action) || 'syncAll';
    if (action === 'ping') {
      return jsonResponse({ ok: true, message: 'Terhubung ke Google Sheets', timestamp: new Date().toISOString() });
    }
    return jsonResponse(getAllData());
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) });
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const body = JSON.parse(e.postData.contents || '{}');
    const action = body.action;
    const ss = SpreadsheetApp.getActiveSpreadsheet();

    if (action === 'upsertEmployee') {
      const sheet = getOrCreateSheet(ss, SHEETS.EMPLOYEES);
      upsertRow(sheet, SHEETS.EMPLOYEES, body.employee, 'id');
    } else if (action === 'bulkEmployees') {
      const sheet = getOrCreateSheet(ss, SHEETS.EMPLOYEES);
      (body.employees || []).forEach(emp => upsertRow(sheet, SHEETS.EMPLOYEES, emp, 'id'));
    } else if (action === 'deleteEmployee') {
      const sheet = getOrCreateSheet(ss, SHEETS.EMPLOYEES);
      deleteRowById(sheet, body.id);
    } else if (action === 'saveAttendance') {
      const sheet = getOrCreateSheet(ss, SHEETS.ATTENDANCE);
      upsertRow(sheet, SHEETS.ATTENDANCE, body.record, 'id');
    } else if (action === 'deleteAttendance') {
      const sheet = getOrCreateSheet(ss, SHEETS.ATTENDANCE);
      deleteRowById(sheet, body.id);
    } else if (action === 'saveAnnouncement') {
      const sheet = getOrCreateSheet(ss, SHEETS.ANNOUNCEMENTS);
      upsertRow(sheet, SHEETS.ANNOUNCEMENTS, body.announcement, 'id');
    } else if (action === 'deleteAnnouncement') {
      const sheet = getOrCreateSheet(ss, SHEETS.ANNOUNCEMENTS);
      deleteRowById(sheet, body.id);
    } else if (action === 'saveSettings') {
      const sheet = getOrCreateSheet(ss, SHEETS.SETTINGS);
      upsertRow(sheet, SHEETS.SETTINGS, { key: 'kopSettings', value: JSON.stringify(body.settings) }, 'key');
    } else if (action === 'pushAll') {
      const db = body.db || {};
      const empSheet = getOrCreateSheet(ss, SHEETS.EMPLOYEES);
      const attSheet = getOrCreateSheet(ss, SHEETS.ATTENDANCE);
      const annSheet = getOrCreateSheet(ss, SHEETS.ANNOUNCEMENTS);
      const setSheet = getOrCreateSheet(ss, SHEETS.SETTINGS);
      (db.employees || []).forEach(emp => upsertRow(empSheet, SHEETS.EMPLOYEES, emp, 'id'));
      (db.attendance || []).forEach(rec => upsertRow(attSheet, SHEETS.ATTENDANCE, rec, 'id'));
      (db.announcements || []).forEach(ann => upsertRow(annSheet, SHEETS.ANNOUNCEMENTS, ann, 'id'));
      if (db.settings) {
        upsertRow(setSheet, SHEETS.SETTINGS, { key: 'kopSettings', value: JSON.stringify(db.settings) }, 'key');
      }
    }

    return jsonResponse(getAllData());
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}
`;
