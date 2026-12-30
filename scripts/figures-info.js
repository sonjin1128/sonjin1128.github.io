/**
 * What each moving figure is: size, caption and source. Light enough to load
 * with the page; the drawings themselves load after.
 * pin: how far the reader scrolls, in vh, while the figure stays in place.
 * round: the figure plays by itself instead and keeps nobody waiting. Pairs of
 * [seconds, how far it is then]; 1 is the end of the story, and a round that
 * goes on to 1.1 is back at its start and plays again.
 */
export const FIG_INFO = {
  'res-spasticity': [
    {
      scene: 'tap',
      box: [560, 678],
      pin: 190,
      label:
        'A person with the right forearm in a cast. A linear motor presses its short round tip into the skin of the elbow crease, onto the biceps tendon, at 4, 8, 12, 16 and 20 millimeters, and taps at each depth. A lens follows what happens: the skin and the tendon bend under the tip, then a stretch signal runs into the spinal cord and fills a nerve cell. At 4 and 8 millimeters it is too weak and nothing comes back. From 12 millimeters on the cell fires and the spinal cord answers by itself: first a burst appears in the EMG, the electrical signal of the muscle, and a moment later the muscle jumps and the force sensor behind the tip feels the pull. Both grow at 16 and at 20 millimeters.',
      caption:
        'Each tap goes 4 mm deeper. At 4 and 8 mm nothing comes back; from 12 mm the spinal cord answers and the muscle jumps. Slow motion, schematic signals.',
      refs: [
        ['Chardon 2014, Fig. 1', 'https://doi.org/10.1109/TNSRE.2014.2299753'],
        ['Bae 2025, Figs. 2, 3', 'https://doi.org/10.3389/fstro.2025.1534600'],
      ],
    },
    {
      scene: 'depth',
      box: [560, 616],
      pin: 170,
      label:
        'At each visit the tip presses into the skin of the elbow crease until the reflex fires, and the depth goes into a chart. One stroke survivor: 13.8 mm before 4 mg of cyproheptadine, 17.8 mm at 2 hours, 17.6 at 4 hours and 17.7 at 6 hours. Below, the clinical test done at the same four times: a therapist in blue gloves holds the elbow with one hand and snaps the arm straight with the other until it catches. The score, judged by hand, comes out as 3 every time.',
      caption:
        'A shallow number means the muscle is on edge. One dose of cyproheptadine calmed it for hours; the clinical score (Modified Ashworth Scale) did not notice. One stroke survivor.',
      refs: [['Bae 2025, Table 1', 'https://doi.org/10.3389/fstro.2025.1534600']],
    },
  ],
  'res-directional-emg': [
    {
      scene: 'direction',
      box: [560, 520],
      pin: 120,
      label:
        'A seated person seen from the front, the right wrist held in a fixture and the hand pointing at the viewer. The person pushes in eight directions around the hand. Mean angular error in eight stroke survivors: inward 8.8 degrees, 45 degrees 7.6, up 17.8, 135 degrees 24.5, outward 46.6, 225 degrees 21.8, down 24.3, 315 degrees 11.8.',
      caption: 'Rings are the targets. Fans show how far off the pushes were, on average, in eight stroke survivors. Arrows are examples.',
      refs: [['Bae 2026, Fig. 4', 'https://doi.org/10.1186/s12984-026-02165-6']],
    },
    {
      scene: 'teams',
      box: [560, 558],
      pin: 120,
      label:
        'The arm affected by the stroke, seen from the side, with the eight muscles that were recorded on it: side, rear and front shoulder, chest, biceps, forearm and two parts of the triceps. A small person beside it shows which arm this is, and a blue arrow shows which way the hand pushes. Lines join muscles that rise and fall together, and muscles joined by lines share a colour: one team. Pushing up, averaged over eight stroke survivors: 8 pairs, one team of six muscles. Pushing outward: 4 pairs in two teams. In one person with a mild stroke: 9 pairs in two teams, biceps, forearm and front shoulder on one side, triceps, side and rear shoulder on the other. In one person with a severe stroke: 3 pairs.',
      caption:
        'Muscles work in teams. A line joins two that rise and fall together; one color, one team. The teams change with the direction, and after a severe stroke few lines are left.',
      refs: [['Bae 2026, Figs. 7, 8', 'https://doi.org/10.1186/s12984-026-02165-6']],
    },
  ],
  'res-exoskeleton': [
    {
      film: 'hand-robot',
      seconds: 23,
      label:
        'Film without sound. The parts of the hand robot float in the air and come together one after another. Then the housing fades: the motor turns a wheel and nothing else moves. A gold gear slides in from left to right, its teeth meet the wheel, and the four fingers bend and stretch. It slides out and they stop. Seen from the front, a second gold gear turns alone beside a wheel that stands still, slides in from left to right, and the thumb moves. With both gears in, the fingers and the thumb move together. A small white arrow shows each time which way a gear slides.',
      caption: 'The hand robot, from parts to a pinch. A gold gear slides in, and the motor moves the fingers, the thumb or both. Brown holds the hand.',
      refs: [['Patent KR 10\u20111866253', 'https://patents.google.com/patent/KR101866253B1/en?oq=KR101866253']],
    },
    {
      scene: 'hand',
      box: [560, 566],
      round: [[0, 0], [1.4, 0.04], [2.5, 0.1], [7.2, 0.34], [9.2, 0.48], [13.8, 0.7], [15.5, 0.82], [20.9, 1], [22.3, 1.1]],
      label:
        'Hand rehabilitation robot with a hand strapped in, seen first from the side, then from the front. One motor turns one shaft. Sliding the left gear in bends the four fingers, sliding the right gear in moves the thumb, and sliding both in makes a pinch.',
      caption: 'One motor, two linkages. Sliding a gear in picks what moves: four fingers, the thumb, or both. Modeled from the patent drawings.',
      refs: [['Patent KR 10\u20111866253', 'https://patents.google.com/patent/KR101866253B1/en?oq=KR101866253']],
    },
    {
      film: 'shoulder-robot',
      seconds: 19,
      label:
        'Film without sound. The parts of the shoulder robot float in the air and come together one after another. A linkage raises and lowers the arm. Then a gold clutch slides over from left to right, a small white arrow shows the way, and the same motor turns a crank once all the way round: the arm slides forward, then all the way back.',
      caption: 'The shoulder robot. Black is the motor, gold the clutch, brown holds the arm.',
      refs: [['Patent KR 10\u20112084168', 'https://patents.google.com/patent/KR102084168B1/en']],
    },
    {
      scene: 'shoulder',
      box: [560, 612],
      round: [[0, 0], [2.6, 0.04], [3.6, 0.12], [8.6, 0.46], [9.8, 0.56], [16.7, 1], [17.9, 1.1]],
      label:
        'A person with the right arm in a shoulder rehabilitation robot: a grip for the hand, a cuff for the forearm and a cuff for the upper arm. One motor gives two movements. Through a linkage it raises and lowers the arm. Through a crank turning full circles it slides the arm forward and back.',
      caption:
        'One motor again. A clutch picks the linkage, which raises and lowers the arm, or the crank, which slides it forward and back. Modeled from the patent drawings.',
      refs: [['Patent KR 10\u20112084168', 'https://patents.google.com/patent/KR102084168B1/en']],
    },
  ],
  'res-vr-rehab': [
    {
      scene: 'gestures',
      box: [560, 670],
      round: [[0, 0], [1, 0.1], [7, 0.72], [9, 1]],
      sound: true,
      label:
        'A seated person wears a VR headset with a brain-imaging cap and a buzzer under a band on each wrist, and plays a rhythm game. In the headset, hand-shaped targets come down two lanes on the beat toward two rings where the player’s hands wait. When the gesture matches in time (open hand in red, wrap in blue, pinch in green) the target bursts, a note sounds and that wrist buzzes; the player’s own hands make the same gestures. With a wrong gesture nothing comes back. Below, three views of the brain show the activated areas: over both sensorimotor and sensory association areas and over the right prefrontal and premotor cortex.',
      caption:
        'A rhythm game for the hands: match the gesture on the beat and it bursts, sounds and buzzes on the wrist. Miss, and nothing does. Brain maps: average of 11 healthy people, after Fig. 4a.',
      refs: [['Bae 2023, Figs. 1–4', 'https://doi.org/10.1109/TNSRE.2023.3312336']],
    },
  ],
  'res-aih': [
    {
      scene: 'aih',
      box: [560, 478],
      pin: 130,
      label:
        'Four steps. Breathe: a round blue toy person wears a mask over nose and mouth; a hose leads to a turning wheel, half of it air with 21 percent oxygen, half with 9 percent. The two take turns, one minute each as two stopwatches show, 15 times in 30 minutes, and each keeps its color on the way to the mask. Why, as other studies explain it: sensors in the neck notice the low oxygen, the brainstem answers with serotonin that runs down the spinal cord, and nerve cells there wake up; the command to move gets louder, and the question is whether the stretch reflex gets louder too. Measure: the round tip of the tapper presses into the skin until the reflex fires, before and 90 minutes after; in one person it fired 3.6 millimeters sooner. Result: 90 minutes later 6 of 7 people were more spastic and 4 of 7 were stronger; 3 were both.',
      caption:
        'A pilot study in seven people with chronic stroke. Breathing low-oxygen air made some of them stronger and most of them more spastic, so both have to be measured.',
      refs: [['Mechanism: Vose 2022', 'https://doi.org/10.1016/j.expneurol.2021.113891']],
    },
  ],
  'res-cortical': [
    {
      scene: 'speed',
      box: [560, 692],
      round: [[0, 0], [1, 0.06], [5, 0.3], [5.8, 0.38], [9.8, 0.62], [10.6, 0.7], [14.5, 0.96], [21.5, 1], [23, 1.1]],
      label:
        'A robot moves a wrist up and down at three speeds. At 0.25 hertz and at 0.75 hertz the brain hardly responds; the medium speed, 0.5 hertz, gets the strongest response. The oxy-hemoglobin change in the left sensorimotor cortex is 0.0001 at 0.25 hertz, 0.0037 at 0.5 hertz and 0.0004 at 0.75 hertz.',
      caption:
        'Real speeds. In 23 healthy people the left sensorimotor cortex answered most to the medium one (mean ± SE). In nine stroke survivors the map was strongest at the fast one.',
      refs: [
        ['Bae 2017, Figs. 1, 3', 'https://doi.org/10.3389/fnhum.2017.00194'],
        ['Stroke: Bae 2017', 'https://doi.org/10.1109/ICORR.2017.8009213'],
      ],
    },
  ],
};
