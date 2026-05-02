#!/usr/bin/env python3
"""
Renumber slides from old numbering to new numbering.

Old 007-022 (categories) → New 014-029
Old 023 (What's Next) → New 030
"""
import re, os, shutil

slides_dir = "slides"
diagrams_dir = "diagrams"

# Map: old prefix → new prefix
# 007-022 → 014-029 (offset +7)
# 023 → 030 (offset +7)

renames = {}

for fname in os.listdir(slides_dir):
    if not fname.endswith(".md"):
        continue
    # Parse old number
    m = re.match(r'^(\d+)-(.*)', fname)
    if not m:
        continue
    old_num = int(m.group(1))
    rest = m.group(2)

    if 7 <= old_num <= 22:
        new_num = old_num + 7  # 007→014, 022→029
        new_fname = f"{new_num:03d}-{rest}"
        renames[fname] = new_fname
    elif old_num == 23:
        new_num = 30
        new_fname = f"{new_num:03d}-{rest}"
        renames[fname] = new_fname
    # 001-006 stay unchanged (Foundation)

print("File renames:")
for old, new in sorted(renames.items()):
    print(f"  {old} → {new}")

# Also track diagram renames
diagram_renames = {}
for fname in os.listdir(diagrams_dir):
    if not fname.endswith(".svg"):
        continue
    m = re.match(r'^(\d+)-(.*)', fname)
    if not m:
        continue
    old_num = int(m.group(1))
    rest = m.group(2)

    if 7 <= old_num <= 22:
        new_num = old_num + 7
        new_fname = f"{new_num:03d}-{rest}"
        diagram_renames[fname] = new_fname
    elif old_num == 23:
        new_num = 30
        new_fname = f"{new_num:03d}-{rest}"
        diagram_renames[fname] = new_fname

print("\nDiagram renames:")
for old, new in sorted(diagram_renames.items()):
    print(f"  {old} → {new}")

# Rename files
for old, new in renames.items():
    old_path = os.path.join(slides_dir, old)
    new_path = os.path.join(slides_dir, new)
    os.rename(old_path, new_path)
    print(f"Renamed: {old} → {new}")

for old, new in diagram_renames.items():
    old_path = os.path.join(diagrams_dir, old)
    new_path = os.path.join(diagrams_dir, new)
    os.rename(old_path, new_path)
    print(f"Renamed diagram: {old} → {new}")

# Update kicker lines in .md files
for fname in os.listdir(slides_dir):
    if not fname.endswith(".md"):
        continue
    fpath = os.path.join(slides_dir, fname)
    with open(fpath) as f:
        content = f.read()

    new_content = re.sub(
        r'^kicker: \d+ / \d+$',
        lambda m: f'kicker: {fname[:3]} / 030',
        content,
        flags=re.MULTILINE
    )
    if new_content != content:
        with open(fpath, 'w') as f:
            f.write(new_content)
        print(f"Updated kicker in: {fname}")

print("\nDone!")
