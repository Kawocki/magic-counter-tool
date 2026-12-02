// Minimaler PDF-Schreiber (PDF 1.4) ohne Fremdbibliothek. Koordinaten in mm, y nach unten.
// Schriften: Standard-14 (Helvetica), WinAnsi-Kodierung → deutsche Umlaute funktionieren ohne Einbettung.

export const MM = 72 / 25.4; // 1 mm in Punkt

interface Page { w: number; h: number; ops: string[] }

const n = (v: number) => (Math.round(v * 1000) / 1000).toString();

export class Pdf {
  pages: Page[] = [];
  private cur!: Page;
  title = 'Schnittmuster';

  addPage(wmm: number, hmm: number) { this.cur = { w: wmm, h: hmm, ops: [] }; this.pages.push(this.cur); return this; }
  private X(x: number) { return n(x * MM); }
  private Y(y: number) { return n((this.cur.h - y) * MM); }
  raw(s: string) { this.cur.ops.push(s); return this; }

  save() { return this.raw('q'); }
  restore() { return this.raw('Q'); }
  stroke(rgb: [number, number, number] = [0, 0, 0], widthMm = 0.3, dash: number[] = []) {
    return this.raw(`${rgb.map(n).join(' ')} RG ${n(widthMm * MM)} w [${dash.map((d) => n(d * MM)).join(' ')}] 0 d 1 j`);
  }
  fill(rgb: [number, number, number]) { return this.raw(`${rgb.map(n).join(' ')} rg`); }
  /** Rechteck-Clip */
  clipRect(x: number, y: number, w: number, h: number) {
    return this.raw(`${this.X(x)} ${this.Y(y + h)} ${n(w * MM)} ${n(h * MM)} re W n`);
  }
  path(pts: { x: number; y: number }[], closed: boolean, mode: 'S' | 'f' | 'B' = 'S') {
    if (pts.length < 2) return this;
    let s = `${this.X(pts[0].x)} ${this.Y(pts[0].y)} m`;
    for (let i = 1; i < pts.length; i++) s += ` ${this.X(pts[i].x)} ${this.Y(pts[i].y)} l`;
    if (closed) s += ' h';
    return this.raw(`${s} ${mode}`);
  }
  line(x1: number, y1: number, x2: number, y2: number) { return this.path([{ x: x1, y: y1 }, { x: x2, y: y2 }], false); }
  rect(x: number, y: number, w: number, h: number, mode: 'S' | 'f' | 'B' = 'S') {
    return this.raw(`${this.X(x)} ${this.Y(y + h)} ${n(w * MM)} ${n(h * MM)} re ${mode}`);
  }
  /** Text, Größe in pt; Rotation in Grad (gegen den Uhrzeigersinn auf dem Blatt). */
  text(x: number, y: number, size: number, s: string, o: { bold?: boolean; rot?: number; align?: 'left' | 'center' | 'right'; rgb?: [number, number, number] } = {}) {
    const w = textWidth(s, size, !!o.bold) / MM;
    const a = ((o.rot ?? 0) * Math.PI) / 180;
    const shift = o.align === 'center' ? w / 2 : o.align === 'right' ? w : 0;
    const x0 = x - Math.cos(a) * shift, y0 = y + Math.sin(a) * shift;
    const c = Math.cos(a), si = Math.sin(a);
    const col = (o.rgb ?? [0, 0, 0]).map(n).join(' ');
    return this.raw(`BT ${col} rg /${o.bold ? 'F2' : 'F1'} ${n(size)} Tf ${n(c)} ${n(si)} ${n(-si)} ${n(c)} ${this.X(x0)} ${this.Y(y0)} Tm (${encodeText(s)}) Tj ET`);
  }

  /** Erzeugt die PDF-Datei als Bytes. */
  bytes(): Uint8Array {
    const objs: string[] = [];
    const add = (s: string) => { objs.push(s); return objs.length; };
    const catalog = add('');
    const pagesId = add('');
    const f1 = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
    const f2 = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
    const kids: number[] = [];
    for (const pg of this.pages) {
      const content = pg.ops.join('\n');
      const cid = add(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
      const pid = add(`<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${n(pg.w * MM)} ${n(pg.h * MM)}] /Resources << /Font << /F1 ${f1} 0 R /F2 ${f2} 0 R >> >> /Contents ${cid} 0 R >>`);
      kids.push(pid);
    }
    objs[catalog - 1] = `<< /Type /Catalog /Pages ${pagesId} 0 R /ViewerPreferences << /PrintScaling /None >> >>`;
    objs[pagesId - 1] = `<< /Type /Pages /Kids [${kids.map((k) => `${k} 0 R`).join(' ')}] /Count ${kids.length} >>`;
    const info = add(`<< /Title (${encodeText(this.title)}) /Producer (Nahtwerk) >>`);
    let out = '%PDF-1.4\n%\xE2\xE3\xCF\xD3\n';
    const offs: number[] = [];
    objs.forEach((o, i) => { offs.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
    const xref = out.length;
    out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
    for (const o of offs) out += `${String(o).padStart(10, '0')} 00000 n \n`;
    out += `trailer\n<< /Size ${objs.length + 1} /Root ${catalog} 0 R /Info ${info} 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
    const b = new Uint8Array(out.length);
    for (let i = 0; i < out.length; i++) b[i] = out.charCodeAt(i) & 0xff;
    return b;
  }
}

/** Text → WinAnsi (Latin-1-Teilmenge) mit Escapes. */
function encodeText(s: string): string {
  const map: Record<string, string> = { '–': '\x96', '—': '\x97', '„': '\x84', '“': '\x93', '”': '\x94', '‚': '\x82', '‘': '\x91', '’': '\x92', '…': '\x85', '€': '\x80', '×': '\xD7', '·': '\xB7', '•': '\x95', '½': '\xBD', '°': '\xB0', 'Ø': '\xD8', '±': '\xB1' };
  let out = '';
  for (const ch of s) {
    let c = map[ch] ?? ch;
    if (c.charCodeAt(0) > 255) c = '?';
    if (c === '(' || c === ')' || c === '\\') c = '\\' + c;
    out += c;
  }
  return out;
}

// Grobe Helvetica-Breiten (1/1000 em), reicht für Zentrierung.
function textWidth(s: string, size: number, bold: boolean): number {
  let w = 0;
  for (const ch of s) {
    const c = ch.charCodeAt(0);
    let k = 556;
    if (' ,.:;\'|!il'.includes(ch)) k = 278;
    else if ('ftrjI()[]'.includes(ch)) k = 333;
    else if ('mwMW'.includes(ch)) k = 833;
    else if (c >= 65 && c <= 90) k = 667;
    w += k * (bold ? 1.05 : 1);
  }
  return (w / 1000) * size;
}
