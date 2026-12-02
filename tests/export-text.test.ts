// Erzeugt docs/ANLEITUNGEN.md: alle Anleitungen als Text (für Reviews und zum Ausdrucken).
import { it } from 'vitest';
import { writeFileSync } from 'node:fs';
import { PATTERNS } from '../src/patterns';
import { cutLabel } from '../src/core/piece';

it('Textfassung der Anleitungen schreiben', () => {
  let md = '# Nahtwerk – alle Anleitungen (Standardeinstellungen)\n\nAutomatisch erzeugt aus den Musterdefinitionen. [[Begriff]] = Glossar-Verweis.\n';
  for (const def of PATTERNS) {
    const d = def.build(def.defaults);
    md += `\n\n## ${def.nr} ${def.title} (${d.sizeLabel})\n\n${def.intro}\n\n### Teile\n`;
    for (const p of d.pieces) md += `- ${p.name}: ${p.notion ? `${p.count}× ${p.notion.label}` : cutLabel(p)}${p.note ? ' – ' + p.note : ''}\n`;
    if (d.prep?.length) md += `\n### Bevor du anfängst\n${d.prep.map((x) => '- ' + x).join('\n')}\n`;
    md += `\n### Material\n`;
    for (const m of d.materials) md += `- ${m.group}: ${m.name}${m.qty ? ' – ' + m.qty : ''}\n`;
    md += `\n### Werkzeug\n${d.tools.map((t) => '- ' + t).join('\n')}\n`;
    d.steps.forEach((s, i) => {
      md += `\n### Schritt ${i + 1}: ${s.title}\n- **Ziel:** ${s.goal}\n- **Handlung:** ${s.action}\n`;
      if (s.stitch) md += `- **Stich:** ${s.stitch}\n`;
      if (s.sa) md += `- **Nahtzugabe:** ${s.sa}\n`;
      md += `- **So sieht es richtig aus:** ${s.check}\n- **Typischer Fehler:** ${s.mistake.problem} – **Vermeiden:** ${s.mistake.avoid}\n`;
    });
  }
  writeFileSync('docs/ANLEITUNGEN.md', md);
});
