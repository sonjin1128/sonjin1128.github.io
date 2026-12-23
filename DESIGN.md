# DESIGN.md — sonjin1128.github.io

> How the site looks and why. Audience: faculty search committees, collaborators and curious readers.

## 1. Look

- White page, black type, one blue. All colours sit at the top of `styles/main.css`.
- Large words step through three depths of that blue (`--tone-1`, `--tone-2`, `--tone-3`): the four lines of the Philosophy, the second words in Gaps, and Measure, Build, Test.
- Red and green appear only inside figures, where they mean something: red = reflex or off target, green = sense or on target.
- One typeface (Inter). One word per section title. Short sentences.
- People are plain, pale mannequins without faces. The small traveller in Journey is the exception.

## 2. Motion

- Every movement explains something: the headline grows out of a muscle signal, one dot carries the four lines of the Philosophy, the missing words in Gaps arrive together, and each research figure plays while the page holds it still.
- With "reduce motion" switched on, everything is shown finished and nothing moves.
- Without scripts the headline and the main text are still there.

## 3. Buttons and links

- Filled blue: the one main action (CV). Outlined: a second action (Email). Underlined text: leads to another site.

## 4. Content

- All academic content lives in `data/profile.js` and feeds both the page and the machine-readable version. No build step.
