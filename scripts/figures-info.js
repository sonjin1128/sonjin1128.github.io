/**
 * What each moving figure is: size, caption and source. Light enough to load
 * with the page; the drawings themselves (figures.js + data/art.js) load after.
 * pin: extra scroll, in vh, while the figure stays in view.
 */
export const FIG_INFO = {
  'res-spasticity': [
    {
      scene: 'tap',
      box: [480, 500],
      pin: 110,
      label:
        'A motorized tapper presses on the biceps tendon at the elbow of a seated person, a little deeper each time. At shallow depths nothing happens. At 13.8 mm the signal travels to the spinal cord and back, the biceps contracts and pushes the tapper back, which shows in the force and EMG recordings.',
      caption: 'Each press goes deeper, then taps. Deep enough, and the spinal cord answers: the biceps contracts and pushes back. Force and EMG traces are schematic.',
      source: 'Bae et al. 2025, Fig. 1 and 3',
      url: 'https://doi.org/10.3389/fstro.2025.1534600',
    },
    {
      scene: 'depth',
      box: [480, 340],
      label:
        'Depth at which the stretch reflex begins in one stroke survivor: 13.8 mm before cyproheptadine, 17.8 mm at 2 hours, 17.6 at 4 hours and 17.7 at 6 hours. The Modified Ashworth Scale grade stays at 3 throughout.',
      caption: 'Deeper means calmer. After medication the reflex needs a deeper press, a change the clinical score (MAS) does not show. One participant.',
      source: 'Bae et al. 2025, Table 1',
      url: 'https://doi.org/10.3389/fstro.2025.1534600',
    },
  ],
  'res-directional-emg': [
    {
      scene: 'direction',
      box: [480, 430],
      pin: 80,
      label:
        'A person seen from the front with the right arm reaching toward the viewer, pushing in eight directions. Mean angular error in eight stroke survivors: inward 8.8 degrees, 45 degrees 7.6, up 17.8, 135 degrees 24.5, outward 46.6, 225 degrees 21.8, down 24.3, 315 degrees 11.8.',
      caption: 'Dashed line: where they were asked to push. Fan: how far off the push was. Mean of eight stroke survivors.',
      source: 'Bae et al. 2026, Fig. 4',
      url: 'https://doi.org/10.1186/s12984-026-02165-6',
    },
  ],
  'res-exoskeleton': [
    {
      scene: 'hand',
      box: [560, 400],
      pin: 70,
      label:
        'Hand rehabilitation robot with a hand strapped in, from the side and from the front. One motor turns one shaft. Sliding the left gear in moves the four fingers, sliding the right gear in moves the thumb, and sliding both in makes a pinch.',
      caption: 'Sliding a gear in or out chooses what the motor moves: four fingers, thumb, or both. Side view, left. Front view, right.',
      source: 'Patent KR 10\u20111866253',
      url: 'https://patents.google.com/patent/KR101866253B1/en?oq=KR101866253',
    },
    {
      scene: 'shoulder',
      box: [480, 456],
      pin: 70,
      live: true,
      label:
        'A person with the arm in a shoulder rehabilitation robot, from the side. One drive shaft gives two movements: through a four-bar linkage it raises and lowers the arm, and through a crank turning full circles it slides the arm forward and back, moving the shoulder blade.',
      caption: 'A linkage raises and lowers the arm. A crank on the same shaft slides the arm forward and back, which moves the shoulder blade.',
      source: 'Patent KR 10\u20112084168',
      url: 'https://patents.google.com/patent/KR102084168B1/en',
    },
  ],
  'res-vr-rehab': [
    {
      scene: 'gestures',
      box: [480, 330],
      pin: 70,
      label:
        'Three hand gestures used in the VR game: finger extension in red, medium wrap in blue and lateral pinch in green. When the gesture matches, the hand takes the color of the target, and the target bursts on contact.',
      caption: 'Match the gesture and the hand takes the target’s color. On contact, the target bursts.',
      source: 'Bae & Park 2023, Figs. 1 and 2',
      url: 'https://doi.org/10.1109/TNSRE.2023.3312336',
    },
  ],
  'res-cortical': [
    {
      scene: 'speed',
      box: [480, 520],
      live: true,
      label:
        'Three wrists moved by a robot at 0.25, 0.5 and 0.75 hertz, each above a brain seen from the left. The oxy-hemoglobin change in the left sensorimotor cortex is 0.0001 at 0.25 hertz, 0.0037 at 0.5 hertz and 0.0004 at 0.75 hertz.',
      caption: 'The robot moves each wrist at its real speed. The glow marks the left sensorimotor cortex and follows the measured response. Mean ± SE, 23 healthy participants.',
      source: 'Bae et al. 2017, Fig. 3',
      url: 'https://doi.org/10.3389/fnhum.2017.00194',
    },
  ],
};

/** Scenes in the Gaps rows: viewBox sizes */
export const GAP_BOX = { reach: [250, 200], engage: [250, 200], leave: [430, 200] };
