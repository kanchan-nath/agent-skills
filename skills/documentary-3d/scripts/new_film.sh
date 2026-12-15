#!/bin/bash
# new_film.sh <dir> ["Title"] — scaffold a Silver Noir 3D documentary project (engine, vendored three.js, fonts, tools).
#   bash ~/.claude/skills/documentary-3d/scripts/new_film.sh ~/documentary-3d/carnegie "Carnegie"
set -euo pipefail
SK="$(cd "$(dirname "$0")/.." && pwd)"; D="${1:?usage: new_film.sh <dir> [title]}"; TITLE="${2:-Silver Noir film}"
[ -e "$D/src/shots.js" ] && { echo "already a film: $D"; exit 1; }
mkdir -p "$D"/{src/scenes,tools,data,assets,archive,cast,review,renders}
cp -R "$SK/engine/vendor" "$SK/engine/fonts" "$D/"
cp "$SK/engine/src/engine.js" "$SK/engine/src/main.js" "$D/src/"; cp "$SK/engine/src/scenes/kit.js" "$D/src/scenes/"
cp "$SK/engine/tools/"* "$D/tools/"
sed "s/{{TITLE}}/$TITLE/" "$SK/engine/index.html.tpl" > "$D/index.html"
cat > "$D/src/shots.js" <<'EOF'
// The binding shot plan (SHOTPLAN.md) as code: one entry per scene; starts come from the narration's word clock.
// Copy set modules from ~/.claude/skills/documentary-3d/sets/ into src/scenes/ and adapt them; one file per scene.
// import * as s01 from './scenes/s01_yard.js';
export const SHOTS = [
  // { id: 'S01', start: 0.0, tech: 'what the scene is', build: s01.build },
  // { id: 'S11', start: 47.35, xin: 0.6, tech: 'dissolve in', build: s11.build },
];
export const DURATION = 60.0;
EOF
cat > "$D/script.json" <<'EOF'
{
 "title": "",
 "narrator": { "voice": "am_michael", "speed": 0.98 },
 "lines": [
  { "text": "First line of the narration.", "gap": 0.4 }
 ]
}
EOF
echo "→ $D  (next: script.json → voice → SHOTPLAN.md → archive → cast → scenes; see SKILL.md)"
