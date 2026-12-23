/**
 * What each moving figure is: size, caption and source. Light enough to load
 * with the page; the drawings themselves load after.
 * pin: how far the reader scrolls, in vh, while the figure stays in place.
 */
export const FIG_INFO = {
  'res-spasticity': [
    {
      scene: 'tap',
      box: [560, 726],
      pin: 190,
      label:
        'A seated person with the right forearm in a cast. A linear motor on a stage presses its thin tip on the biceps tendon in the elbow crease, at 0, 4, 8, 12, 16 and 20 millimeters, and taps at each depth. A stretch signal travels from the muscle up to the spinal cord every time. At 0, 4 and 8 millimeters nothing comes back. From 12 millimeters on the spinal cord answers: first a burst appears in the EMG, the electrical signal of the muscle, and a moment later the muscle pulls and the force sensor behind the tip feels the push. Both grow at 16 and at 20 millimeters.',
      caption:
        'The tip presses on the biceps tendon, 4 mm deeper each time, and taps. Deep enough, the spinal cord answers: first the muscle fires, then it pulls. Slow motion, schematic signals.',
      refs: [
        ['Yang 2026, Fig. 1', 'https://doi.org/10.1109/TNSRE.2026.3705277'],
        ['Bae 2025, Figs. 2, 3', 'https://doi.org/10.3389/fstro.2025.1534600'],
      ],
    },
    {
      scene: 'depth',
      box: [560, 624],
      pin: 170,
      label:
        'Depth at which the stretch reflex begins in one stroke survivor: 13.8 mm before 4 mg of cyproheptadine, 17.8 mm at 2 hours, 17.6 at 4 hours and 17.7 at 6 hours. Below, the clinical test done at the same four times: a therapist in blue gloves holds the elbow with one hand and snaps the arm straight with the other until it catches. The score, judged by hand, comes out as 3 every time.',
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
      box: [560, 500],
      pin: 120,
      label:
        'One body, the left half seen from the front, the right half from behind, with eight muscles of the right arm: front, side and rear shoulder, chest, biceps, forearm and two parts of the triceps. Lines join muscles that rise and fall together. Pushing up, averaged over eight stroke survivors: 8 pairs. Pushing outward: 4 pairs. In one person with a mild stroke: 9 pairs in two separate teams, biceps, forearm and front shoulder in front, triceps, side and rear shoulder behind. In one person with a severe stroke: 3 pairs.',
      caption:
        'Muscles work in teams. A line joins two that rise and fall together. The team changes with the direction; after a severe stroke few lines are left.',
      refs: [['Bae 2026, Figs. 7, 8', 'https://doi.org/10.1186/s12984-026-02165-6']],
    },
  ],
  'res-exoskeleton': [
    {
      scene: 'hand',
      box: [560, 566],
      pin: 170,
      live: true,
      label:
        'Hand rehabilitation robot with a hand strapped in, seen first from the side, then from the front. One motor turns one shaft. Sliding the left gear in bends the four fingers, sliding the right gear in moves the thumb, and sliding both in makes a pinch.',
      caption: 'One motor, two linkages. Sliding a gear in picks what moves: four fingers, the thumb, or both. Modeled from the patent drawings.',
      refs: [['Patent KR 10\u20111866253', 'https://patents.google.com/patent/KR101866253B1/en?oq=KR101866253']],
    },
    {
      scene: 'shoulder',
      box: [560, 612],
      pin: 130,
      live: true,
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
      pin: 110,
      live: true,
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
      box: [560, 474],
      pin: 130,
      label:
        'Four steps. Breathe: a person with a mask breathes air with 9 percent oxygen and room air with 21 percent in turn, 15 short dips in about 30 minutes. Why: low oxygen releases serotonin in the spinal cord, and nerve cells there may fire more easily. Measure: in one person the reflex depth is measured before, and 30 and 90 minutes after; the reflex starts 3.6 millimeters sooner. Result: 90 minutes later 6 of 7 people were more spastic and 4 of 7 were stronger; 3 were both.',
      caption:
        'A pilot study in seven people with chronic stroke. Breathing low-oxygen air made some of them stronger and most of them more spastic, so both have to be measured.',
      refs: [],
    },
  ],
  'res-cortical': [
    {
      scene: 'speed',
      box: [560, 692],
      pin: 120,
      live: true,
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
