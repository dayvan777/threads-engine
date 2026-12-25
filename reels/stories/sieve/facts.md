# sieve: the country that has everything

195 countries (193 UN members, Vatican City, Palestine) pass eight gates one after another. The result does not depend on the order of the gates. Only a country's own states, provinces, departments and municipalities count, not its overseas territories and dependencies.

| Gate | Rule | Out | Left | Where it comes from |
|---|---|---|---|---|
| 1 a coast | a shore on the sea; the Caspian does not count | 44 | 151 | Natural Earth 1:50m |
| 2 a volcano | active in the Holocene (last 11,700 years), on its own soil | 86 | 65 | [Smithsonian, countries table](https://volcano.si.edu/volcanolist_countries.cfm), [FAQ](https://volcano.si.edu/faq/index.cfm?question=countries) |
| 3 a real desert | Köppen class BWh or BWk somewhere | 40 | 25 | Köppen-Geiger raster of the PyPI package kgcpy 1.1.8 (100 arc seconds) |
| 4 a tropical rainforest | Köppen class Af or Am somewhere | 15 | 10 | the same raster |
| 5 a coral reef | living reef in its own waters | 2 | 8 | Peru: [reefs of the eastern Pacific](https://repository.si.edu/bitstream/handle/10088/11920/stri_Glynn_Mate_Baker_Calderon.pdf); Cameroon: [Gulf of Guinea](https://www.worldatlas.com/articles/where-is-the-gulf-of-guinea.html) |
| 6 a glacier | ice still there in 2026 | 1 | 7 | Kenya: [The Conversation](https://theconversation.com/east-africas-iconic-snow-peaks-will-soon-disappear-for-good-what-will-be-lost-when-they-melt-288615), [The Elephant](https://www.theelephant.info/analysis/2026/12/03/the-names-on-the-ice/); Mexico: [Gran Glaciar Norte](https://en.wikipedia.org/wiki/Gran_Glaciar_Norte); Colombia: [Ministry of Environment](https://www.minambiente.gov.co/colombia-esta-perdiendo-sus-glaciares-solo-quedan-33-km%C2%B2/) |
| 7 two oceans | coasts on two of the Atlantic, Pacific, Indian, Arctic | 4 | 3 | Natural Earth |
| 8 the Equator | the line crosses its land | 2 | 1 | Natural Earth |

Who stops where: `countries.json` (gate 1 to 8, 9 = passed all), made by `python3 -I calc/sieve_gates.py <raster>`.

Cases people may argue about:

- **Britain and the volcano.** Its Holocene volcanoes (Montserrat, Tristan da Cunha, South Sandwich Islands, Ascension) are overseas territories. The same rule takes Heard Island's glaciers away from Australia.
- **The Netherlands and France** pass gate 2: Saba and St Eustatius are Dutch municipalities ([Smithsonian, Netherlands](https://volcano.si.edu/volcanolist_countries.cfm?country=Netherlands)), Martinique, Guadeloupe and Réunion are French departments. South Africa passes with [Marion Island](https://volcano.si.edu/volcano.cfm?vn=234070).
- **Brazil** has no Holocene volcano; [Trindade](https://www.volcanodiscovery.com/trindade.html)'s last eruptions are older or not dated well enough for the Smithsonian list. [São Tomé](https://volcano.si.edu/volcano.cfm?vn=224001) is not Holocene on that list either, [Madagascar](https://volcano.si.edu/volcanolist_countries.cfm?country=Madagascar) has no current entry.
- **Indonesia** has rainforest, reefs, a last scrap of glacier, two oceans and the Equator, but no desert climate. That is why it stops at gate 3.
- **Chile**: Easter Island is sometimes classed as Af; the raster used here does not show it. It would stop at the Equator anyway.
- **The Smithsonian table** lists 78 countries and Antarctica on 31 March 2026, the FAQ says 77 on 15 November 2026. Two rows of the table could not be identified; no country on the edge depends on them for the result.
- **Colombia**: [geography](https://en.wikipedia.com/wiki/Geography_of_Colombia); about 33 km² of glacier are left. Desert: La Guajira. Reefs: Rosario Islands, San Bernardo, San Andrés and Providencia (a department of Colombia). Nevado del Ruiz is both volcano and glacier.

What is drawn: the coins are moved by a physics engine (Rapier 2D, `calc/sieve_sim.mjs`), every coin drops only through the gates its country passes. Each clink is placed at a real collision of that simulation (`calc/sieve_foley.py`). Green on Colombia is the hot and wet lowland east and south of the Andes (schematic), white is land above 4,500 m around Ruiz, heights are exaggerated, smoke is decoration. The wall pictures in the rooms are relief renders of real places (`stories/sieve_art`).

Data: ETOPO 2022 (NOAA), Natural Earth, flags from flag-icons 7.10.0 (MIT). Music by `stories/sieve/compose.py`, sound effects made with ElevenLabs.
