/**
 * What each moving figure is: size, caption and source. Light enough to load
 * with the page; the drawings themselves load after.
 * pin: how far the reader scrolls, in vh, while the figure stays in place.
 */
export const FIG_INFO = {
  'res-spasticity': [
    {
      scene: 'tap',
      box: [560, 664],
      pin: 190,
      label:
        'A seated person with the right forearm in a cast. A linear motor on a stage presses its thin tip on the biceps tendon in the elbow crease, at 0, 4, 8, 12, 16 and 20 millimeters, and taps at each depth. A stretch signal travels from the muscle up to the spinal cord every time. Up to 12 millimeters nothing comes back. At 16 and 20 millimeters the spinal cord answers, the biceps contracts and pushes the tip back, and a burst appears in the EMG, the electrical signal of the muscle.',
      caption:
        'A linear motor presses its thin tip on the biceps tendon, 4 mm deeper each time, and taps. The spinal cord answers only from 13.8 mm on. Signals are schematic.',
      refs: [
        ['Yang et al. 2026, Fig. 1', 'https://doi.org/10.1109/TNSRE.2026.3705277'],
        ['Bae et al. 2025, Fig. 3', 'https://doi.org/10.3389/fstro.2025.1534600'],
      ],
    },
    {
      scene: 'depth',
      box: [560, 584],
      pin: 130,
      live: true,
      label:
        'Depth at which the stretch reflex begins in one stroke survivor: 13.8 mm before 4 mg of cyproheptadine, 17.8 mm at 2 hours, 17.6 at 4 hours and 17.7 at 6 hours. Below, the clinical test: a therapist in blue gloves holds the elbow with one hand and snaps the arm straight with the other until it catches. That score, judged by hand, stays at 3 throughout.',
      caption:
        'A shallow number means the muscle is on edge. One 4 mg dose of cyproheptadine calmed it for hours; the clinical score (Modified Ashworth Scale) did not notice. One stroke survivor.',
      refs: [['Bae et al. 2025, Table 1', 'https://doi.org/10.3389/fstro.2025.1534600']],
    },
  ],
  'res-directional-emg': [
    {
      scene: 'direction',
      box: [480, 492],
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
        'A seated person wears a VR headset with a brain-imaging cap and a buzzer on the wrist. In the virtual room, hand-shaped targets fly toward the player’s hands. With the wrong gesture the target sails past and nothing happens. With the matching gesture (open hand in red, medium wrap in blue, lateral pinch in green) the hand takes the target’s color, the target bursts into cubes and the wrist buzzes. Below, three views of the brain show the activated areas: over both sensorimotor and sensory association areas and over the right prefrontal and premotor cortex.',
      caption:
        'Match the gesture and the target bursts. Brain maps are redrawn after Fig. 4a: average activation during play in 11 healthy participants.',
      refs: [['Bae & Park 2023, Figs. 1, 2 and 4', 'https://doi.org/10.1109/TNSRE.2023.3312336']],
    },
  ],
  'res-aih': [
    {
      scene: 'aih',
      box: [560, 648],
      pin: 130,
      live: true,
      label:
        'A person breathes through a mask. Air with 9 percent oxygen alternates with room air, 15 short bouts in about 30 minutes. Below, how it may work: signals from the brain reach a motor neuron in the spinal cord, and after the bouts more of them may get through to the muscle. A timeline shows that elbow strength and the stretch reflex are measured before, and 30 and 90 minutes after.',
      caption: 'The protocol of a pilot study in people with chronic stroke, and the idea behind it. Drawn as a sketch; no results shown.',
      refs: [],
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
