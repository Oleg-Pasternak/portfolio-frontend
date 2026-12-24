import type { ComponentType } from "react";
import { Calendar } from "./Calendar";
import { Columns } from "./Columns";
import { Compressor } from "./Compressor";
import { Directions } from "./Directions";
import { Lights } from "./Lights";
import { OneSource } from "./OneSource";
import { Swipe } from "./Swipe";
import { Torch } from "./Torch";
import type { DemoProps } from "./tools";

interface Demo {
  title: string;
  challenge: string;
  solution: string;
  /** What to do with it. */
  hint: string;
  /** The main lines behind the demo; `{name=value}` changes while it runs. */
  code: string;
  Live: ComponentType<DemoProps>;
}

/** One interesting function of each project, by the project's slug. */
export const DEMOS: Record<string, Demo> = {
  "the-place": {
    title: "A page that turns around",
    challenge: "English and Russian run from left to right, Arabic from right to left. A translated text is not enough: the whole page has to turn.",
    solution: "The layout knows only “start” and “end”, never “left” and “right”. One attribute turns it, and every part glides to its new place.",
    hint: "Change the language",
    code: `const language = {language="en"};
const before = parts.map(placeOf);

page.dir = {dir="ltr"};

parts.forEach((part, i) => {
  const way =
    before[i].x - placeOf(part).x;
  // longest way: {moved=0} px
  part.animate([
    { transform: \`translateX(\${way}px)\` },
    { transform: "none" },
  ], 700);
});`,
    Live: Directions,
  },
  "heroes-of-light": {
    title: "A torch in a dark room",
    challenge: "Children should explore a room without buttons and instructions. They need to understand by themselves what to do.",
    solution: "Light does the explaining. It follows the hand a little late, flickers like a real torch, and things answer when it touches them.",
    hint: "Find three things in the dark",
    code: `// follow the hand, a little late
light.x += (hand.x - light.x) * 0.14;
light.y += (hand.y - light.y) * 0.14;
// now at {x=0.30}, {y=0.50}

const distance = Math.hypot(
  light.x - thing.x,
  light.y - thing.y
); // {distance=0.00}

if (distance < 0.08) found.add(thing);

found.size; // {found=0} of 3`,
    Live: Torch,
  },
  thebritely: {
    title: "Written once, shown everywhere",
    challenge: "The club has a website and an app. If each keeps its own copy of an event, sooner or later they say different things.",
    solution: "There is one copy. Both screens ask the same GraphQL API and only decide how the answer looks.",
    hint: "Change the event",
    code: `query Event {
  event {
    title
    room
  }
}

// one answer for both screens
{
  title: {title="Movie night"},
  room: {room="Screening room"}
}`,
    Live: OneSource,
  },
  qlevents: {
    title: "A list that keeps itself in order",
    challenge: "Events start and end every day. An old event at the top of the list looks like an invitation, and nobody has time to sort by hand.",
    solution: "The date does the work. It decides what is on now, what comes next and what has ended, and the cards move to their new places.",
    hint: "Move the date",
    code: `const today = {today=8};

const stateOf = ({ from, to }) =>
  today > to ? "ended"
  : today >= from ? "now"
  : "soon";

events.sort((a, b) =>
  order[stateOf(a)] - order[stateOf(b)]
  || a.from - b.from
);
// on now: {now=1}, ended: {ended=0}`,
    Live: Calendar,
  },
  aqrm: {
    title: "Light made of numbers",
    challenge: "The background should feel alive on a large screen. A video of moving light would be heavy, and its colours would show stripes.",
    solution: "There is no picture at all. The graphics card works out the colour of every pixel, on every frame, from a few lines of code.",
    hint: "Move the light",
    code: `float light(vec2 at, vec2 to, float r) {
  float d = distance(at, to) / r;
  return exp(-d * d);
}

// time: {time=0.0}
// pointer: {x=0.78}, {y=0.70}
color = mix(color, BLUE,
  light(at, a, 0.42));
color = mix(color, DEEP,
  light(at, b, 0.50));
color = mix(color, MINT,
  light(at, pointer, 0.46));`,
    Live: Lights,
  },
  monomono: {
    title: "Sound you can see",
    challenge: "A compressor makes loud moments quieter. That is easy to hear in a studio and hard to explain on a web page.",
    solution: "So it is drawn. Grey is the sound before, orange is the sound after, and the needle shows the difference between them.",
    hint: "Turn the threshold down",
    code: `const threshold = {threshold=-18}; // dB
const ratio = {ratio=4};

const reduce = (level) => {
  const over = level - threshold;
  return over > 0
    ? over * (1 - 1 / ratio)
    : 0;
};

// right now: {reduction=0.0} dB quieter`,
    Live: Compressor,
  },
  living2022: {
    title: "One page for every screen",
    challenge: "The same guide is read on a big screen at home and on a phone on the way to the stadium. Nothing may get lost in between.",
    solution: "The page counts how many columns fit and rearranges itself. The blocks glide, so the eye never loses them.",
    hint: "Pull the edge of the page",
    code: `const width = {width=0}; // px

const columns =
  width >= 560 ? 3
  : width >= 280 ? 2
  : 1; // {columns=3}

const before = blocks.map(placeOf);
page.columns = columns;
blocks.forEach((block, i) =>
  glide(block, before[i])
);`,
    Live: Columns,
  },
  zivjulete: {
    title: "A swipe that feels right",
    challenge: "On a phone people swipe without thinking: sometimes slowly and far, sometimes with a short flick. Both should work.",
    solution: "Distance is only half of the answer. The speed of the finger counts too, and a card that was not thrown jumps back.",
    hint: "Throw a card",
    code: `const distance = {distance=0}; // px
const speed = {speed=0.00}; // px per ms

const isThrown =
  Math.abs(distance) > 110 ||
  Math.abs(speed) > 0.5;

const result = isThrown
  ? "next"
  : "back"; // {result="–"}`,
    Live: Swipe,
  },
};
