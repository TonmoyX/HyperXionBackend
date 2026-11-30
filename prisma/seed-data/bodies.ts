/**
 * Initial Solar System records. Values follow the NASA Planetary Fact Sheet / NASA Science
 * pages (mean values). Review against the cited sources before public launch; moon counts change
 * as new discoveries are confirmed.
 */
const NASA_FACTS = { title: 'NASA Planetary Fact Sheet', url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/', publisher: 'NASA GSFC', accessedAt: '2026-11-01' };
const src = (title: string, url: string) => [NASA_FACTS, { title, url, publisher: 'NASA Science' }];

export interface SeedBody {
  slug: string;
  name: string;
  bodyType: 'star' | 'planet' | 'dwarf_planet' | 'moon' | 'black_hole' | 'comet' | 'galaxy';
  parent?: string;
  sortOrder: number;
  isFeatured?: boolean;
  shortDescription: string;
  descriptionMd: string;
  diameterKm?: number;
  massKg?: string;
  meanDistanceFromSunKm?: number;
  meanDistanceFromParentKm?: number;
  orbitalPeriodDays?: number;
  rotationPeriodHours?: number;
  gravityMS2?: number;
  meanTemperatureC?: number;
  numberOfMoons?: number;
  atmosphereSummary?: string;
  compositionSummary?: string;
  discoveryInformation?: string;
  interestingFacts?: string[];
  scientificSources: { title: string; url?: string; publisher?: string; accessedAt?: string }[];
}

export const BODIES: SeedBody[] = [
  {
    slug: 'sun', name: 'Sun', bodyType: 'star', sortOrder: 0, isFeatured: true,
    shortDescription: 'The G-type main-sequence star at the centre of our Solar System, holding 99.8% of its mass.',
    descriptionMd: 'The Sun is a nearly perfect sphere of hot plasma. Nuclear fusion in its core converts hydrogen into helium, releasing the energy that powers weather, climate and life on Earth.\n\nIts magnetic activity follows an approximately 11-year cycle, driving sunspots, solar flares and coronal mass ejections that shape space weather across the Solar System.',
    diameterKm: 1391400, massKg: '1.9885e30', rotationPeriodHours: 609.12, gravityMS2: 274, meanTemperatureC: 5499,
    atmosphereSummary: 'Photosphere, chromosphere and a million-degree corona that extends into the solar wind.',
    compositionSummary: 'About 73% hydrogen and 25% helium by mass, with traces of heavier elements.',
    interestingFacts: ['Light from the Sun takes about 8 minutes 20 seconds to reach Earth.', 'The corona is far hotter than the visible surface — a long-standing research question.'],
    scientificSources: [{ title: 'NASA Sun Fact Sheet', url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/sunfact.html', publisher: 'NASA GSFC' }],
  },
  {
    slug: 'mercury', name: 'Mercury', bodyType: 'planet', sortOrder: 1,
    shortDescription: 'The smallest planet and closest to the Sun, with extreme day–night temperature swings.',
    descriptionMd: 'Mercury is a rocky world with a heavily cratered surface and an unusually large iron core. With almost no atmosphere to retain heat, its surface temperature swings dramatically between day and night.',
    diameterKm: 4879, massKg: '3.30e23', meanDistanceFromSunKm: 57900000, orbitalPeriodDays: 88.0, rotationPeriodHours: 1407.6, gravityMS2: 3.7, meanTemperatureC: 167, numberOfMoons: 0,
    atmosphereSummary: 'A tenuous exosphere of oxygen, sodium, hydrogen, helium and potassium.',
    compositionSummary: 'Rocky silicate crust and mantle surrounding a very large metallic core.',
    discoveryInformation: 'Known since antiquity; visible to the naked eye near sunrise and sunset.',
    interestingFacts: ['One solar day on Mercury lasts about 176 Earth days.', 'Water ice is thought to exist in permanently shadowed polar craters.'],
    scientificSources: src('Mercury — NASA Science', 'https://science.nasa.gov/mercury/'),
  },
  {
    slug: 'venus', name: 'Venus', bodyType: 'planet', sortOrder: 2,
    shortDescription: 'Earth-sized but hostile: a runaway greenhouse world and the hottest planet.',
    descriptionMd: 'Venus is wrapped in a dense carbon-dioxide atmosphere with clouds of sulphuric acid. The resulting greenhouse effect makes its surface hotter than Mercury\'s. It rotates slowly and in the opposite direction to most planets.',
    diameterKm: 12104, massKg: '4.87e24', meanDistanceFromSunKm: 108200000, orbitalPeriodDays: 224.7, rotationPeriodHours: -5832.5, gravityMS2: 8.9, meanTemperatureC: 464, numberOfMoons: 0,
    atmosphereSummary: 'About 96.5% carbon dioxide with sulphuric-acid clouds; surface pressure roughly 92 times Earth\'s.',
    compositionSummary: 'Rocky planet with an iron core and volcanic plains covering most of the surface.',
    discoveryInformation: 'Known since antiquity as the morning and evening star.',
    interestingFacts: ['A day on Venus is longer than its year.', 'Negative rotation period indicates retrograde rotation.'],
    scientificSources: src('Venus — NASA Science', 'https://science.nasa.gov/venus/'),
  },
  {
    slug: 'earth', name: 'Earth', bodyType: 'planet', sortOrder: 3, isFeatured: true,
    shortDescription: 'Our home planet — the only world known to host life and surface liquid water.',
    descriptionMd: 'Earth is the largest of the rocky planets. Plate tectonics, a protective magnetic field and an oxygen-rich atmosphere make it uniquely habitable among known worlds.',
    diameterKm: 12756, massKg: '5.97e24', meanDistanceFromSunKm: 149600000, orbitalPeriodDays: 365.2, rotationPeriodHours: 23.9, gravityMS2: 9.8, meanTemperatureC: 15, numberOfMoons: 1,
    atmosphereSummary: 'About 78% nitrogen and 21% oxygen, with argon, carbon dioxide and water vapour.',
    compositionSummary: 'Silicate crust and mantle over a liquid outer core and solid inner core of iron and nickel.',
    interestingFacts: ['About 71% of the surface is covered by water.', 'Earth\'s magnetic field deflects much of the solar wind.'],
    scientificSources: src('Earth — NASA Science', 'https://science.nasa.gov/earth/'),
  },
  {
    slug: 'mars', name: 'Mars', bodyType: 'planet', sortOrder: 4, isFeatured: true,
    shortDescription: 'The red planet: a cold desert world with the largest volcano in the Solar System.',
    descriptionMd: 'Mars is a rocky planet whose reddish colour comes from iron oxide dust. Ancient river valleys, lake beds and minerals that form in water show it was once wetter. Today it is a prime target for robotic exploration and the search for past life.',
    diameterKm: 6792, massKg: '6.42e23', meanDistanceFromSunKm: 228000000, orbitalPeriodDays: 687.0, rotationPeriodHours: 24.6, gravityMS2: 3.7, meanTemperatureC: -65, numberOfMoons: 2,
    atmosphereSummary: 'Thin atmosphere, about 95% carbon dioxide; surface pressure under 1% of Earth\'s.',
    compositionSummary: 'Basaltic crust, silicate mantle and an iron-rich core.',
    discoveryInformation: 'Known since antiquity; first spacecraft flyby by Mariner 4 in 1965.',
    interestingFacts: ['Olympus Mons is about two and a half times the height of Mount Everest.', 'Valles Marineris stretches roughly 4,000 km across the surface.'],
    scientificSources: src('Mars — NASA Science', 'https://science.nasa.gov/mars/'),
  },
  {
    slug: 'jupiter', name: 'Jupiter', bodyType: 'planet', sortOrder: 5, isFeatured: true,
    shortDescription: 'The largest planet — a gas giant with a storm larger than Earth.',
    descriptionMd: 'Jupiter is more than twice as massive as all the other planets combined. Its banded clouds of ammonia and water float in a hydrogen–helium atmosphere, and the Great Red Spot is a storm that has persisted for centuries.',
    diameterKm: 142984, massKg: '1.898e27', meanDistanceFromSunKm: 778500000, orbitalPeriodDays: 4331, rotationPeriodHours: 9.9, gravityMS2: 23.1, meanTemperatureC: -110, numberOfMoons: 95,
    atmosphereSummary: 'Mostly hydrogen and helium with ammonia, methane and water clouds.',
    compositionSummary: 'Gas giant with a possible dense core surrounded by metallic hydrogen.',
    discoveryInformation: 'Known since antiquity; its four largest moons were observed by Galileo Galilei in 1610.',
    interestingFacts: ['Jupiter has the shortest day of any planet.', 'Its magnetic field is the strongest of any planet.'],
    scientificSources: src('Jupiter — NASA Science', 'https://science.nasa.gov/jupiter/'),
  },
  {
    slug: 'saturn', name: 'Saturn', bodyType: 'planet', sortOrder: 6, isFeatured: true,
    shortDescription: 'A gas giant famous for its spectacular ring system of ice and rock.',
    descriptionMd: 'Saturn is the second-largest planet and the least dense — less dense than water on average. Its rings are made of countless particles of water ice and rock, ranging from dust grains to house-sized chunks.',
    diameterKm: 120536, massKg: '5.68e26', meanDistanceFromSunKm: 1432000000, orbitalPeriodDays: 10747, rotationPeriodHours: 10.7, gravityMS2: 9.0, meanTemperatureC: -140, numberOfMoons: 274,
    atmosphereSummary: 'Mostly hydrogen and helium, with a hexagonal jet stream at the north pole.',
    compositionSummary: 'Gas giant with a rocky-icy core surrounded by metallic and molecular hydrogen.',
    discoveryInformation: 'Known since antiquity; rings first observed by Galileo in 1610 and explained by Christiaan Huygens in 1655.',
    interestingFacts: ['The main rings span about 280,000 km yet are typically only about 10 m thick.', 'Its moon Titan has a thick nitrogen atmosphere.'],
    scientificSources: src('Saturn — NASA Science', 'https://science.nasa.gov/saturn/'),
  },
  {
    slug: 'uranus', name: 'Uranus', bodyType: 'planet', sortOrder: 7,
    shortDescription: 'An ice giant that rotates on its side, tilted about 98 degrees.',
    descriptionMd: 'Uranus is an ice giant whose extreme axial tilt produces 42-year-long seasons at its poles. Methane in its atmosphere absorbs red light, giving it a blue-green colour.',
    diameterKm: 51118, massKg: '8.68e25', meanDistanceFromSunKm: 2867000000, orbitalPeriodDays: 30589, rotationPeriodHours: -17.2, gravityMS2: 8.7, meanTemperatureC: -195, numberOfMoons: 28,
    atmosphereSummary: 'Hydrogen, helium and methane.',
    compositionSummary: 'Ice giant: a mantle of water, ammonia and methane ices around a small rocky core.',
    discoveryInformation: 'Discovered by William Herschel on 13 March 1781 — the first planet found with a telescope.',
    interestingFacts: ['Voyager 2 is the only spacecraft to have visited Uranus (1986).', 'Uranus has 13 known rings.'],
    scientificSources: src('Uranus — NASA Science', 'https://science.nasa.gov/uranus/'),
  },
  {
    slug: 'neptune', name: 'Neptune', bodyType: 'planet', sortOrder: 8,
    shortDescription: 'The most distant planet, with the fastest winds in the Solar System.',
    descriptionMd: 'Neptune is a dark, cold ice giant. Winds in its atmosphere reach speeds above 2,000 km/h. It was the first planet located through mathematical prediction rather than direct observation.',
    diameterKm: 49528, massKg: '1.02e26', meanDistanceFromSunKm: 4515000000, orbitalPeriodDays: 59800, rotationPeriodHours: 16.1, gravityMS2: 11.0, meanTemperatureC: -200, numberOfMoons: 16,
    atmosphereSummary: 'Hydrogen, helium and methane.',
    compositionSummary: 'Ice giant with a water–ammonia–methane mantle and rocky core.',
    discoveryInformation: 'Observed by Johann Galle on 23 September 1846 using predictions by Urbain Le Verrier.',
    interestingFacts: ['One Neptunian year lasts about 165 Earth years.', 'Its largest moon, Triton, orbits in the opposite direction to Neptune\'s rotation.'],
    scientificSources: src('Neptune — NASA Science', 'https://science.nasa.gov/neptune/'),
  },
  {
    slug: 'pluto', name: 'Pluto', bodyType: 'dwarf_planet', sortOrder: 9,
    shortDescription: 'A dwarf planet in the Kuiper Belt with nitrogen-ice plains and five moons.',
    descriptionMd: 'Pluto was reclassified as a dwarf planet in 2006. NASA\'s New Horizons flyby in 2015 revealed mountains of water ice and the vast, heart-shaped nitrogen-ice plain Sputnik Planitia.',
    diameterKm: 2376, massKg: '1.303e22', meanDistanceFromSunKm: 5906400000, orbitalPeriodDays: 90560, rotationPeriodHours: -153.3, gravityMS2: 0.62, meanTemperatureC: -225, numberOfMoons: 5,
    atmosphereSummary: 'Thin atmosphere of nitrogen, methane and carbon monoxide that varies with distance from the Sun.',
    compositionSummary: 'Rock and ice, with surface ices of nitrogen, methane and carbon monoxide.',
    discoveryInformation: 'Discovered by Clyde Tombaugh at Lowell Observatory on 18 February 1930.',
    scientificSources: src('Pluto — NASA Science', 'https://science.nasa.gov/dwarf-planets/pluto/'),
  },
  {
    slug: 'ceres', name: 'Ceres', bodyType: 'dwarf_planet', sortOrder: 10,
    shortDescription: 'The largest object in the asteroid belt and the only dwarf planet in the inner Solar System.',
    descriptionMd: 'Ceres was visited by NASA\'s Dawn spacecraft, which found bright deposits of sodium carbonate in Occator Crater — evidence of briny liquid beneath the surface.',
    diameterKm: 939.4, massKg: '9.38e20', meanDistanceFromSunKm: 413700000, orbitalPeriodDays: 1680, rotationPeriodHours: 9.07, gravityMS2: 0.28, meanTemperatureC: -105, numberOfMoons: 0,
    compositionSummary: 'A rocky core with an ice-rich mantle and salt-rich crust.',
    discoveryInformation: 'Discovered by Giuseppe Piazzi on 1 January 1801.',
    scientificSources: src('Ceres — NASA Science', 'https://science.nasa.gov/dwarf-planets/ceres/'),
  },
  {
    slug: 'moon', name: 'Moon', bodyType: 'moon', parent: 'earth', sortOrder: 20,
    shortDescription: 'Earth\'s only natural satellite and the only world beyond Earth visited by humans.',
    descriptionMd: 'The Moon stabilises Earth\'s axial tilt and drives ocean tides. Between 1969 and 1972, twelve Apollo astronauts walked on its surface.',
    diameterKm: 3475, massKg: '7.346e22', meanDistanceFromParentKm: 384400, orbitalPeriodDays: 27.3, rotationPeriodHours: 655.7, gravityMS2: 1.6, meanTemperatureC: -20,
    compositionSummary: 'Rocky body with an anorthosite crust, basaltic maria and a small iron core.',
    interestingFacts: ['The Moon is tidally locked, always showing the same face to Earth.', 'It is slowly receding from Earth by about 3.8 cm per year.'],
    scientificSources: src('Earth\'s Moon — NASA Science', 'https://science.nasa.gov/moon/'),
  },
  {
    slug: 'phobos', name: 'Phobos', bodyType: 'moon', parent: 'mars', sortOrder: 21,
    shortDescription: 'The larger and inner of Mars\'s two small moons, slowly spiralling inward.',
    descriptionMd: 'Phobos orbits Mars three times a day. Tidal forces are gradually drawing it closer to the planet.',
    diameterKm: 22.5, massKg: '1.0659e16', meanDistanceFromParentKm: 9376, orbitalPeriodDays: 0.319, gravityMS2: 0.0057,
    discoveryInformation: 'Discovered by Asaph Hall in August 1877.',
    scientificSources: src('Phobos — NASA Science', 'https://science.nasa.gov/mars/moons/phobos/'),
  },
  {
    slug: 'europa', name: 'Europa', bodyType: 'moon', parent: 'jupiter', sortOrder: 22, isFeatured: true,
    shortDescription: 'An icy Jovian moon with a global subsurface ocean — a leading target in the search for life.',
    descriptionMd: 'Beneath Europa\'s fractured ice shell lies a salty ocean thought to contain more water than all of Earth\'s oceans combined. NASA\'s Europa Clipper mission will study whether it could support life.',
    diameterKm: 3121.6, massKg: '4.80e22', meanDistanceFromParentKm: 671100, orbitalPeriodDays: 3.55, gravityMS2: 1.31, meanTemperatureC: -160,
    discoveryInformation: 'Discovered by Galileo Galilei in January 1610.',
    scientificSources: src('Europa — NASA Science', 'https://science.nasa.gov/jupiter/moons/europa/'),
  },
  {
    slug: 'ganymede', name: 'Ganymede', bodyType: 'moon', parent: 'jupiter', sortOrder: 23,
    shortDescription: 'The largest moon in the Solar System and the only one with its own magnetic field.',
    descriptionMd: 'Ganymede is larger than the planet Mercury. It likely hides a saltwater ocean between layers of ice.',
    diameterKm: 5268, massKg: '1.4819e23', meanDistanceFromParentKm: 1070400, orbitalPeriodDays: 7.15, gravityMS2: 1.43, meanTemperatureC: -163,
    discoveryInformation: 'Discovered by Galileo Galilei in January 1610.',
    scientificSources: src('Ganymede — NASA Science', 'https://science.nasa.gov/jupiter/moons/ganymede/'),
  },
  {
    slug: 'titan', name: 'Titan', bodyType: 'moon', parent: 'saturn', sortOrder: 24,
    shortDescription: 'Saturn\'s largest moon, with a thick atmosphere and lakes of liquid methane.',
    descriptionMd: 'Titan is the only moon with a dense atmosphere and the only world besides Earth known to have stable surface liquids — rivers, lakes and seas of methane and ethane.',
    diameterKm: 5149.5, massKg: '1.3452e23', meanDistanceFromParentKm: 1221870, orbitalPeriodDays: 15.95, gravityMS2: 1.35, meanTemperatureC: -179,
    atmosphereSummary: 'About 95% nitrogen and 5% methane; surface pressure about 1.5 times Earth\'s.',
    discoveryInformation: 'Discovered by Christiaan Huygens on 25 March 1655.',
    scientificSources: src('Titan — NASA Science', 'https://science.nasa.gov/saturn/moons/titan/'),
  },
];
