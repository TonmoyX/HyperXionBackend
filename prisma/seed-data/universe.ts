/**
 * Universe expansion seed: black holes, other stars, comets and spacecraft.
 * Values are commonly published figures from NASA / ESA / EHT; several (e.g. distances to
 * supergiants) carry real scientific uncertainty and are noted as estimates. Review before launch.
 * Black-hole "diameter" = event-horizon (Schwarzschild) diameter.
 */
import type { SeedBody } from './bodies';

const NASA_BH = { title: 'Black Holes — NASA Science', url: 'https://science.nasa.gov/universe/black-holes/', publisher: 'NASA' };
const EHT = { title: 'Event Horizon Telescope', url: 'https://eventhorizontelescope.org/', publisher: 'EHT Collaboration' };
const NASA_STARS = { title: 'Stars — NASA Science', url: 'https://science.nasa.gov/universe/stars/', publisher: 'NASA' };
const NASA_GALAXIES = { title: 'Galaxies — NASA Science', url: 'https://science.nasa.gov/universe/galaxies/', publisher: 'NASA' };
const NASA_COMETS = { title: 'Comets — NASA Science', url: 'https://science.nasa.gov/solar-system/comets/', publisher: 'NASA' };

export type UniverseBody = SeedBody & {
  isSolarSystem: boolean;
  distanceFromEarthLy?: number;
  diameterLy?: number;
  classification?: string;
  constellation?: string;
  spectralType?: string;
};

export const UNIVERSE_BODIES: UniverseBody[] = [
  // ── Black holes ───────────────────────────────────────────────────
  {
    slug: 'sagittarius-a-star', name: 'Sagittarius A*', bodyType: 'black_hole', isSolarSystem: false, sortOrder: 100, isFeatured: true,
    classification: 'Supermassive black hole', constellation: 'Sagittarius', distanceFromEarthLy: 26670,
    shortDescription: 'The supermassive black hole at the centre of our Milky Way galaxy, about four million times the mass of the Sun.',
    descriptionMd: 'Sagittarius A* (pronounced "Sagittarius A-star") sits at the heart of the Milky Way. Astronomers confirmed its mass by tracking stars that whip around it in tight orbits — work recognised by the 2020 Nobel Prize in Physics.\n\nIn May 2022 the Event Horizon Telescope collaboration released the first image of its shadow: a dark centre ringed by glowing, superheated gas.',
    massKg: '8.55e36', diameterKm: 25400000,
    interestingFacts: ['Its mass is about 4.3 million solar masses.', 'The first image of Sagittarius A* was released on 12 May 2022.', 'Despite its mass, it is relatively quiet compared with the black holes that power quasars.'],
    discoveryInformation: 'Identified as a compact radio source in 1974 by Bruce Balick and Robert Brown.',
    scientificSources: [NASA_BH, EHT],
  },
  {
    slug: 'm87-star', name: 'M87*', bodyType: 'black_hole', isSolarSystem: false, sortOrder: 101, isFeatured: true,
    classification: 'Supermassive black hole', constellation: 'Virgo', distanceFromEarthLy: 55000000,
    shortDescription: 'The first black hole ever imaged — a giant at the core of galaxy Messier 87, about 6.5 billion times the Sun\'s mass.',
    descriptionMd: 'M87* lies at the centre of the giant elliptical galaxy Messier 87 in the Virgo Cluster. It launches a jet of particles moving close to the speed of light that stretches thousands of light-years into space.\n\nOn 10 April 2019 the Event Horizon Telescope published humanity\'s first image of a black hole: the shadow of M87* surrounded by a bright ring of light.',
    massKg: '1.29e40', diameterKm: 38300000000,
    interestingFacts: ['Its event horizon is larger than the orbit of Neptune.', 'The 2019 image combined data from radio telescopes across the globe, forming an Earth-sized virtual telescope.'],
    scientificSources: [EHT, NASA_BH],
  },
  {
    slug: 'cygnus-x-1', name: 'Cygnus X-1', bodyType: 'black_hole', isSolarSystem: false, sortOrder: 102,
    classification: 'Stellar-mass black hole (X-ray binary)', constellation: 'Cygnus', distanceFromEarthLy: 7240,
    shortDescription: 'One of the first objects widely accepted as a black hole, pulling material from a blue supergiant companion.',
    descriptionMd: 'Cygnus X-1 is a bright X-ray source discovered in 1964. Gas stripped from its companion, the blue supergiant HDE 226868, heats up as it spirals inward and glows in X-rays.\n\nRefined measurements published in 2021 place its mass at about 21 times that of the Sun.',
    massKg: '4.22e31', diameterKm: 125, orbitalPeriodDays: 5.6,
    interestingFacts: ['It was the subject of a famous 1974 bet between Stephen Hawking and Kip Thorne — Hawking bet it was not a black hole, and later conceded.', 'It orbits its companion star every 5.6 days.'],
    discoveryInformation: 'Detected as an X-ray source during a 1964 suborbital rocket flight.',
    scientificSources: [NASA_BH],
  },
  {
    slug: 'gaia-bh1', name: 'Gaia BH1', bodyType: 'black_hole', isSolarSystem: false, sortOrder: 103,
    classification: 'Stellar-mass black hole (dormant)', constellation: 'Ophiuchus', distanceFromEarthLy: 1560,
    shortDescription: 'The nearest known black hole to Earth, found by the wobble it causes in a Sun-like companion star.',
    descriptionMd: 'Gaia BH1 is a dormant black hole — it is not feeding on gas, so it emits almost no light. Astronomers found it in 2022 using precise position measurements from ESA\'s Gaia spacecraft, which revealed a Sun-like star orbiting an unseen massive companion.',
    massKg: '1.91e31', diameterKm: 57, orbitalPeriodDays: 185.6,
    interestingFacts: ['It is roughly 9.6 times the mass of the Sun.', 'Its companion star completes an orbit every 186 days.'],
    discoveryInformation: 'Announced in 2022 from Gaia astrometry with follow-up spectroscopy.',
    scientificSources: [NASA_BH],
  },
  // ── Other stars ───────────────────────────────────────────────────
  {
    slug: 'sirius', name: 'Sirius', bodyType: 'star', isSolarSystem: false, sortOrder: 120, isFeatured: true,
    classification: 'Main-sequence star (binary system)', constellation: 'Canis Major', spectralType: 'A1V', distanceFromEarthLy: 8.6,
    shortDescription: 'The brightest star in Earth\'s night sky, accompanied by a small white-dwarf companion.',
    descriptionMd: 'Sirius, the "Dog Star", outshines every other star in the night sky because it is both intrinsically bright and very close. Its faint companion, Sirius B, is a white dwarf — the dense remnant of a star that has exhausted its fuel.',
    massKg: '4.10e30', diameterKm: 2380000, meanTemperatureC: 9667,
    interestingFacts: ['Sirius A is about twice as massive as the Sun and around 25 times more luminous.', 'Sirius B was the first white dwarf ever discovered.'],
    scientificSources: [NASA_STARS],
  },
  {
    slug: 'betelgeuse', name: 'Betelgeuse', bodyType: 'star', isSolarSystem: false, sortOrder: 121, isFeatured: true,
    classification: 'Red supergiant', constellation: 'Orion', spectralType: 'M1–M2 Ia-ab', distanceFromEarthLy: 548,
    shortDescription: 'A red supergiant in Orion so large that it would engulf the orbit of Mars if placed at the Sun.',
    descriptionMd: 'Betelgeuse marks Orion\'s shoulder. It is nearing the end of its life and will eventually explode as a supernova — possibly within the next 100,000 years.\n\nBetween late 2019 and early 2020 it dimmed dramatically. Observations showed the "Great Dimming" was caused by a cloud of dust ejected from the star.',
    diameterKm: 1063000000, meanTemperatureC: 3327,
    interestingFacts: ['Distance and size estimates vary; recent studies suggest roughly 550 light-years and over 700 times the Sun\'s radius.', 'Its supernova will be visible in daylight from Earth, but poses no danger at this distance.'],
    scientificSources: [NASA_STARS],
  },
  {
    slug: 'proxima-centauri', name: 'Proxima Centauri', bodyType: 'star', isSolarSystem: false, sortOrder: 122,
    classification: 'Red dwarf (flare star)', constellation: 'Centaurus', spectralType: 'M5.5Ve', distanceFromEarthLy: 4.2465,
    shortDescription: 'The closest star to the Sun — a small, cool red dwarf with at least two known planets.',
    descriptionMd: 'Proxima Centauri is part of the Alpha Centauri system. It is far too dim to see with the naked eye. In 2016 astronomers announced Proxima b, an Earth-mass planet in the star\'s habitable zone.',
    massKg: '2.43e29', diameterKm: 214550, meanTemperatureC: 2769, rotationPeriodHours: 1992,
    interestingFacts: ['Light from Proxima Centauri takes about 4.25 years to reach Earth.', 'It produces powerful flares that could strip the atmospheres of nearby planets.'],
    discoveryInformation: 'Discovered by Robert Innes in 1915.',
    scientificSources: [NASA_STARS],
  },
  {
    slug: 'vega', name: 'Vega', bodyType: 'star', isSolarSystem: false, sortOrder: 123,
    classification: 'Main-sequence star', constellation: 'Lyra', spectralType: 'A0Va', distanceFromEarthLy: 25,
    shortDescription: 'A bright blue-white star that astronomers long used as the reference point for stellar brightness.',
    descriptionMd: 'Vega is one of the brightest stars in the northern sky and a corner of the "Summer Triangle". It spins so rapidly that it bulges at its equator. Because of Earth\'s slow wobble, Vega was the pole star around 12,000 BCE and will be again in about 12,000 years.',
    massKg: '4.25e30', meanTemperatureC: 9327,
    interestingFacts: ['Vega was the first star other than the Sun to be photographed (1850).', 'It is surrounded by a disc of dust, a possible sign of planet formation.'],
    scientificSources: [NASA_STARS],
  },
  {
    slug: 'polaris', name: 'Polaris', bodyType: 'star', isSolarSystem: false, sortOrder: 124,
    classification: 'Yellow supergiant (Cepheid variable)', constellation: 'Ursa Minor', spectralType: 'F7Ib', distanceFromEarthLy: 433,
    shortDescription: 'The North Star — a pulsating supergiant that sits almost directly above Earth\'s north pole.',
    descriptionMd: 'Polaris appears nearly motionless in the northern sky, which has made it a navigation aid for centuries. It is actually a triple star system; the main star is a Cepheid variable that pulsates in brightness.',
    massKg: '1.07e31', diameterKm: 52180000, meanTemperatureC: 5740,
    interestingFacts: ['Distance estimates range from about 320 to 450 light-years.', 'Polaris is not the brightest star in the sky — it ranks around 48th.'],
    scientificSources: [NASA_STARS],
  },
  {
    slug: 'rigel', name: 'Rigel', bodyType: 'star', isSolarSystem: false, sortOrder: 125,
    classification: 'Blue supergiant', constellation: 'Orion', spectralType: 'B8 Ia', distanceFromEarthLy: 860,
    shortDescription: 'The brilliant blue-white supergiant at Orion\'s foot, tens of thousands of times more luminous than the Sun.',
    descriptionMd: 'Rigel is usually the brightest star in Orion. It is a young, massive and extremely hot star that will likely end its life as a supernova.',
    massKg: '4.18e31', diameterKm: 110000000, meanTemperatureC: 11827,
    interestingFacts: ['Rigel is roughly 21 times as massive as the Sun.', 'Its name comes from the Arabic for "foot".'],
    scientificSources: [NASA_STARS],
  },
  // ── Galaxies ──────────────────────────────────────────────────────
  {
    slug: 'milky-way', name: 'Milky Way', bodyType: 'galaxy', isSolarSystem: false, sortOrder: 160, isFeatured: true,
    classification: 'Barred spiral galaxy', constellation: 'Sagittarius (direction of the centre)', diameterLy: 100000,
    shortDescription: 'Our home galaxy — a barred spiral of hundreds of billions of stars, with the Sun in one of its outer arms.',
    descriptionMd: 'The Milky Way is a flat, rotating disc of stars, gas and dust with a central bar and spiral arms. The Solar System lies about 26,000 light-years from the centre, in a minor arm called the Orion Spur, and takes roughly 230 million years to complete one orbit.\n\nAt the very centre sits the supermassive black hole Sagittarius A*.',
    interestingFacts: ['It contains an estimated 100–400 billion stars.', 'Estimates of its diameter range from about 87,000 to over 100,000 light-years.', 'The Andromeda Galaxy is expected to merge with the Milky Way in roughly 4–5 billion years.'],
    scientificSources: [NASA_GALAXIES],
  },
  {
    slug: 'andromeda-galaxy', name: 'Andromeda Galaxy', bodyType: 'galaxy', isSolarSystem: false, sortOrder: 161, isFeatured: true,
    classification: 'Barred spiral galaxy', constellation: 'Andromeda', spectralType: 'SA(s)b', distanceFromEarthLy: 2500000, diameterLy: 152000,
    shortDescription: 'The nearest large galaxy to the Milky Way and the most distant object most people can see with the naked eye.',
    descriptionMd: 'Andromeda (Messier 31) is the largest galaxy in our Local Group. Under dark skies it appears as a faint, elongated smudge. It is approaching the Milky Way at about 110 km per second.',
    interestingFacts: ['It holds roughly one trillion stars.', 'Light leaving Andromeda today will reach Earth in about 2.5 million years.'],
    discoveryInformation: 'Recorded by the Persian astronomer Abd al-Rahman al-Sufi around 964 CE.',
    scientificSources: [NASA_GALAXIES],
  },
  {
    slug: 'triangulum-galaxy', name: 'Triangulum Galaxy', bodyType: 'galaxy', isSolarSystem: false, sortOrder: 162,
    classification: 'Spiral galaxy', constellation: 'Triangulum', spectralType: 'SA(s)cd', distanceFromEarthLy: 2730000, diameterLy: 61000,
    shortDescription: 'The third-largest member of the Local Group, a loosely wound spiral rich in star-forming regions.',
    descriptionMd: 'Messier 33 is a smaller spiral than the Milky Way or Andromeda. It contains NGC 604, one of the largest known star-forming nebulae.',
    interestingFacts: ['It contains an estimated 40 billion stars.', 'It may be a satellite of the Andromeda Galaxy.'],
    scientificSources: [NASA_GALAXIES],
  },
  {
    slug: 'large-magellanic-cloud', name: 'Large Magellanic Cloud', bodyType: 'galaxy', isSolarSystem: false, sortOrder: 163,
    classification: 'Magellanic spiral (satellite) galaxy', constellation: 'Dorado / Mensa', spectralType: 'SB(s)m', distanceFromEarthLy: 163000, diameterLy: 32000,
    shortDescription: 'A satellite galaxy of the Milky Way, clearly visible from the Southern Hemisphere.',
    descriptionMd: 'The Large Magellanic Cloud orbits the Milky Way. It hosts the Tarantula Nebula, the most active star-forming region in the Local Group, and was the site of Supernova 1987A — the closest observed supernova in centuries.',
    interestingFacts: ['It appears as a bright patch in the southern night sky.', 'Supernova 1987A was visible to the naked eye in February 1987.'],
    scientificSources: [NASA_GALAXIES],
  },
  {
    slug: 'whirlpool-galaxy', name: 'Whirlpool Galaxy', bodyType: 'galaxy', isSolarSystem: false, sortOrder: 164,
    classification: 'Grand-design spiral galaxy', constellation: 'Canes Venatici', spectralType: 'SA(s)bc pec', distanceFromEarthLy: 31000000, diameterLy: 76000,
    shortDescription: 'A striking face-on spiral interacting with a smaller companion galaxy.',
    descriptionMd: 'Messier 51 shows two sharply defined spiral arms. Its companion, NGC 5195, is tugging on one arm — a gravitational interaction thought to trigger bursts of star formation.',
    interestingFacts: ['It was the first galaxy whose spiral structure was observed (Lord Rosse, 1845).', 'Distance estimates range from about 23 to 31 million light-years.'],
    discoveryInformation: 'Discovered by Charles Messier in 1773.',
    scientificSources: [NASA_GALAXIES],
  },
  {
    slug: 'sombrero-galaxy', name: 'Sombrero Galaxy', bodyType: 'galaxy', isSolarSystem: false, sortOrder: 165,
    classification: 'Spiral galaxy (edge-on)', constellation: 'Virgo', spectralType: 'SA(s)a', distanceFromEarthLy: 28000000, diameterLy: 49000,
    shortDescription: 'An edge-on galaxy with a bright central bulge and a dark lane of dust that resembles a hat.',
    descriptionMd: 'Messier 104 is seen almost edge-on, so its ring of dust appears as a dark band across a brilliant core. Its centre hosts a supermassive black hole about a billion times the mass of the Sun.',
    interestingFacts: ['Its brim-like dust ring gives it the name "Sombrero".', 'It is bright enough to see in small telescopes.'],
    scientificSources: [NASA_GALAXIES],
  },
  {
    slug: 'messier-87', name: 'Messier 87', bodyType: 'galaxy', isSolarSystem: false, sortOrder: 166,
    classification: 'Giant elliptical galaxy', constellation: 'Virgo', spectralType: 'E0–1 pec', distanceFromEarthLy: 55000000, diameterLy: 132000,
    shortDescription: 'A giant elliptical galaxy in the Virgo Cluster, home to the first black hole ever imaged.',
    descriptionMd: 'Messier 87 is one of the most massive galaxies in the nearby universe. A relativistic jet erupts from its core, powered by the supermassive black hole M87*.',
    interestingFacts: ['It is surrounded by an estimated 12,000 globular star clusters.', 'Its jet extends roughly 5,000 light-years.'],
    discoveryInformation: 'Discovered by Charles Messier in 1781.',
    scientificSources: [NASA_GALAXIES],
  },
  // ── Comets ────────────────────────────────────────────────────────
  {
    slug: 'halleys-comet', name: "Halley's Comet", bodyType: 'comet', isSolarSystem: true, sortOrder: 140, isFeatured: true,
    classification: 'Periodic comet (Halley-type)', meanDistanceFromSunKm: 2660000000, orbitalPeriodDays: 27510,
    shortDescription: 'The most famous periodic comet, returning to the inner Solar System roughly every 76 years.',
    descriptionMd: 'Comet 1P/Halley is the only short-period comet regularly visible to the naked eye from Earth. Its last close approach was in 1986, when an international fleet of spacecraft — including ESA\'s Giotto — flew past its nucleus.\n\nIts next return is expected in mid-2061.',
    diameterKm: 11,
    interestingFacts: ['Its nucleus is roughly 15 × 8 km — shaped a little like a peanut.', 'Debris from Halley produces two annual meteor showers: the Eta Aquariids and the Orionids.'],
    discoveryInformation: 'Edmond Halley calculated its orbit in 1705 and predicted its 1758 return.',
    scientificSources: [NASA_COMETS],
  },
  {
    slug: '67p-churyumov-gerasimenko', name: '67P/Churyumov–Gerasimenko', bodyType: 'comet', isSolarSystem: true, sortOrder: 141,
    classification: 'Jupiter-family comet', meanDistanceFromSunKm: 518000000, orbitalPeriodDays: 2352,
    shortDescription: 'The duck-shaped comet orbited by ESA\'s Rosetta, and the first comet to host a landing.',
    descriptionMd: 'Rosetta arrived at comet 67P in August 2014 and studied it for two years. On 12 November 2014 its lander, Philae, made the first-ever landing on a comet\'s surface.',
    diameterKm: 4,
    interestingFacts: ['Its two lobes give it a "rubber duck" shape.', 'Rosetta ended its mission with a controlled descent onto the comet on 30 September 2016.'],
    discoveryInformation: 'Discovered in 1969 by Klim Churyumov and Svetlana Gerasimenko.',
    scientificSources: [NASA_COMETS],
  },
  {
    slug: 'hale-bopp', name: 'Hale–Bopp', bodyType: 'comet', isSolarSystem: true, sortOrder: 142,
    classification: 'Long-period comet', orbitalPeriodDays: 876600,
    shortDescription: 'The "Great Comet of 1997", visible to the naked eye for a record 18 months.',
    descriptionMd: 'Comet C/1995 O1 (Hale–Bopp) was one of the most widely observed comets of the 20th century. Its unusually large nucleus made it bright even far from the Sun.',
    diameterKm: 60,
    interestingFacts: ['Estimates of its nucleus size range from about 40 to 60 km.', 'It will not return for roughly 2,400 years.'],
    discoveryInformation: 'Discovered independently by Alan Hale and Thomas Bopp on 23 July 1995.',
    scientificSources: [NASA_COMETS],
  },
  {
    slug: 'comet-neowise', name: 'Comet NEOWISE', bodyType: 'comet', isSolarSystem: true, sortOrder: 143,
    classification: 'Long-period comet',
    shortDescription: 'The brightest comet seen from the Northern Hemisphere in decades, dazzling skywatchers in July 2020.',
    descriptionMd: 'Comet C/2020 F3 (NEOWISE) was discovered by NASA\'s NEOWISE space telescope. After surviving its close pass of the Sun in July 2020 it developed a spectacular dust tail.',
    diameterKm: 5,
    interestingFacts: ['It will not return for several thousand years.', 'Its nucleus is about 5 km across.'],
    discoveryInformation: 'Discovered on 27 March 2020 by the NEOWISE mission.',
    scientificSources: [NASA_COMETS],
  },
];

type Spec = { label: string; value: string };
export const SPACECRAFT: {
  slug: string; name: string; spacecraftType: 'probe' | 'orbiter' | 'lander' | 'rover' | 'space_telescope' | 'space_station' | 'crewed_capsule' | 'other';
  operator: string; missionStatus: 'planned' | 'active' | 'completed' | 'retired' | 'lost'; missionSlug?: string; destination: string;
  shortDescription: string; descriptionMd: string; launchDate: string; endDate?: string; launchVehicle: string; massKg?: number; powerSource: string;
  specs: Spec[]; interestingFacts: string[]; sources: { title: string; url: string; publisher: string }[]; isFeatured?: boolean; sortOrder: number;
}[] = [
  {
    slug: 'james-webb-space-telescope', name: 'James Webb Space Telescope', spacecraftType: 'space_telescope', operator: 'NASA / ESA / CSA', missionStatus: 'active',
    destination: 'Sun–Earth L2', launchDate: '2021-12-25', launchVehicle: 'Ariane 5', massKg: 6161, powerSource: 'Solar array', isFeatured: true, sortOrder: 1,
    shortDescription: 'The largest and most powerful space telescope ever launched, observing the universe in infrared light.',
    descriptionMd: 'Webb studies the first galaxies, the birth of stars and planets, and the atmospheres of worlds around other stars. Its gold-coated mirror and five-layer sunshield unfolded in space after launch.',
    specs: [{ label: 'Primary mirror', value: '6.5 m (18 gold-coated segments)' }, { label: 'Sunshield', value: 'About 21 × 14 m, five layers' }, { label: 'Orbit', value: 'Around L2, ~1.5 million km from Earth' }, { label: 'Wavelengths', value: '0.6–28.5 µm (infrared)' }],
    interestingFacts: ['Its sunshield is roughly the size of a tennis court.', 'Webb\'s first full-colour images were released in July 2022.'],
    sources: [{ title: 'Webb — NASA Science', url: 'https://science.nasa.gov/mission/webb/', publisher: 'NASA' }],
  },
  {
    slug: 'hubble-space-telescope', name: 'Hubble Space Telescope', spacecraftType: 'space_telescope', operator: 'NASA / ESA', missionStatus: 'active',
    destination: 'Low Earth orbit', launchDate: '1990-04-24', launchVehicle: 'Space Shuttle Discovery (STS-31)', massKg: 11110, powerSource: 'Solar arrays', isFeatured: true, sortOrder: 2,
    shortDescription: 'The iconic observatory that transformed astronomy with more than three decades of sharp views above the atmosphere.',
    descriptionMd: 'Hubble observes in ultraviolet, visible and near-infrared light. Astronauts serviced and upgraded it on five Space Shuttle missions between 1993 and 2009.',
    specs: [{ label: 'Primary mirror', value: '2.4 m' }, { label: 'Servicing missions', value: '5 (1993–2009)' }, { label: 'Orbit', value: 'Low Earth orbit' }],
    interestingFacts: ['Hubble helped measure the expansion rate of the universe.', 'A flaw in its mirror was corrected during the first servicing mission in 1993.'],
    sources: [{ title: 'Hubble — NASA Science', url: 'https://science.nasa.gov/mission/hubble/', publisher: 'NASA' }],
  },
  {
    slug: 'international-space-station', name: 'International Space Station', spacecraftType: 'space_station', operator: 'NASA / Roscosmos / ESA / JAXA / CSA', missionStatus: 'active',
    destination: 'Low Earth orbit (~400 km)', launchDate: '1998-11-20', launchVehicle: 'Proton-K (first module, Zarya)', massKg: 419725, powerSource: 'Solar arrays', isFeatured: true, sortOrder: 3,
    shortDescription: 'A laboratory in orbit that has been continuously crewed since November 2000.',
    descriptionMd: 'The ISS was assembled in orbit from modules launched by several space agencies. Crews conduct research in biology, physics and Earth observation, and test technologies for future exploration.',
    specs: [{ label: 'Orbit time', value: 'About 90 minutes per orbit' }, { label: 'Length', value: 'About 109 m end to end' }, { label: 'Continuous crew since', value: '2 November 2000' }],
    interestingFacts: ['The station travels at about 28,000 km/h.', 'Crews see roughly 16 sunrises and sunsets every day.'],
    sources: [{ title: 'International Space Station — NASA', url: 'https://www.nasa.gov/international-space-station/', publisher: 'NASA' }],
  },
  {
    slug: 'voyager-1-spacecraft', name: 'Voyager 1', spacecraftType: 'probe', operator: 'NASA / JPL-Caltech', missionStatus: 'active', missionSlug: 'voyager-1',
    destination: 'Interstellar space', launchDate: '1977-09-05', launchVehicle: 'Titan IIIE-Centaur', powerSource: 'Radioisotope thermoelectric generators', sortOrder: 4,
    shortDescription: 'The most distant human-made object, still sending data from interstellar space.',
    descriptionMd: 'Voyager 1 flew past Jupiter and Saturn before heading out of the Solar System. In 2012 it became the first spacecraft to cross the heliopause into interstellar space. It carries the Golden Record, a message from Earth.',
    specs: [{ label: 'High-gain antenna', value: '3.7 m dish' }, { label: 'Power', value: 'Three RTGs' }, { label: 'Entered interstellar space', value: 'August 2012' }],
    interestingFacts: ['Radio signals from Voyager 1 take more than 22 hours to reach Earth.', 'It took the famous "Pale Blue Dot" image of Earth in 1990.'],
    sources: [{ title: 'Voyager — NASA Science', url: 'https://science.nasa.gov/mission/voyager/', publisher: 'NASA' }],
  },
  {
    slug: 'perseverance-rover', name: 'Perseverance Rover', spacecraftType: 'rover', operator: 'NASA / JPL-Caltech', missionStatus: 'active', missionSlug: 'perseverance',
    destination: 'Mars (Jezero Crater)', launchDate: '2020-07-30', launchVehicle: 'Atlas V 541', massKg: 1025, powerSource: 'MMRTG (radioisotope)', sortOrder: 5,
    shortDescription: 'A car-sized Mars rover searching for signs of ancient life and collecting rock samples.',
    descriptionMd: 'Perseverance landed in Jezero Crater on 18 February 2021. It carries seven science instruments, a sample-caching system and delivered the Ingenuity helicopter.',
    specs: [{ label: 'Science instruments', value: '7' }, { label: 'Landing', value: '18 February 2021' }, { label: 'Companion', value: 'Ingenuity Mars Helicopter' }],
    interestingFacts: ['It carries 23 cameras.', 'Its MOXIE experiment produced oxygen from the Martian atmosphere.'],
    sources: [{ title: 'Mars 2020 Perseverance — NASA Science', url: 'https://science.nasa.gov/mission/mars-2020-perseverance/', publisher: 'NASA' }],
  },
  {
    slug: 'parker-solar-probe', name: 'Parker Solar Probe', spacecraftType: 'probe', operator: 'NASA / Johns Hopkins APL', missionStatus: 'active',
    destination: 'The Sun\'s corona', launchDate: '2018-08-12', launchVehicle: 'Delta IV Heavy', massKg: 685, powerSource: 'Solar arrays (actively cooled)', sortOrder: 6,
    shortDescription: 'The fastest object ever built, flying through the Sun\'s outer atmosphere.',
    descriptionMd: 'Parker Solar Probe studies how the solar wind is accelerated and why the corona is so much hotter than the Sun\'s surface. On 24 December 2024 it made its closest approach, about 6.1 million km from the solar surface.',
    specs: [{ label: 'Closest approach', value: '~6.1 million km from the surface (Dec 2024)' }, { label: 'Top speed', value: '~692,000 km/h' }, { label: 'Heat shield', value: '11.4 cm carbon-composite' }],
    interestingFacts: ['It became the first spacecraft to "touch" the Sun by entering the corona in 2021.', 'Its heat shield faces temperatures of around 1,400 °C.'],
    sources: [{ title: 'Parker Solar Probe — NASA Science', url: 'https://science.nasa.gov/mission/parker-solar-probe/', publisher: 'NASA' }],
  },
  {
    slug: 'europa-clipper-spacecraft', name: 'Europa Clipper', spacecraftType: 'orbiter', operator: 'NASA', missionStatus: 'active', missionSlug: 'europa-clipper',
    destination: 'Jupiter system (Europa)', launchDate: '2024-10-14', launchVehicle: 'Falcon Heavy', massKg: 6065, powerSource: 'Solar arrays', sortOrder: 7,
    shortDescription: 'NASA\'s largest planetary spacecraft, on its way to investigate the ocean world Europa.',
    descriptionMd: 'Europa Clipper will orbit Jupiter and make dozens of close flybys of Europa to determine whether its subsurface ocean could support life. It is scheduled to arrive in 2030.',
    specs: [{ label: 'Solar array span', value: 'About 30.5 m' }, { label: 'Arrival', value: '2030 (planned)' }, { label: 'Planned Europa flybys', value: '49' }],
    interestingFacts: ['Its solar arrays are larger than a basketball court when deployed.', 'It uses gravity assists from Mars and Earth on the way to Jupiter.'],
    sources: [{ title: 'Europa Clipper — NASA Science', url: 'https://science.nasa.gov/mission/europa-clipper/', publisher: 'NASA' }],
  },
  {
    slug: 'rosetta', name: 'Rosetta', spacecraftType: 'orbiter', operator: 'ESA', missionStatus: 'completed',
    destination: 'Comet 67P/Churyumov–Gerasimenko', launchDate: '2004-03-02', endDate: '2016-09-30', launchVehicle: 'Ariane 5', massKg: 2900, powerSource: 'Solar arrays', sortOrder: 8,
    shortDescription: 'The first spacecraft to orbit a comet and deliver a lander to its surface.',
    descriptionMd: 'After a ten-year journey, Rosetta reached comet 67P in 2014 and accompanied it around the Sun. Its lander, Philae, touched down on 12 November 2014. The mission ended with a controlled descent onto the comet in 2016.',
    specs: [{ label: 'Lander', value: 'Philae (~100 kg)' }, { label: 'Arrival at comet', value: 'August 2014' }, { label: 'Mission end', value: '30 September 2016' }],
    interestingFacts: ['Rosetta was named after the Rosetta Stone.', 'Its data revealed organic molecules on comet 67P.'],
    sources: [{ title: 'Rosetta — ESA', url: 'https://www.esa.int/Science_Exploration/Space_Science/Rosetta', publisher: 'ESA' }],
  },
];

export const UNIVERSE_PAGES = [
  {
    slug: 'universe', title: 'Universe', pageType: 'landing', seoDescription: 'Explore the Solar System, black holes, stars, comets and spacecraft.',
    sections: [{ sectionKey: 'hero', contentJson: { eyebrow: 'Universe', title: 'Beyond our home planet', subtitle: 'From our own Solar System to supermassive black holes billions of light-years away — choose where to explore next.' } }],
  },
  { slug: 'black-holes', title: 'Black Holes', pageType: 'landing', seoDescription: 'Supermassive and stellar-mass black holes, with scientific data and sources.', sections: [{ sectionKey: 'hero', contentJson: { eyebrow: 'Black holes', title: 'Where light cannot escape', subtitle: 'Regions of space where gravity is so strong that nothing — not even light — can get out.' } }] },
  { slug: 'stars', title: 'Stars', pageType: 'landing', seoDescription: 'Famous stars beyond the Sun — distances, sizes and spectral types.', sections: [{ sectionKey: 'hero', contentJson: { eyebrow: 'Stars', title: 'Suns beyond our Sun', subtitle: 'Red dwarfs, blue supergiants and the brightest lights in our night sky.' } }] },
  { slug: 'galaxies', title: 'Galaxies', pageType: 'landing', seoDescription: 'Spiral, elliptical and irregular galaxies — distances, sizes and classifications.', sections: [{ sectionKey: 'hero', contentJson: { eyebrow: 'Galaxies', title: 'Islands of stars', subtitle: 'Vast systems of stars, gas, dust and dark matter — from our own Milky Way to giants millions of light-years away.' } }] },
  { slug: 'comets', title: 'Comets', pageType: 'landing', seoDescription: 'Famous comets, their orbits and the missions that visited them.', sections: [{ sectionKey: 'hero', contentJson: { eyebrow: 'Comets', title: 'Icy wanderers of the Solar System', subtitle: 'Frozen leftovers from the birth of the planets that blaze to life near the Sun.' } }] },
  { slug: 'rocket-science', title: 'Rocket Science', pageType: 'landing', seoDescription: 'Free PDF guides on propulsion, orbital mechanics and spaceflight engineering.', sections: [{ sectionKey: 'hero', contentJson: { eyebrow: 'Rocket Science', title: 'Learn how spaceflight works', subtitle: 'Free PDF guides on propulsion, orbital mechanics and spacecraft engineering — open to everyone, no account needed.' } }] },
  { slug: 'spacecraft', title: 'Spacecraft', pageType: 'landing', seoDescription: 'Probes, telescopes, rovers and stations exploring space.', sections: [{ sectionKey: 'hero', contentJson: { eyebrow: 'Spacecraft', title: 'The machines that explore for us', subtitle: 'Telescopes, probes, rovers and stations — the robotic and crewed explorers of space.' } }] },
];

export const UNIVERSE_MENU = [
  { label: 'Solar System', href: '/solar-system' },
  { label: 'Black Holes', href: '/black-holes' },
  { label: 'Stars', href: '/stars' },
  { label: 'Galaxies', href: '/galaxies' },
  { label: 'Comets', href: '/comets' },
  { label: 'Spacecraft', href: '/spacecraft' },
  { label: 'Rocket Science', href: '/rocket-science' },
];

/** Black holes that live at the centre of a seeded galaxy (black hole slug → galaxy slug). */
export const HOST_GALAXIES: Record<string, string> = { 'sagittarius-a-star': 'milky-way', 'm87-star': 'messier-87' };

/** Original HyperXion primers shipped with the seed (files in seed-data/files). */
export const DOCUMENTS = [
  {
    slug: 'rocket-science-basics', file: 'rocket-basics.pdf', title: 'Rocket Science Basics: How Rockets Fly', topic: 'Propulsion', level: 'beginner' as const, isFeatured: true, sortOrder: 1,
    summary: 'Thrust, the Tsiolkovsky rocket equation, specific impulse and staging — explained from first principles with worked examples.',
    descriptionMd: 'A short, illustrated primer for anyone starting out in rocketry.\n\n**Inside:**\n- Newton\'s third law and thrust\n- The rocket equation and the "tyranny" of mass ratio\n- Specific impulse of common engine types\n- A worked delta-v example and a two-stage comparison',
    tags: ['propulsion', 'rocket-equation', 'staging'],
  },
  {
    slug: 'orbital-mechanics-primer', file: 'orbital-primer.pdf', title: 'Orbital Mechanics Primer: Getting to Orbit', topic: 'Orbital Mechanics', level: 'intermediate' as const, isFeatured: true, sortOrder: 2,
    summary: 'Orbital velocity, periods, escape speed, the delta-v budget to low Earth orbit and the Hohmann transfer — with numbers you can check.',
    descriptionMd: 'Builds on the basics to explain what it really takes to reach and change orbit.\n\n**Inside:**\n- Circular orbital velocity and period\n- Escape velocity\n- A realistic delta-v budget to LEO\n- Hohmann transfer from LEO to geostationary radius\n- Kepler\'s three laws',
    tags: ['orbits', 'delta-v', 'hohmann-transfer'],
  },
];
