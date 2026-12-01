#!/usr/bin/env python3
"""Inline src/shell.html + data/cohort.json + src/app.js into a single index.html."""
import json, os, re, sys

ROOT = os.path.dirname(os.path.abspath(__file__))
shell = open(os.path.join(ROOT, "src/shell.html"), encoding="utf-8").read()
data = open(os.path.join(ROOT, "data/cohort.json"), encoding="utf-8").read()
app = open(os.path.join(ROOT, "src/app.js"), encoding="utf-8").read()

for name, blob in (("cohort.json", data), ("app.js", app)):
    if "</script" in blob.lower():
        sys.exit(f"{name} contains a closing script tag")
json.loads(data)

page = shell.replace("__DATA__", data).replace("__APP__", app)
doc = ('<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n'
       '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n'
       '<meta name="description" content="Thirty synthetic patients across three ancestries, '
       'and what changes about who a standard blood panel flags.">\n'
       '</head>\n<body>\n' + page + '\n</body>\n</html>\n')

out = os.path.join(ROOT, "index.html")
open(out, "w", encoding="utf-8").write(doc)
assert doc.index("<title>") < 8192
print(f"index.html  {os.path.getsize(out)/1024:.0f} KB")
