// ================== CATALOG FILE READERS (trainer aid, IM3) ==================
// Reads a store item file in the browser, offline, with no libraries. Nothing is sent anywhere.
//  - .xlsx: a zip of XML files. Unzip with the built-in DecompressionStream('deflate-raw'), parse with DOMParser,
//    and read the RAW <v> values so prices keep their cents (the L-BOSS report export formats them as "0;-0").
//  - .csv / .txt: comma, semicolon or tab; quotes; UTF-8 BOM; Windows-1252 fallback.
// Result: { kind, sheet, rows: [[cell text, ...], ...] }.
const CATALOG_MAX_BYTES = 25 * 1024 * 1024;

async function readCatalogFile(file) {
  if (file.size > CATALOG_MAX_BYTES) throw new Error('This file is larger than 25 MB. Export fewer columns.');
  const buf = new Uint8Array(await file.arrayBuffer());
  if (buf[0] === 0xD0 && buf[1] === 0xCF && buf[2] === 0x11 && buf[3] === 0xE0) throw new Error('This is an old Excel file (.xls). Open it in Excel and save it as .xlsx, then try again.');
  if (buf[0] === 0x50 && buf[1] === 0x4B) {
    if (typeof DecompressionStream === 'undefined') throw new Error('This browser cannot read .xlsx. In Excel, format the price column as Number with 2 decimals, save as CSV UTF-8, and load that.');
    return readXlsx(buf);
  }
  return { kind: 'CSV / text file', sheet: '', rows: parseDelimited(decodeText(buf)) };
}

function decodeText(buf) {
  try { return new TextDecoder('utf-8', { fatal: true }).decode(buf).replace(/^﻿/, ''); }
  catch (e) { return new TextDecoder('windows-1252').decode(buf); }
}

function parseDelimited(text) {
  const first = text.split(/\r?\n/, 5).join('\n');
  const count = ch => (first.match(new RegExp(ch === '\t' ? '\\t' : '\\' + ch, 'g')) || []).length;
  const delim = ['\t', ';', ','].reduce((best, ch) => count(ch) > count(best) ? ch : best, ',');
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; continue; }
    if (c === '"' && cell === '') q = true;
    else if (c === delim) { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  return rows.map(r => r.map(x => x.trim()));
}

// ---- Minimal zip reader: End-of-Central-Directory → central directory → local headers ----
async function unzipEntries(buf, wanted) {
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw new Error('This file looks damaged (not a complete .xlsx).');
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

async function readXlsx(buf) {
  const files = await unzipEntries(buf, n => n === 'xl/workbook.xml' || n === 'xl/_rels/workbook.xml.rels' || n === 'xl/sharedStrings.xml' || /^xl\/worksheets\/sheet\d+\.xml$/.test(n));
  const xml = s => new DOMParser().parseFromString(s || '<x/>', 'application/xml');
  const wb = xml(files['xl/workbook.xml']), rels = xml(files['xl/_rels/workbook.xml.rels']);
  const sheets = [...wb.getElementsByTagName('sheet')];
  const pick = sheets.find(s => /report/i.test(s.getAttribute('name'))) || sheets[0];
  let path = 'xl/worksheets/sheet1.xml', sheetName = pick ? pick.getAttribute('name') : 'Sheet1';
  if (pick) {
    const rid = pick.getAttribute('r:id') || pick.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id');
    const rel = [...rels.getElementsByTagName('Relationship')].find(r => r.getAttribute('Id') === rid);
    if (rel) { const t = rel.getAttribute('Target').replace(/^\/?xl\//, ''); path = 'xl/' + t.replace(/^\//, ''); }
  }
  if (!files[path]) throw new Error('No worksheet found in this .xlsx file.');
  const shared = [...xml(files['xl/sharedStrings.xml']).getElementsByTagName('si')].map(si => [...si.getElementsByTagName('t')].map(t => t.textContent).join(''));
  const colIdx = ref => { let n = 0; for (const ch of ref.replace(/\d+/g, '')) n = n * 26 + (ch.charCodeAt(0) - 64); return n - 1; };
  const rows = [];
  for (const r of xml(files[path]).getElementsByTagName('row')) {
    const row = [];
    for (const c of r.getElementsByTagName('c')) {
      const t = c.getAttribute('t'), v = c.getElementsByTagName('v')[0];
      let val = v ? v.textContent : '';
      if (t === 's' && val !== '') val = shared[+val] || '';
      else if (t === 'inlineStr') val = [...c.getElementsByTagName('t')].map(x => x.textContent).join('');
      row[colIdx(c.getAttribute('r') || '')] = String(val).trim();
    }
    for (let i = 0; i < row.length; i++) if (row[i] === undefined) row[i] = '';
    rows.push(row);
  }
  return { kind: 'Excel workbook (.xlsx)', sheet: sheetName, rows };
}
