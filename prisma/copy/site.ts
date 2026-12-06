/** Reader-facing copy for everything except celestial bodies. Keys match slugs (or titles where noted). */

export const SETTINGS_COPY: Record<string, Record<string, unknown>> = {
  'site.seo': {
    defaultTitle: 'HyperXion: Planets, Space Missions and Astronomy Explained',
    titleTemplate: '%s · HyperXion',
    defaultDescription: 'Planets, moons, stars and black holes explained in plain English, with real data and sources. Follow space missions and test yourself with free quizzes.',
  },
  'site.footer': { text: 'Every number on HyperXion comes with a source. When something is our own concept rather than a real mission, we say so.' },
  'site.announcement': { message: 'Europa Clipper is on its way to Jupiter. Follow the mission.' },
};

export const PAGE_COPY: Record<string, { seoTitle: string | null; seoDescription: string }> = {
  home: { seoTitle: null, seoDescription: 'Planets, moons, stars and black holes explained in plain English, with real data and sources. Follow space missions and test yourself with free quizzes.' },
  about: { seoTitle: 'About Us and How We Check Our Facts', seoDescription: 'Who runs HyperXion, why we built it and how we check every number before it goes live. Plus how we label concept projects so nobody is misled.' },
  contact: { seoTitle: 'Contact HyperXion', seoDescription: 'Spotted a mistake, got a question or want to work with us? Here is how to reach the HyperXion team, and what to include if you are sending a correction.' },
  privacy: { seoTitle: 'Privacy Policy', seoDescription: 'What information HyperXion collects when you use the site and take quizzes, why we collect it and how to contact us about your privacy.' },
  terms: { seoTitle: 'Terms of Use', seoDescription: 'The terms for using HyperXion, including how our content and the credited images on the site may be used.' },
  explore: { seoTitle: 'Explore Space: Planets, Stars, Galaxies and Missions', seoDescription: 'Not sure where to start? Pick a destination: the planets, the nearest stars, distant galaxies or the spacecraft and missions exploring them.' },
  'solar-system': { seoTitle: 'The Solar System: Planets, Moons and Dwarf Planets', seoDescription: 'A guide to the Sun, all eight planets, the dwarf planets and the moons worth knowing, with sizes, temperatures, distances and what makes each world odd.' },
  'black-holes': { seoTitle: 'Black Holes: How They Form and the Famous Ones We Know', seoDescription: 'What a black hole actually is, how astronomers find something that gives off no light, and the stories of M87*, Sagittarius A*, Cygnus X-1 and Gaia BH1.' },
  stars: { seoTitle: 'Famous Stars: Sirius, Betelgeuse, Polaris and More', seoDescription: 'How far away the best-known stars in the night sky are, how big they get, and why a few of them, like Betelgeuse, are close to the end of their lives.' },
  galaxies: { seoTitle: 'Galaxies Explained: The Milky Way, Andromeda and Beyond', seoDescription: 'Spiral, elliptical and irregular galaxies with real distances and sizes. Start with our own Milky Way, then head out to Andromeda, M87 and the Sombrero.' },
  comets: { seoTitle: 'Famous Comets: Halley, Hale-Bopp, NEOWISE and 67P', seoDescription: "Where comets come from, why they grow tails near the Sun, and the stories behind the famous ones, including Halley's next visit in 2061." },
  spacecraft: { seoTitle: 'Spacecraft and Space Telescopes: Hubble, Webb, Voyager and the ISS', seoDescription: "What each spacecraft was built to do, where it is now, how it's powered and what it found. Telescopes, probes and the space station in one place." },
  'rocket-science': { seoTitle: 'Rocket Science Guides: Free PDFs on Propulsion and Orbits', seoDescription: 'Short, free PDF guides to how rockets work: thrust, the rocket equation, delta-v and orbital mechanics, with worked numbers you can check yourself.' },
};

/** Section text merged into existing content (media IDs and other fields are kept). Key: `${pageSlug}:${sectionKey}`. */
export const SECTION_COPY: Record<string, Record<string, unknown>> = {
  'home:hero': {
    eyebrow: 'Space Exploration & Technology',
    title: 'Explore the universe with HyperXion',
    subtitle: 'Planets, moons, stars and the missions sent to study them, explained in plain English with real data behind every number.',
  },
  'home:featured_bodies': { title: 'Explore the Solar System', subtitle: 'A few good places to start.' },
  'home:featured_missions': { title: 'Featured missions', subtitle: 'Real missions, historic ones and a couple of our own concept studies, each clearly labelled.' },
  'home:roadmap_highlights': { title: 'Roadmap highlights', subtitle: "What's done, what's in progress and what's coming next." },
  'home:discoveries_quiz': { title: 'Discoveries & quizzes', subtitle: 'Read something new, then see how much of it stuck.' },
  'home:about': {
    title: 'About HyperXion',
    bodyMd: "HyperXion is a space site for curious people. We take the planets, stars and missions you've heard about and explain them properly, with the real numbers and a link to where they came from. When something is our own concept rather than a real mission, we say so right at the top.",
  },
  'about:hero': { eyebrow: 'About', title: 'Making space make sense', subtitle: 'Who we are, why we built this, and how we check what we publish.' },
  'about:rich_text': {
    title: 'Why we built HyperXion',
    bodyMd: `Most space news gives you a headline and a pretty picture and leaves it there. We wanted somewhere you could go one step further: how big is it, how far away, how hot, and how do we actually know?

So every planet, moon, star and galaxy on HyperXion has its key numbers laid out with units, and a list of the sources they came from. Missions show their real status and dates, and we update them when things change.

### How we check our facts

- Every scientific value comes with a unit and a source, usually NASA, ESA or a peer-reviewed paper.
- Where scientists disagree, or the estimates have a wide range, we tell you that instead of picking one number and hoping for the best.
- Real missions name the agency or company running them.
- Our own concept projects and research plans are labelled as concepts. They are not real missions and we never present them as if they were.

### Found a mistake?

Space science moves quickly, and we do get things wrong sometimes. If you spot something that looks off, let us know through the contact page and include a source if you have one. We read every correction.`,
  },
  'about:stats': { title: 'At a glance' },
  'contact:hero': { eyebrow: 'Contact', title: 'Get in touch', subtitle: "Questions, corrections or an idea for working together? We'd like to hear it." },
  'contact:contact_info': {
    title: 'Contact details',
    bodyMd: 'Think one of our numbers is wrong? Tell us which page it is on and, if you can, link to a source. We check every correction we receive and update the page if it turns out you are right.',
  },
  'spacecraft:hero': { eyebrow: 'Spacecraft', title: 'The machines that explore for us', subtitle: 'Telescopes, probes, rovers and one very large space station. What each was built for and what it found.' },
  'rocket-science:hero': { eyebrow: 'Rocket Science', title: 'Learn how spaceflight works', subtitle: 'Short PDF guides on propulsion, orbits and spacecraft engineering. Free to read and download, no account needed.' },
  'stars:hero': { eyebrow: 'Stars', title: 'Suns beyond our Sun', subtitle: 'Red dwarfs, blue supergiants and the brightest lights in the night sky, with how far away they are and how they will end.' },
  'galaxies:hero': { eyebrow: 'Galaxies', title: 'Islands of stars', subtitle: 'From our own Milky Way to giants tens of millions of light-years away. Distances, sizes and what makes each one different.' },
  'solar-system:hero': { eyebrow: 'Solar System', title: 'Our cosmic neighbourhood', subtitle: 'One star, eight planets and a lot of smaller worlds. Pick any of them to see the numbers and the story behind it.' },
  'black-holes:hero': { eyebrow: 'Black holes', title: 'Where light cannot escape', subtitle: 'Places where gravity is so strong that nothing gets back out, not even light. These are the ones astronomers know best.' },
  'explore:hero': { eyebrow: 'Explore', title: 'Where would you like to go?', subtitle: 'Pick a destination. The planets are a good place to start.' },
  'explore:featured_bodies': { title: 'Worlds to visit' },
  'explore:featured_missions': { title: 'Missions to follow' },
  'explore:cta': { title: 'Ready for a challenge?', bodyMd: "See how much you remember. Our quizzes take a few minutes and you'll get the answers explained at the end." },
  'comets:hero': { eyebrow: 'Comets', title: 'Icy wanderers of the Solar System', subtitle: 'Frozen leftovers from when the planets formed. Bring one close to the Sun and it lights up with a tail millions of kilometres long.' },
};

type MissionCopy = { title?: string; seoTitle: string; seoDescription: string; summary: string; descriptionMd: string };
export const MISSION_COPY: Record<string, MissionCopy> = {
  perseverance: {
    title: 'Mars 2020: Perseverance Rover',
    seoTitle: 'Perseverance Rover: NASA’s Search for Life on Mars',
    seoDescription: 'Perseverance landed in Jezero Crater in 2021 to look for signs of ancient life and collect rock samples. What it has found, plus the Ingenuity helicopter.',
    summary: 'NASA rover exploring Jezero Crater, looking for signs of ancient microbial life and sealing rock samples in tubes for a possible return to Earth.',
    descriptionMd: `Perseverance touched down in Jezero Crater on 18 February 2021. NASA picked the spot because billions of years ago the crater held a lake, fed by a river that left a fan-shaped delta of sediment. On Earth, places like that are good at preserving traces of life, so if Mars ever had any, this is a sensible place to look.

The rover is about the size of a small car. It carries cameras, a drill, instruments that can map the chemistry of a rock in fine detail, and a system for sealing rock cores into sample tubes. Some of those tubes have been left on the surface as a backup cache. Bringing them back to Earth would need another mission, and plans for that have been under review.

Perseverance didn't travel alone. Strapped to its belly was Ingenuity, a 1.8 kg helicopter meant to make a handful of test flights. It made 72 before a damaged rotor grounded it in January 2024, and it was the first aircraft to fly under its own power on another planet.

*Real-world mission operated by NASA. HyperXion covers it for educational purposes.*`,
  },
  'europa-clipper': {
    seoTitle: 'Europa Clipper: NASA’s Mission to Jupiter’s Ocean Moon',
    seoDescription: 'Europa Clipper launched in October 2024 and reaches Jupiter in 2030. Why NASA is sending it, its route there and what it will look for at Europa.',
    summary: "NASA spacecraft on its way to Jupiter to find out whether the ocean under Europa's ice could support life.",
    descriptionMd: `Europa Clipper launched on a Falcon Heavy rocket on 14 October 2024. It's the largest spacecraft NASA has built for a planetary mission, with solar arrays that stretch about 30 m from tip to tip. They need to be that big because sunlight at Jupiter is about 25 times weaker than at Earth.

It can't fly straight there. Instead it's taking a looping route, borrowing speed from a flyby of Mars in early 2025 and another of Earth in late 2026, and it's due to arrive at Jupiter in April 2030.

Once it gets there it won't orbit Europa itself, because Jupiter's radiation near the moon is fierce enough to fry electronics. It will orbit Jupiter and swing past Europa around 49 times, sometimes just 25 km above the ice. Each pass it will map the surface, measure how thick the ice shell is, and sniff the thin atmosphere for clues about the ocean underneath. The goal isn't to find life. It's to work out whether Europa has what life would need.

*Real-world mission operated by NASA. HyperXion covers it for educational purposes.*`,
  },
  'voyager-1': {
    seoTitle: 'Voyager 1: The Most Distant Spacecraft From Earth',
    seoDescription: 'Launched in 1977, Voyager 1 flew past Jupiter and Saturn and in 2012 became the first spacecraft in interstellar space. Where it is now and how it keeps going.',
    summary: 'The most distant human-made object, still sending data from interstellar space almost 50 years after launch.',
    descriptionMd: `Voyager 1 launched on 5 September 1977, a couple of weeks after its twin, Voyager 2. It was built for a four-year tour of Jupiter and Saturn. It flew past Jupiter in March 1979 and Saturn in November 1980, and sent back close-up images of both planets and their moons that changed what scientists thought those worlds were like.

After Saturn its path curved up and out of the plane of the planets, and it has been heading away from the Sun ever since. On 25 August 2012 it crossed the heliopause, the boundary where the Sun's wind gives way to the gas between the stars. That made it the first spacecraft to reach interstellar space.

It's now more than 24 billion km away, and a radio signal takes over 22 hours to cross the gap each way. Its plutonium power source weakens every year, so engineers have been switching off instruments and heaters one by one to keep it talking for as long as they can.

*Real-world mission operated by NASA.*`,
  },
  'apollo-11': {
    seoTitle: 'Apollo 11: The First Moon Landing, Step by Step',
    seoDescription: 'On 20 July 1969 Neil Armstrong and Buzz Aldrin landed on the Moon. The crew, the timeline from launch to splashdown, and what they brought home.',
    summary: 'The first crewed Moon landing. Neil Armstrong and Buzz Aldrin walked on the lunar surface on 20 July 1969.',
    descriptionMd: `Apollo 11 lifted off from Kennedy Space Center on a Saturn V rocket on 16 July 1969, with Neil Armstrong, Buzz Aldrin and Michael Collins on board. Four days later, while Collins stayed in orbit in the command module Columbia, Armstrong and Aldrin flew the lunar module Eagle down to the Sea of Tranquility.

The landing was closer than it looked on TV. The computer kept flashing alarms, and the planned spot turned out to be strewn with boulders, so Armstrong took manual control and flew on until he found a clear patch. By the time Eagle settled, there were only seconds of fuel left before they would have had to abort.

Armstrong stepped onto the surface about six and a half hours later, and Aldrin followed him. They spent around two and a half hours outside, setting up experiments and collecting 21.5 kg of rock and soil. The crew splashed down safely in the Pacific on 24 July 1969.

*Historical mission.*`,
  },
  'hx-lunar-data-relay': {
    seoTitle: 'Lunar Far-Side Data Relay: A HyperXion Concept Study',
    seoDescription: 'A HyperXion concept study, not a real mission: how a small network of relay satellites could keep science stations on the Moon’s far side in contact.',
    summary: "A HyperXion concept study looking at how a small network of relay satellites could keep the Moon's far side in contact with Earth.",
    descriptionMd: `**This is a concept study, not a real mission.** Nothing has been built or launched. It's a design exercise by the HyperXion team.

The far side of the Moon never faces Earth, so anything working there can't talk to us directly. That's a problem for scientists, because the far side is one of the best radio-quiet places in the inner Solar System. China's Chang'e 4 lander got around it with a single relay satellite parked beyond the Moon.

This study asks what it would take to give the far side continuous coverage instead. It looks at how many small relay satellites you'd need, what orbits would work best, and how much data each link could carry.`,
  },
  'hx-exoplanet-atmosphere-survey': {
    seoTitle: 'Exoplanet Atmosphere Survey: A HyperXion Research Plan',
    seoDescription: 'A planned HyperXion project, not a telescope mission: collecting published exoplanet atmosphere results into one easy-to-read learning resource.',
    summary: 'A planned HyperXion project to gather published observations of exoplanet atmospheres into one easy-to-follow learning resource.',
    descriptionMd: `**This is planned research, not a telescope mission.** We aren't observing anything ourselves.

Telescopes like James Webb are now measuring what the air is made of on planets around other stars. The results come out in scientific papers that are hard going for most readers. The plan is to collect the openly published measurements and present them in a way that makes sense without a physics degree: which planets, which gases were found, and how confident the scientists are.`,
  },
};

type CraftCopy = { seoTitle: string; seoDescription: string; shortDescription: string; descriptionMd: string; interestingFacts?: string[] };
export const CRAFT_COPY: Record<string, CraftCopy> = {
  'hubble-space-telescope': {
    seoTitle: 'Hubble Space Telescope: History, Facts and Discoveries',
    seoDescription: 'Hubble launched in 1990 with a flawed mirror and went on to change astronomy. How it was fixed, what it discovered and how long it might keep going.',
    shortDescription: 'The telescope that changed astronomy, sending back sharp views from above the atmosphere for more than three decades.',
    descriptionMd: `Hubble was carried into orbit by the Space Shuttle Discovery on 24 April 1990. It circles Earth about 540 km up, above the air that blurs the view from the ground. Its main mirror is 2.4 m across, and it sees in ultraviolet, visible and near-infrared light.

The start was embarrassing. Its first images were fuzzy because the main mirror had been ground to slightly the wrong shape, off by about a fiftieth of the width of a human hair. In December 1993 astronauts flew up and fitted corrective optics, a bit like giving it glasses, and the pictures came back sharp.

Astronauts visited five times in all between 1993 and 2009 to repair and upgrade it. Since then it has carried on alone. Hubble helped pin down the age of the universe, found that the expansion of the universe is speeding up, and took the Deep Field images that showed thousands of galaxies in a patch of sky that looked empty.`,
    interestingFacts: [
      'Hubble helped measure how fast the universe is expanding.',
      'A flaw in its mirror was corrected during the first servicing mission in 1993.',
      'It goes round Earth about every 95 minutes.',
    ],
  },
  'international-space-station': {
    seoTitle: 'International Space Station: Facts, Speed and Life on Board',
    seoDescription: 'The ISS has had people on board since November 2000. How fast it goes, who built it, what the crew do all day and what happens when it retires.',
    shortDescription: 'A laboratory in orbit that has had people living on board without a break since November 2000.',
    descriptionMd: `The International Space Station was built in orbit, one module at a time, starting in 1998. The US, Russia, Europe, Japan and Canada all contributed pieces. Put together it's about the size of a football pitch, and it's the largest structure humans have ever put in space.

It orbits about 400 km up and goes round Earth every 90 minutes or so. Crews usually spend about six months on board. Their days are packed with experiments in biology, physics and medicine, many of which only work in microgravity. A lot of the research is about the people themselves: how bones, muscles and eyesight change over a long stay, which matters for any future trip to Mars.

People have lived on the station continuously since 2 November 2000. NASA plans to retire it around 2030 and guide it down into a remote part of the Pacific Ocean.`,
    interestingFacts: [
      'The station travels at about 28,000 km/h.',
      'Crews see roughly 16 sunrises and 16 sunsets every day.',
      'On a clear night you can see it from the ground as a bright, steady light moving across the sky.',
    ],
  },
  'voyager-1-spacecraft': {
    seoTitle: 'Voyager 1 Spacecraft: Instruments, Golden Record and Power',
    seoDescription: 'How Voyager 1 is built, how it still runs almost 50 years on, and the story behind the Golden Record and the Pale Blue Dot photo of Earth.',
    shortDescription: 'The most distant human-made object, still sending data back from interstellar space.',
    descriptionMd: `Voyager 1 weighs about 825 kg and is built around a 3.7 m dish antenna that's always pointed back at Earth. It runs on electricity from the heat of decaying plutonium, since solar panels would be useless so far from the Sun. That power drops a little every year, which is why the team has been turning instruments off over time.

It flew past Jupiter and Saturn before heading out of the Solar System, and in 2012 it became the first spacecraft to cross into interstellar space.

Fixed to its side is the Golden Record, a gold-plated copper disc with sounds and images from Earth: greetings in 55 languages, whale song, music from Bach to Chuck Berry and diagrams showing where we are. It's a message in a bottle. The chance anyone finds it is tiny, but it will last far longer than we will.`,
    interestingFacts: [
      'Radio signals from Voyager 1 take more than 22 hours to reach Earth.',
      'In 1990 it took the famous "Pale Blue Dot" image, showing Earth as a speck in a sunbeam.',
      'Its computers have about 70 KB of memory in total.',
    ],
  },
  'parker-solar-probe': {
    seoTitle: 'Parker Solar Probe: The Fastest Object Ever Built',
    seoDescription: 'Parker Solar Probe flies through the Sun’s atmosphere at up to 692,000 km/h. How its heat shield survives and what it is learning about the solar wind.',
    shortDescription: "The fastest object ever built, flying through the Sun's outer atmosphere.",
    descriptionMd: `Parker Solar Probe launched in August 2018 with one job: get closer to the Sun than anything before and find out how it works up close. In particular, scientists want to know why the Sun's outer atmosphere, the corona, is hundreds of times hotter than the surface below it, and what flings the solar wind out into space.

Getting close to the Sun is surprisingly hard. You have to shed most of the speed Earth gives you, so Parker has used seven flybys of Venus to shrink its orbit step by step. In April 2021 it became the first spacecraft to fly through the corona. On 24 December 2024 it made its closest approach, about 6.1 million km from the surface, moving at around 692,000 km/h.

What keeps it alive is an 11.4 cm-thick heat shield made of carbon foam. The side facing the Sun reaches about 1,400 °C, while the instruments behind it stay at roughly room temperature.`,
    interestingFacts: [
      'In 2021 it became the first spacecraft to "touch" the Sun by entering the corona.',
      'Its heat shield faces temperatures of around 1,400 °C.',
      "At top speed it could fly from London to New York in under 30 seconds.",
    ],
  },
  'james-webb-space-telescope': {
    seoTitle: 'James Webb Space Telescope: How It Works and What It Sees',
    seoDescription: 'Webb is the biggest telescope in space, seeing in infrared from 1.5 million km away. How its mirror and sunshield work and what it has found so far.',
    shortDescription: 'The largest and most powerful space telescope ever launched, built to see the universe in infrared light.',
    descriptionMd: `The James Webb Space Telescope launched on Christmas Day 2021 on an Ariane 5 rocket. It was far too big to fit inside the rocket fully assembled, so it went up folded and spent two nerve-racking weeks unfolding itself in space. Hundreds of parts had to work the first time, with no way to send anyone to fix them.

Its main mirror is 6.5 m wide, made of 18 hexagonal segments of beryllium coated in a thin layer of gold. Webb sees mainly in infrared, which lets it look through dust clouds where stars are forming and pick up light from the earliest galaxies, stretched into infrared by the expansion of the universe.

Infrared telescopes have to be very cold, so Webb sits about 1.5 million km from Earth with a five-layer sunshield blocking heat from the Sun, Earth and Moon. Its first full-colour images were released in July 2022. Since then it has found galaxies from just a few hundred million years after the Big Bang and measured the atmospheres of planets around other stars.`,
    interestingFacts: [
      'Its sunshield is about the size of a tennis court.',
      "Webb's first full-colour images were released in July 2022.",
      'The cold side of the telescope runs at below -230 °C.',
    ],
  },
};

type ArticleCopy = { seoTitle: string; seoDescription: string; summary?: string; contentMd?: string };
export const ARTICLE_COPY: Record<string, ArticleCopy> = {
  'why-europa-might-host-life': {
    seoTitle: 'Could There Be Life on Europa? What Scientists Think',
    seoDescription: "Jupiter's moon Europa probably hides a salty ocean under its ice. Here's the evidence for it, why it might be habitable and how Europa Clipper will find out.",
    summary: "Under a shell of ice, Jupiter's moon Europa seems to hide a global ocean. Here's why scientists think it could be habitable.",
    contentMd: `## How we know there's an ocean

Nobody has seen Europa's ocean directly. The best evidence came from NASA's Galileo spacecraft in the late 1990s. Jupiter has a powerful magnetic field, and as Europa moves through it, Galileo's magnetometer picked up a response that only made sense if there was a layer of electrically conducting liquid under the ice. Salty water fits that perfectly.

The surface backs this up. Europa's ice is covered in cracks and ridges and has very few craters, which means it's young and keeps being reshaped. In places the ice looks like it has broken into rafts that drifted and refroze, the kind of thing you'd expect if there's liquid not far below.

## What life would need

Life as we know it needs three things: **liquid water**, the right **chemical ingredients** and a source of **energy**. Europa might have all three.

The water is the easy part, if the ocean is there. Energy comes from Jupiter. As Europa orbits, Jupiter's gravity squeezes and stretches it, and that constant flexing produces heat. The chemistry might come from the ocean floor. If water is in contact with rock down there, it could set up something like the hydrothermal vents in Earth's deep oceans, which support whole ecosystems without any sunlight at all.

## What happens next

None of this means there's anything alive on Europa. It means it's one of the few places worth checking. NASA's Europa Clipper is on its way and should reach Jupiter in 2030. Over dozens of close flybys it will measure the thickness of the ice, map what the surface is made of and look for plumes of water escaping into space. ESA's JUICE mission will also pass by Europa on its way to Ganymede.`,
  },
  'reading-the-solar-system-scale': {
    seoTitle: 'How Big Is the Solar System? Distances Made Simple',
    seoDescription: 'Most Solar System diagrams are wildly out of scale. A simple way to picture the real distances, plus what astronomical units and light-minutes mean.',
    summary: 'Astronomical units, light-minutes, and why almost every picture of the Solar System gets the distances badly wrong.',
    contentMd: `Almost every picture of the Solar System you've seen is wrong. Not the planets themselves, just the spacing. To fit them all on one page or one poster, the planets get bunched up close together, and the result gives you a completely false idea of how empty space really is.

## A model you can walk

Try this instead. Shrink the Sun to the size of a beach ball, about 60 cm across. At that scale Earth is a peppercorn, and you'd have to walk about 65 m away to put it in the right place. Jupiter, about the size of a pool ball, sits about a third of a kilometre from the beach ball. Neptune, a small grape, is nearly 2 km away.

And the nearest star, Proxima Centauri? On the same scale it would be roughly on the other side of the world.

## Astronomical units

Kilometres get unwieldy fast, so astronomers use the **astronomical unit (AU)**: the average distance between Earth and the Sun, about **149.6 million km**. Mars is about 1.5 AU from the Sun. Jupiter is around 5 AU. Neptune is roughly 30 AU.

## Light travel time

Another way to picture it is by how long light takes to cross the distance. Sunlight reaches Earth in about **8 minutes 20 seconds**. It gets to Jupiter in around 43 minutes, and Neptune in just over four hours. When engineers send a command to a spacecraft out there, they have to wait that long for it to arrive, and the same again to hear back.`,
  },
  'titan-methane-seas': {
    seoTitle: 'Titan’s Methane Seas: Rain and Rivers on Saturn’s Moon',
    seoDescription: "Titan is the only place besides Earth with liquid lying on its surface, but it's methane, not water. How Cassini found its seas and why they matter.",
    summary: "Saturn's largest moon is the only place we know of, apart from Earth, with liquid lying on its surface.",
    contentMd: `For a long time nobody knew what Titan's surface looked like. The moon is wrapped in a thick orange haze that hides everything below. That changed when the Cassini spacecraft arrived at Saturn in 2004. Its radar could see straight through the haze, and over many flybys it mapped dark, smooth patches near the poles. They were lakes and seas.

They aren't water, though. At about -180 °C, water on Titan is frozen as hard as rock. The liquid is methane and ethane, the same stuff that's in natural gas on Earth. The biggest sea, Kraken Mare, is larger than the Caspian Sea. Another, Ligeia Mare, is more than 160 m deep in places.

## Weather, but different

What makes Titan so interesting is that it has a full weather cycle, just with different ingredients. Methane evaporates from the seas, forms clouds, falls as rain, and runs back down through river channels into the lakes. It's the closest thing to Earth's water cycle anywhere else in the Solar System.

Scientists also think Titan's chemistry might be a little like early Earth's, before life got going. NASA's Dragonfly mission, a nuclear-powered drone, is being built to fly between sites on Titan and study that chemistry up close.`,
  },
};

export const DOCUMENT_COPY: Record<string, { seoTitle: string; seoDescription: string; summary: string; descriptionMd: string }> = {
  'orbital-mechanics-primer': {
    seoTitle: 'Orbital Mechanics Primer: Free PDF Guide to Getting to Orbit',
    seoDescription: 'A free PDF on orbital velocity, escape speed, the delta-v needed to reach low Earth orbit and Hohmann transfers, with worked numbers you can check.',
    summary: "Orbital speed, escape velocity, the real delta-v cost of reaching low Earth orbit and the Hohmann transfer, with numbers you can check yourself.",
    descriptionMd: `This picks up where the basics guide leaves off and explains what it actually takes to reach orbit and then move around once you're there.

**What's inside:**
- How fast you need to go to stay in a circular orbit, and how long one lap takes
- Escape velocity, and why it isn't the speed rockets actually aim for
- A realistic delta-v budget for getting to low Earth orbit
- A Hohmann transfer from low orbit up to geostationary height
- Kepler's three laws and what they mean in practice`,
  },
  'rocket-science-basics': {
    seoTitle: 'Rocket Science Basics: Free PDF on How Rockets Fly',
    seoDescription: 'A free beginner PDF on thrust, the Tsiolkovsky rocket equation, specific impulse and staging, explained from first principles with worked examples.',
    summary: 'Thrust, the rocket equation, specific impulse and staging, explained from first principles with worked examples.',
    descriptionMd: `A short, illustrated introduction for anyone just getting into rocketry. No maths beyond school level.

**What's inside:**
- Newton's third law and where thrust comes from
- The rocket equation, and why most of a rocket has to be fuel
- Specific impulse for common types of engine
- A worked delta-v example, and why two stages beat one`,
  },
};

export const QUIZ_COPY: Record<string, { summary: string; descriptionMd?: string }> = {
  'solar-system-essentials': {
    summary: 'Ten minutes, a few questions, and you find out how well you really know the planets.',
    descriptionMd: 'A quick quiz on the basics: which planet is where, which is biggest and hottest, and a couple of trick questions about moons and dwarf planets.',
  },
  'milestones-of-exploration': {
    summary: 'Apollo, Voyager and the first flight on another planet. How well do you know the big moments of space exploration?',
    descriptionMd: 'Questions on the moments that defined spaceflight, from the first Moon landing to a tiny helicopter flying on Mars.',
  },
};

/** Keyed by the question text, which is unique in the quiz bank. */
export const QUESTION_COPY: Record<string, { explanationMd: string }> = {
  'Which planet is closest to the Sun?': { explanationMd: 'Mercury, at an average of about 57.9 million km from the Sun.' },
  'Which is the largest planet in the Solar System?': { explanationMd: "Jupiter. It's about 142,984 km across, more than 11 times the width of Earth." },
  'Venus is the hottest planet in the Solar System.': { explanationMd: "True. Venus's thick carbon dioxide atmosphere traps heat so well that the surface averages around 464 °C, hotter than Mercury even though Mercury is closer to the Sun." },
  'Select **all** of the gas giants.': { explanationMd: 'Jupiter and Saturn are gas giants. Uranus and Neptune are usually called ice giants, because they contain much more water, ammonia and methane.' },
  'How many moons does Mars have?': { explanationMd: 'Two small ones: Phobos and Deimos.' },
  'Pluto is classified as a planet by the IAU today.': { explanationMd: 'False. The IAU has classed Pluto as a dwarf planet since 2006.' },
  'In which year did Apollo 11 land on the Moon?': { explanationMd: '1969. The lunar module Eagle touched down on 20 July.' },
  'Which spacecraft became the first to enter interstellar space?': { explanationMd: 'Voyager 1, which crossed the heliopause in August 2012.' },
  'Which helicopter made the first powered, controlled flight on another planet?': { explanationMd: "NASA's Ingenuity, which first flew on Mars on 19 April 2021." },
  'Voyager 2 is the only spacecraft to have visited Uranus.': { explanationMd: 'True. Voyager 2 flew past Uranus in January 1986, and nothing has been back since.' },
};

/** Keyed by update title. */
export const UPDATE_COPY: Record<string, { summary: string; contentMd: string }> = {
  'Landing in Jezero Crater': {
    summary: 'Perseverance touched down safely, steering itself away from hazards on the way down.',
    contentMd: "Perseverance landed on 18 February 2021 after the usual \"seven minutes of terror\" through the Martian atmosphere. On the way down it used a new system called terrain-relative navigation: it photographed the ground, compared the pictures with maps it carried, and steered itself to a safe patch away from cliffs and boulders.",
  },
  'Ingenuity completes first powered flight on Mars': {
    summary: 'The helicopter rose about 3 metres and hovered for 39 seconds.',
    contentMd: "On 19 April 2021 Ingenuity spun up its rotors, climbed about 3 m, hovered, turned and landed again, all in 39 seconds. That was the first powered, controlled flight by an aircraft on another planet. The air on Mars is so thin that the rotors had to spin at around 2,500 revolutions per minute to get any lift.",
  },
  'Launch on Falcon Heavy': {
    summary: 'Europa Clipper left Earth on its way to the Jupiter system.',
    contentMd: 'Europa Clipper lifted off from Kennedy Space Center on a SpaceX Falcon Heavy on 14 October 2024. The launch had been pushed back a few days by Hurricane Milton. It now has a five-and-a-half-year trip ahead of it, with gravity assists from Mars and Earth along the way.',
  },
  'Voyager 1 enters interstellar space': {
    summary: 'Measurements of the surrounding plasma confirmed it had crossed the heliopause.',
    contentMd: "Voyager 1 crossed the heliopause on 25 August 2012, but it took the team about a year to be sure. The instrument that would have measured the change directly had stopped working years earlier. In the end, a solar eruption set the gas around the spacecraft vibrating, and the pitch of those vibrations showed it was much denser than the solar wind. Voyager 1 was outside.",
  },
  'Eagle has landed': {
    summary: 'The lunar module touched down in the Sea of Tranquility.',
    contentMd: "At 20:17 UTC on 20 July 1969, the lunar module Eagle settled onto the Sea of Tranquility. Armstrong radioed: \"Houston, Tranquility Base here. The Eagle has landed.\" Mission Control, who'd been watching the fuel gauge run down, let out a very long breath.",
  },
};

/** Keyed by roadmap item title. */
export const ROADMAP_COPY: Record<string, string> = {
  'Crater floor campaign': 'Exploring the floor of Jezero Crater, studying the volcanic rocks there and collecting the first samples.',
  'Delta front campaign': 'Driving up to the old river delta, where layers of sediment are most likely to hold signs of past life.',
  'Crater rim exploration': 'Climbing the crater rim to reach older rocks that may date back to the early days of Mars.',
  'Cruise phase with Mars and Earth gravity assists': 'The long trip out. Flybys of Mars and Earth give the spacecraft the extra speed it needs to reach Jupiter.',
  'Jupiter orbit insertion': 'Firing the main engine on arrival to slow down enough to be captured into orbit around Jupiter.',
  'Europa flyby science campaign': 'Around 49 close passes of Europa to map the ice, measure its thickness and study the ocean underneath.',
  'Orbit trade study': 'Comparing possible orbits for the relay satellites to find the best balance of coverage and cost.',
  'Link budget analysis': 'Working out how much data each radio link between the far side, the relays and Earth could carry.',
  'Dataset survey': 'Finding and cataloguing the published exoplanet atmosphere measurements that are free to use.',
};
