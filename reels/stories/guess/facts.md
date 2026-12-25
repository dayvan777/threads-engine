# guess: five countries, three seconds each

A quiz. Every place is shown as bare relief, without borders and names, first close and tilted, then wider and from above. Knowing it at once gives 5 points, every beat (0.6 s) costs one. The country then breaks out of the round window as a slab wearing its flag. The best possible score is 25.

| Said or shown | Number | Where it comes from |
|---|---|---|
| French Guiana is France | overseas region and department | [European Commission factsheet](https://ec.europa.eu/regional_policy/sources/policy/themes/outermost-regions/rup_2020/2020_french_guyana_factsheet_en.pdf), [French Guiana](https://wikiwand.com/en/articles/French_Guiana) |
| 7,000 km from Paris; the counter stops at 7,070 | Cayenne to Paris 7,074 km | shortest line on the WGS84 ellipsoid between 4.9224° N 52.3135° W and 48.8566° N 2.3522° E; the factsheet says 7,000 km too |
| you pay in euros; "accepted in the Amazon" | | the euro is the currency of the region, same sources; the rain forest of French Guiana is part of the Guiana Shield, the north-eastern edge of Amazonia |
| the mountains draw the border of Czechia | Ore Mountains, Giant Mountains, Beskids, Bohemian Forest | [Geography of the Czech Republic](https://wikipedia.com/wiki/Geography_of_Czech_Republic), [Bohemian Forest](https://www.Wikipedia.org/wiki/Sumava), [Bohemian Massif](https://en.Wikipedia.com/wiki/Bohemian_Massif). A popular description, not a rule: in the south-east the border crosses lowland, and the names stand only where mountains are |
| the Nile gave Egypt away | farmland along the river about 38,000 km² | lowland beside the river traced from ETOPO 2022 and Natural Earth rivers (`build_geo.py`), drawn green |

Made up: the ranks (satellite, navigator, tourist, lost luggage), the coin and its inscription, the raised slabs. Relief is exaggerated, each place by its own factor. The shore line around the dry hollows of Egypt below sea level (Qattara, Siwa, Faiyum) is left out on purpose, it is not a coast.

The music borrows only the manner of each country (a tarantella, a koto scale, the Hijaz scale, a polka, a musette); the tunes are our own.

Data: ETOPO 2022 at 15″ (NOAA), Natural Earth 1:10m, flag-icons 7.10.0 (MIT).
