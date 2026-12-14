// Lettura dei file di studio direttamente nel browser (nessun upload).
// Formati: PDF, DOCX, PPTX, TXT/MD/HTML. Restituisce testo con righe-titolo marcate da "\u0001".
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.min.mjs';
import { unzipSync, strFromU8 } from 'fflate';

pdfjs.GlobalWorkerOptions.workerSrc = new URL('./pdf.worker.mjs', import.meta.url).href;
export const H = '\u0001'; // prefisso di una riga che è un titolo

const median = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[s.length >> 1] : 0; };

async function readPdf(buf, onProgress) {
  const pdf = await pdfjs.getDocument({ data: buf, useSystemFonts: true }).promise;
  const pages = [];
  for (let n = 1; n <= pdf.numPages; n++) {
    const page = await pdf.getPage(n);
    const tc = await page.getTextContent();
    // Raggruppa i frammenti in righe usando la coordinata y.
    const lines = [];
    for (const it of tc.items) {
      if (!it.str || !it.str.trim()) { continue; }
      const y = Math.round(it.transform[5]), h = Math.abs(it.transform[3]) || it.height || 0;
      let l = lines.find((q) => Math.abs(q.y - y) <= 2);
      if (!l) { l = { y, h: 0, parts: [] }; lines.push(l); }
      l.parts.push({ x: it.transform[4], s: it.str }); l.h = Math.max(l.h, h);
    }
    lines.sort((a, b) => b.y - a.y);
    pages.push(lines.map((l) => ({ t: l.parts.sort((a, b) => a.x - b.x).map((p) => p.s).join(' ').replace(/\s+/g, ' ').trim(), h: l.h })));
    onProgress && onProgress(n, pdf.numPages);
  }
  const hs = pages.flat().map((l) => l.h).filter(Boolean), base = median(hs);
  const out = [];
  for (const lines of pages) {
    for (const l of lines) if (l.t) out.push((base && l.h > base * 1.18 && l.t.length < 110 ? H : '') + l.t);
    out.push('');
  }
  return out.join('\n');
}

const xmlText = (xml) => xml.replace(/<\/w:p>|<\/a:p>/g, '\n').replace(/<w:tab\/>/g, ' ').replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');

function readDocx(buf) {
  const files = unzipSync(new Uint8Array(buf), { filter: (f) => f.name === 'word/document.xml' });
  const xml = strFromU8(files['word/document.xml'] || new Uint8Array());
  const out = [];
  for (const p of xml.split('</w:p>')) {
    const text = xmlText(p + '</w:p>').trim();
    if (!text) continue;
    const heading = /<w:pStyle w:val="(?:Heading|Titolo|Title)[^"]*"/i.test(p);
    out.push((heading ? H : '') + text);
  }
  return out.join('\n');
}

function readPptx(buf) {
  const files = unzipSync(new Uint8Array(buf), { filter: (f) => /^ppt\/slides\/slide\d+\.xml$/.test(f.name) });
  const names = Object.keys(files).sort((a, b) => parseInt(a.match(/\d+/)[0]) - parseInt(b.match(/\d+/)[0]));
  return names.map((n) => { const lines = xmlText(strFromU8(files[n])).split('\n').map((s) => s.trim()).filter(Boolean); return lines.length ? H + lines[0] + '\n' + lines.slice(1).join('\n') : ''; }).join('\n\n');
}

function readPlain(text, name) {
  const html = /\.html?$/i.test(name);
  if (html) text = text.replace(/<(script|style)[\s\S]*?<\/\1>/gi, '').replace(/<\/(p|div|li|tr)>/gi, '\n').replace(/<h[1-4][^>]*>([\s\S]*?)<\/h[1-4]>/gi, (_, t) => '\n' + H + t.replace(/<[^>]+>/g, '') + '\n').replace(/<[^>]+>/g, '');
  return text.split(/\r?\n/).map((l) => {
    const t = l.trim();
    if (/^#{1,4}\s+/.test(t)) return H + t.replace(/^#+\s+/, '');
    return l;
  }).join('\n');
}

export async function readFile(file, onProgress) {
  const name = file.name || 'file';
  const ext = (name.split('.').pop() || '').toLowerCase();
  if (ext === 'pdf' || file.type === 'application/pdf') return readPdf(await file.arrayBuffer(), onProgress);
  if (ext === 'docx') return readDocx(await file.arrayBuffer());
  if (ext === 'pptx') return readPptx(await file.arrayBuffer());
  if (['txt', 'md', 'markdown', 'html', 'htm', 'csv'].includes(ext) || file.type.startsWith('text/')) return readPlain(await file.text(), name);
  throw new Error('Formato non supportato. Usa PDF, DOCX, PPTX, TXT, MD o HTML.');
}
