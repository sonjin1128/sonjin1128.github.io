# DESIGN.md — sonjin1128.github.io

> How the site looks and why. Audience: faculty search committees, collaborators and curious readers.

## 1. Look

- White page, black type, one blue. All colours sit at the top of `styles/main.css`.
- Large words step through three depths of that blue (`--tone-1`, `--tone-2`, `--tone-3`): the four lines of the Philosophy, the second words in Gaps, and Measure, Build, Test.
- Other colours appear only inside figures, where they mean something: red = reflex or off target, green = sense or on target, amber = EMG, violet = force.
- One typeface (Inter). One word per section title. Short sentences.
- People are pale, softly lit mannequins with real proportions; where it helps, the real anatomy shows through. The small traveller in Journey is the exception.
- The movement loop sits in a dark room, so that signals can glow.

## 2. Motion

- Every movement explains something: the headline grows out of a muscle signal, one dot carries the four lines of the Philosophy, the missing words in Gaps arrive together, and each research figure plays while the page holds it still.
- Dots down the left margin stand for the parts of the page. The part being read is a pill that fills with blue; near the pointer the dots swell and show their names.
- Figures that tell a story in steps (movement loop, tendon tap, muscle teams, low oxygen) move one step per push of the scroll, however strong the push, and each step plays to its end. The steps can be pressed too. Nothing is blocked: a long scroll passes through.
- The movement loop ends as a map: six points on the body, one for each study, and six links.
- With "reduce motion" switched on, everything is shown finished and nothing moves.
- Without scripts the headline and the main text are still there.

## 3. Buttons and links

- Filled blue: the one main action (CV). Outlined: a second action (Email), which opens over its neighbours in the same row and closes at the same calm pace. Underlined text: leads to another site.
- A white pill on a pale blue track: one choice out of a few (depths, steps, Pictures or List).

## 4. Publications

- Every paper and patent has a picture that a stranger can read, one plain sentence, then the reference. A grid on a computer, a strip to swipe on a phone, or a list. The switch between them carries every picture from its card to its row and back.

## 5. Content

- All academic content lives in `data/profile.js` and feeds both the page and the machine-readable version. No build step.
