# Hilfswerkzeug für Textkorrekturen in Musterdateien:
# setzt ein Feld (title, goal, action, stitch, sa, check, problem, avoid) eines Schritts mit gegebener id.
import re

def _literal_end(s, i):
    q = s[i]
    j = i + 1
    depth = 0
    while j < len(s):
        c = s[j]
        if c == '\\':
            j += 2
            continue
        if q == '`' and c == '$' and s[j + 1] == '{':
            depth += 1
            j += 2
            continue
        if q == '`' and depth and c == '}':
            depth -= 1
            j += 1
            continue
        if c == q and not depth:
            return j + 1
        j += 1
    raise ValueError('Literal ohne Ende')

def set_field(s, step_id, field, value, quote="'"):
    m = re.search(r"id: '" + re.escape(step_id) + r"', title: ", s)
    if not m:
        raise SystemExit(f'Schritt {step_id} fehlt')
    # Ende des Schrittobjekts: nächstes "scene:" nach der id
    end = s.index('scene:', m.end())
    fm = re.compile(r'\b' + field + r': ').search(s, m.start(), end)
    lit = value.replace('\\', '\\\\').replace(quote, '\\' + quote) if quote == "'" else value
    new = f"{quote}{lit}{quote}"
    if not fm:
        # Feld fehlt (z. B. stitch) → vor check einfügen
        cm = re.compile(r'\bcheck: ').search(s, m.end(), end)
        return s[:cm.start()] + f"{field}: {new}, " + s[cm.start():]
    i = fm.end()
    if s[i] in "'`":
        j = _literal_end(s, i)
    else:
        # Ausdruck (z. B. Ternärer Operator): bis zum nächsten Feld derselben Ebene
        nx = re.compile(r",\n\s{6}\w+: ").search(s, i)
        j = nx.start()
    return s[:i] + new + s[j:]

def apply(path, edits):
    s = open(path).read()
    for step_id, field, value, *q in edits:
        s = set_field(s, step_id, field, value, q[0] if q else "'")
    open(path, 'w').write(s)
