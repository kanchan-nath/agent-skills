# Drama Autopilot

Claude makes a whole AI short-drama series for you, start to finish, from one line or from nothing. You get one full-length video at the end, ready to upload.

You say something like `make me a 4-episode drama, choose everything for me`. Then Claude:

1. **Researches what's working right now.** It looks at the top dramas on the drama apps and the AI dramas getting millions of views on YouTube, then shows you what they do: how they open in the first 3 seconds, which stories repeat, and where each episode cuts off.
2. **Writes an original story on those patterns, never their plots.** The hero gets humiliated in front of everyone, there's one goal with a deadline, the enemy hits harder every episode, and each episode ends on a cliffhanger. It writes every episode before making anything.
3. **Makes every episode with Higgsfield Short Drama**, one after another, through the Higgsfield connector. The faces and outfits stay the same across episodes.
4. **Joins them into one full-length video**, adding "Episode 1, 2, 3..." titles, because full-length uploads are the ones getting the views.
5. **Gives you a report:** the video link, a YouTube title with the twist written out, and how long it took and how many credits it used.

The example in the Drive folder, *The Tuner's Waltz*, was made by this skill: 4 episodes joined into one 2:13 video.

## What you need

- **The Higgsfield connector**, connected to Claude. Go to higgsfield.ai/mcp and follow the steps for Claude.
- **Higgsfield credits** on the Plus plan or higher.
- **Web search** turned on in Claude, for the research step.

## Install

**Claude app (claude.ai, desktop):** go to Settings → Capabilities → Skills and upload the zip. Then make sure the Higgsfield connector is on in Settings → Connectors.

**Claude Code:** paste the INSTALL PROMPT into it. It finds the zip and installs the skill in `~/.claude/skills/drama-autopilot/`.

## Use

1. Start a new chat.
2. Say one of these:
   - `make me a 4-episode drama, choose everything for me`
   - `a 4-episode revenge drama about a hotel waitress who's secretly the owner's daughter, for YouTube`
   - `make me a vertical drama for TikTok, 6 episodes`
3. Let it run. It doesn't stop to ask anything, because you asked for full auto. If you want to approve each step, say `ask me before every step`.
4. Watch the whole video before you post it.

**Defaults:** 4 episodes of about 35 seconds each, 16:9 widescreen, a live-action cinematic look, a 480p draft (the cheapest), and English dialogue. Name anything you want different: 720p, 1080p, vertical, more episodes, another language.

## Honest limits

- **Credits and time.** *The Tuner's Waltz* used about 416 credits (about 104 per episode) and took 59 minutes at 480p. 720p and 1080p cost a lot more. Prices change, so check your Higgsfield balance.
- **Glitches happen.** In *The Tuner's Waltz* episode 3, one wide shot briefly shows the same woman twice. The skill flags what it notices in its report, but watch everything yourself.
- **The skill uses the Higgsfield credits on your account.** The skill itself is free.
- **Label it as AI on YouTube.** When you upload, turn on the "altered or synthetic content" setting. The big AI drama channels all show YouTube's AI label.
- **Original stories only.** It never copies a title, character or plot from a real drama, and the leads are always adults.
