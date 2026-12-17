// ================== CATALOG FILE READERS (trainer aid, IM3) ==================
// Reads a store item file ("dump") in the browser, offline, with no libraries. Nothing is sent anywhere.
// Any of these work, whatever the file is called (the content decides, not the extension):
//  - Excel .xlsx / .xlsm (zip of XML; RAW <v> values so prices keep their cents, the L-BOSS export formats them "0;-0")
//  - Excel 97–2003 .xls and Excel 5/95 .xls (OLE compound file + BIFF8 / BIFF5 records)
//  - OpenDocument .ods (LibreOffice / OpenOffice)
//  - Excel 2003 XML spreadsheet (.xml) and web-page exports (.htm/.html, including ".xls" files that are really HTML)
//  - CSV / text: comma, semicolon, tab or pipe; quotes; UTF-8 (BOM or not), UTF-16 ("Unicode text"), Windows-1252
//  - Fixed-width text reports (.prn / .txt with columns lined up by spaces)
//  - dBase / FoxPro .dbf tables
//  - LogiVision / SMS SIL files (CREATE VIEW … AS SELECT F01,F02,… then INSERT INTO … VALUES (…),(…);)
// A workbook with several sheets: the sheet that looks most like an item list is used.
// Result: { kind, sheet, rows: [[cell text, ...], ...], sheets: [names] }.
const CATALOG_MAX_BYTES = 50 * 1024 * 1024;

async function readCatalogFile(file) {
  if (file.size > CATALOG_MAX_BYTES) throw new Error('This file is larger than 50 MB. Export only the item columns (code, description, sub-department, price).');
  const buf = new Uint8Array(await file.arrayBuffer());
  if (!buf.length) throw new Error('This file is empty.');
  let book;
  if (buf[0] === 0xD0 && buf[1] === 0xCF && buf[2] === 0x11 && buf[3] === 0xE0) book = readXls(buf);
  else if (buf[0] === 0x50 && buf[1] === 0x4B && buf[2] === 0x03 && buf[3] === 0x04) {
    if (typeof DecompressionStream === 'undefined') throw new Error('This browser cannot open zipped spreadsheets (.xlsx / .ods). Use Edge or Chrome, or save the file as CSV.');
    book = await readZipBook(buf);
  } else if (looksLikeDbf(buf)) book = readDbf(buf);
  else book = readTextBook(decodeText(buf));
  return pickSheet(book);
}

// ---------- Choosing the sheet / table that holds the items ----------
function sheetScore(rows) {
  const known = typeof CAT_FIELDS !== 'undefined' ? CAT_FIELDS.flatMap(f => f[2]) : [];
  let hdr = 0, codes = 0;
  for (let r = 0; r < Math.min(50, rows.length); r++) hdr = Math.max(hdr, rows[r].filter(c => headerMatches(c, known)).length);
  for (let r = 0; r < Math.min(400, rows.length); r++) if (rows[r].some(c => /^\d{3,14}$/.test(cleanCode(c)))) codes++;
  return hdr * 40 + codes;
}
function headerMatches(cell, known) { const n = normCapIO(cell); return !!n && known.includes(n); }
const normCapIO = s => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
function pickSheet(book) {
  const sheets = book.sheets.filter(s => s.rows.length);
  if (!sheets.length) throw new Error('No rows found in this file.');
  let best = sheets[0], bestScore = -1;
  sheets.forEach(s => { const sc = sheetScore(s.rows); if (sc > bestScore) { best = s; bestScore = sc; } });
  return { kind: book.kind, sheet: best.name || '', rows: padRows(best.rows), sheets: sheets.map(s => s.name) };
}
function padRows(rows) { return rows.map(r => { const out = []; for (let i = 0; i < r.length; i++) out[i] = r[i] === undefined || r[i] === null ? '' : String(r[i]).trim(); return out; }); }

// ---------- Text: encodings, then the kind of text file ----------
function decodeText(buf) {
  if (buf[0] === 0xFF && buf[1] === 0xFE) return new TextDecoder('utf-16le').decode(buf.subarray(2));
  if (buf[0] === 0xFE && buf[1] === 0xFF) return new TextDecoder('utf-16be').decode(buf.subarray(2));
  // UTF-16 without a BOM: every other byte is zero in plain Latin text.
  let z0 = 0, z1 = 0; const n = Math.min(buf.length, 400);
  for (let i = 0; i < n; i++) if (!buf[i]) { if (i % 2) z1++; else z0++; }
  if (z1 > n * 0.3 && z0 < n * 0.05) return new TextDecoder('utf-16le').decode(buf);
  if (z0 > n * 0.3 && z1 < n * 0.05) return new TextDecoder('utf-16be').decode(buf);
  try { return new TextDecoder('utf-8', { fatal: true }).decode(buf).replace(/^﻿/, ''); }
  catch (e) { return new TextDecoder('windows-1252').decode(buf); }
}
function readTextBook(text) {
  const head = text.slice(0, 4000);
  if (/<meta name="?Excel Workbook Frameset/i.test(head) || /<frameset/i.test(head)) throw new Error('This is an Excel web-page export whose data is in a separate folder. Open the "_files" folder next to it and load sheet001.htm instead, or save the workbook as .xlsx.');
  if (/urn:schemas-microsoft-com:office:spreadsheet/i.test(head) && /<Workbook/i.test(head)) return readXml2003(text);
  if (/<table[\s>]/i.test(text.slice(0, 200000)) && /<(html|table|!doctype)/i.test(head)) return readHtmlTables(text);
  if (/^\s*(CREATE\s+VIEW|INSERT\s+INTO)\b/im.test(head) || /\bINSERT\s+INTO\s+\w+/i.test(text.slice(0, 20000)) && /\bVALUES\b/i.test(text.slice(0, 20000))) return readSil(text);
  let rows = parseDelimited(text);
  const multi = rows.filter(r => r.length > 1).length, lines = rows.filter(r => r.some(c => c !== '')).length;
  if (lines && multi < lines * 0.5) { const fixed = parseFixedWidth(text); if (fixed) return { kind: 'Fixed-width text report', sheets: [{ name: '', rows: fixed }] }; }
  return { kind: 'CSV / text file', sheets: [{ name: '', rows }] };
}

function parseDelimited(text) {
  const first = text.split(/\r?\n|\r/, 8).join('\n');
  const count = ch => first.split(ch).length - 1;
  const delim = ['\t', ';', '|', ','].reduce((best, ch) => count(ch) > count(best) ? ch : best, ',');
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') {
        const n1 = text[i + 1], n2 = text[i + 2], ends = ch => ch === undefined || ch === delim || ch === '\n' || ch === '\r';
        if (n1 === '"' && !ends(n2)) { cell += '"'; i++; }            // "" = an escaped quote
        else if (n1 === '"' && ends(n2)) { cell += '"'; i++; q = false; }   // 13"" then the separator: an unescaped inch mark, then the closing quote
        else if (ends(n1)) q = false;                                   // the closing quote
        else cell += '"';                                               // a stray quote inside the text (FRY"S): keep it
      } else cell += c;
      continue;
    }
    if (c === '"' && cell.trim() === '') { q = true; cell = ''; }
    else if (c === delim) { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  return rows.map(r => r.map(x => x.trim()));
}

// Fixed width: a character position that is blank on (almost) every line separates two columns.
function parseFixedWidth(text) {
  const lines = text.split(/\r?\n|\r/).filter(l => l.trim() !== '');
  if (lines.length < 3) return null;
  const sample = lines.slice(0, 500), width = Math.max(...sample.map(l => l.length));
  const blank = new Array(width).fill(0);
  sample.forEach(l => { for (let i = 0; i < width; i++) if (i >= l.length || l[i] === ' ') blank[i]++; });
  const isGap = i => blank[i] >= sample.length * 0.97;
  const cols = []; let start = -1;
  for (let i = 0; i <= width; i++) {
    if (i < width && !isGap(i)) { if (start < 0) start = i; }
    else if (start >= 0) { cols.push([start, i]); start = -1; }
  }
  if (cols.length < 2) {   // nothing lines up: fall back to "two or more spaces" between fields
    const rows = lines.map(l => l.trim().split(/\s{2,}/));
    return rows.filter(r => r.length > 1).length > lines.length * 0.5 ? rows : null;
  }
  // A gap of one space inside text ("OLYMEL WIENERS") is not a column break: keep only gaps of 2+ characters,
  // except where the column on the right starts with a digit (numbers are right-aligned).
  const merged = [cols[0].slice()];
  for (let k = 1; k < cols.length; k++) {
    const prev = merged[merged.length - 1], gap = cols[k][0] - prev[1];
    if (gap < 2 && !sample.some(l => /\d/.test(l[cols[k][0]] || ''))) prev[1] = cols[k][1]; else merged.push(cols[k].slice());
  }
  // Each cell runs from the end of the column before it, so right-aligned numbers and headings wider than the
  // data ("SDP" over one-digit values) stay whole.
  return lines.map(l => merged.map(([, b], k) => l.slice(k ? merged[k - 1][1] : 0, k === merged.length - 1 ? undefined : b).trim()));
}

// ---------- Excel 2003 XML spreadsheet ----------
function readXml2003(text) {
  const doc = new DOMParser().parseFromString(text, 'application/xml');
  if (doc.getElementsByTagName('parsererror').length) throw new Error('This XML file is damaged.');
  const attr = (el, name) => el.getAttribute('ss:' + name) || el.getAttributeNS('urn:schemas-microsoft-com:office:spreadsheet', name) || el.getAttribute(name);
  const sheets = [...doc.getElementsByTagNameNS('*', 'Worksheet')].map(ws => {
    const rows = []; let r = -1;
    for (const rowEl of ws.getElementsByTagNameNS('*', 'Row')) {
      const ri = attr(rowEl, 'Index'); r = ri ? +ri - 1 : r + 1;
      const row = []; let c = -1;
      for (const cell of rowEl.getElementsByTagNameNS('*', 'Cell')) {
        const ci = attr(cell, 'Index'); c = ci ? +ci - 1 : c + 1;
        const d = cell.getElementsByTagNameNS('*', 'Data')[0];
        row[c] = d ? d.textContent : '';
        const span = +(attr(cell, 'MergeAcross') || 0); c += span;
      }
      rows[r] = row;
    }
    for (let i = 0; i < rows.length; i++) if (!rows[i]) rows[i] = [];
    return { name: attr(ws, 'Name') || '', rows };
  });
  return { kind: 'Excel 2003 XML spreadsheet', sheets };
}

// ---------- Web page / HTML table export (also ".xls" files that are really HTML) ----------
function readHtmlTables(text) {
  const doc = new DOMParser().parseFromString(text, 'text/html');
  const tables = [...doc.querySelectorAll('table')];
  if (!tables.length) throw new Error('No table found in this web page.');
  const sheets = tables.map((t, k) => {
    const rows = [];
    [...t.rows].forEach(tr => {
      const row = [];
      [...tr.cells].forEach(td => {
        const raw = td.getAttribute('x:num');   // Excel keeps the unformatted number here
        row.push(raw !== null && raw !== '' ? raw : td.textContent.replace(/\s+/g, ' ').trim());
        for (let i = 1; i < (+td.getAttribute('colspan') || 1); i++) row.push('');
      });
      rows.push(row);
    });
    return { name: 'Table ' + (k + 1), rows };
  });
  return { kind: 'Web page table (.htm)', sheets };
}

// ---------- SIL (LogiVision / SMS interchange) ----------
// CREATE VIEW <name> AS SELECT F01,F02,… FROM …;  then  INSERT INTO <name> VALUES (…),(…);
// Also accepts INSERT INTO <table> (F01,F02,…) VALUES …. Rows from several tables are joined on F01.
function readSil(text) {
  const views = {}, byCode = new Map(), order = [], fields = [];
  const addField = f => { if (!fields.includes(f)) fields.push(f); };
  const cv = /CREATE\s+VIEW\s+([\w.]+)\s+AS\s+SELECT\s+([\s\S]*?)\s+FROM\b/gi; let m;
  while ((m = cv.exec(text))) views[m[1].toUpperCase()] = m[2].split(',').map(s => s.trim().toUpperCase());
  const ins = /INSERT\s+INTO\s+([\w.]+)\s*(\(([^)]*)\))?\s*VALUES\s*/gi;
  while ((m = ins.exec(text))) {
    const cols = m[3] ? m[3].split(',').map(s => s.trim().toUpperCase()) : views[m[1].toUpperCase()];
    let i = ins.lastIndex; const tuples = [];
    // read (…),(…),… up to ';' or the next statement
    for (;;) {
      while (i < text.length && /[\s,]/.test(text[i])) i++;
      if (text[i] !== '(') break;
      const vals = []; let cur = '', q = false, quoted = false; i++;
      for (; i < text.length; i++) {
        const c = text[i];
        if (q) { if (c === "'") { if (text[i + 1] === "'") { cur += "'"; i++; } else q = false; } else cur += c; continue; }
        if (c === "'") { q = true; quoted = true; }
        else if (c === ',') { vals.push(quoted ? cur : cur.trim().replace(/^NULL$/i, '')); cur = ''; quoted = false; }
        else if (c === ')') { vals.push(quoted ? cur : cur.trim().replace(/^NULL$/i, '')); i++; break; }
        else cur += c;
      }
      tuples.push(vals);
    }
    ins.lastIndex = i;
    if (!cols) continue;   // a table we have no column list for (e.g. HEADER_DCT)
    if (!cols.includes('F01')) continue;
    cols.forEach(addField);
    tuples.forEach(v => {
      const code = String(v[cols.indexOf('F01')] || '').trim(); if (!code) return;
      let rec = byCode.get(code); if (!rec) { rec = {}; byCode.set(code, rec); order.push(code); }
      cols.forEach((f, k) => { if (v[k] !== undefined && v[k] !== '' && (rec[f] === undefined || rec[f] === '')) rec[f] = v[k]; });
    });
  }
  if (!order.length) throw new Error('This SIL file has no item rows with an F01 (PLU / UPC) field.');
  const rows = [fields].concat(order.map(code => fields.map(f => byCode.get(code)[f] || '')));
  return { kind: 'SIL file (LogiVision interchange)', sheets: [{ name: Object.keys(views).join(', '), rows }] };
}

// ---------- dBase / FoxPro .dbf ----------
function looksLikeDbf(buf) {
  if (buf.length < 65 || ![0x02, 0x03, 0x30, 0x31, 0x32, 0x43, 0x63, 0x83, 0x8B, 0xCB, 0xF5, 0xFB].includes(buf[0])) return false;
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const n = dv.getUint32(4, true), hl = dv.getUint16(8, true), rl = dv.getUint16(10, true);
  const term = buf.indexOf(0x0D, 32);
  return hl >= 65 && rl > 1 && term > 32 && term < hl && (term - 32) % 32 === 0 && hl + n * rl <= buf.length + 1;
}
function readDbf(buf) {
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const n = dv.getUint32(4, true), hl = dv.getUint16(8, true), rl = dv.getUint16(10, true);
  const dec = new TextDecoder('windows-1252');
  const flds = []; let off = 1;
  for (let p = 32; p + 32 <= hl && buf[p] !== 0x0D; p += 32) {
    const name = dec.decode(buf.subarray(p, p + 11)).replace(/\0[\s\S]*$/, '').trim();
    flds.push({ name, type: String.fromCharCode(buf[p + 11]), len: buf[p + 16], off }); off += buf[p + 16];
  }
  const rows = [flds.map(f => f.name)];
  for (let r = 0; r < n; r++) {
    const s = hl + r * rl; if (s + rl > buf.length) break;
    if (buf[s] === 0x2A) continue;   // deleted record
    rows.push(flds.map(f => {
      const raw = buf.subarray(s + f.off, s + f.off + f.len);
      if (f.type === 'I') return String(new DataView(raw.buffer, raw.byteOffset, 4).getInt32(0, true));
      if (f.type === 'B' && f.len === 8) return String(new DataView(raw.buffer, raw.byteOffset, 8).getFloat64(0, true));
      if (f.type === 'Y') { const v = new DataView(raw.buffer, raw.byteOffset, 8); return String((v.getInt32(4, true) * 4294967296 + v.getUint32(0, true)) / 10000); }
      return dec.decode(raw).replace(/\0/g, '').trim();
    }));
  }
  return { kind: 'dBase table (.dbf)', sheets: [{ name: '', rows }] };
}

// ---------- Zip: .xlsx or .ods ----------
async function unzipEntries(buf, wanted) {
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw new Error('This file looks damaged (an incomplete zip / .xlsx).');
  const n = dv.getUint16(eocd + 10, true); let p = dv.getUint32(eocd + 16, true);
  const dec = new TextDecoder('utf-8'), out = {};
  for (let k = 0; k < n; k++) {
    if (dv.getUint32(p, true) !== 0x02014b50) break;
    const method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true);
    const nlen = dv.getUint16(p + 28, true), xlen = dv.getUint16(p + 30, true), clen = dv.getUint16(p + 32, true), lho = dv.getUint32(p + 42, true);
    const name = dec.decode(buf.subarray(p + 46, p + 46 + nlen));
    p += 46 + nlen + xlen + clen;
    if (!wanted(name)) continue;
    const start = lho + 30 + dv.getUint16(lho + 26, true) + dv.getUint16(lho + 28, true);
    const data = buf.subarray(start, start + csize);
    if (method === 0) out[name] = dec.decode(data);
    else if (method === 8) out[name] = await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
  }
  return out;
}
async function readZipBook(buf) {
  const files = await unzipEntries(buf, n => /^xl\/(workbook\.xml|_rels\/workbook\.xml\.rels|sharedStrings\.xml|worksheets\/[^/]+\.xml)$/i.test(n) || n === 'content.xml');
  if (files['xl/workbook.xml']) return readXlsxFiles(files);
  if (files['content.xml']) return readOds(files['content.xml']);
  throw new Error('This zip file is not a spreadsheet (.xlsx or .ods).');
}
function readXlsxFiles(files) {
  const xml = s => new DOMParser().parseFromString(s || '<x/>', 'application/xml');
  const wb = xml(files['xl/workbook.xml']), rels = xml(files['xl/_rels/workbook.xml.rels']);
  const shared = [...xml(files['xl/sharedStrings.xml']).getElementsByTagName('si')].map(si => [...si.getElementsByTagName('t')].filter(t => !t.closest || !t.closest('rPh')).map(t => t.textContent).join(''));
  const colIdx = ref => { let n = 0; for (const ch of ref.replace(/[^A-Z]/gi, '').toUpperCase()) n = n * 26 + (ch.charCodeAt(0) - 64); return n - 1; };
  const sheetEls = [...wb.getElementsByTagName('sheet')];
  const list = sheetEls.length ? sheetEls.map(s => {
    const rid = s.getAttribute('r:id') || s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id');
    const rel = [...rels.getElementsByTagName('Relationship')].find(r => r.getAttribute('Id') === rid);
    const t = rel ? rel.getAttribute('Target').replace(/^\/?xl\//, '').replace(/^\//, '') : '';
    return { name: s.getAttribute('name') || '', path: 'xl/' + t };
  }) : Object.keys(files).filter(n => /^xl\/worksheets\//.test(n)).map(n => ({ name: n.split('/').pop(), path: n }));
  const sheets = list.filter(s => files[s.path]).map(s => {
    const rows = []; let rIdx = -1;
    for (const r of xml(files[s.path]).getElementsByTagName('row')) {
      const rAttr = r.getAttribute('r'); rIdx = rAttr ? +rAttr - 1 : rIdx + 1;
      const row = []; let cIdx = -1;
      for (const c of r.getElementsByTagName('c')) {
        const ref = c.getAttribute('r'); cIdx = ref ? colIdx(ref) : cIdx + 1;
        const t = c.getAttribute('t'), v = c.getElementsByTagName('v')[0];
        let val = v ? v.textContent : '';
        if (t === 's' && val !== '') val = shared[+val] || '';
        else if (t === 'inlineStr') val = [...c.getElementsByTagName('t')].map(x => x.textContent).join('');
        row[cIdx] = val;
      }
      rows[rIdx] = row;
    }
    for (let i = 0; i < rows.length; i++) if (!rows[i]) rows[i] = [];
    return { name: s.name, rows };
  });
  if (!sheets.length) throw new Error('No worksheet found in this .xlsx file.');
  return { kind: 'Excel workbook (.xlsx)', sheets };
}
function readOds(content) {
  const doc = new DOMParser().parseFromString(content, 'application/xml');
  const T = 'urn:oasis:names:tc:opendocument:xmlns:table:1.0', O = 'urn:oasis:names:tc:opendocument:xmlns:office:1.0';
  const sheets = [...doc.getElementsByTagNameNS(T, 'table')].map(t => {
    const rows = [];
    for (const tr of t.getElementsByTagNameNS(T, 'table-row')) {
      const row = [];
      for (const td of tr.children) {
        if (td.localName !== 'table-cell' && td.localName !== 'covered-table-cell') continue;
        const type = td.getAttributeNS(O, 'value-type'), val = type === 'float' || type === 'currency' || type === 'percentage' ? td.getAttributeNS(O, 'value') : [...td.getElementsByTagNameNS('*', 'p')].map(p => p.textContent).join(' ');
        const rep = Math.min(+td.getAttributeNS(T, 'number-columns-repeated') || 1, 200);
        for (let k = 0; k < rep; k++) row.push(val || '');
      }
      while (row.length && row[row.length - 1] === '') row.pop();
      const rep = +tr.getAttributeNS(T, 'number-rows-repeated') || 1;
      for (let k = 0; k < Math.min(rep, row.length ? 100000 : 1); k++) rows.push(row);
    }
    while (rows.length && !rows[rows.length - 1].length) rows.pop();
    return { name: t.getAttributeNS(T, 'name') || '', rows };
  });
  return { kind: 'OpenDocument spreadsheet (.ods)', sheets };
}

// ---------- Old Excel .xls: OLE compound file, then BIFF8 (97–2003) or BIFF5 (5.0/95) records ----------
function readCfbStream(buf, wantedNames) {
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const ss = 1 << dv.getUint16(30, true), mss = 1 << dv.getUint16(32, true);
  const sec = id => 512 + id * ss;
  const nFat = dv.getUint32(44, true), dirStart = dv.getUint32(48, true), miniCut = dv.getUint32(56, true);
  const miniFatStart = dv.getUint32(60, true), difStart = dv.getUint32(68, true), nDif = dv.getUint32(72, true);
  const fatSecs = [];
  for (let i = 0; i < 109 && fatSecs.length < nFat; i++) fatSecs.push(dv.getUint32(76 + i * 4, true));
  for (let d = difStart, k = 0; k < nDif && d < 0xFFFFFFFA; k++) {
    for (let i = 0; i < ss / 4 - 1 && fatSecs.length < nFat; i++) fatSecs.push(dv.getUint32(sec(d) + i * 4, true));
    d = dv.getUint32(sec(d) + ss - 4, true);
  }
  const fat = []; fatSecs.forEach(s => { for (let i = 0; i < ss / 4; i++) fat.push(dv.getUint32(sec(s) + i * 4, true)); });
  const chain = (start, table) => { const out = []; for (let s = start, g = 0; s < 0xFFFFFFFA && g < 1e6; s = table[s], g++) out.push(s); return out; };
  const readChain = start => { const ids = chain(start, fat), out = new Uint8Array(ids.length * ss); ids.forEach((s, k) => out.set(buf.subarray(sec(s), sec(s) + ss), k * ss)); return out; };
  const dir = readChain(dirStart), ddv = new DataView(dir.buffer);
  const entries = [];
  for (let o = 0; o + 128 <= dir.length; o += 128) {
    const nl = ddv.getUint16(o + 64, true); if (!nl) continue;
    entries.push({ name: new TextDecoder('utf-16le').decode(dir.subarray(o, o + nl - 2)), type: dir[o + 66], start: ddv.getUint32(o + 116, true), size: ddv.getUint32(o + 120, true) });
  }
  const root = entries.find(e => e.type === 5);
  const ent = wantedNames.map(n => entries.find(e => e.name === n && e.type === 2)).find(Boolean);
  if (!ent) return null;
  if (ent.size >= miniCut || !root) return readChain(ent.start).subarray(0, ent.size);
  const miniFat = []; if (miniFatStart < 0xFFFFFFFA) { const mf = readChain(miniFatStart), mdv = new DataView(mf.buffer); for (let i = 0; i < mf.length / 4; i++) miniFat.push(mdv.getUint32(i * 4, true)); }
  const ministream = readChain(root.start), ids = chain(ent.start, miniFat), out = new Uint8Array(ids.length * mss);
  ids.forEach((s, k) => out.set(ministream.subarray(s * mss, s * mss + mss), k * mss));
  return out.subarray(0, ent.size);
}
function readXls(buf) {
  const wbs = readCfbStream(buf, ['Workbook', 'Book', 'WORKBOOK', 'BOOK']);
  if (!wbs) throw new Error('This Office file has no Excel workbook inside (it may be a Word or other Office file).');
  const dv = new DataView(wbs.buffer, wbs.byteOffset, wbs.byteLength);
  let biff8 = true, cp = 'windows-1252';
  if (dv.getUint16(0, true) === 0x0809) biff8 = dv.getUint16(4, true) === 0x0600;
  const latin = b => new TextDecoder(cp).decode(b);
  const utf16 = b => new TextDecoder('utf-16le').decode(b);
  // Records, with CONTINUE (0x3C) bodies kept apart so SST strings can be split correctly.
  const recs = [];
  for (let p = 0; p + 4 <= wbs.length;) {
    const type = dv.getUint16(p, true), len = dv.getUint16(p + 2, true);
    const body = wbs.subarray(p + 4, p + 4 + len);
    if (type === 0x003C && recs.length) recs[recs.length - 1].cont.push(body); else recs.push({ type, pos: p, body, cont: [] });
    p += 4 + len;
  }
  const sst = []; const sheets = []; const sheetByPos = new Map();
  const rk = v => { let n; if (v & 2) n = v >> 2; else { const b = new DataView(new ArrayBuffer(8)); b.setUint32(4, v & 0xFFFFFFFC, true); b.setUint32(0, 0, true); n = b.getFloat64(0, true); } return (v & 1) ? n / 100 : n; };
  const numText = n => Number.isInteger(n) ? String(n) : String(+n.toPrecision(15));
  // BIFF8 unicode string reader over a list of byte segments (record body + CONTINUE bodies).
  function makeReader(segs) {
    let si = 0, off = 0;
    const seg = () => segs[si], need = () => { while (si < segs.length && off >= segs[si].length) { si++; off = 0; } };
    return {
      u8() { need(); return segs[si][off++]; },
      u16() { const a = this.u8(), b = this.u8(); return a | (b << 8); },
      u32() { return (this.u16() | (this.u16() << 16)) >>> 0; },
      skip(n) { while (n > 0) { need(); const k = Math.min(n, seg().length - off); off += k; n -= k; } },
      str(cch, flags) {
        let s = '', wide = flags & 1;
        while (cch > 0) {
          need(); if (si >= segs.length) break;
          if (off === 0 && si > 0 && this._mid) { wide = segs[si][0] & 1; off = 1; }
          const avail = seg().length - off, take = Math.min(cch, wide ? Math.floor(avail / 2) : avail);
          s += wide ? utf16(seg().subarray(off, off + take * 2)) : latin(seg().subarray(off, off + take));
          off += wide ? take * 2 : take; cch -= take;
          this._mid = cch > 0; if (cch > 0) { si++; off = 0; }
        }
        this._mid = false; return s;
      },
      uniString() { const cch = this.u16(), flags = this.u8(); const rt = flags & 8 ? this.u16() : 0, ext = flags & 4 ? this.u32() : 0; const s = this.str(cch, flags); this.skip(rt * 4 + ext); return s; }
    };
  }
  let cur = null, pendingFormula = null;
  const put = (row, col, val) => { if (!cur) return; (cur.rows[row] = cur.rows[row] || [])[col] = val; };
  for (const r of recs) {
    const b = r.body, bd = new DataView(b.buffer, b.byteOffset, b.byteLength);
    switch (r.type) {
      case 0x0042: { const c = bd.getUint16(0, true); if (c && c !== 1200 && c !== 0x8000 && c !== 0x8001) { try { new TextDecoder('windows-' + c); cp = 'windows-' + c; } catch (e) {} } break; }
      case 0x0085: { // BOUNDSHEET
        const pos = bd.getUint32(0, true), type = b[5]; let name;
        if (biff8) { const cch = b[6], fl = b[7]; name = fl & 1 ? utf16(b.subarray(8, 8 + cch * 2)) : latin(b.subarray(8, 8 + cch)); }
        else { const cch = b[6]; name = latin(b.subarray(7, 7 + cch)); }
        if (type === 0) sheetByPos.set(pos, name); break;
      }
      case 0x00FC: { // SST
        const rd = makeReader([b].concat(r.cont)); rd.u32(); const n = rd.u32();
        for (let i = 0; i < n; i++) { try { sst.push(rd.uniString()); } catch (e) { break; } }
        break;
      }
      case 0x0809: { if (sheetByPos.has(r.pos)) { cur = { name: sheetByPos.get(r.pos), rows: [] }; sheets.push(cur); } else if (bd.getUint16(2, true) === 0x0010) { cur = { name: 'Sheet' + (sheets.length + 1), rows: [] }; sheets.push(cur); } else cur = null; break; }
      case 0x000A: cur = null; break; // EOF
      case 0x00FD: put(bd.getUint16(0, true), bd.getUint16(2, true), sst[bd.getUint32(6, true)] || ''); break;
      case 0x0203: put(bd.getUint16(0, true), bd.getUint16(2, true), numText(bd.getFloat64(6, true))); break;
      case 0x027E: put(bd.getUint16(0, true), bd.getUint16(2, true), numText(rk(bd.getUint32(6, true)))); break;
      case 0x00BD: { const row = bd.getUint16(0, true), c0 = bd.getUint16(2, true), n = (b.length - 6) / 6; for (let k = 0; k < n; k++) put(row, c0 + k, numText(rk(bd.getUint32(4 + k * 6 + 2, true)))); break; }
      case 0x0204: case 0x00D6: { // LABEL / RSTRING
        const row = bd.getUint16(0, true), col = bd.getUint16(2, true);
        if (biff8) { const rd = makeReader([b.subarray(6)].concat(r.cont)); const cch = rd.u16(), fl = rd.u8(); put(row, col, rd.str(cch, fl)); }
        else { const cch = bd.getUint16(6, true); put(row, col, latin(b.subarray(8, 8 + cch))); }
        break;
      }
      case 0x0006: { // FORMULA: keep the cached result
        const row = bd.getUint16(0, true), col = bd.getUint16(2, true);
        if (bd.getUint16(12, true) === 0xFFFF) { const t = b[6]; if (t === 0) pendingFormula = [row, col]; else if (t === 1) put(row, col, b[8] ? 'TRUE' : 'FALSE'); }
        else put(row, col, numText(bd.getFloat64(6, true)));
        break;
      }
      case 0x0207: if (pendingFormula) { let s; if (biff8) { const rd = makeReader([b].concat(r.cont)); const cch = rd.u16(), fl = rd.u8(); s = rd.str(cch, fl); } else s = latin(b.subarray(2, 2 + bd.getUint16(0, true))); put(pendingFormula[0], pendingFormula[1], s); pendingFormula = null; } break;
      case 0x0205: { const row = bd.getUint16(0, true), col = bd.getUint16(2, true); if (!b[7]) put(row, col, String(b[6])); break; }
    }
  }
  sheets.forEach(s => { for (let i = 0; i < s.rows.length; i++) if (!s.rows[i]) s.rows[i] = []; });
  if (!sheets.length) throw new Error('No worksheet found in this .xls file.');
  return { kind: biff8 ? 'Excel 97–2003 workbook (.xls)' : 'Excel 5.0/95 workbook (.xls)', sheets };
}

// ---------- Cell value helpers shared with the mapping step ----------
// A PLU / UPC cell as it may come out of any of the files above: spaces or dashes inside, a leading apostrophe,
// "123.0" from a number cell, or 1.23457E+11 from Excel's scientific display.
function cleanCode(s) {
  let t = String(s == null ? '' : s).trim().replace(/^'/, '');
  if (/^\d+\.0+$/.test(t)) t = t.replace(/\.0+$/, '');
  else if (/^(\d)\.?(\d*)E\+(\d+)$/i.test(t)) {
    // Only when no digits were lost: 1.23456789012E+11 is exact, 6.58007E+11 is not (Excel cut it), so leave that one as text
    // and it shows in the "skipped" list for the trainer to fix in the source file.
    const m = t.match(/^(\d)\.?(\d*)E\+(\d+)$/i);
    if (m[2].length === +m[3]) t = m[1] + m[2];
  }
  else if (/^[\d][\d\s-]*\d$/.test(t)) t = t.replace(/[\s-]/g, '');
  return t;
}
// A money cell: "$1,234.56", "1 234,56 €", "1,99", "(1.00)", "CAD 2.50", "2.99-".
function parseMoney(s) {
  let t = String(s == null ? '' : s).trim(); if (!t) return null;
  let neg = false;
  if (/^\(.*\)$/.test(t)) { neg = true; t = t.slice(1, -1); }
  if (/-$/.test(t)) { neg = true; t = t.slice(0, -1); }
  t = t.replace(/[\s  $€£¥]|CAD|USD|EUR/gi, '');
  if (/^-/.test(t)) { neg = true; t = t.slice(1); }
  if (!/^[\d.,]+$/.test(t)) return null;
  const lastDot = t.lastIndexOf('.'), lastComma = t.lastIndexOf(',');
  if (lastComma > lastDot) {
    // "1,234" / "12,345,678" (groups of three, no dot): thousands. "1,99" / "1.234,56": the comma is the decimal point.
    if (lastDot < 0 && /^\d{1,3}(,\d{3})+$/.test(t)) t = t.replace(/,/g, '');
    else t = t.replace(/\./g, '').replace(',', '.');
  } else t = t.replace(/,/g, '');
  const n = Number(t); if (!Number.isFinite(n)) return null;
  return neg ? -n : n;
}
