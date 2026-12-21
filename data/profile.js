/**
 * ============================================================================
 * SINGLE SOURCE OF TRUTH — Sungjin Bae, Ph.D. (sonjin1128.github.io)
 * ============================================================================
 * 이 파일 1곳만 수정하고 GitHub에서 저장(Commit)하면 약 30초~1분 뒤
 * Human 웹페이지와 Machine 모드(Markdown / BibTeX / JSON)가 동시에 업데이트됩니다!
 *
 * [연구 데모 영상/GIF 추가 방법]
 *   1) assets/media/ 폴더에 영상(.mp4) 또는 GIF를 업로드합니다.
 *   2) 아래 researchPillars에서 해당 연구 항목에
 *      mediaSrc: 'assets/media/파일명.mp4' 한 줄을 추가하면 기본 다이어그램 대신 영상이 자동 표시됩니다.
 *
 * [신규 Ongoing 그랜트 추가 방법]
 *   아래 grants 배열 맨 위에 status: 'Ongoing' 항목을 추가하면 자동으로 상단에 표시됩니다.
 */

const SCHOLAR_URL = 'https://scholar.google.com/citations?user=eL3KB-MAAAAJ&hl=en';

export const PROFILE = {
  name: 'Sungjin Bae',
  credentials: 'Ph.D.',
  fullTitle: 'Sungjin Bae, Ph.D.',
  handle: 'sonjin1128',
  domain: 'https://sonjin1128.github.io',
  role: 'Postdoctoral Scholar',
  affiliation: 'Northwestern University & Shirley Ryan AbilityLab',
  department: 'Department of Physical Medicine and Rehabilitation',
  location: 'Chicago, IL, USA',
  email: 'sungjin.bae@northwestern.edu',
  orcid: '0000-0003-1732-8507',
  orcidUrl: 'https://orcid.org/0000-0003-1732-8507',
  scholarUrl: SCHOLAR_URL,
  linkedinUrl: 'https://www.linkedin.com/in/sungjin-bae-778749102/',
  githubUrl: 'https://github.com/sonjin1128',
  cvPdfPath: 'assets/Sungjin-Bae-CV.pdf',
  profileImagePath: 'assets/images/profile.jpg',
  lastUpdated: '2026-11',

  heroHeadline: {
    line1: 'Measuring spasticity and',
    line2Prefix: 'motor control ',
    line2Accent: 'after stroke',
    line2Suffix: '.',
  },
  heroSubtitle:
    'Integrating rehabilitation engineering, motor neurophysiology, and multimodal sensing to turn post-stroke motor impairment into quantitative, individualized recovery.',

  philosophyLines: [
    {
      text: 'Conventional clinical scales miss subtle, time-varying neural change.',
    },
    {
      text: 'I build controlled mechanical stimulation, robotics, and multimodal sensors',
    },
    {
      text: 'to measure post-stroke physiology with ',
      accent: 'sub-millimeter clarity',
      suffix: ',',
    },
    {
      text: 'connecting mechanism-informed assessment to ',
      accent: 'individualized rehabilitation',
      suffix: '.',
    },
  ],

  bioParagraphs: [
    'My research integrates rehabilitation engineering, motor neurophysiology, and quantitative assessment of movement impairment after stroke. I develop and evaluate technologies that connect mechanical and physiological measurements with clinically meaningful rehabilitation questions across upper-limb robotics, electromyography (EMG), functional near-infrared spectroscopy (fNIRS), immersive virtual reality, and ultrasound-informed spasticity assessment.',
    'During doctoral training at DGIST, I designed patented modular upper-limb rehabilitation mechanisms and investigated how robotic movement parameters shape cortical activation. At KAIST, I extended this work to immersive VR rehabilitation with multisensory vibrotactile feedback. At Northwestern University and Shirley Ryan AbilityLab, I focus on quantifying impaired motor control and reflex excitability with Dr. William Z. Rymer—aiming to bridge mechanism-informed diagnostics with individualized rehabilitation technologies.',
  ],

  researchPillars: [
    {
      id: 'res-spasticity',
      code: 'MOD-01',
      shortLabel: 'Spasticity Assessment',
      period: '2023 — PRESENT',
      institution: 'Northwestern Univ. & Shirley Ryan AbilityLab',
      title: 'Quantitative assessment of spasticity & treatment response',
      summary:
        'A computer-controlled tendon-tapping framework that varies indentation depth while recording reaction force, surface EMG, and B-mode ultrasound tendon-to-bone displacement. Demonstrated stretch reflex threshold tracking after cyproheptadine administration even when clinical MAS grades remained unchanged.',
      contributions:
        'Protocol development, human-subject testing, biosignal processing, statistical analysis, and manuscript preparation.',
      specs: {
        Modalities: 'LinMot® Tapper · Force · sEMG · Ultrasound',
        Biomarker: 'Stretch Reflex Threshold (SRT)',
        Intervention: 'Cyproheptadine & 3D Force Vectors',
        Outputs: 'Bae 2025 · Yang 2026 · Kibria 2024',
      },
      diagram: 'spasticity',
      mediaSrc: '',
    },
    {
      id: 'res-directional-emg',
      code: 'MOD-02',
      shortLabel: 'Directional EMG',
      period: '2024 — 2026',
      institution: 'Northwestern Univ. & Shirley Ryan AbilityLab',
      title: 'Direction-specific motor impairment after stroke',
      summary:
        'Combined directional surface EMG with multidirectional isometric force-matching (0°–315°) across graded MVC effort levels. Identified how impairment severity, force magnitude, and task direction interact to form patient-specific vulnerable zones and compensatory coactivation strategies.',
      contributions:
        'Experimental design, directional vector analysis (Index of Focus, angular error), coactivation modeling, and first-author dissemination.',
      specs: {
        Task: '8-Direction Isometric Force (0°–315°)',
        Metrics: 'Index of Focus (IOF) · Angular Error',
        Target: 'Patient-Specific Vulnerable Zones',
        Output: 'Bae et al. (2026) · JNER',
      },
      diagram: 'directional-emg',
      mediaSrc: '',
    },
    {
      id: 'res-vr-rehab',
      code: 'MOD-03',
      shortLabel: 'Immersive VR Rehab',
      period: '2021 — 2023',
      institution: 'KAIST · Mechanical Engineering',
      title: 'Immersive rehabilitation with multisensory feedback',
      summary:
        'Developed a gesture-controlled immersive VR hand rehabilitation system pairing rhythm gameplay with synchronized vibrotactile feedback. An fNIRS pilot study confirmed coordinated engagement across motor, multisensory, and attention cortical networks.',
      contributions:
        'System architecture, VR software & haptic hardware integration, human-subject protocol, fNIRS neuroimaging analysis, and publication.',
      specs: {
        Platform: 'VR HMD · Hand Tracking · Vibrotactile',
        Neuroimaging: 'Multichannel fNIRS (Oxy-Hb)',
        Objective: 'Active Engagement & Motor Plasticity',
        Output: 'Bae & Park (2023) · IEEE TNSRE',
      },
      diagram: 'vr-rehab',
      mediaSrc: '',
    },
    {
      id: 'res-exoskeleton',
      code: 'MOD-04',
      shortLabel: 'Upper-Limb Robotics',
      period: '2013 — 2021',
      institution: 'DGIST · Robotics Engineering',
      title: 'Neurophysiology-informed upper-limb exoskeletons',
      summary:
        'Designed patented modular hand, elbow, and shoulder rehabilitation robots delivering multiple therapeutic movement modes with a single actuator. Grounded robotic passive therapy parameters in fNIRS cortical activation speed and test-retest reliability studies.',
      contributions:
        'Mechanical design, actuator & torque control, fNIRS biosignal acquisition, clinical experimentation, and Korean patent filings.',
      specs: {
        Hardware: 'Single-Actuator Modular Exoskeletons',
        Neuroscience: 'fNIRS Speed Tuning & Test-Retest ICC',
        Patents: 'KR 10-1866253 · KR 10-2084168',
        Outputs: 'Bae 2020 · Bae 2017 · Lee 2017',
      },
      diagram: 'exoskeleton',
      mediaSrc: '',
    },
  ],

  publications: [
    {
      id: 'pub-bae-2026-jner',
      year: '2026',
      type: 'journal',
      title:
        'Directional EMG patterns reveal impairment-related disruptions in upper-limb force control after stroke',
      authors: 'Bae S, Park HS, Park JH, Rymer WZ',
      venue: 'Journal of NeuroEngineering and Rehabilitation',
      details: 'Published October 8, 2026',
      authorshipBadge: 'First Author',
      doi: '10.1186/s12984-026-02165-6',
      scholarUrl: SCHOLAR_URL,
      bibtex: `@article{bae2026directional,
  author  = {Bae, Sungjin and Park, Hyung-Soon and Park, Jeong-Ho and Rymer, William Z.},
  title   = {Directional EMG patterns reveal impairment-related disruptions in upper-limb force control after stroke},
  journal = {Journal of NeuroEngineering and Rehabilitation},
  year    = {2026},
  doi     = {10.1186/s12984-026-02165-6}
}`,
    },
    {
      id: 'pub-yang-2026-tnsre',
      year: '2026',
      type: 'journal',
      title:
        'Ultrasound-Derived Stretch Reflex Threshold Estimation Using Tendon-to-Bone Distance During Tendon Tapping in Post-Stroke Spasticity',
      authors: 'Yang S, Chardon MK, Nazari V, Song Z, Zheng Y, Bae S, Rymer WZ',
      venue: 'IEEE Transactions on Neural Systems and Rehabilitation Engineering',
      details: '34:3108–3118',
      authorshipBadge: 'Co-Corresponding Author',
      doi: '10.1109/TNSRE.2026.3705277',
      pmid: '42329926',
      pmcid: 'PMC13401269',
      scholarUrl: SCHOLAR_URL,
      bibtex: `@article{yang2026ultrasound,
  author  = {Yang, Seongyeon and Chardon, Matthieu K. and Nazari, Vahid and Song, Z. and Zheng, Y. and Bae, Sungjin and Rymer, William Z.},
  title   = {Ultrasound-Derived Stretch Reflex Threshold Estimation Using Tendon-to-Bone Distance During Tendon Tapping in Post-Stroke Spasticity},
  journal = {IEEE Transactions on Neural Systems and Rehabilitation Engineering},
  year    = {2026},
  volume  = {34},
  pages   = {3108--3118},
  doi     = {10.1109/TNSRE.2026.3705277}
}`,
    },
    {
      id: 'pub-bae-2025-stroke',
      year: '2025',
      type: 'journal',
      title:
        'Tracking spasticity dynamics in hemiparetic stroke survivors following cyproheptadine administration: a pilot study using controlled varying tendon indentation depths',
      authors: 'Bae S, Chardon MK, Roth EJ, Rymer WZ, Suresh NL',
      venue: 'Frontiers in Stroke',
      details: '4:1534600',
      authorshipBadge: 'First Author',
      doi: '10.3389/fstro.2025.1534600',
      pmid: '41541855',
      pmcid: 'PMC12802599',
      scholarUrl: SCHOLAR_URL,
      bibtex: `@article{bae2025tracking,
  author  = {Bae, Sungjin and Chardon, Matthieu K. and Roth, Elliot J. and Rymer, William Z. and Suresh, Nina L.},
  title   = {Tracking spasticity dynamics in hemiparetic stroke survivors following cyproheptadine administration: a pilot study using controlled varying tendon indentation depths},
  journal = {Frontiers in Stroke},
  year    = {2025},
  volume  = {4},
  pages   = {1534600},
  doi     = {10.3389/fstro.2025.1534600}
}`,
    },
    {
      id: 'pub-kibria-2024-ismr',
      year: '2024',
      type: 'conference',
      title: 'Characterizing 3D Force Vectors to Improve the Assessment of Spasticity',
      authors: 'Kibria Z, Bae S, Chandra S, Chardon MK, Rymer WZ, Suresh NL',
      venue: 'IEEE International Symposium on Medical Robotics (ISMR)',
      details: 'IEEE',
      doi: '10.1109/ISMR63436.2024.10585919',
      scholarUrl: SCHOLAR_URL,
      bibtex: `@inproceedings{kibria2024characterizing,
  author    = {Kibria, Z. and Bae, Sungjin and Chandra, S. and Chardon, Matthieu K. and Rymer, William Z. and Suresh, Nina L.},
  title     = {Characterizing 3D Force Vectors to Improve the Assessment of Spasticity},
  booktitle = {2024 International Symposium on Medical Robotics (ISMR)},
  year      = {2024},
  publisher = {IEEE},
  doi       = {10.1109/ISMR63436.2024.10585919}
}`,
    },
    {
      id: 'pub-bae-2023-tnsre',
      year: '2023',
      type: 'journal',
      title:
        'Development of Immersive Virtual Reality-Based Hand Rehabilitation System Using a Gesture-Controlled Rhythm Game With Vibrotactile Feedback: An fNIRS Pilot Study',
      authors: 'Bae S, Park HS',
      venue: 'IEEE Transactions on Neural Systems and Rehabilitation Engineering',
      details: '31:3732–3743',
      authorshipBadge: 'First Author',
      doi: '10.1109/TNSRE.2023.3312336',
      pmid: '37669214',
      scholarUrl: SCHOLAR_URL,
      bibtex: `@article{bae2023development,
  author  = {Bae, Sungjin and Park, Hyung-Soon},
  title   = {Development of Immersive Virtual Reality-Based Hand Rehabilitation System Using a Gesture-Controlled Rhythm Game With Vibrotactile Feedback: An fNIRS Pilot Study},
  journal = {IEEE Transactions on Neural Systems and Rehabilitation Engineering},
  year    = {2023},
  volume  = {31},
  pages   = {3732--3743},
  doi     = {10.1109/TNSRE.2023.3312336}
}`,
    },
    {
      id: 'pub-bae-2020-brainbehav',
      year: '2020',
      type: 'journal',
      title:
        'There is no test-retest reliability of brain activation induced by robotic passive hand movement: A functional NIRS study',
      authors: 'Bae SJ, Lee YH, Chang PH',
      venue: 'Brain and Behavior',
      details: '10(10):e01788',
      authorshipBadge: 'First Author',
      doi: '10.1002/brb3.1788',
      pmid: '32794359',
      pmcid: 'PMC7559614',
      scholarUrl: SCHOLAR_URL,
      bibtex: `@article{bae2020testretest,
  author  = {Bae, Sungjin and Lee, Yonghee and Chang, Pyung-Hun},
  title   = {There is no test-retest reliability of brain activation induced by robotic passive hand movement: A functional NIRS study},
  journal = {Brain and Behavior},
  year    = {2020},
  volume  = {10},
  number  = {10},
  pages   = {e01788},
  doi     = {10.1002/brb3.1788}
}`,
    },
    {
      id: 'pat-shoulder-2020',
      year: '2020',
      type: 'patent',
      title: 'Robot for Shoulder Rehabilitation',
      authors: 'Bae SJ, Chang PH',
      venue: 'Republic of Korea Patent',
      details: 'Reg. No. 10-2084168 · Granted Feb 26, 2020 · Assignee: DGIST',
      authorshipBadge: 'Lead Inventor',
      patentNo: 'KR 10-2084168',
      grantedDate: '2020-02-26',
      assignee: 'DGIST',
      scholarUrl: SCHOLAR_URL,
      bibtex: `@misc{bae2020shoulderpatent,
  author = {Bae, Sungjin and Chang, Pyung-Hun},
  title  = {Robot for Shoulder Rehabilitation},
  year   = {2020},
  note   = {Republic of Korea Patent No. 10-2084168, Granted February 26, 2020, Assignee: DGIST}
}`,
    },
    {
      id: 'pat-hand-2018',
      year: '2018',
      type: 'patent',
      title: 'Hand Rehabilitation Robot',
      authors: 'Bae SJ, Chang PH, Erkin G',
      venue: 'Republic of Korea Patent',
      details: 'Reg. No. 10-1866253 · Granted Jun 4, 2018 · Assignee: DGIST',
      authorshipBadge: 'Lead Inventor',
      patentNo: 'KR 10-1866253',
      grantedDate: '2018-06-04',
      assignee: 'DGIST',
      scholarUrl: SCHOLAR_URL,
      bibtex: `@misc{bae2018handpatent,
  author = {Bae, Sungjin and Chang, Pyung-Hun and Erkin, G.},
  title  = {Hand Rehabilitation Robot},
  year   = {2018},
  note   = {Republic of Korea Patent No. 10-1866253, Granted June 4, 2018, Assignee: DGIST}
}`,
    },
    {
      id: 'pub-bae-2017-fnhum',
      year: '2017',
      type: 'journal',
      title:
        'The Optimal Speed for Cortical Activation of Passive Wrist Movements Performed by a Rehabilitation Robot: A Functional NIRS Study',
      authors: 'Bae SJ, Jang SH, Seo JP, Chang PH',
      venue: 'Frontiers in Human Neuroscience',
      details: '11:194',
      authorshipBadge: 'First Author',
      doi: '10.3389/fnhum.2017.00194',
      pmcid: 'PMC5398011',
      scholarUrl: SCHOLAR_URL,
      bibtex: `@article{bae2017optimal,
  author  = {Bae, Sungjin and Jang, Sung Ho and Seo, Jeong Pyo and Chang, Pyung-Hun},
  title   = {The Optimal Speed for Cortical Activation of Passive Wrist Movements Performed by a Rehabilitation Robot: A Functional NIRS Study},
  journal = {Frontiers in Human Neuroscience},
  year    = {2017},
  volume  = {11},
  pages   = {194},
  doi     = {10.3389/fnhum.2017.00194}
}`,
    },
    {
      id: 'pub-lee-2017-icorr',
      year: '2017',
      type: 'conference',
      title:
        'Design of a clinically relevant upper-limb exoskeleton robot for stroke patients with spasticity',
      authors: 'Lee DJ, Bae SJ, Jang SH, Chang PH',
      venue: 'IEEE International Conference on Rehabilitation Robotics (ICORR)',
      details: 'pp. 622–627',
      doi: '10.1109/ICORR.2017.8009317',
      pmid: '28813889',
      scholarUrl: SCHOLAR_URL,
      bibtex: `@inproceedings{lee2017design,
  author    = {Lee, Dong Jin and Bae, Sungjin and Jang, Sung Ho and Chang, Pyung-Hun},
  title     = {Design of a clinically relevant upper-limb exoskeleton robot for stroke patients with spasticity},
  booktitle = {2017 International Conference on Rehabilitation Robotics (ICORR)},
  year      = {2017},
  pages     = {622--627},
  publisher = {IEEE},
  doi       = {10.1109/ICORR.2017.8009317}
}`,
    },
    {
      id: 'pub-bae-2017-icorr',
      year: '2017',
      type: 'conference',
      title:
        'A pilot study on the optimal speeds for passive wrist movements by a rehabilitation robot of stroke patients: a functional NIRS study',
      authors: 'Bae SJ, Jang SH, Seo JP, Chang PH',
      venue: 'IEEE International Conference on Rehabilitation Robotics (ICORR)',
      details: 'pp. 7–12',
      authorshipBadge: 'First Author',
      doi: '10.1109/ICORR.2017.8009213',
      pmid: '28813785',
      scholarUrl: SCHOLAR_URL,
      bibtex: `@inproceedings{bae2017pilot,
  author    = {Bae, Sungjin and Jang, Sung Ho and Seo, Jeong Pyo and Chang, Pyung-Hun},
  title     = {A pilot study on the optimal speeds for passive wrist movements by a rehabilitation robot of stroke patients: a functional NIRS study},
  booktitle = {2017 International Conference on Rehabilitation Robotics (ICORR)},
  year      = {2017},
  pages     = {7--12},
  publisher = {IEEE},
  doi       = {10.1109/ICORR.2017.8009213}
}`,
    },
  ],

  /**
   * Research Support reconciled to current date (Nov 2026).
   * All grants from the 2024–2025 PVA biosketches ended by Sept 2024 and are
   * listed as Completed. Add any newly awarded active grant with status: 'Ongoing'.
   */
  grants: [
    {
      id: 'grant-khidi-pi',
      status: 'Completed',
      period: '09/2022 — 02/2024',
      agency: 'Ministry of Health and Welfare, Republic of Korea (KHIDI)',
      program: 'K-Medi Convergence Talent Development Program',
      grantId: 'HI22C1927 · IRIS RS-2022-KH130899',
      title:
        'Evaluation of the Effects of Intermittent Hypoxia Rehabilitation in Stroke Survivors Using Robotic Devices',
      pi: 'Sungjin Bae',
      role: 'Principal Investigator',
      host: 'KAIST',
      summary:
        'Systematically quantified upper-limb functional recovery in stroke survivors undergoing acute intermittent hypoxia using robotic assessment to inform data-driven therapy protocol adjustments.',
    },
    {
      id: 'grant-nidilrr-stars',
      status: 'Completed',
      period: '11/2021 — 09/2024',
      agency:
        'National Institute on Disability, Independent Living, and Rehabilitation Research (NIDILRR)',
      title: 'Sensor Technology Applied to Rehabilitation in Stroke (STARS)',
      pi: 'William Z. Rymer',
      role: 'Co-Investigator',
      host: 'Northwestern University & Shirley Ryan AbilityLab',
      summary:
        'Developed and validated clinically usable sensor technologies to expand clinicians’ ability to measure post-stroke motor impairment objectively.',
    },
    {
      id: 'grant-nih-aih',
      status: 'Completed',
      period: '09/2022 — 08/2024',
      agency: 'National Institutes of Health (NIH)',
      title: 'Novel Actions of Acute Intermittent Hypoxia in Hemispheric Stroke',
      pi: 'William Z. Rymer',
      role: 'Co-Investigator',
      host: 'Northwestern University & Shirley Ryan AbilityLab',
      summary:
        'Investigated Acute Intermittent Hypoxia (AIH) as a therapeutic intervention in stroke survivors, using robotic systems to quantify motor outcomes pre- and post-intervention.',
    },
    {
      id: 'grant-nrf-renew',
      status: 'Completed',
      period: '05/2019 — 11/2023',
      agency: 'National Research Foundation of Korea (NRF)',
      title: 'RENEW: Rehabilitation Engineering for Neurological Disorders Worldwide',
      pi: 'Hyung-Soon Park',
      role: 'Co-Investigator',
      host: 'KAIST',
      summary:
        'Studied post-stroke motor and sensory recovery mechanisms to create personalized upper-limb rehabilitation systems improving patient quality of life.',
    },
    {
      id: 'grant-msit-foot',
      status: 'Completed',
      period: '07/2022 — 06/2023',
      agency: 'Ministry of Science and ICT, Republic of Korea',
      title: 'Development of Hybrid Therapy Device for the Treatment of Foot Diseases',
      pi: 'Hyung-Soon Park',
      role: 'Co-Investigator',
      host: 'KAIST',
      summary:
        'Engineered a hybrid therapeutic device integrating mechanical foot stretching and high-frequency heat therapy for preventing and managing chronic foot disorders causing plantar pain.',
    },
    {
      id: 'grant-msit-brainmap',
      status: 'Completed',
      period: '01/2010 — 12/2019',
      agency: 'Ministry of Science and ICT, Republic of Korea',
      title: 'Robotic Rehabilitation Based on Brain Mapping',
      pi: 'Pyung-Hun Chang',
      role: 'Co-Investigator',
      host: 'DGIST',
      summary:
        'Developed upper-limb rehabilitation robots grounded in neuroplasticity and brain mapping to establish clinical efficacy and optimal robotic therapy conditions.',
    },
  ],

  education: [
    {
      year: '2020',
      degree: 'Ph.D., Robotics Engineering',
      institution: 'Daegu Gyeongbuk Institute of Science and Technology (DGIST)',
      location: 'South Korea',
    },
    {
      year: '2013',
      degree: 'M.S., Engineering Science and Bioengineering',
      institution: 'Osaka University',
      location: 'Japan',
    },
    {
      year: '2011',
      degree: 'B.S., Robotics Engineering',
      institution: 'Ritsumeikan University',
      location: 'Japan',
    },
  ],

  appointments: [
    {
      period: '03/2023 — PRESENT',
      role: 'Postdoctoral Scholar',
      institution: 'Northwestern University & Shirley Ryan AbilityLab',
      department: 'Physical Medicine and Rehabilitation',
      location: 'Chicago, IL, USA',
    },
    {
      period: '03/2021 — 02/2023',
      role: 'Postdoctoral Researcher',
      institution: 'KAIST',
      department: 'Mechanical Engineering',
      location: 'South Korea',
    },
    {
      period: '09/2020 — 02/2021',
      role: 'Postdoctoral Researcher',
      institution: 'DGIST',
      department: 'Robotics Engineering',
      location: 'South Korea',
    },
    {
      period: '2015 — 2019',
      role: 'Research Assistant',
      institution: 'DGIST',
      department: 'Robotics Engineering',
      location: 'South Korea',
    },
  ],

  honors: [
    {
      period: '2022',
      title: 'Best Paper Award',
      organization: 'Bioengineering Division, Korean Society of Mechanical Engineers (KSME)',
    },
    {
      period: '2010 — 2013',
      title: 'Monbukagakusho (MEXT) Scholarship',
      organization: 'Ministry of Education, Culture, Sports, Science and Technology (Japan)',
      note: 'Full tuition scholarship',
    },
  ],

  methods: [
    {
      category: 'Rehabilitation Robotics',
      items: [
        'Modular upper-limb mechanisms',
        'Mechanical design',
        'Control implementation',
        'Human-device interaction',
      ],
    },
    {
      category: 'Multimodal Measurement',
      items: [
        'Surface EMG (sEMG)',
        'Force & torque sensing',
        'fNIRS neuroimaging',
        'Ultrasound musculotendon imaging',
      ],
    },
    {
      category: 'Human-Subject Research',
      items: [
        'Clinical protocol design',
        'Stroke survivor assessment',
        'Quantitative motor control & spasticity',
        'Biosignal & statistical analysis',
      ],
    },
    {
      category: 'Interactive Rehabilitation',
      items: [
        'Immersive Virtual Reality',
        'Gesture-based interaction',
        'Vibrotactile feedback',
        'Hardware-software integration',
      ],
    },
  ],

  contactMessage:
    'Open to faculty inquiries, interdisciplinary research collaborations, invited talks, and conversations across rehabilitation robotics, neurophysiology, and clinical translation.',
};
