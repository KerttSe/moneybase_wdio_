"""Build src/data/leadMatrixMap.json from the lead's Test Automation Matrix workbook.

Usage: python3 scripts/buildLeadMatrixMap.py "<path to Test Automation Matrix.xlsx>"

Every Automated / Partially automated row names its spec files in the Notes column
("Spec: x.spec.ts ...", "Also covers ... (y.spec.ts)"). The matrix-view Allure report
(scripts/allureMatrixReport.cjs) turns a run's results into one test per row from this map,
so its totals match the workbook. Re-run this after the workbook changes.
"""
import json
import os
import re
import sys

import openpyxl

HEADER_ROW = 10
COLUMNS = ('Test ID', 'Test case', 'Section', 'Module', 'OS', 'Automation status', 'Notes')
COVERED = ('Automated', 'Partially automated')


def main(path):
    ws = openpyxl.load_workbook(path, read_only=True)['Automation Matrix']
    header = [c.value for c in next(ws.iter_rows(min_row=HEADER_ROW, max_row=HEADER_ROW))]
    idx = {name: header.index(name) for name in COLUMNS}
    repo = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    specs_in_repo = {f for _, _, files in os.walk(os.path.join(repo, 'src', 'tests')) for f in files if f.endswith('.spec.ts')}

    cases, missing = [], set()
    for row in ws.iter_rows(min_row=HEADER_ROW + 1, values_only=True):
        if not row[idx['Test ID']] or row[idx['Automation status']] not in COVERED:
            continue
        specs = list(dict.fromkeys(re.findall(r'[\w.+]+\.spec\.ts', str(row[idx['Notes']] or ''))))
        if not specs:
            raise SystemExit(f"{row[idx['Test ID']]}: no spec named in Notes")
        missing.update(s for s in specs if s not in specs_in_repo)
        cases.append({
            'id': row[idx['Test ID']],
            'title': row[idx['Test case']],
            'section': row[idx['Section']],
            'module': row[idx['Module']],
            'os': row[idx['OS']],
            'status': row[idx['Automation status']],
            'specs': specs,
        })
    if missing:
        raise SystemExit(f'Specs named in the matrix but not in src/tests: {sorted(missing)}')

    out = os.path.join(repo, 'src', 'data', 'leadMatrixMap.json')
    with open(out, 'w') as f:
        json.dump({'source': os.path.basename(path), 'cases': cases}, f, indent=1, ensure_ascii=False)
        f.write('\n')
    print(f'{len(cases)} cases -> {out}')


if __name__ == '__main__':
    main(sys.argv[1])
