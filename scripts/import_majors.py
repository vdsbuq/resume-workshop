"""Rebuild the local catalog from the 2026 Ministry of Education PDF (requires PyMuPDF)."""

import json
from pathlib import Path
import re
import sys


def extract(document):
    subjects, groups, codes, names = {}, {}, set(), set()
    # The first two pages contain the cover and explanatory notes.
    for page in list(document)[2:]:
        words = page.get_text('words')
        for x, y, _, _, code, *_ in words:
            # Eight language majors have seven-digit codes. Preserve leading zeros and T/K.
            if x > 175 or y > 770 or not re.fullmatch(r'\d{2}|\d{4}|\d{6,7}T?K?', code):
                continue
            text = ''.join(w[4] for w in sorted(words) if w[0] > 180 and abs(w[1] - y) < 6)
            name = re.split(r'[（(]注', text)[0].removeprefix('学科门类：').strip()
            if code in codes or not re.fullmatch(r'[一-龥、]+', name):
                raise ValueError((code, text))
            codes.add(code)
            if len(code) == 2:
                subjects[code] = name
            elif len(code) == 4:
                groups[code] = dict(subject=subjects[code[:2]], label=name, entries=[])
            else:
                # Interdisciplinary majors are listed directly under the discipline.
                if code.startswith('14'):
                    groups.setdefault('1400', dict(subject=subjects['14'], label=subjects['14'], entries=[]))
                groups[code[:4]]['entries'].append([code, name])
                names.add(name)
    if (len(subjects), len(groups), len(names), len(codes)) != (13, 92 + 1, 883, 13 + 92 + 883):
        raise ValueError('Unexpected catalog. Verify the source PDF and table layout.')
    return list(groups.values())


if __name__ == '__main__':
    import pymupdf

    with pymupdf.open(sys.argv[1]) as pdf:
        catalog = extract(pdf)
    output = Path(__file__).resolve().parents[1] / 'data' / 'majors.json'
    lines = [json.dumps(group, ensure_ascii=False) for group in catalog]
    output.write_text('[\n  ' + ',\n  '.join(lines) + '\n]\n', encoding='utf-8')
