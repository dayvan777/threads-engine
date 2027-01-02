# missing: six nuclear weapons the US lost and never got back, on the relief globe

Checked on 2 January 2027. The story, the voice and the cases are those of the reel `lost`; their sources are in [stories/lost/facts.md](../lost/facts.md). This file holds what the new picture adds.

## Added to the picture
| in the film | source |
|---|---|
| How the film counts: Tybee 1, off New Jersey 2, USS Ticonderoga 1, USS Scorpion 2 = 6, "four places, two oceans", 1957 to 1968. Part of a seventh lies near Goldsboro | [stories/lost/facts.md](../lost/facts.md) |
| "12 FT LONG, 7,600 LB", "FEB 5, 1958, 2 A.M." | [Wikipedia](https://en.wikipedia.org/wiki/1958_Tybee_Island_mid-air_collision); the family of the Mark 15 is given as 136 to 140 inches long, 11.3 to 11.7 ft: [Mark 15](https://en.wikipedia.org/wiki/Mark_15_nuclear_bomb) |
| The search: day 1 to day 70 (6 February to 16 April 1958), three square miles | [US Marine Corps](https://www.tecom.marines.mil/In-the-News/Stories/News-Article-Display/Article/528067/tybee-island-bomb-still-rests-in-depths-of-wassaw-sound/), [CBS](https://www.cbsnews.com/news/long-missing-h-bomb-a-risk) |
| The bomber lands at Hunter Air Force Base (Savannah); the pilot of the fighter bails out | [Wikipedia](https://en.wikipedia.org/wiki/1958_Tybee_Island_mid-air_collision), [NPR](https://www.npr.org/2008/02/03/18587608/for-50-years-nuclear-bomb-lost-in-watery-grave) |
| The cargo plane: the first bomb dropped from 4,500 ft, the second from 2,500 ft, on the way from Dover to a field near Atlantic City; where they lie is not known: "SOMEWHERE HERE" is a dashed ring, not a point | [Broken Arrow Project](https://scalar.usc.edu/works/brokenarrowproject/1957---atlantic-ocean.4), [Avgeekery](https://avgeekery.com/?p=15363) |
| The carrier: 27°33.2′ N, 131°19.3′ E; 80 miles from the nearest island of Japan; the Pentagon's report of 1981 said "more than 500 miles from land" | [Wikipedia](https://en.wikipedia.org/wiki/1965_Philippine_Sea_A-4_incident), [B43](https://en.wikipedia.org/wiki/B43_nuclear_bomb), [Deseret News](https://www.deseret.com/1989/5/10/18806336/1965-n-bomb-on-pacific-floor-poses-no-danger-u-s-says/) |
| The submarine: 22 May 1968, 9,800 ft down, 99 men, two nuclear torpedoes | [US Navy](https://history.navy.mil/browse-by-topic/ships/submarines/scorpion-ssn-589/scorpion-image-gallery.html), [EBSCO](https://ebsco.com/research-starters/history/scorpion-disappearance-ship) |
| 9,800 ft = 6.7 Empire State Buildings of 1,454 ft | [official figures](https://www.esbnyc.com/about/facts-figures) |
| The cloud from North Carolina to New York: a document of 1969 says that fallout could have been deposited over Washington, Baltimore, Philadelphia and as far north as New York City. Its shape and width are drawn freely | [Fox News](https://www.foxnews.com/us/atomic-bomb-nearly-exploded-over-north-carolina-in-1961-report-says), [Live Science](https://www.livescience.com/39838-us-almost-dropped-nuclear-bomb.html) |
| "NO DIGGING BELOW 5 FEET" | [the easement](https://www.ibiblio.org/bomb/easement.html) |
| "180 FT DEEP", "250 × HIROSHIMA", one switch and no count of the others | [stories/lost/facts.md](../lost/facts.md) |
| The last list: miles from a city to the nearest of the five places (the field counts too) | own great-circle sums, `build_geo.py` → `near.json`: Chicago 686, Houston 869, Lagos 2,971, Delhi 3,270, London 2,094, Los Angeles 2,157, Manila 1,115, Miami 426, New York 150, Paris 2,129, Tokyo 747, Toronto 468 |

## Map
- Relief: ETOPO 2022, 15 arc-seconds, five patches (`calc/relief_tex.py missing`). State fills and borders, towns of the night side and the distances: `build_geo.py`.
- The search lanes, the lanes of the boats and the way of each plane are drawn freely between the places that are known: Dover, the drop, Atlantic City; Sylvania, Wassaw Sound, Hunter.
- The hole in the Atlantic has the true sea floor at its bottom; its depth is exaggerated in the same measure as the relief.
- The ring of 500 miles and the ring of 80 miles are true circles on the sphere.

## What is drawn freely
- Planes, ships, boats and bombs are far larger than the map under them. Smoke and flames on the B-47 are ours: the sources tell of a damaged wing, not of a fire.
- The ground under the field is a cut with invented layers; only the depth of 180 ft is from the sources.
- No names of the dead and no faces: the submarine has 99 small lights and nothing else.

## Music
Own tune (`compose.py`), six notes in D minor, one for each weapon. Every loss puts down its own note when its slot on the card is filled. The sixth note asks for a D and never gets it, until a low one sounds under the field in North Carolina.
The Geiger counter and the finger snaps are made in `compose.py`. The sonar sounds when the beam on the card passes the lit echo.
