// elder.js — Granny Yuzu (phase 5): an old capybara dozing near where you wake.
// She teaches the basics by talking, and has a hint whenever you come by.
// This file is what she says and when; game.js puts her in the world.
export const ELDER = { name: 'Granny Yuzu 🍊', x: -2.7, z: 9.8, range: 3.8 };
const INTRO_TIME = 7;      // seconds her first line stays before the second

export const WAKING = 'Ah, you’re awake. The guide of legend… and you’ve got grass on your face. Come here, dear.';
const INTRO = [
  'The friends have wandered off, and the Gathering can’t start without them. You’ll fetch them. No rushing.',
  'Tobi is a good one to begin with. He’s up by the trees to the northeast. Sit near him and keep still. That’s all. Calm is catching.',
];
const FINALE = 'The calmest guide we ever had. I knew it when I heard you snoring.';
const NUMBER = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight'];
const WAYS = ['east', 'southeast', 'south', 'southwest', 'west', 'northwest', 'north', 'northeast'];

// which way (x, z) is from her; north is −z
export function wayTo(x, z) {
  return WAYS[(Math.round(Math.atan2(z - ELDER.z, x - ELDER.x) / (Math.PI / 4)) + 8) % 8];
}

// who: what to call the friends walking with you ('him', 'Pip', 'them')
const walkLine = (who) => `Now walk ${who} up to the glowing grove in the north.`;
export const joinedLine = (who) => `There, you see? ${walkLine(who)}`;
export function homeLine(n) {
  return `${NUMBER[n]} stone${n > 1 ? 's' : ''} awake, ${NUMBER[8 - n].toLowerCase()} to go. You don’t need me now, dear. But come by if you’re stuck.`;
}

// what's worth mentioning, most pressing first
export function hints(s) {
  const out = [];
  if (s.zen < 40) out.push('You look frazzled. Have a nap, or a soak in the spring to the northwest.');
  if (s.mist) out.push('I got lost in that mist once. A songbird on my head would have helped.');
  if (s.reeds) out.push('One capybara can’t get through those reeds. Three cousins can. Stubborn family.');
  if (s.waiting) out.push(`${s.waiting.name} is still out there, dear. Look to the ${wayTo(s.waiting.x, s.waiting.z)}.`);
  else if (s.who) out.push(walkLine(s.who));
  if (s.hana) out.push('Hana startles easily. Bring two friends, so she can see you’re good company.');
  if (s.bill) out.push('Poor Bill is stuck on the west beach. Three friends and a good shove should do it.');
  if (s.log) out.push('That big stone plate in the northeast likes a crowd. Six of you, all standing still.');
  if (!out.length) out.push('You’ve seen more than I ever did. Sit with me a while.');
  return out;
}

export class Elder {
  constructor() {
    this.near = false;
    this.i = 0;
    this.since = 0;            // when the current line began
    this.told = { joined: false, home: false };
    this.stage = '';
    this.lines = [];
  }

  // s: { finale, homed, begun, who, zen, … } — see hints(). Returns true when she starts a new line.
  update(t, near, s) {
    const stage = s.finale ? 'finale' : s.homed ? 'home' : s.begun ? 'joined' : 'intro';
    if (!near) { this.near = false; return false; }
    const fresh = !this.near || stage !== this.stage;
    if (fresh) {
      this.near = true;
      this.stage = stage;
      this.opening = null;
      if (stage === 'joined' && s.who) {
        this.opening = (this.told.joined ? walkLine : joinedLine)(s.who);
        this.told.joined = true;
      }
      if (stage === 'home' && !this.told.home) { this.opening = homeLine(s.homed); this.told.home = true; }
      this.i = stage === 'intro' && this.met ? 1 : 0;       // she won't tell you about the Gathering twice
      this.met = true;
      this.since = t;
    }
    const was = this.line;
    this.lines = stage === 'finale' ? [FINALE] : stage === 'intro' ? INTRO
      : [...(this.opening ? [this.opening] : []), ...hints(stage === 'joined' ? { ...s, who: null } : s)];
    if (this.i >= this.lines.length) this.i = 0;
    if (stage === 'intro' && this.i === 0 && t - this.since > INTRO_TIME) { this.i = 1; this.since = t; }
    return fresh || this.line !== was;
  }
  get line() { return this.lines[this.i]; }
  get more() { return this.near && this.lines.length > 1; }

  next(t) {
    if (!this.more) return false;
    this.i = (this.i + 1) % this.lines.length;
    this.since = t;
    return true;
  }
}
