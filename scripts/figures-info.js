/**
 * What each moving figure is: size, caption and source. Light enough to load
 * with the page; the drawings themselves load after.
 * pin: how far the reader scrolls, in vh, while the figure stays in place.
 */
export const FIG_INFO = {
  'res-spasticity': [
    {
      scene: 'tap',
      box: [560, 644],
      pin: 190,
      label:
        'A seated person with the right forearm in a cast. Just past the end of the cast, in the elbow crease, the thin tip of a motorized tapper presses on the biceps tendon, a little deeper each time, then taps. At shallow depths nothing happens. From 13.8 mm the signal travels through the nerve to the spinal cord and back, the biceps contracts and pushes the tapper back. The recording shows each small tap and, after it, the larger reflex.',
      caption:
        'In the elbow crease, a thin tip presses on the biceps tendon, deeper each time, then taps. Once it is deep enough, the spinal cord answers and the muscle pushes back. Traces are schematic.',
      refs: [
        ['Yang et al. 2026, Fig. 1', 'https://doi.org/10.1109/TNSRE.2026.3705277'],
        ['Bae et al. 2025, Fig. 3', 'https://doi.org/10.3389/fstro.2025.1534600'],
      ],
    },
    {
      scene: 'depth',
      box: [560, 566],
      pin: 130,
      live: true,
      label:
        'Depth at which the stretch reflex begins in one stroke survivor: 13.8 mm before 4 mg of cyproheptadine, 17.8 mm at 2 hours, 17.6 at 4 hours and 17.7 at 6 hours. Below, the clinical test: a clinician holds the elbow and the wrist, snaps the arm straight and feels where it catches. That score, judged by hand, stays at 3 throughout.',
      caption:
        'A shallow number means the muscle is on edge. One 4 mg dose of cyproheptadine calmed it for hours; the clinical score (Modified Ashworth Scale) did not notice. One stroke survivor.',
      refs: [['Bae et al. 2025, Table 1', 'https://doi.org/10.3389/fstro.2025.1534600']],
    },
  ],
  'res-directional-emg': [
    {
      scene: 'direction',
      box: [480, 476],
      pin: 120,
      label:
        'A person seen from the front, pushing a fist toward the viewer in eight directions. Mean angular error in eight stroke survivors: inward 8.8 degrees, 45 degrees 7.6, up 17.8, 135 degrees 24.5, outward 46.6, 225 degrees 21.8, down 24.3, 315 degrees 11.8.',
      caption: 'Rings are the targets. Fans show how far off the pushes were, on average, in eight stroke survivors. Arrows are examples.',
      refs: [['Bae et al. 2026, Fig. 4', 'https://doi.org/10.1186/s12984-026-02165-6']],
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
      box: [560, 626],
      pin: 170,
      label:
        'A seated person wears a VR headset with a brain-imaging cap and a buzzer on the wrist. In the virtual room, hand-shaped targets fly toward the player’s hands. With the wrong gesture the target sails past and nothing happens. With the matching gesture (open hand in red, medium wrap in blue, lateral pinch in green) the hand takes the target’s color, the target bursts into cubes and the wrist buzzes. Below, three views of the brain show where oxygen-rich blood rose: over both sensorimotor and sensory association areas and over the right prefrontal and premotor cortex.',
      caption:
        'Match the gesture and the target bursts. Brain maps are redrawn after Fig. 4a: where oxygen-rich blood rose during play, on average, in 11 healthy participants.',
      refs: [['Bae & Park 2023, Figs. 1, 2 and 4', 'https://doi.org/10.1109/TNSRE.2023.3312336']],
    },
  ],
  'res-cortical': [
    {
      scene: 'speed',
      box: [560, 668],
      pin: 110,
      live: true,
      label:
        'A robot moves a wrist up and down at 0.25, 0.75 and 0.5 hertz. The oxy-hemoglobin change in the left sensorimotor cortex is 0.0001 at 0.25 hertz, 0.0037 at 0.5 hertz and 0.0004 at 0.75 hertz.',
      caption:
        'The robot moves the wrist at three real speeds. The left sensorimotor cortex answers most at 0.5 Hz, neither the slowest nor the fastest. Mean ± SE, 23 healthy participants.',
      refs: [['Bae et al. 2017, Figs. 1 and 3', 'https://doi.org/10.3389/fnhum.2017.00194']],
    },
  ],
};
