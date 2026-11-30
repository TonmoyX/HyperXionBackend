/** Initial missions, quizzes, articles, CMS pages, navigation and settings. */

export const MISSIONS = [
  {
    missionCode: 'NASA-M2020', slug: 'perseverance', title: 'Mars 2020 — Perseverance', missionType: 'real_world', organization: 'NASA / JPL-Caltech',
    category: 'Planetary Rover', destination: 'Mars', operationalStatus: 'in_progress', progressPercent: 70, launchDate: '2020-07-30', isFeatured: true, sortOrder: 1,
    summary: 'NASA rover exploring Jezero Crater, seeking signs of ancient microbial life and caching rock samples for future return to Earth.',
    descriptionMd: 'Perseverance landed in Jezero Crater on 18 February 2021. The crater once held a lake fed by a river delta — an environment that could have preserved signs of ancient life.\n\nThe rover carries a sample-caching system and was accompanied by the Ingenuity helicopter, the first aircraft to make powered, controlled flights on another planet.\n\n*Real-world mission operated by NASA. HyperXion presents it for educational purposes.*',
    objectives: ['Characterise the geology and past climate of Jezero Crater', 'Search for biosignatures of ancient microbial life', 'Collect and cache rock and regolith samples', 'Demonstrate technologies for future human exploration (MOXIE oxygen production)'],
    updates: [
      { title: 'Landing in Jezero Crater', summary: 'Perseverance touched down safely using terrain-relative navigation.', updateType: 'milestone', eventDate: '2021-02-18' },
      { title: 'Ingenuity completes first powered flight on Mars', summary: 'The helicopter rose about 3 metres and hovered for 39 seconds.', updateType: 'milestone', eventDate: '2021-04-19' },
    ],
    roadmap: [
      { title: 'Crater floor campaign', status: 'completed', progressPercent: 100, targetDate: '2022-04-01' },
      { title: 'Delta front campaign', status: 'completed', progressPercent: 100, targetDate: '2022-12-31' },
      { title: 'Crater rim exploration', status: 'in_progress', progressPercent: 60 },
    ],
    milestones: [
      { title: 'Launch', status: 'completed', targetDate: '2020-07-30' },
      { title: 'Landing', status: 'completed', targetDate: '2021-02-18' },
      { title: 'First sample cored', status: 'completed', targetDate: '2021-09-01' },
    ],
  },
  {
    missionCode: 'NASA-EC', slug: 'europa-clipper', title: 'Europa Clipper', missionType: 'real_world', organization: 'NASA',
    category: 'Orbiter', destination: 'Europa (Jupiter)', operationalStatus: 'in_progress', progressPercent: 35, launchDate: '2024-10-14', targetCompletionDate: '2034-09-01', isFeatured: true, sortOrder: 2,
    summary: 'NASA spacecraft travelling to Jupiter to investigate whether the ocean beneath Europa\'s ice could support life.',
    descriptionMd: 'Europa Clipper launched on 14 October 2024 and is scheduled to arrive at Jupiter in 2030. It will perform dozens of close flybys of Europa to study its ice shell, ocean and composition.\n\n*Real-world mission operated by NASA. HyperXion presents it for educational purposes.*',
    objectives: ['Measure the thickness of Europa\'s ice shell and its interaction with the ocean', 'Investigate the composition of the ocean and surface', 'Characterise geological activity, including possible plumes'],
    updates: [{ title: 'Launch on Falcon Heavy', summary: 'Europa Clipper began its journey to the Jupiter system.', updateType: 'milestone', eventDate: '2024-10-14' }],
    roadmap: [
      { title: 'Cruise phase with Mars and Earth gravity assists', status: 'in_progress', progressPercent: 40, targetDate: '2030-04-01' },
      { title: 'Jupiter orbit insertion', status: 'planned', progressPercent: 0, targetDate: '2030-04-01' },
      { title: 'Europa flyby science campaign', status: 'planned', progressPercent: 0 },
    ],
    milestones: [
      { title: 'Launch', status: 'completed', targetDate: '2024-10-14' },
      { title: 'Arrival at Jupiter', status: 'planned', targetDate: '2030-04-01' },
    ],
  },
  {
    missionCode: 'NASA-V1', slug: 'voyager-1', title: 'Voyager 1', missionType: 'real_world', organization: 'NASA / JPL-Caltech',
    category: 'Deep Space Probe', destination: 'Interstellar space', operationalStatus: 'in_progress', progressPercent: 95, launchDate: '1977-09-05', sortOrder: 3,
    summary: 'The most distant human-made object, still returning data from interstellar space decades after launch.',
    descriptionMd: 'Voyager 1 flew past Jupiter (1979) and Saturn (1980) before heading out of the Solar System. In August 2012 it became the first spacecraft to enter interstellar space.\n\n*Real-world mission operated by NASA.*',
    objectives: ['Study Jupiter and Saturn and their moons', 'Characterise the heliosphere boundary', 'Measure interstellar space environment'],
    updates: [{ title: 'Voyager 1 enters interstellar space', summary: 'Plasma measurements confirmed the spacecraft had crossed the heliopause.', updateType: 'milestone', eventDate: '2012-08-25' }],
    roadmap: [], milestones: [{ title: 'Jupiter flyby', status: 'completed', targetDate: '1979-03-05' }, { title: 'Saturn flyby', status: 'completed', targetDate: '1980-11-12' }],
  },
  {
    missionCode: 'NASA-AS11', slug: 'apollo-11', title: 'Apollo 11', missionType: 'historical', organization: 'NASA',
    category: 'Crewed Lunar Landing', destination: 'Moon', operationalStatus: 'completed', progressPercent: 100, launchDate: '1969-07-16', completionDate: '1969-07-24', sortOrder: 4,
    summary: 'The first crewed Moon landing: Neil Armstrong and Buzz Aldrin walked on the lunar surface on 20 July 1969.',
    descriptionMd: 'Apollo 11 launched on 16 July 1969. While Michael Collins orbited in the command module Columbia, Neil Armstrong and Buzz Aldrin landed the lunar module Eagle in the Sea of Tranquility. The crew returned safely to Earth on 24 July 1969.\n\n*Historical mission.*',
    objectives: ['Perform a crewed lunar landing and return safely to Earth'],
    updates: [{ title: 'Eagle has landed', summary: 'The lunar module touched down in the Sea of Tranquility.', updateType: 'milestone', eventDate: '1969-07-20' }],
    roadmap: [], milestones: [{ title: 'Launch', status: 'completed', targetDate: '1969-07-16' }, { title: 'Lunar landing', status: 'completed', targetDate: '1969-07-20' }, { title: 'Splashdown', status: 'completed', targetDate: '1969-07-24' }],
  },
  {
    missionCode: 'HX-RELAY-01', slug: 'hx-lunar-data-relay', title: 'HyperXion Lunar Data Relay (Concept)', missionType: 'conceptual', organization: 'HyperXion',
    category: 'Communications', destination: 'Moon', operationalStatus: 'planned', progressPercent: 10, plannedStartDate: '2027-01-01', isFeatured: true, sortOrder: 5,
    summary: 'A conceptual study of a small-satellite relay network to support communications on the lunar far side.',
    descriptionMd: '**Conceptual project.** This is a HyperXion design study, not an operational mission. It explores how a constellation of small relay satellites could provide continuous coverage for far-side science stations.',
    objectives: ['Define relay orbit options', 'Estimate link budgets for far-side coverage', 'Publish an open concept report'],
    updates: [], roadmap: [
      { title: 'Orbit trade study', status: 'in_progress', progressPercent: 30, targetDate: '2027-06-30' },
      { title: 'Link budget analysis', status: 'planned', progressPercent: 0, targetDate: '2027-12-31' },
    ], milestones: [{ title: 'Concept report v1', status: 'planned', targetDate: '2028-03-31' }],
  },
  {
    missionCode: 'HX-EXO-01', slug: 'hx-exoplanet-atmosphere-survey', title: 'Exoplanet Atmosphere Survey (Research Plan)', missionType: 'research_plan', organization: 'HyperXion',
    category: 'Research', destination: 'Exoplanets', operationalStatus: 'planned', progressPercent: 5, sortOrder: 6,
    summary: 'A planned HyperXion research programme to catalogue public exoplanet atmosphere observations for education.',
    descriptionMd: '**Planned research — not operational activity.** HyperXion intends to compile openly published spectroscopy results into an accessible learning resource.',
    objectives: ['Curate public exoplanet atmosphere datasets', 'Produce explainers for students'],
    updates: [], roadmap: [{ title: 'Dataset survey', status: 'planned', progressPercent: 0 }], milestones: [],
  },
] as const;

export const QUIZ_CATEGORIES = [
  { name: 'Solar System Fundamentals', slug: 'solar-system-fundamentals', description: 'Planets, moons and the structure of our Solar System.', sortOrder: 1 },
  { name: 'Planetary Science', slug: 'planetary-science', description: 'Atmospheres, geology and the physics of worlds.', sortOrder: 2 },
  { name: 'Astronomy Basics', slug: 'astronomy-basics', description: 'Stars, light and the night sky.', sortOrder: 3 },
  { name: 'Space Exploration History', slug: 'space-exploration-history', description: 'Milestones of human and robotic exploration.', sortOrder: 4 },
  { name: 'Space Technology', slug: 'space-technology', description: 'Rockets, spacecraft and instruments.', sortOrder: 5 },
];

type Q = { questionTextMd: string; questionType: 'single_choice' | 'multiple_select' | 'true_false'; explanationMd: string; points?: number; options: [string, boolean][] };

export const QUIZZES: { slug: string; title: string; category: string; difficulty: 'beginner' | 'intermediate' | 'advanced'; summary: string; timeLimitSeconds?: number; questions: Q[] }[] = [
  {
    slug: 'solar-system-essentials', title: 'Solar System Essentials', category: 'solar-system-fundamentals', difficulty: 'beginner', timeLimitSeconds: 600,
    summary: 'Test your knowledge of the planets and their basic properties.',
    questions: [
      { questionTextMd: 'Which planet is closest to the Sun?', questionType: 'single_choice', explanationMd: 'Mercury orbits at an average of about 57.9 million km from the Sun.', options: [['Mercury', true], ['Venus', false], ['Mars', false], ['Earth', false]] },
      { questionTextMd: 'Which is the largest planet in the Solar System?', questionType: 'single_choice', explanationMd: 'Jupiter\'s diameter is about 142,984 km — over 11 times Earth\'s.', options: [['Saturn', false], ['Jupiter', true], ['Neptune', false], ['Uranus', false]] },
      { questionTextMd: 'Venus is the hottest planet in the Solar System.', questionType: 'true_false', explanationMd: 'Its dense CO₂ atmosphere traps heat, giving a mean surface temperature around 464 °C — hotter than Mercury.', options: [['True', true], ['False', false]] },
      { questionTextMd: 'Select **all** of the gas giants.', questionType: 'multiple_select', points: 2, explanationMd: 'Jupiter and Saturn are gas giants; Uranus and Neptune are usually classified as ice giants.', options: [['Jupiter', true], ['Saturn', true], ['Mars', false], ['Earth', false]] },
      { questionTextMd: 'How many moons does Mars have?', questionType: 'single_choice', explanationMd: 'Mars has two small moons: Phobos and Deimos.', options: [['None', false], ['One', false], ['Two', true], ['Four', false]] },
      { questionTextMd: 'Pluto is classified as a planet by the IAU today.', questionType: 'true_false', explanationMd: 'Since 2006 the IAU has classified Pluto as a dwarf planet.', options: [['True', false], ['False', true]] },
    ],
  },
  {
    slug: 'milestones-of-exploration', title: 'Milestones of Space Exploration', category: 'space-exploration-history', difficulty: 'intermediate',
    summary: 'From Apollo to Voyager — how well do you know exploration history?',
    questions: [
      { questionTextMd: 'In which year did Apollo 11 land on the Moon?', questionType: 'single_choice', explanationMd: 'The lunar module Eagle landed on 20 July 1969.', options: [['1965', false], ['1969', true], ['1972', false], ['1975', false]] },
      { questionTextMd: 'Which spacecraft became the first to enter interstellar space?', questionType: 'single_choice', explanationMd: 'Voyager 1 crossed the heliopause in August 2012.', options: [['Pioneer 10', false], ['Voyager 2', false], ['Voyager 1', true], ['New Horizons', false]] },
      { questionTextMd: 'Which helicopter made the first powered, controlled flight on another planet?', questionType: 'single_choice', explanationMd: 'NASA\'s Ingenuity flew on Mars on 19 April 2021.', options: [['Dragonfly', false], ['Ingenuity', true], ['Curiosity', false], ['Zhurong', false]] },
      { questionTextMd: 'Voyager 2 is the only spacecraft to have visited Uranus.', questionType: 'true_false', explanationMd: 'Voyager 2 flew past Uranus in January 1986.', options: [['True', true], ['False', false]] },
    ],
  },
];

export const ARTICLES = [
  {
    slug: 'why-europa-might-host-life', title: 'Why Europa Might Host Life', kind: 'discovery', isFeatured: true, tags: ['europa', 'jupiter', 'europa-clipper'],
    summary: 'Beneath a shell of ice, Jupiter\'s moon Europa hides a global ocean. Here is why scientists think it could be habitable.',
    contentMd: '## An ocean beneath the ice\n\nMagnetometer data from NASA\'s Galileo spacecraft showed that Europa responds to Jupiter\'s magnetic field the way a salty, electrically conductive ocean would.\n\n## Ingredients for life\n\nLife as we know it needs **liquid water**, **chemical building blocks** and **energy**. Europa may have all three: tidal heating keeps its ocean liquid, and its rocky seafloor could supply chemistry similar to Earth\'s hydrothermal vents.\n\n## What comes next\n\nNASA\'s Europa Clipper will make repeated close flybys to measure the ice shell and sample the environment around the moon.',
  },
  {
    slug: 'reading-the-solar-system-scale', title: 'Understanding the Scale of the Solar System', kind: 'educational', tags: ['sun', 'earth', 'neptune'],
    summary: 'Astronomical units, light-minutes and why most Solar System diagrams are wildly out of scale.',
    contentMd: 'Most illustrations squeeze the planets close together. In reality, if the Sun were a beach ball, Earth would be a peppercorn about 26 metres away — and Neptune would be roughly 780 metres away.\n\n## Astronomical units\n\nOne astronomical unit (AU) is the mean Earth–Sun distance, about **149.6 million km**. Neptune orbits at roughly 30 AU.\n\n## Light travel time\n\nSunlight reaches Earth in about 8 minutes 20 seconds, but takes over four hours to reach Neptune.',
  },
  {
    slug: 'titan-methane-seas', title: 'Titan\'s Methane Seas', kind: 'discovery', tags: ['titan', 'saturn'],
    summary: 'Saturn\'s largest moon is the only place besides Earth known to have stable liquid on its surface.',
    contentMd: 'Radar images from the Cassini mission revealed lakes and seas of liquid methane and ethane near Titan\'s poles. The largest, Kraken Mare, is larger than the Caspian Sea.\n\nTitan\'s thick nitrogen atmosphere and hydrocarbon cycle — clouds, rain and rivers of methane — make it a fascinating analogue for processes on early Earth.',
  },
] as const;

export const HOME_SECTIONS = [
  { sectionKey: 'hero', contentJson: { eyebrow: 'Space Exploration & Technology', title: 'Explore the universe with HyperXion', subtitle: 'Discover planets and moons, follow real and conceptual missions, and test your knowledge — all in one place.', primaryCta: { label: 'Explore the Solar System', href: '/solar-system' }, secondaryCta: { label: 'View missions', href: '/missions' } } },
  { sectionKey: 'featured_bodies', contentJson: { title: 'Explore the Solar System', subtitle: 'Featured planets and celestial objects.', limit: 6 } },
  { sectionKey: 'featured_missions', contentJson: { title: 'Featured missions', subtitle: 'Real-world, historical and HyperXion concept missions.', limit: 3 } },
  { sectionKey: 'latest_updates', contentJson: { title: 'Latest mission updates', subtitle: 'Chronological progress from across our mission catalogue.', limit: 5 } },
  { sectionKey: 'roadmap_highlights', contentJson: { title: 'Roadmap highlights', subtitle: 'Public milestones and planned work.', limit: 4 } },
  { sectionKey: 'discoveries_quiz', contentJson: { title: 'Discoveries & quizzes', subtitle: 'Learn something new, then put it to the test.', articleLimit: 3, quizCta: { label: 'Take a quiz', href: '/quiz' } } },
  { sectionKey: 'about', contentJson: { title: 'About HyperXion', bodyMd: 'HyperXion is a space exploration and technology platform that makes planetary science and mission progress accessible to everyone. We present verified scientific data with clear sources, and we always label conceptual projects as concepts.', cta: { label: 'Our vision', href: '/about' } } },
];

export const PAGES = [
  { slug: 'home', title: 'Home', pageType: 'home', seoTitle: 'HyperXion — Space Exploration & Technology', seoDescription: 'Explore the Solar System, follow space missions and test your knowledge with interactive quizzes.', sections: HOME_SECTIONS },
  {
    slug: 'about', title: 'About HyperXion', pageType: 'standard', seoDescription: 'HyperXion\'s mission, vision and editorial standards.',
    sections: [
      { sectionKey: 'hero', contentJson: { eyebrow: 'About', title: 'Making space exploration understandable', subtitle: 'A platform for planetary data, mission progress and learning.' } },
      { sectionKey: 'rich_text', contentJson: { title: 'Our mission', bodyMd: 'HyperXion brings together trustworthy planetary science, transparent mission roadmaps and interactive learning.\n\n### Editorial standards\n\n- Scientific values are published with **units and sources**.\n- Real-world missions identify the responsible organisation.\n- HyperXion concepts and research plans are **clearly labelled** as such.' } },
      { sectionKey: 'stats', contentJson: { title: 'At a glance', items: [{ label: 'Planets catalogued', value: '8' }, { label: 'Quiz categories', value: '5' }, { label: 'Missions tracked', value: '6' }] } },
    ],
  },
  {
    slug: 'explore', title: 'Explore Space', pageType: 'landing', seoDescription: 'Start exploring planets, moons, missions and discoveries.',
    sections: [
      { sectionKey: 'hero', contentJson: { eyebrow: 'Explore', title: 'Where would you like to go?', subtitle: 'Choose a destination and start exploring.', primaryCta: { label: 'Solar System', href: '/solar-system' }, secondaryCta: { label: 'Discoveries', href: '/discoveries' } } },
      { sectionKey: 'featured_bodies', contentJson: { title: 'Worlds to visit', limit: 8 } },
      { sectionKey: 'featured_missions', contentJson: { title: 'Missions to follow', limit: 3 } },
      { sectionKey: 'cta', contentJson: { title: 'Ready for a challenge?', bodyMd: 'Test what you have learned with our quizzes.', button: { label: 'Browse quizzes', href: '/quiz' } } },
    ],
  },
  {
    slug: 'contact', title: 'Contact', pageType: 'standard', seoDescription: 'Get in touch with the HyperXion team.',
    sections: [
      { sectionKey: 'hero', contentJson: { eyebrow: 'Contact', title: 'Get in touch', subtitle: 'Questions, corrections or partnership ideas — we would love to hear from you.' } },
      { sectionKey: 'contact_info', contentJson: { title: 'Contact details', email: 'hello@hyperxion.com', bodyMd: 'Found a scientific value that looks wrong? Tell us which page and include a source — we review every correction.' } },
    ],
  },
  { slug: 'privacy', title: 'Privacy Policy', pageType: 'legal', sections: [{ sectionKey: 'rich_text', contentJson: { title: 'Privacy Policy', bodyMd: 'HyperXion collects only the information needed to operate the website.\n\n### Quiz attempts\n\nQuiz attempts are stored anonymously with a random identifier kept in your browser.\n\n### Contact\n\nFor privacy questions, contact us via the Contact page.\n\n*Replace this placeholder with your reviewed policy before launch.*' } }] },
  { slug: 'terms', title: 'Terms of Use', pageType: 'legal', sections: [{ sectionKey: 'rich_text', contentJson: { title: 'Terms of Use', bodyMd: 'Content on HyperXion is provided for educational purposes. Images remain the property of their credited owners and are used under the stated licences.\n\n*Replace this placeholder with your reviewed terms before launch.*' } }] },
];

export const NAVIGATION = [
  { label: 'Explore', href: '/explore', location: 'header', sortOrder: 1 },
  { label: 'Solar System', href: '/solar-system', location: 'header', sortOrder: 2 },
  { label: 'Missions', href: '/missions', location: 'header', sortOrder: 3 },
  { label: 'Discoveries', href: '/discoveries', location: 'header', sortOrder: 4 },
  { label: 'Articles', href: '/articles', location: 'header', sortOrder: 5 },
  { label: 'Quiz', href: '/quiz', location: 'header', sortOrder: 6 },
  { label: 'About', href: '/about', location: 'header', sortOrder: 7 },
  { label: 'About', href: '/about', location: 'footer', sortOrder: 1 },
  { label: 'Contact', href: '/contact', location: 'footer', sortOrder: 2 },
  { label: 'Privacy', href: '/privacy', location: 'footer', sortOrder: 3 },
  { label: 'Terms', href: '/terms', location: 'footer', sortOrder: 4 },
] as const;

export const SETTINGS = {
  'site.identity': { siteName: 'HyperXion', tagline: 'Space Exploration & Technology' },
  'site.contact': { email: 'hello@hyperxion.com' },
  'site.social': { links: [] },
  'site.announcement': { enabled: true, message: 'Europa Clipper is on its way to Jupiter — follow the mission.', href: '/missions/europa-clipper', tone: 'info' },
  'site.seo': { defaultTitle: 'HyperXion', titleTemplate: '%s · HyperXion', defaultDescription: 'Explore the Solar System, follow space missions and test your knowledge.' },
  'site.footer': { text: 'HyperXion presents verified scientific data with sources. Conceptual projects are clearly labelled.', copyright: '© HyperXion' },
};
