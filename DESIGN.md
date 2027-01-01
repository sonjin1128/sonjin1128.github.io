# DESIGN.md — sonjin1128.github.io

> How the site looks and why. Audience: faculty search committees, collaborators and curious readers.

## 1. Look

- White page, black type, one blue. All colours sit at the top of `styles/main.css`.
- Large words step through three depths of that blue (`--tone-1`, `--tone-2`, `--tone-3`): the four lines of the Philosophy, the second words in Gaps, and Measure, Build, Test.
- Other colours appear only inside figures, where they mean something: red = reflex or off target, green = sense or on target, amber = EMG, violet = force.
- Display type in Instrument Sans, body copy in Inter, and technical metadata / machine view in JetBrains Mono. One word per section title. Short sentences.
- One person everywhere: A3, matte green, a ball for a head and no face. Its shape and colour never change; clothes and devices are put on top. Where brain, spinal cord, nerves or muscles are shown, its skin is see-through: denser at the outline, thin where one looks straight at it. Everywhere else it is solid. The therapist wears a white coat. The tapping tip has the shape of the real device.
- The movement loop sits in a dark room, so that signals can glow. So do the two robot films: dark tiles in the white page.
- In the robot films the frame is white, the motor black, what switches it gold, what holds the arm or hand brown. A movement keeps its colour from the figures: fingers blue, thumb red, shoulder blue and green.

## 2. Motion

- Right after the opening A3 picks up a cup, and dominoes show the long chain behind that second. One broken link stops it: stroke, spinal cord injury, Parkinson's disease, multiple sclerosis. At the end the chain is mended. This is the one scene that is told rather than measured.
- Every movement explains something: the headline grows out of a muscle signal, one dot carries the four lines of the Philosophy, the missing words in Gaps arrive together, and a research figure that needs the reader's scroll holds the page still while it plays.
- A figure that can play by itself never holds the page: the hand robot, the shoulder robot, the rhythm game and the wrist speeds go through their story in 18 to 23 seconds and start over without a cut (the game plays on). They begin when half of them is on the screen, and can be paused.
- Beside the title Research stand the six studies as links, for whoever is in a hurry.
- Dots down the left margin stand for the parts of the page. The part being read is a pill that fills with blue; near the pointer the dots swell and show their names.
- Figures that tell a story in steps (the cup, movement loop, tendon tap, reflex depth, muscle teams, low oxygen) move one step per push of the scroll, however strong the push, and each step plays to its end. The steps can be pressed too. Nothing is blocked: a long scroll passes through.
- What goes round in life goes round on the page, slowly and for as long as somebody looks: the turning air of the low-oxygen figure, the push and pull of the muscle teams. It rests while it is off the screen. Nothing is sped up to fit.
- Air, effort and medicine can be seen: air keeps its colour from the wheel to the mask, a blue arrow is the way the hand pushes, the medication is a real-looking capsule.
- A robot film starts when it comes on the screen, plays once and stays on its last picture. It can be stopped and repeated with one press.
- In both films a coupling closes from left to right: apart on the left, the teeth meet, the part takes its colour and moves. A small white arrow beside it shows which way it slides, in and out.
- Something that lasts a minute has a stopwatch: its hand goes round once. The air that flows has its watch running, the other one waits.
- The movement loop ends as a map: six points on the body, one for each study, and six links.
- Scenes with labels, colours and a timetable (the cup, the three robots) are drawn live in 3D. Everything else with A3 is a set of rendered pictures, which phones load quickly. Both use the same light.
- With "reduce motion" switched on, everything is shown finished and nothing moves. Only the story of the cup keeps its steps, as still pictures.
- Without scripts the headline and the main text are still there.

## 3. Buttons and links

- Filled blue: the one main action (CV). Outlined: a second action (Email), which opens over its neighbours in the same row and closes at the same calm pace. Underlined text: leads to another site.
- A white pill on a pale blue track: one choice out of a few (depths, steps, Pictures or List).

## 4. Publications

- Every paper and patent has one still picture that a stranger can read, one plain sentence, then the reference. A grid on a computer, a strip to swipe on a phone, or a list. The switch between them carries every picture from its card to its row and back.
- The two patents show A3 in the robots of the figures. The robot of 2017 is an ink drawing: an arm of real proportions seen from its outer side, palm up as in the paper, and a robot in three coloured parts with an arrow at each joint. No dial, because the speed figure has one.

## 5. Content

- All academic content lives in `data/profile.js` and feeds both the page and the machine-readable version. No build step.
- `llms.txt`, the page for AI readers, is written from the same data in the order of the page: `node tools/llms.mjs`.
- A new paper needs only year, type, title, authors and venue. Without a `picture` it shows a sheet of paper, without a `line` its title alone.
- On the Journey map a name appears when the traveller arrives, so he never stands in front of one.
