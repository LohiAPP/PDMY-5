/*************************************************
 * PDMY5 — Volunteer Lost ID Cards & Volunteer Registration
 * Google Apps Script with Segregated Sheet Tabs
 *
 * IMPORTANT:
 * Change ADMIN_PIN below to your own secret PIN
 * before deploying!
 *
 * Running `setup` creates 7 organized tabs:
 * 1) Summary                   — Live counts for both forms
 * 2) LostIDCards               — All Lost & Reprint ID requests (Master)
 * 3) ID_Loss                   — Auto-segregated: Loss requests only
 * 4) ID_Reprint                — Auto-segregated: Reprint requests only
 * 5) Volunteers                — All Volunteer registrations (Master)
 * 6) Vol_Registration_HelpDesk — Auto-segregated: Registration & Help Desk
 * 7) Vol_IDCard_Desk           — Auto-segregated: ID Card Desk
 *
 * Setup:
 * 1) Open https://sheets.new -> Extensions -> Apps Script
 * 2) Paste ALL of this code and Save (Ctrl+S)
 * 3) Select `setup` in the function dropdown and click Run once
 * 4) Deploy -> New deployment -> Web app (Execute as: Me, Who has access: Anyone)
 *************************************************/
const ADMIN_PIN = 'Shiv@0608';

const SUMMARY_SHEET = 'Summary';

const LOST_ID_SHEET = 'LostIDCards';
const ID_LOSS_SHEET = 'ID_Loss';
const ID_REPRINT_SHEET = 'ID_Reprint';
const LOST_ID_HEADERS = [
  'Timestamp',
  'Name',
  'Phone Number',
  'ID Card Number',
  'State',
  'District',
  'Area',
  'Type',
  'Status'
];

const VOLUNTEER_SHEET = 'Volunteers';
const VOL_REG_DESK_SHEET = 'Vol_Registration_HelpDesk';
const VOL_ID_DESK_SHEET = 'Vol_IDCard_Desk';
const VOLUNTEER_HEADERS = [
  'Timestamp',
  'Name',
  'Phone Number',
  'Email',
  'Age',
  'Gender',
  'State',
  'District',
  'Area',
  'Role',
  'Availability',
  'Notes',
  'Status'
];

function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  // 1. Master sheets (preserves any existing data)
  ensureSheet_(LOST_ID_SHEET, LOST_ID_HEADERS, '#DCFCE7');
  ensureSheet_(VOLUNTEER_SHEET, VOLUNTEER_HEADERS, '#DCFCE7');

  // 2. Segregated ID Card tabs (auto-synced via live FILTER formulas)
  ensureSegregatedSheet_(
    ss,
    ID_LOSS_SHEET,
    LOST_ID_HEADERS,
    '#FEE2E2',
    '=IFERROR(FILTER(' + LOST_ID_SHEET + '!A2:I, ' + LOST_ID_SHEET + '!H2:H="Loss"), "")'
  );
  ensureSegregatedSheet_(
    ss,
    ID_REPRINT_SHEET,
    LOST_ID_HEADERS,
    '#FEF3C7',
    '=IFERROR(FILTER(' + LOST_ID_SHEET + '!A2:I, ' + LOST_ID_SHEET + '!H2:H="Reprint"), "")'
  );

  // 3. Segregated Volunteer Role tabs (auto-synced via live FILTER formulas)
  ensureSegregatedSheet_(
    ss,
    VOL_REG_DESK_SHEET,
    VOLUNTEER_HEADERS,
    '#CCFBF1',
    '=IFERROR(FILTER(' + VOLUNTEER_SHEET + '!A2:M, ' + VOLUNTEER_SHEET + '!J2:J="Registration & Help Desk"), "")'
  );
  ensureSegregatedSheet_(
    ss,
    VOL_ID_DESK_SHEET,
    VOLUNTEER_HEADERS,
    '#E0E7FF',
    '=IFERROR(FILTER(' + VOLUNTEER_SHEET + '!A2:M, ' + VOLUNTEER_SHEET + '!J2:J="ID Card Desk"), "")'
  );

  // 4. Summary Dashboard tab
  setupSummarySheet_(ss);

  return 'Setup complete: Summary + Master + 4 Segregated tabs ready.';
}

function ensureSheet_(sheetName, headers, headerBg) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(sheetName);
  if (!sheet) sheet = ss.insertSheet(sheetName);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
    sheet.getRange(1, 1, 1, headers.length)
      .setFontWeight('bold')
      .setBackground(headerBg || '#DCFCE7');
    sheet.setFrozenRows(1);
    sheet.setColumnWidths(1, headers.length, 150);
  } else if (sheet.getLastColumn() < headers.length) {
    sheet.getRange(1, headers.length)
      .setValue(headers[headers.length - 1])
      .setFontWeight('bold')
      .setBackground(headerBg || '#DCFCE7');
  }
  return sheet;
}

function ensureSegregatedSheet_(ss, sheetName, headers, headerBg, filterFormula) {
  let sheet = ss.getSheetByName(sheetName);
  if (!sheet) sheet = ss.insertSheet(sheetName);
  sheet.clearContents();
  sheet.getRange(1, 1, 1, headers.length)
    .setValues([headers])
    .setFontWeight('bold')
    .setBackground(headerBg);
  sheet.setFrozenRows(1);
  sheet.setColumnWidths(1, headers.length, 150);
  sheet.getRange('A2').setFormula(filterFormula);
  return sheet;
}

function setupSummarySheet_(ss) {
  let sheet = ss.getSheetByName(SUMMARY_SHEET);
  if (!sheet) {
    sheet = ss.insertSheet(SUMMARY_SHEET, 0);
  }
  sheet.clearContents();

  const rows = [
    ['PDMY5 — PSSM Volunteer & ID Card Summary', 'Count', 'Sheet Tab'],
    ['Total ID Card Requests', '=COUNTA(' + LOST_ID_SHEET + '!B2:B)', LOST_ID_SHEET],
    ['ID Card — Loss', '=COUNTIF(' + LOST_ID_SHEET + '!H2:H, "Loss")', ID_LOSS_SHEET],
    ['ID Card — Reprint', '=COUNTIF(' + LOST_ID_SHEET + '!H2:H, "Reprint")', ID_REPRINT_SHEET],
    ['ID Card — Pending', '=COUNTIF(' + LOST_ID_SHEET + '!I2:I, "Pending")', LOST_ID_SHEET],
    ['ID Card — Printed / Resolved', '=COUNTIF(' + LOST_ID_SHEET + '!I2:I, "Printed")+COUNTIF(' + LOST_ID_SHEET + '!I2:I, "Resolved")', LOST_ID_SHEET],
    ['', '', ''],
    ['Total Volunteer Registrations', '=COUNTA(' + VOLUNTEER_SHEET + '!B2:B)', VOLUNTEER_SHEET],
    ['Role — Registration & Help Desk', '=COUNTIF(' + VOLUNTEER_SHEET + '!J2:J, "Registration & Help Desk")', VOL_REG_DESK_SHEET],
    ['Role — ID Card Desk', '=COUNTIF(' + VOLUNTEER_SHEET + '!J2:J, "ID Card Desk")', VOL_ID_DESK_SHEET],
    ['Availability — Full Event', '=COUNTIF(' + VOLUNTEER_SHEET + '!K2:K, "Full Event")', VOLUNTEER_SHEET],
    ['Availability — Custom Dates', '=MAX(0, COUNTA(' + VOLUNTEER_SHEET + '!K2:K)-COUNTIF(' + VOLUNTEER_SHEET + '!K2:K, "Full Event"))', VOLUNTEER_SHEET]
  ];

  sheet.getRange(1, 1, rows.length, 3).setValues(rows);
  sheet.getRange(1, 1, 1, 3).setFontWeight('bold').setBackground('#DCFCE7');
  sheet.getRange(2, 2, rows.length - 1, 1).setFontWeight('bold');
  sheet.setFrozenRows(1);
  sheet.setColumnWidth(1, 300);
  sheet.setColumnWidth(2, 120);
  sheet.setColumnWidth(3, 240);
  return sheet;
}

function readLostIdRows_() {
  const sheet = ensureSheet_(LOST_ID_SHEET, LOST_ID_HEADERS, '#DCFCE7');
  const values = sheet.getDataRange().getValues();
  const rows = [];
  for (let i = 1; i < values.length; i++) {
    rows.push({
      row: i + 1,
      timestamp: values[i][0],
      name: values[i][1],
      phone: values[i][2],
      idNumber: values[i][3],
      state: values[i][4],
      district: values[i][5],
      area: values[i][6],
      type: values[i][7],
      status: values[i][8] || 'Pending'
    });
  }
  return rows.reverse();
}

function readVolunteerRows_() {
  const sheet = ensureSheet_(VOLUNTEER_SHEET, VOLUNTEER_HEADERS, '#DCFCE7');
  const values = sheet.getDataRange().getValues();
  const rows = [];
  for (let i = 1; i < values.length; i++) {
    rows.push({
      row: i + 1,
      timestamp: values[i][0],
      name: values[i][1],
      phone: values[i][2],
      email: values[i][3],
      age: values[i][4],
      gender: values[i][5],
      state: values[i][6],
      district: values[i][7],
      area: values[i][8],
      role: values[i][9],
      availability: values[i][10],
      notes: values[i][11],
      status: values[i][12] || 'New'
    });
  }
  return rows.reverse();
}

function doGet(e) {
  const params = (e && e.parameter) || {};
  const key = params.key ? String(params.key) : '';

  if (ADMIN_PIN && key !== ADMIN_PIN) {
    return json_({ ok: false, error: 'Invalid Admin PIN.' });
  }

  const action = params.action ? String(params.action) : 'all';
  const formParam = params.form ? String(params.form) : '';

  if (action === 'csv') {
    const isVolunteer = formParam === 'volunteer';
    const sheet = isVolunteer
      ? ensureSheet_(VOLUNTEER_SHEET, VOLUNTEER_HEADERS, '#DCFCE7')
      : ensureSheet_(LOST_ID_SHEET, LOST_ID_HEADERS, '#DCFCE7');
    const values = sheet.getDataRange().getValues();
    const csvLines = values.map(function (row) {
      return row.map(function (cell) {
        const s = cell instanceof Date
          ? Utilities.formatDate(cell, Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm:ss')
          : String(cell == null ? '' : cell);
        return '"' + s.replace(/"/g, '""') + '"';
      }).join(',');
    });
    return ContentService
      .createTextOutput(csvLines.join('\r\n'))
      .setMimeType(ContentService.MimeType.CSV);
  }

  if (action === 'volunteers' || formParam === 'volunteer') {
    return json_({ ok: true, rows: readVolunteerRows_() });
  }

  if (action === 'list') {
    return json_({ ok: true, rows: readLostIdRows_() });
  }

  return json_({
    ok: true,
    lostIds: readLostIdRows_(),
    volunteers: readVolunteerRows_()
  });
}

function doPost(e) {
  try {
    const data = JSON.parse((e && e.postData && e.postData.contents) || '{}');

    if (data.action === 'updateStatus') {
      if (ADMIN_PIN && String(data.key || '') !== ADMIN_PIN) {
        return json_({ ok: false, error: 'Invalid Admin PIN.' });
      }
      const isVolunteer = data.form === 'volunteer';
      const sheet = isVolunteer
        ? ensureSheet_(VOLUNTEER_SHEET, VOLUNTEER_HEADERS, '#DCFCE7')
        : ensureSheet_(LOST_ID_SHEET, LOST_ID_HEADERS, '#DCFCE7');
      const rowNum = Number(data.row);
      const statusCol = isVolunteer ? VOLUNTEER_HEADERS.length : LOST_ID_HEADERS.length;
      if (!rowNum || rowNum < 2 || rowNum > sheet.getLastRow()) {
        return json_({ ok: false, error: 'Invalid row number.' });
      }
      sheet.getRange(rowNum, statusCol).setValue(String(data.status || ''));
      return json_({ ok: true, row: rowNum, status: data.status });
    }

    if (data.form === 'volunteer') {
      const sheet = ensureSheet_(VOLUNTEER_SHEET, VOLUNTEER_HEADERS, '#DCFCE7');
      sheet.appendRow([
        new Date(),
        data.name || '',
        data.phone || '',
        data.email || '',
        data.age || '',
        data.gender || '',
        data.state || '',
        data.district || '',
        data.area || '',
        data.role || '',
        data.availability || '',
        data.notes || '',
        'New'
      ]);
      return json_({ ok: true, sheet: VOLUNTEER_SHEET, row: sheet.getLastRow() });
    }

    const sheet = ensureSheet_(LOST_ID_SHEET, LOST_ID_HEADERS, '#DCFCE7');
    const type = data.type === 'Reprint' ? 'Reprint' : 'Loss';
    sheet.appendRow([
      new Date(),
      data.name || '',
      data.phone || '',
      data.idNumber || '',
      data.state || '',
      data.district || '',
      data.area || '',
      type,
      'Pending'
    ]);
    return json_({ ok: true, sheet: LOST_ID_SHEET, row: sheet.getLastRow() });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  }
}

function json_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
