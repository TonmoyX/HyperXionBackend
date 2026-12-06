/**
 * Reader-facing copy for celestial bodies, keyed by slug. Applied by `npm run content:refresh`
 * (and at the end of the seed) to rows that already exist. Nothing is created here.
 */
export type BodyCopy = {
  seoTitle: string;
  seoDescription: string;
  shortDescription: string;
  descriptionMd: string;
  interestingFacts?: string[];
  atmosphereSummary?: string;
  compositionSummary?: string;
  discoveryInformation?: string;
};

export const BODY_COPY: Record<string, BodyCopy> = {
  sun: {
    seoTitle: 'The Sun: Facts About Our Star, Its Size and Its Heat',
    seoDescription: 'How big the Sun is, how hot it gets, where its energy comes from and why the corona is hotter than the surface. Plus the 11-year solar cycle.',
    shortDescription: 'The star at the centre of the Solar System. It holds about 99.8% of all the mass we orbit with.',
    descriptionMd: `The Sun is a ball of hot plasma about 1.39 million km across, wide enough to line up 109 Earths side by side. Deep in its core the temperature sits around 15 million °C, and at that heat hydrogen nuclei fuse into helium. That reaction is where nearly all the energy on Earth ultimately comes from, from the weather to the food on your plate.

It's about 4.6 billion years old and roughly halfway through its life as a stable, hydrogen-burning star. In another five billion years or so it will swell into a red giant.

The Sun isn't calm, either. Its magnetic activity rises and falls on a cycle of about 11 years. Near the peak you get more sunspots, more flares and more coronal mass ejections, and those can knock out satellites and light up auroras far from the poles.`,
    interestingFacts: [
      'Sunlight takes about 8 minutes 20 seconds to reach Earth, so you always see the Sun as it was a few minutes ago.',
      'The visible surface is about 5,500 °C, yet the thin outer corona tops a million degrees. Nobody has fully explained why.',
      "NASA's Parker Solar Probe has flown through the corona, closer to the Sun than anything else we've built.",
    ],
    atmosphereSummary: 'From the inside out: the photosphere you see, a thin chromosphere, then a corona of over a million degrees that streams away as the solar wind.',
    compositionSummary: 'About 73% hydrogen and 25% helium by mass, plus small amounts of oxygen, carbon, neon and iron.',
  },
  mercury: {
    seoTitle: 'Mercury Facts: The Smallest Planet, Closest to the Sun',
    seoDescription: "Mercury has almost no air, a huge iron core and swings from 430 °C to -180 °C. Here's what we know about the smallest planet and how we've studied it.",
    shortDescription: 'The smallest planet and the closest to the Sun, with daytime heat and night-time cold more extreme than anywhere else nearby.',
    descriptionMd: `Mercury is only a little bigger than our Moon, about 4,880 km across, and at first glance it looks a lot like it too: grey, dry and covered in craters. Underneath, though, it's very different. Its iron core takes up roughly 85% of the planet's radius, which makes Mercury surprisingly dense for its size.

There's almost no atmosphere to hold heat. In sunlight the ground reaches about 430 °C, hot enough to melt lead. On the night side it drops to around -180 °C.

Mercury races round the Sun in just 88 days but turns slowly on its axis, so one full day, sunrise to sunrise, lasts about 176 Earth days. NASA's MESSENGER orbited it from 2011 to 2015, and the European-Japanese BepiColombo mission is the next to take a close look.`,
    interestingFacts: [
      'One solar day on Mercury lasts about 176 Earth days, which is two of its years.',
      "Water ice survives in craters near the poles where sunlight never reaches the floor.",
      'Despite being closest to the Sun, Mercury is not the hottest planet. Venus is.',
    ],
    atmosphereSummary: 'Practically none. A very thin exosphere of oxygen, sodium, hydrogen, helium and potassium atoms.',
    compositionSummary: 'A rocky crust and mantle wrapped around an unusually large metallic core.',
    discoveryInformation: "Known since ancient times. You can spot it low in the sky just after sunset or before sunrise.",
  },
  venus: {
    seoTitle: 'Venus Facts: Why the Hottest Planet Is Not the Closest',
    seoDescription: 'Venus is about the size of Earth but its surface is 464 °C under crushing CO₂ air and acid clouds. How it got that way, and what landers found there.',
    shortDescription: "Close to Earth in size, nothing like it in comfort. Venus is the hottest planet, buried under thick carbon dioxide and acid clouds.",
    descriptionMd: `On paper Venus could be Earth's twin: almost the same size, similar mass, made of the same kind of rock. Then you look at the surface. The air is about 96% carbon dioxide and so thick that standing there would feel like being 900 m underwater. That blanket traps heat so well the ground sits at about 464 °C, day and night, pole to pole. It's hotter than Mercury, even though Mercury is closer to the Sun.

Overhead are clouds of sulphuric acid that hide the surface from ordinary telescopes. Most of what we know about the ground comes from radar, especially NASA's Magellan orbiter in the early 1990s, and from a handful of Soviet Venera landers. Venera 13 lasted just over two hours before the heat and pressure finished it off.

Venus also spins backwards compared with most planets, and very slowly. One rotation takes 243 Earth days, longer than its 225-day year.`,
    interestingFacts: [
      'A day on Venus is longer than its year.',
      'If you could stand there, the Sun would rise in the west and set in the east.',
      'It is the brightest natural object in the night sky after the Moon.',
    ],
    atmosphereSummary: 'About 96.5% carbon dioxide with sulphuric-acid clouds. Surface pressure is roughly 92 times what we feel at sea level on Earth.',
    compositionSummary: 'A rocky planet with an iron core. Volcanic plains cover most of the surface.',
    discoveryInformation: 'Known since ancient times as the morning star and the evening star.',
  },
  earth: {
    seoTitle: 'Earth Facts: What Makes Our Planet Different',
    seoDescription: "Earth is the only place we know of with life and liquid water on the surface. A look at the oceans, atmosphere and magnetic field that keep it that way.",
    shortDescription: 'Home. The only world we know of with life, and the only one with oceans of liquid water sitting out in the open.',
    descriptionMd: `Earth is the largest of the four rocky planets, about 12,742 km across, and it orbits the Sun at an average of 150 million km. That distance is the yardstick astronomers use for the rest of the Solar System: one astronomical unit.

What makes Earth stand out isn't its size. It's the combination. Liquid water covers about 71% of the surface. Plate tectonics recycles the crust and helps keep the climate stable over millions of years. A molten iron outer core generates a magnetic field that shields the atmosphere from the solar wind. And that atmosphere, mostly nitrogen with about 21% oxygen, was itself largely made breathable by life.

We have one natural satellite, the Moon, which steadies our planet's tilt and drives the tides.`,
    interestingFacts: [
      'About 71% of the surface is covered by water, most of it salty.',
      "Earth's magnetic field deflects much of the solar wind. Without it the atmosphere would slowly be stripped away.",
      'Earth is the densest planet in the Solar System.',
    ],
    atmosphereSummary: 'About 78% nitrogen and 21% oxygen, with argon, carbon dioxide and water vapour making up the rest.',
    compositionSummary: 'A silicate crust and mantle over a liquid outer core and a solid inner core, both mostly iron and nickel.',
  },
  moon: {
    seoTitle: 'The Moon: Facts About Earth’s Only Natural Satellite',
    seoDescription: 'How far away the Moon is, why we only see one side, how it shapes the tides and what twelve Apollo astronauts found when they walked on it.',
    shortDescription: "Earth's only natural satellite, and the only other world people have walked on.",
    descriptionMd: `The Moon is about 3,474 km across, a bit over a quarter the width of Earth, and it orbits at an average distance of 384,400 km. It's big enough relative to Earth that its pull steadies our planet's tilt, which keeps our seasons fairly predictable over long stretches of time. It also raises the ocean tides.

The light and dark patches you see are two kinds of ground. The bright highlands are old, heavily cratered crust. The dark "seas", or maria, are huge plains of solidified lava from volcanic eruptions billions of years ago.

Between July 1969 and December 1972, twelve Apollo astronauts walked on the surface and brought back 382 kg of rock and soil. Those samples are still being studied today, and they're the main reason scientists think the Moon formed from debris after a Mars-sized body slammed into the young Earth.`,
    interestingFacts: [
      'The Moon is tidally locked, so the same side always faces Earth.',
      'It is drifting away from us by about 3.8 cm a year, roughly as fast as your fingernails grow.',
      'Astronauts left mirrors on the surface that scientists still bounce lasers off to measure the distance.',
    ],
    compositionSummary: 'A rocky body with a pale anorthosite crust, dark basalt plains (the maria) and a small iron core.',
  },
  mars: {
    seoTitle: 'Mars Facts: The Red Planet, Its Water and Its Volcanoes',
    seoDescription: 'Why Mars is red, where its water went, and how Olympus Mons got so big. Plus what the Curiosity and Perseverance rovers are finding on the surface.',
    shortDescription: 'The red planet: a cold, dusty desert with the tallest volcano in the Solar System and plenty of signs it was once wet.',
    descriptionMd: `Mars gets its colour from rust. Iron oxide dust covers almost everything, and storms can lift it high enough to wrap the whole planet. It's about half Earth's width, and its air is thin, less than 1% of the pressure at sea level here and mostly carbon dioxide. The average temperature is around -63 °C.

It wasn't always like this. Orbiters and rovers have found dried river valleys, old lake beds and minerals that only form in water. Billions of years ago Mars probably had a thicker atmosphere and liquid water on the surface for long periods. What happened to it is one of the big open questions. Much of the air seems to have been stripped away by the solar wind once the planet's magnetic field faded.

That wetter past is why Mars gets so much attention. NASA's Curiosity rover has been climbing Mount Sharp since 2012, and Perseverance has been collecting rock samples in Jezero Crater since 2021, looking for signs that something once lived there.`,
    interestingFacts: [
      'Olympus Mons is about 22 km high, roughly two and a half times the height of Everest.',
      'Valles Marineris stretches about 4,000 km. On Earth it would run from New York to Los Angeles.',
      'A day on Mars lasts 24 hours and 37 minutes, so it is the closest match to ours.',
    ],
  },
  phobos: {
    seoTitle: 'Phobos: The Martian Moon That Is Slowly Falling In',
    seoDescription: "Phobos orbits Mars three times a day and is creeping closer every century. In tens of millions of years it will break apart or crash. Here's why.",
    shortDescription: "The bigger of Mars's two little moons. It orbits so close that it's slowly spiralling down towards the planet.",
    descriptionMd: `Phobos is a lumpy, potato-shaped moon only about 27 km long at its widest. It orbits just 6,000 km above the Martian surface, closer than any other moon to its planet, and it goes round in 7 hours 39 minutes. From the ground on Mars you'd see it rise in the west and set in the east, twice in a single day.

Being that close has a cost. Tides from Mars are dragging Phobos inward by about 1.8 m every hundred years. In something like 30 to 50 million years it will either crash into Mars or be pulled apart into a ring.

Its most obvious feature is Stickney, a crater about 9 km wide. Whatever made it nearly shattered the whole moon. Nobody is sure yet whether Phobos is a captured asteroid or debris thrown up by an impact on Mars. Japan's MMX mission plans to bring a sample home and settle it.`,
    interestingFacts: [
      'Phobos orbits Mars about three times a day.',
      'It is creeping closer to Mars by roughly 1.8 m per century.',
      'Long grooves across its surface may be early signs of tidal stress.',
    ],
    discoveryInformation: 'Discovered by the American astronomer Asaph Hall in August 1877, a few days after he found Deimos.',
  },
  ceres: {
    seoTitle: 'Ceres: The Dwarf Planet in the Asteroid Belt',
    seoDescription: "Ceres is the largest object between Mars and Jupiter. NASA's Dawn found salty bright spots that hint at brine underground. Here's the full picture.",
    shortDescription: 'The largest object in the asteroid belt and the only dwarf planet in the inner Solar System.',
    descriptionMd: `Ceres is about 940 km across, big enough for gravity to pull it into a round shape. It holds around a quarter of all the mass in the asteroid belt on its own.

It has had a confusing career. Giuseppe Piazzi spotted it in 1801 and it was called a planet for half a century. Then astronomers found lots of other objects in the same region and it was demoted to an asteroid. In 2006 it was reclassified again, this time as a dwarf planet, alongside Pluto.

NASA's Dawn spacecraft orbited Ceres from 2015 to 2018. Its most famous find was a set of bright spots in Occator Crater. They turned out to be deposits of sodium carbonate, a kind of salt, left behind when salty water seeped up from below and evaporated. So Ceres, a small body out in the cold, may still have pockets of brine beneath its crust.`,
    interestingFacts: [
      'Ceres was the first object ever found in the asteroid belt.',
      'It makes up about 25% of the mass of the whole belt.',
      'Dawn was the first spacecraft to orbit two different worlds beyond Earth: Vesta, then Ceres.',
    ],
    compositionSummary: 'A rocky core under an ice-rich mantle and a crust full of salts and clays.',
  },
  jupiter: {
    seoTitle: 'Jupiter Facts: The Largest Planet and the Great Red Spot',
    seoDescription: 'Jupiter is more than twice as massive as every other planet put together. Its storms, its moons and what the Juno spacecraft has learned so far.',
    shortDescription: 'The biggest planet by far: a gas giant with a storm wider than Earth and dozens of moons.',
    descriptionMd: `Jupiter is enormous. It's about 143,000 km across, and it has more than twice the mass of all the other planets combined. You could fit roughly 1,300 Earths inside it. Yet it spins faster than any other planet, completing a day in under 10 hours, which squashes it into a slightly flattened ball.

What we see are the tops of clouds made of ammonia and water, stretched into bands by powerful winds. The Great Red Spot is a storm larger than Earth that has been raging for at least 150 years and probably much longer, though it has been shrinking.

There is no solid surface to land on. Go deeper and the hydrogen is squeezed into a liquid, then into a metallic state that conducts electricity, which helps give Jupiter the strongest magnetic field of any planet. NASA's Juno has been orbiting since 2016, and its four big moons, Io, Europa, Ganymede and Callisto, are worlds worth a visit in their own right.`,
    interestingFacts: [
      'Jupiter has the shortest day of any planet, just under 10 hours.',
      'Its magnetic field is the strongest of any planet, about 20,000 times stronger than Earth’s.',
      'It has faint rings, first spotted by Voyager 1 in 1979.',
    ],
    atmosphereSummary: 'Mostly hydrogen and helium, with clouds of ammonia, ammonium hydrosulphide and water.',
    compositionSummary: 'A gas giant with no solid surface. Deep inside, hydrogen becomes metallic, and there may be a dense, fuzzy core.',
    discoveryInformation: 'Known since ancient times. Galileo Galilei spotted its four largest moons in January 1610.',
  },
  europa: {
    seoTitle: 'Europa: Jupiter’s Ice Moon and Its Hidden Ocean',
    seoDescription: "Under Europa's cracked ice there's probably a salty ocean with more water than Earth's. Why it's one of the best places to look for life beyond Earth.",
    shortDescription: "An icy moon of Jupiter with a salty ocean under its shell. It's one of the best places to look for life elsewhere.",
    descriptionMd: `Europa is slightly smaller than our Moon, about 3,120 km across, and its surface is bright white ice criss-crossed by long reddish-brown cracks. There are very few craters, which tells you the surface is young and keeps renewing itself.

Underneath, scientists are fairly confident there's a global ocean of salty liquid water, maybe 60 to 150 km deep. That could add up to about twice as much water as all of Earth's oceans. What keeps it from freezing is Jupiter. As Europa orbits, the giant planet's gravity flexes the moon in and out, and that friction generates heat.

Water, energy and the right chemistry are the three things life as we know it needs, and Europa may have all of them. NASA's Europa Clipper launched in October 2024 and is due at Jupiter in 2030. It will fly past Europa dozens of times to measure the ice and work out how habitable that ocean really is.`,
    interestingFacts: [
      'Its ocean may hold about twice the water of all Earth’s oceans combined.',
      'The ice shell is thought to be somewhere between 15 and 25 km thick.',
      'The Hubble Space Telescope has spotted possible plumes of water vapour rising from the surface.',
    ],
  },
  ganymede: {
    seoTitle: 'Ganymede: The Largest Moon in the Solar System',
    seoDescription: 'Ganymede is bigger than Mercury, makes its own magnetic field and probably hides a saltwater ocean between layers of ice. What we know so far.',
    shortDescription: 'The largest moon in the Solar System, and the only one that makes its own magnetic field.',
    descriptionMd: `Ganymede, one of Jupiter's four big moons, is about 5,270 km across. That makes it larger than the planet Mercury, though only about half as heavy, because it's made of a mix of rock and ice rather than rock and metal.

It's the only moon we know of with its own magnetic field, which means it probably has a molten iron core. That field produces faint auroras, and in 2015 astronomers used the Hubble Space Telescope to watch how those auroras rocked back and forth. The pattern only made sense if there was a big saltwater ocean underground, buried under perhaps 150 km of ice.

The surface is a patchwork of dark, old, cratered terrain and lighter, grooved regions where the crust has been pulled apart. ESA's JUICE spacecraft, launched in 2023, is expected to go into orbit around Ganymede in the 2030s. It will be the first spacecraft to orbit a moon other than our own.`,
    interestingFacts: [
      'Ganymede is wider than Mercury.',
      "It's the only moon known to have its own magnetic field.",
      'Its buried ocean may hold more water than all of Earth’s oceans.',
    ],
  },
  saturn: {
    seoTitle: 'Saturn Facts: The Ringed Planet and Its Many Moons',
    seoDescription: "What Saturn's rings are made of, how thin they really are and why the planet would float in water. Plus the highlights from 13 years of Cassini.",
    shortDescription: 'The ringed planet. A gas giant so light it would float in water, if you could find a bathtub big enough.',
    descriptionMd: `Saturn is the second-largest planet, about 120,500 km across, but it's the least dense of them all. On average it's lighter than water. Like Jupiter it's mostly hydrogen and helium with no solid surface, and it spins quickly enough to bulge noticeably at the equator.

Then there are the rings. They're made of countless bits of water ice and rock, from fine dust up to chunks the size of a house. The main rings stretch about 280,000 km from edge to edge, yet in most places they're only around 10 metres thick. Some researchers think they're relatively young, perhaps a few hundred million years old, though that's still being argued over.

NASA and ESA's Cassini mission orbited Saturn from 2004 to 2017. It dropped the Huygens probe onto Titan, found jets of water shooting from the moon Enceladus, and ended its mission by diving into Saturn's atmosphere on purpose.`,
    interestingFacts: [
      'The main rings span about 280,000 km yet are typically only about 10 m thick.',
      'There is a six-sided jet stream circling its north pole, each side wider than Earth.',
      'Saturn has more known moons than any other planet.',
    ],
    atmosphereSummary: 'Mostly hydrogen and helium, with a hexagon-shaped jet stream at the north pole.',
    compositionSummary: 'A gas giant with a rocky, icy core under layers of metallic and molecular hydrogen.',
    discoveryInformation: 'Known since ancient times. Galileo saw the rings in 1610 but could not make sense of them. Christiaan Huygens worked out they were rings in 1655.',
  },
  titan: {
    seoTitle: 'Titan: Saturn’s Moon With Methane Lakes and Rain',
    seoDescription: "Titan has a thick orange atmosphere, rain, rivers and seas, but they're liquid methane, not water. What Cassini and Huygens found, and what Dragonfly will do.",
    shortDescription: "Saturn's biggest moon, with a thick hazy atmosphere and lakes of liquid methane.",
    descriptionMd: `Titan is about 5,150 km across, the second-largest moon in the Solar System. It's the only moon with a proper atmosphere, and a thick one at that. The air is mostly nitrogen, and the pressure at the surface is about one and a half times what we feel on Earth.

What makes Titan unique is that it has weather that works a lot like ours, only with different ingredients. At around -180 °C water is as hard as rock, so methane and ethane take its place. They form clouds, fall as rain, carve river channels and collect in lakes and seas near the poles. The biggest, Kraken Mare, is larger than the Caspian Sea.

In January 2005 the European Huygens probe parachuted through the haze and landed on a damp plain scattered with rounded pebbles of ice. NASA's next visitor is Dragonfly, a nuclear-powered drone that will hop between sites on Titan and study its chemistry.`,
    interestingFacts: [
      'Titan is bigger than the planet Mercury.',
      'Its low gravity and thick air mean a person could fly there by flapping strapped-on wings.',
      "Huygens' 2005 landing is still the farthest from Earth any spacecraft has touched down.",
    ],
  },
  uranus: {
    seoTitle: 'Uranus Facts: The Ice Giant That Spins on Its Side',
    seoDescription: 'Uranus is tipped over by 98 degrees, so each pole gets 42 years of daylight then 42 of darkness. Its colour, rings, moons and the one visit it has had.',
    shortDescription: 'An ice giant knocked over on its side, tilted about 98 degrees, with a pale blue-green colour.',
    descriptionMd: `Uranus is about 51,000 km across, four times as wide as Earth. Most planets spin roughly upright as they go round the Sun. Uranus is tipped over almost completely, probably by a giant collision long ago, so it rolls along its orbit like a ball.

That tilt makes for the strangest seasons in the Solar System. A year on Uranus lasts 84 Earth years, and each pole gets around 42 years of continuous sunlight followed by 42 years of darkness.

The blue-green colour comes from methane in the upper atmosphere, which soaks up red light. Under the clouds, Uranus is mostly a thick slush of water, ammonia and methane ices around a small rocky core. That's why astronomers call it an ice giant rather than a gas giant. Only one spacecraft has ever been there: Voyager 2, which flew past in January 1986.`,
    interestingFacts: [
      'Voyager 2 is the only spacecraft to have visited Uranus, in 1986.',
      'It has 13 known rings, which are much darker and thinner than Saturn’s.',
      'Its moons are named after characters from Shakespeare and Alexander Pope.',
    ],
    atmosphereSummary: 'Hydrogen and helium, with methane that gives it its colour.',
    compositionSummary: 'An ice giant: a deep mantle of water, ammonia and methane ices around a small rocky core.',
    discoveryInformation: 'Found by William Herschel on 13 March 1781. It was the first planet discovered with a telescope.',
  },
  neptune: {
    seoTitle: 'Neptune Facts: The Windiest Planet in the Solar System',
    seoDescription: 'Neptune has winds above 2,000 km/h and was found by maths before anyone saw it. Its deep blue colour, Triton and what Voyager 2 saw in 1989.',
    shortDescription: 'The most distant planet, deep blue and wild, with the fastest winds measured anywhere in the Solar System.',
    descriptionMd: `Neptune sits about 4.5 billion km from the Sun, roughly 30 times further out than Earth. It's slightly smaller than Uranus at about 49,500 km across but a little heavier, and its colour is a deeper blue.

For somewhere that cold and far from the Sun, it's surprisingly stormy. Winds have been clocked at more than 2,000 km/h, faster than anywhere else in the Solar System. When Voyager 2 flew by in August 1989 it photographed a huge dark storm in the southern hemisphere. A few years later that storm had gone and new ones had appeared elsewhere.

Neptune is also the planet found on paper first. Astronomers noticed Uranus wasn't moving quite as predicted and guessed something unseen was pulling on it. Urbain Le Verrier calculated where to look, and Johann Galle found Neptune within a degree of that spot on his first night of searching.`,
    interestingFacts: [
      'One Neptune year lasts about 165 Earth years. It completed its first orbit since discovery in 2011.',
      "Its largest moon, Triton, orbits backwards, which suggests it was captured from the Kuiper Belt.",
      'Triton has geysers that shoot nitrogen gas several kilometres high.',
    ],
    atmosphereSummary: 'Hydrogen, helium and methane.',
    compositionSummary: 'An ice giant with a mantle of water, ammonia and methane around a rocky core.',
    discoveryInformation: 'Spotted by Johann Galle on 23 September 1846, using Urbain Le Verrier’s predicted position.',
  },
  pluto: {
    seoTitle: 'Pluto Facts: Why It Became a Dwarf Planet',
    seoDescription: "Why Pluto lost planet status in 2006, and what New Horizons found in 2015: a giant heart of nitrogen ice, water-ice mountains and a hazy blue sky.",
    shortDescription: 'A dwarf planet in the Kuiper Belt with mountains of water ice, a heart-shaped glacier and five moons.',
    descriptionMd: `Pluto was found in 1930 and counted as the ninth planet for 76 years. In 2006 the International Astronomical Union settled on a definition of "planet" that Pluto didn't meet: it shares its orbital neighbourhood with lots of other icy bodies in the Kuiper Belt. So it became a dwarf planet. Plenty of people are still unhappy about that.

It's small, about 2,380 km across, less than the width of the United States. Until 2015 the best images showed little more than a blurry dot. Then NASA's New Horizons flew past on 14 July 2015 and revealed a far busier world than anyone expected. There are mountains of water ice several kilometres high. A huge, smooth glacier of nitrogen ice called Sputnik Planitia forms the left side of a bright "heart". And there's a thin atmosphere with layers of blue haze.

Pluto takes 248 years to orbit the Sun. Its largest moon, Charon, is about half its size, and the two orbit a point in the space between them.`,
    interestingFacts: [
      'Pluto has not completed a single orbit since it was discovered in 1930. It will get there in 2178.',
      'Charon is so large relative to Pluto that some call them a double dwarf planet.',
      "Some of Clyde Tombaugh's ashes are on board New Horizons.",
    ],
    atmosphereSummary: 'A thin atmosphere of nitrogen, methane and carbon monoxide that thickens and thins as Pluto moves closer to the Sun and further away.',
    compositionSummary: 'Rock and ice, with surface frosts of nitrogen, methane and carbon monoxide.',
    discoveryInformation: 'Discovered by Clyde Tombaugh at Lowell Observatory on 18 February 1930.',
  },
  'cygnus-x-1': {
    seoTitle: 'Cygnus X-1: The First Black Hole Astronomers Accepted',
    seoDescription: 'Cygnus X-1 is a black hole about 21 times the Sun’s mass, feeding on a giant blue star. How it was found, and the famous bet Stephen Hawking lost.',
    shortDescription: 'One of the first objects widely accepted as a black hole. It pulls gas off a giant blue companion star.',
    descriptionMd: `Cygnus X-1 was picked up in 1964 by Geiger counters on a rocket flight. It was one of the brightest X-ray sources in the sky, and for years nobody was sure what it was.

The answer came from its partner, a blue supergiant star called HDE 226868. That star wobbles back and forth every 5.6 days as it orbits something invisible. Working out the mass of that invisible companion showed it was too heavy to be a neutron star. The most sensible explanation left was a black hole. Gas pulled off the supergiant swirls inward, heats up to millions of degrees and glows in X-rays before it disappears.

Measurements published in 2021 put the black hole at about 21 times the mass of the Sun, heavier than earlier estimates, and about 7,200 light-years from Earth.`,
    interestingFacts: [
      "In 1974 Stephen Hawking bet Kip Thorne that Cygnus X-1 was not a black hole. He admitted defeat in 1990.",
      'It orbits its companion star every 5.6 days.',
      'It was one of the first X-ray sources found outside the Solar System.',
    ],
  },
  'm87-star': {
    seoTitle: 'M87*: The First Black Hole Ever Photographed',
    seoDescription: 'In 2019 the Event Horizon Telescope released the first image of a black hole: M87*, 6.5 billion times the Sun’s mass. How the picture was made.',
    shortDescription: 'The first black hole ever photographed, a giant in the core of galaxy Messier 87 weighing about 6.5 billion Suns.',
    descriptionMd: `M87* sits at the heart of Messier 87, a huge elliptical galaxy about 55 million light-years away in the Virgo Cluster. It's one of the heaviest black holes known, around 6.5 billion times the mass of the Sun. Its event horizon is bigger than the orbit of Neptune.

It isn't quiet. M87* fires a jet of particles moving close to the speed of light, and that jet stretches thousands of light-years out of the galaxy. Astronomers spotted it more than a century ago without knowing what was behind it.

On 10 April 2019 the Event Horizon Telescope team released the picture that made M87* famous: a dark centre ringed by glowing orange light. To get it they linked radio dishes from Hawaii to the South Pole into one virtual telescope the size of Earth. The dark patch is the black hole's shadow. The ring is hot gas whose light is bent around it by gravity.`,
    interestingFacts: [
      'Its event horizon is larger than the orbit of Neptune.',
      'The 2019 image combined data from radio telescopes across the globe, effectively making a telescope as wide as Earth.',
      'The team needed so much data that it was flown around on hard drives instead of sent over the internet.',
    ],
  },
  'sagittarius-a-star': {
    seoTitle: 'Sagittarius A*: The Black Hole at the Milky Way’s Centre',
    seoDescription: 'Sagittarius A* weighs about 4 million Suns and sits 27,000 light-years away. How astronomers proved it was there, and the 2022 image of its shadow.',
    shortDescription: 'The supermassive black hole at the centre of our own galaxy, about four million times the mass of the Sun.',
    descriptionMd: `Sagittarius A* (you say it "Sagittarius A-star") sits at the centre of the Milky Way, about 27,000 light-years from us. Thick dust blocks the view in visible light, so astronomers study the region with infrared and radio telescopes instead.

The proof it's there came from watching stars. For decades two teams, one led by Reinhard Genzel and one by Andrea Ghez, tracked stars whipping around the galactic centre in tight, fast orbits. One of them, S2, goes round every 16 years and reaches several thousand kilometres per second at its closest. The only thing that fits those orbits is about 4.3 million solar masses packed into a tiny space. That work earned the 2020 Nobel Prize in Physics.

On 12 May 2022 the Event Horizon Telescope released the first image of its shadow, a dark centre ringed by glowing gas. It was harder to capture than M87* because gas around Sagittarius A* moves so quickly that the view changes minute by minute.`,
    interestingFacts: [
      'Its mass is about 4.3 million times that of the Sun.',
      'The first image of Sagittarius A* was released on 12 May 2022.',
      'Compared with the black holes that power quasars it is very quiet, feeding on only a trickle of gas.',
    ],
  },
  'gaia-bh1': {
    seoTitle: 'Gaia BH1: The Closest Known Black Hole to Earth',
    seoDescription: 'Gaia BH1 is about 1,560 light-years away and gives off no light at all. How a sky-mapping spacecraft found it from the wobble of a Sun-like star.',
    shortDescription: 'The nearest known black hole to Earth, found from the way it tugs a Sun-like star around.',
    descriptionMd: `Most black holes we know about give themselves away because they're feeding. Gas falls in, heats up and shines in X-rays. Gaia BH1 isn't doing that. It's dormant, so it's almost completely dark.

Astronomers found it in 2022 using data from ESA's Gaia spacecraft, which measures the positions of more than a billion stars with incredible precision. One ordinary Sun-like star in the constellation Ophiuchus was moving in a small loop every 186 days, as if circling something. Follow-up observations showed the unseen partner was about 9.6 times the mass of the Sun. Something that heavy that gives off no light has to be a black hole.

At around 1,560 light-years away, it's the closest black hole we know of. Gaia has since turned up others the same way, including Gaia BH3, which at about 33 solar masses is the heaviest stellar black hole found in our galaxy.`,
    interestingFacts: [
      'It is roughly 9.6 times the mass of the Sun.',
      'Its companion star completes an orbit every 186 days.',
      'There could be millions of quiet black holes like it in the Milky Way that we have not found yet.',
    ],
  },
  sirius: {
    seoTitle: 'Sirius: The Brightest Star in the Night Sky',
    seoDescription: 'Why Sirius outshines every other star, how far away it is and the story of its tiny white-dwarf companion, Sirius B. Plus how to find it tonight.',
    shortDescription: "The brightest star in the night sky. It has a small, faint white dwarf for a partner.",
    descriptionMd: `Sirius, sometimes called the Dog Star, is the brightest star you can see from Earth. That's partly because it really is bright, about 25 times more luminous than the Sun, and partly because it's close, just 8.6 light-years away. To find it in winter from the Northern Hemisphere, follow the three stars of Orion's belt down and to the left.

It isn't alone. In 1844 Friedrich Bessel noticed Sirius was wobbling as though something was pulling on it. In 1862 the telescope maker Alvan Graham Clark finally spotted the culprit, a faint companion now called Sirius B. Sirius B turned out to be a white dwarf: the leftover core of a star that has burned through its fuel. It packs about the mass of the Sun into a ball roughly the size of Earth.

The ancient Egyptians watched for Sirius rising just before dawn, because it came around the time the Nile flooded each year.`,
    interestingFacts: [
      'Sirius A is about twice as massive as the Sun and around 25 times more luminous.',
      'Sirius B was one of the first white dwarfs ever identified.',
      "The phrase 'dog days of summer' comes from Sirius, the brightest star in the constellation Canis Major, the Great Dog.",
    ],
  },
  betelgeuse: {
    seoTitle: 'Betelgeuse: The Red Supergiant That Will Go Supernova',
    seoDescription: 'Betelgeuse is so large it would swallow Mars’s orbit. Why it dimmed in 2019, when it might explode, and why that will not hurt us here on Earth.',
    shortDescription: "A red supergiant in Orion so big that, put in the Sun's place, it would swallow the orbit of Mars.",
    descriptionMd: `Betelgeuse marks Orion's shoulder, and you can see its orange-red colour with the naked eye on a clear winter night. It's a red supergiant, a massive star near the end of its life that has puffed up to enormous size. Estimates vary, but it's likely more than 700 times the Sun's radius and around 550 light-years away.

Stars that big don't last. Betelgeuse is only about 10 million years old, but it's already running low on fuel. At some point, possibly within the next 100,000 years, its core will collapse and it will explode as a supernova. That sounds soon, but in astronomy it means it probably won't happen in our lifetimes.

In late 2019 and early 2020 Betelgeuse faded so much that the shape of Orion looked different, and people wondered if the end was near. It wasn't. Observations showed the star had burped out a cloud of gas that cooled into dust and briefly blocked part of its light.`,
    interestingFacts: [
      'Distance and size estimates vary. Recent studies suggest roughly 550 light-years and more than 700 times the Sun’s radius.',
      'When it explodes it will be bright enough to see in daylight for weeks, but it is far too distant to harm Earth.',
      'Its name comes from Arabic and is usually translated as "the hand of the giant".',
    ],
  },
  'proxima-centauri': {
    seoTitle: 'Proxima Centauri: The Closest Star to the Sun',
    seoDescription: 'Proxima Centauri is 4.24 light-years away and has at least two planets, one in its habitable zone. Why it can’t be seen by eye and what its flares do.',
    shortDescription: 'The nearest star to the Sun: a small, cool red dwarf with at least two known planets.',
    descriptionMd: `Proxima Centauri is 4.24 light-years away. Nothing else is closer. Even so, you can't see it without a telescope, because it's a red dwarf, a small, cool star with only about an eighth of the Sun's mass that gives off very little visible light.

It belongs to the Alpha Centauri system. The two bright Sun-like stars, Alpha Centauri A and B, orbit each other closely, while Proxima circles them from much further out.

In 2016 astronomers announced Proxima b, a planet about the mass of Earth that orbits in the star's habitable zone, where temperatures could allow liquid water. Whether it actually has water, or even an atmosphere, is another matter. Proxima throws out powerful flares that could have stripped a nearby planet bare. A second, smaller planet, Proxima d, was confirmed in 2022.`,
    interestingFacts: [
      'Light from Proxima Centauri takes about 4.24 years to reach us.',
      'Proxima b goes round its star in just 11 days.',
      "Even our fastest spacecraft would need thousands of years to get there.",
    ],
  },
  vega: {
    seoTitle: 'Vega: The Bright Blue Star That Was Once the Pole Star',
    seoDescription: 'Vega, 25 light-years away, spins so fast it bulges. It was the first star photographed after the Sun and will be our pole star again in 12,000 years.',
    shortDescription: "A bright blue-white star that astronomers long used as the reference point for measuring the brightness of every other star.",
    descriptionMd: `Vega is one of the brightest stars in the northern sky and one corner of the Summer Triangle, along with Deneb and Altair. It's about 25 light-years away and twice the mass of the Sun.

It also spins remarkably fast, completing a rotation in under a day. That's quick enough to flatten it, so it's noticeably wider at the equator than pole to pole. For a long time astronomers used Vega as the zero point of the magnitude scale, the standard for how bright stars look.

Earth wobbles slowly on its axis like a spinning top, over about 26,000 years. Because of that, the pole star changes. Around 12,000 BCE Vega was the northern pole star, and it will hold the job again in roughly 12,000 years.`,
    interestingFacts: [
      'In 1850 Vega became the first star other than the Sun to be photographed.',
      'It is surrounded by a disc of dust that may be a sign of planets forming or colliding.',
      'Vega is the star the aliens broadcast from in Carl Sagan’s novel Contact.',
    ],
  },
  polaris: {
    seoTitle: 'Polaris: Facts About the North Star',
    seoDescription: "Polaris barely moves in the sky, which made it a guide for navigators. It isn't the brightest star, and it's actually three stars in one. Here's why.",
    shortDescription: "The North Star: a pulsating supergiant that sits almost straight above Earth's north pole.",
    descriptionMd: `Polaris sits less than a degree from the north celestial pole, the point in the sky that Earth's axis points to. While every other star wheels around it through the night, Polaris barely moves. For centuries that made it a dependable guide for anyone trying to find north. To find it, follow the two stars at the end of the Plough's bowl upwards.

It's not one star but three. The main one, Polaris Aa, is a yellow supergiant and a Cepheid variable, so it pulses in brightness on a regular four-day cycle. Two smaller companions orbit it.

People often assume the North Star must be the brightest in the sky. It isn't. It ranks around 48th. It's only special because of where it sits, and even that won't last. The slow wobble of Earth's axis means other stars will take over as pole star in the distant future.`,
    interestingFacts: [
      'Distance estimates range from about 320 to 450 light-years.',
      'Polaris is not the brightest star in the sky. It ranks around 48th.',
      'It will be closest to the true pole around the year 2100.',
    ],
  },
  rigel: {
    seoTitle: 'Rigel: The Blue Supergiant at the Foot of Orion',
    seoDescription: 'Rigel is roughly 21 times the Sun’s mass and tens of thousands of times brighter. How far away it is, how hot it burns and how it will end.',
    shortDescription: "The brilliant blue-white supergiant at Orion's foot, tens of thousands of times more luminous than the Sun.",
    descriptionMd: `Rigel is the bright blue-white star at the bottom right of Orion, across from the red glow of Betelgeuse. It's usually the brightest star in the constellation, even though it's about 860 light-years away.

It's a young, heavy, very hot star: about 21 times the mass of the Sun, with a surface around 12,000 °C. Depending on the estimate, it gives off somewhere between 60,000 and over 100,000 times as much light as the Sun.

Stars this massive burn fast and die young. Rigel is only around 8 million years old, yet it's already near the end of its hydrogen-burning life. It will probably swell into a red supergiant like Betelgeuse and then end as a supernova.`,
    interestingFacts: [
      'Rigel is roughly 21 times as massive as the Sun.',
      'Its name comes from the Arabic for "foot", as in the foot of the giant.',
      'It is actually a multiple star system, with at least three fainter companions.',
    ],
  },
  'halleys-comet': {
    seoTitle: 'Halley’s Comet: Facts and When It Comes Back in 2061',
    seoDescription: "Halley's Comet returns every 76 years or so, and next appears in 2061. Its history, the 1986 Giotto flyby and the meteor showers it leaves behind.",
    shortDescription: 'The most famous comet of all. It swings back into the inner Solar System roughly every 76 years.',
    descriptionMd: `Comet Halley has been watched for more than 2,000 years. Chinese astronomers recorded it in 240 BCE, and it turns up in the Bayeux Tapestry ahead of the Norman invasion of 1066. But nobody realised these were the same comet coming back until Edmond Halley worked it out in 1705. He predicted it would return in 1758. It did, though he didn't live to see it.

It's the only short-period comet you can regularly see without a telescope. When it last came by, in 1986, several spacecraft flew out to meet it. ESA's Giotto passed within about 600 km of the nucleus and sent back the first close-up pictures of a comet's core: a dark, peanut-shaped lump about 15 km long, jetting out gas and dust.

Halley is due back in mid-2061. If you're around, mark your calendar.`,
    interestingFacts: [
      'Its nucleus is roughly 15 by 8 km, shaped a little like a peanut.',
      'Dust from Halley causes two meteor showers each year: the Eta Aquariids in May and the Orionids in October.',
      'Mark Twain was born just after the comet’s 1835 visit and died the day after its 1910 return, as he had predicted.',
    ],
  },
  '67p-churyumov-gerasimenko': {
    seoTitle: 'Comet 67P: The Rubber-Duck Comet Rosetta Landed On',
    seoDescription: 'Comet 67P was orbited by ESA’s Rosetta for two years and became the first comet with a lander on it. What Rosetta and Philae found there.',
    shortDescription: "The duck-shaped comet orbited by ESA's Rosetta, and the first comet anything landed on.",
    descriptionMd: `Comet 67P/Churyumov–Gerasimenko is about 4 km across at its widest. Before 2014 it was just another faint comet that loops around the Sun every six and a half years. Then ESA's Rosetta spacecraft arrived after a ten-year journey, and the first close-up images showed a strange shape: two lobes joined by a narrow neck, like a rubber duck.

On 12 November 2014 Rosetta released a small lander called Philae. Its harpoons didn't fire, so it bounced twice and came to rest in the shadow of a cliff, where its solar panels couldn't get enough light. It still managed about 60 hours of science before its batteries ran out.

Rosetta stayed with the comet for two years and watched it wake up as it came closer to the Sun. It found organic molecules and an amino acid, glycine. It also found that the comet's water has a different chemical signature from Earth's oceans. On 30 September 2016 Rosetta itself was steered down onto the surface to end the mission.`,
    interestingFacts: [
      'Its two lobes give it a rubber-duck shape. They were probably once two separate bodies that gently stuck together.',
      'Rosetta ended its mission with a controlled descent onto the comet on 30 September 2016.',
      'Philae was found in a photo just a few weeks before the mission ended, wedged in a dark crack.',
    ],
  },
  'hale-bopp': {
    seoTitle: 'Comet Hale-Bopp: The Great Comet of 1997',
    seoDescription: 'Hale-Bopp was visible to the naked eye for about 18 months, a record. How two amateurs found it, why it was so bright, and when it will return.',
    shortDescription: 'The "Great Comet of 1997", which stayed visible to the naked eye for about 18 months.',
    descriptionMd: `Comet Hale–Bopp (officially C/1995 O1) was found on 23 July 1995 by two people at the same time, hundreds of kilometres apart. Alan Hale spotted it from his driveway in New Mexico, and Thomas Bopp saw it through a friend's telescope in the Arizona desert.

What made it special was its size. Its nucleus is thought to be somewhere between 40 and 60 km across, far bigger than a typical comet. That meant it was bright even while still far from the Sun. It stayed visible to the naked eye for about 18 months, longer than any comet on record, and peaked in the spring of 1997 with a white dust tail and a separate blue tail of gas.

Because it was in the sky for so long, and over cities as well as dark countryside, it's probably one of the most-watched comets in history.`,
    interestingFacts: [
      'Estimates of its nucleus range from about 40 to 60 km across.',
      'It will not be back for roughly 2,400 years.',
      'It had a third tail, made of sodium, that only showed up with special instruments.',
    ],
  },
  'comet-neowise': {
    seoTitle: 'Comet NEOWISE: The Bright Comet of Summer 2020',
    seoDescription: 'Comet NEOWISE lit up July 2020 skies and was the brightest comet seen from the Northern Hemisphere in decades. How it was found and when it returns.',
    shortDescription: 'The brightest comet seen from the Northern Hemisphere in decades, a highlight of July 2020 skies.',
    descriptionMd: `Comet C/2020 F3 was discovered on 27 March 2020 by NASA's NEOWISE space telescope, which hunts for asteroids and comets in infrared light. Plenty of comets break apart when they pass close to the Sun. This one survived its closest approach in early July and came out the other side with a long, curved dust tail.

For a few weeks in July 2020 you could see it with the naked eye, low in the north-west after sunset. For many people stuck at home during lockdowns, it was a welcome reason to step outside and look up. Photos of it over city skylines and mountains were everywhere.

It made its closest pass to Earth on 23 July 2020 at about 103 million km, so it was never anywhere near us.`,
    interestingFacts: [
      'It will not return for several thousand years.',
      'Its nucleus is about 5 km across.',
      'Astronauts on the International Space Station photographed it from orbit.',
    ],
  },
  'milky-way': {
    seoTitle: 'The Milky Way: Facts About Our Home Galaxy',
    seoDescription: 'How big the Milky Way is, how many stars it holds, where the Sun sits and how long one orbit takes. Plus what may happen when Andromeda gets close.',
    shortDescription: 'Our home galaxy: a barred spiral of hundreds of billions of stars, with the Sun out in one of its smaller arms.',
    descriptionMd: `On a dark night, away from city lights, the Milky Way shows up as a pale band across the sky. That band is our own galaxy seen edge-on from inside. It's a flat, rotating disc of stars, gas and dust about 100,000 light-years across, with a bar of stars through the middle and spiral arms curling out from it.

The Sun sits about 26,000 light-years from the centre, in a minor arm called the Orion Spur. We're moving around the galaxy at about 230 km per second, but the circuit is so big that one lap takes roughly 230 million years. The last time we were at this point in our orbit, the first dinosaurs were just appearing.

At the very centre, hidden behind dust, is a black hole called Sagittarius A*, about four million times the mass of the Sun.`,
    interestingFacts: [
      'It contains an estimated 100 to 400 billion stars.',
      'Estimates of its diameter range from about 87,000 to over 100,000 light-years.',
      'A collision with the Andromeda Galaxy was long thought certain in 4 to 5 billion years. A 2025 study put the odds nearer a coin toss over the next 10 billion.',
    ],
  },
  'andromeda-galaxy': {
    seoTitle: 'Andromeda Galaxy: Our Nearest Big Neighbour',
    seoDescription: 'Andromeda is 2.5 million light-years away and you can see it with your own eyes. How big it is, how to find it, and whether it will hit the Milky Way.',
    shortDescription: 'The nearest large galaxy to ours and the most distant thing most people can see with the naked eye.',
    descriptionMd: `The Andromeda Galaxy, also known as Messier 31, is about 2.5 million light-years away. Under a properly dark sky you can see it as a faint, stretched-out smudge in the constellation Andromeda. When you do, you're looking at light that set off before modern humans existed.

It's the largest galaxy in our Local Group, a spiral roughly the same type as the Milky Way but wider, with something like a trillion stars. It's coming towards us at about 110 km per second.

For a long time astronomers expected the two galaxies to collide in 4 or 5 billion years. A 2025 study using newer data found the outcome is much less certain, with roughly even odds of a merger in the next 10 billion years. Even if they do merge, the stars are so far apart that hardly any would actually hit each other.`,
    interestingFacts: [
      'It holds roughly one trillion stars.',
      'Light leaving Andromeda today will reach Earth in about 2.5 million years.',
      'In 1923 Edwin Hubble used a variable star in Andromeda to prove it was a separate galaxy, not a cloud inside the Milky Way.',
    ],
  },
  'triangulum-galaxy': {
    seoTitle: 'Triangulum Galaxy (M33): The Small Spiral Next Door',
    seoDescription: 'M33 is the third-biggest galaxy in our Local Group, full of new stars and home to the giant nebula NGC 604. Its size, distance and how to spot it.',
    shortDescription: 'The third-largest member of the Local Group: a loosely wound spiral full of star-forming regions.',
    descriptionMd: `The Triangulum Galaxy, or Messier 33, is about 2.7 million light-years away, a little further than Andromeda. It's much smaller than either the Milky Way or Andromeda, with roughly 40 billion stars, but it's still the third-largest galaxy in our Local Group.

It's a loose, open spiral seen nearly face-on, so astronomers get a clear view of its structure. It's also busy making new stars. NGC 604, a cloud of glowing gas inside it, is about 1,500 light-years across and one of the largest star-forming regions known. Hundreds of hot young stars light it from within.

From a very dark site, sharp-eyed observers can just make out M33 without a telescope. It's one of the most distant objects you can see unaided.`,
    interestingFacts: [
      'It contains an estimated 40 billion stars.',
      'It may be gravitationally bound to Andromeda as a satellite.',
      'Unlike the Milky Way, it seems to have no big black hole at its centre.',
    ],
  },
  'large-magellanic-cloud': {
    seoTitle: 'Large Magellanic Cloud: The Milky Way’s Bright Neighbour',
    seoDescription: 'The Large Magellanic Cloud is a small galaxy 160,000 light-years away, home to the Tarantula Nebula and Supernova 1987A. How to see it from the south.',
    shortDescription: 'A small satellite galaxy of the Milky Way that looks like a detached cloud in southern skies.',
    descriptionMd: `From the Southern Hemisphere, the Large Magellanic Cloud looks like a piece of the Milky Way that has drifted off on its own. It's actually a separate galaxy about 160,000 light-years away, much smaller than ours, that orbits the Milky Way along with its smaller partner, the Small Magellanic Cloud.

It's named after Ferdinand Magellan, whose crew described it during their voyage around the world in 1519. People in the Southern Hemisphere had of course known about it for thousands of years, and the Persian astronomer al-Sufi wrote about it around 964.

It's home to the Tarantula Nebula, the most active star-forming region in our whole Local Group. In February 1987 a star in the LMC exploded as Supernova 1987A. It was the closest supernova seen since the invention of the telescope, and astronomers are still studying the expanding wreckage.`,
    interestingFacts: [
      'It appears as a bright patch in the southern night sky, visible even with some moonlight.',
      'Supernova 1987A was visible to the naked eye in February 1987.',
      'Detectors on Earth caught a burst of neutrinos from that supernova hours before its light was seen.',
    ],
  },
  'whirlpool-galaxy': {
    seoTitle: 'Whirlpool Galaxy (M51): A Classic Face-On Spiral',
    seoDescription: 'The Whirlpool Galaxy shows two perfect spiral arms while a smaller galaxy tugs on one of them. Distance, history and why it is so photogenic.',
    shortDescription: 'A striking face-on spiral galaxy being tugged on by a smaller companion.',
    descriptionMd: `Messier 51, the Whirlpool Galaxy, is a spiral we happen to see almost face-on, so its two arms are laid out clearly. It's somewhere between 23 and 31 million light-years away in the constellation Canes Venatici, near the handle of the Plough.

The bright blob at the end of one arm is a separate, smaller galaxy called NGC 5195. The two have been passing close to each other, and the companion's gravity is pulling on the Whirlpool's arm. That kind of disturbance squeezes clouds of gas and can set off bursts of star formation, which is part of why the arms are so well defined.

In 1845 Lord Rosse sketched it through his giant telescope in Ireland. It was the first time anyone had seen spiral structure in what were then called nebulae. Nobody yet knew they were galaxies.`,
    interestingFacts: [
      'It was the first galaxy whose spiral shape was seen, by Lord Rosse in 1845.',
      'Distance estimates range from about 23 to 31 million light-years.',
      'Several supernovae have been spotted in it since 1994.',
    ],
  },
  'sombrero-galaxy': {
    seoTitle: 'Sombrero Galaxy (M104): The Galaxy Shaped Like a Hat',
    seoDescription: 'The Sombrero Galaxy has a bright core and a dark ring of dust, seen almost edge-on. How far away it is, what sits in its centre, and how to see it.',
    shortDescription: 'An edge-on galaxy with a bright central bulge and a dark lane of dust that makes it look like a hat.',
    descriptionMd: `Messier 104 lies about 30 million light-years away in the constellation Virgo. We see it almost exactly edge-on, which gives it its famous look: a bright, bulging core with a dark band of dust running straight across it, like the brim of a Mexican sombrero.

That dark lane is a ring of cool gas and dust circling the galaxy, and it's where most of its new stars are forming. In 2024 the James Webb Space Telescope photographed it in infrared, and the bright core all but vanished. The dust ring stood out as a smooth, clumpy halo instead.

At the centre sits a supermassive black hole about a billion times the mass of the Sun, one of the heaviest found in a nearby galaxy.`,
    interestingFacts: [
      'Its brim-like dust ring gives it the name "Sombrero".',
      'It is bright enough to pick out with a small backyard telescope.',
      'It has around 2,000 globular clusters, far more than the Milky Way.',
    ],
  },
  'messier-87': {
    seoTitle: 'Messier 87: The Giant Galaxy With a Black Hole Jet',
    seoDescription: 'M87 is one of the biggest galaxies near us, ringed by 12,000 star clusters and firing a 5,000-light-year jet from the first black hole ever imaged.',
    shortDescription: 'A giant elliptical galaxy in the Virgo Cluster, home to the first black hole ever photographed.',
    descriptionMd: `Messier 87 is a giant elliptical galaxy about 55 million light-years away, near the centre of the Virgo Cluster. Unlike the Milky Way it has no spiral arms and makes few new stars. It's a vast, round swarm of mostly old stars, one of the most massive galaxies in our part of the universe.

Its most famous feature is a jet. A narrow beam of particles shoots out of the core at close to the speed of light and stretches about 5,000 light-years. Heber Curtis noticed it in 1918 and described it as a "curious straight ray". Today we know it's driven by M87*, the supermassive black hole at the galaxy's centre, which in 2019 became the first black hole ever photographed.

M87 is also surrounded by an unusual number of globular clusters, tight balls of ancient stars, possibly 12,000 of them.`,
    interestingFacts: [
      'It is surrounded by an estimated 12,000 globular star clusters. The Milky Way has about 150.',
      'Its jet extends roughly 5,000 light-years.',
      'It is one of the brightest radio sources in the sky.',
    ],
  },
};
