# The method — why these films work

A 60-second "3D documentary" is made by ONE agent run from ONE message. The person keeps three decisions (topic or
narration, the ink, the Higgsfield budget); everything else runs without stopping to ask.

1. **One brief, sent once** (see `example/morgan-1907/BRIEF.md` and `PROMPT-TEMPLATE.md`): the style + topic, "the
   narration is finished, use it exactly" (or "write it"), settings (cast budget, real archives only, no AI video),
   "do the whole thing without stopping to ask", THE IDEA (one sentence + one ink), the cast with their real
   photographs, CAMERA AND LOOK, NEVER, and "tell me what you made, what you spent, and what is still weak".
2. **A binding shot plan before any building** (`SHOTPLAN.md`): `[t0–t1] SCENE n "line"` → set-up (lens, move),
   FIRST FRAME (what is already on screen at frame one, with x-positions), layers (foreground / subject / background),
   word cues with times, Out (cut or dissolve), NOT (what must not happen). Every fact is checked against a source first;
   a fact without a source is cut.
3. **Two kinds of shots taking turns:** archive worlds (real certificates, cartoons, newspapers and photographs laid out in
   3D so the camera travels across them) and true 3D sets with a cast (Meshy models made from real photographs).
4. **The look is a rule, not a filter:** a black-and-white world with exactly one ink, defined once in the engine and used
   by every scene, and only on what the narrator is saying. Every frame has a foreground, a subject and a background
   (it never looks like a slideshow).
5. **Every scene is code** (one file per scene, three.js, every motion a pure function of time), and the agent LOOKS at
   its own frames: render a sheet across the film, fix what is weak (exposure, a word under glare, feet off the floor,
   ink on the wrong detail), sheet again, then export.

Everything is local and free except the optional cast: Kokoro voice, Whisper word clock, a procedural score in numpy,
frame-exact three.js renders in headless Chrome. Higgsfield is used only for new cast members (≈ 1.5–2.75 cr for a
reference picture + 38–47.5 cr for a Meshy 3D model) and, if wanted, a new style board (≈ 2.75 cr).
Write fresh narration: never another channel's words.
