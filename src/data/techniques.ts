// Techniken für den Lernpfad. Jeder Schritt verweist auf eine oder mehrere Techniken.
export interface Technique { id: string; name: string; group: 'Grundlagen' | 'Nähte' | 'Formgebung' | 'Verschlüsse' | 'Ausrüstung' | 'Bekleidung'; desc: string }

export const TECHNIQUES: Technique[] = [
  { id: 'zuschnitt', name: 'Zuschnitt nach Schnitt', group: 'Grundlagen', desc: 'Schnitt auflegen, Fadenlauf ausrichten, sauber schneiden.' },
  { id: 'knipsen', name: 'Knipse setzen', group: 'Grundlagen', desc: 'Passzeichen einschneiden und beim Nähen nutzen.' },
  { id: 'anzeichnen', name: 'Anzeichnen', group: 'Grundlagen', desc: 'Linien und Punkte exakt auf den Stoff übertragen.' },
  { id: 'buegeln', name: 'Bügeln als Werkzeug', group: 'Grundlagen', desc: 'Kanten vorbügeln, Nähte einbügeln, Form geben.' },
  { id: 'stecken', name: 'Stecken & Klammern', group: 'Grundlagen', desc: 'Lagen so fixieren, dass nichts verrutscht.' },
  { id: 'heften', name: 'Heften', group: 'Grundlagen', desc: 'Lagen vorläufig mit langen Stichen fixieren.' },
  { id: 'verriegeln', name: 'Verriegeln', group: 'Nähte', desc: 'Nahtanfang und -ende sichern.' },
  { id: 'saum', name: 'Doppelter Saum', group: 'Nähte', desc: 'Kante zweimal umschlagen und absteppen.' },
  { id: 'absteppen', name: 'Absteppen', group: 'Nähte', desc: 'Gerade, sichtbare Steppnähte mit gleichem Kantenabstand.' },
  { id: 'rechts-auf-rechts', name: 'Rechts auf rechts nähen', group: 'Nähte', desc: 'Die Grundnaht: Teile mit den schönen Seiten zueinander.' },
  { id: 'versaeubern', name: 'Versäubern', group: 'Nähte', desc: 'Schnittkanten mit Zickzack sichern.' },
  { id: 'kappnaht', name: 'Falsche Kappnaht', group: 'Nähte', desc: 'Workwear-Naht: versäubern, umlegen, absteppen.' },
  { id: 'falten', name: 'Falten legen', group: 'Formgebung', desc: 'Mehrweite gezielt in Falten unterbringen.' },
  { id: 'ecken', name: 'Ecken zurückschneiden', group: 'Formgebung', desc: 'Damit Ecken nach dem Wenden spitz werden.' },
  { id: 'wendeoeffnung', name: 'Wendeöffnung', group: 'Formgebung', desc: 'Öffnung lassen und unsichtbar schließen.' },
  { id: 'wenden', name: 'Wenden & Ausformen', group: 'Formgebung', desc: 'Teil auf rechts ziehen, Ecken ausformen.' },
  { id: 'boxecke', name: 'Boxecken', group: 'Formgebung', desc: 'Aus einem flachen Teil einen Boden mit Tiefe machen.' },
  { id: 'einlage', name: 'Einlage aufbügeln', group: 'Formgebung', desc: 'Stoff gezielt verstärken.' },
  { id: 'futter', name: 'Futter einsetzen', group: 'Formgebung', desc: 'Innenleben sauber verarbeiten.' },
  { id: 'reissverschluss', name: 'Reißverschluss einnähen', group: 'Verschlüsse', desc: 'Mit Reißverschlussfuß gerade und flach einsetzen.' },
  { id: 'knopfloch', name: 'Knopflöcher & Knöpfe', group: 'Verschlüsse', desc: 'Knopfloch nähen, aufschneiden, Knopf annähen.' },
  { id: 'schnallen', name: 'Schnallen & Leitern', group: 'Verschlüsse', desc: 'Gurtband durch Hardware führen und sichern.' },
  { id: 'gurtband', name: 'Gurtband verarbeiten', group: 'Ausrüstung', desc: 'Schneiden, versiegeln, Lagen managen.' },
  { id: 'box-x', name: 'Box-X-Naht', group: 'Ausrüstung', desc: 'Lastpunkte dauerhaft sichern.' },
  { id: 'einfassen', name: 'Nähte einfassen', group: 'Ausrüstung', desc: 'Innennähte mit Band sauber abschließen.' },
  { id: 'polster', name: 'Polster & Träger', group: 'Ausrüstung', desc: 'Gepolsterte Träger aus Stoff und Schaum.' },
  { id: 'boden-einsetzen', name: 'Boden einsetzen', group: 'Ausrüstung', desc: 'Einen Boden mit Rundungen in einen Schlauch nähen.' },
  { id: 'passe', name: 'Passe verarbeiten', group: 'Bekleidung', desc: 'Rückenpasse doppelt einsetzen (Burrito-Methode).' },
  { id: 'kragen', name: 'Kragen', group: 'Bekleidung', desc: 'Kragen nähen, wenden und an den Halsausschnitt setzen.' },
  { id: 'aermel', name: 'Ärmel einsetzen', group: 'Bekleidung', desc: 'Ärmel flach in das Armloch nähen.' },
  { id: 'manschette', name: 'Bündchen/Manschette', group: 'Bekleidung', desc: 'Ärmelabschluss mit Bund.' },
  { id: 'aufgesetzte-tasche', name: 'Aufgesetzte Tasche', group: 'Bekleidung', desc: 'Tasche vorbügeln und exakt aufsteppen.' },
];

export const techById = (id: string) => TECHNIQUES.find((t) => t.id === id);
