# slice: the straight line that crosses the most countries

Own calculation. A straight line around the Earth is a great circle; each one is given by its pole.

| Claim in the reel | Figure | Where it comes from |
|---|---|---|
| 38 countries | 38 UN members, pole 44.14 N 151.13 W; every country is crossed for at least 22 km | `calc/slice.c` (search on a 60" raster), `calc/slice_refine.py` (re-check on vector borders) |
| "almost half a million lines" | about 465,000 poles: sweeps at 0.25, 0.4 and 0.5 degrees plus local refinement; all peak in the same place | `calc/slice.c` |
| 1 in 5 | 38 of 193 | |
| 14 before leaving Europe | Brazil, Guyana, Suriname, Portugal, Spain, Andorra, France, Italy, Croatia, Bosnia and Herzegovina, Serbia, Romania, Moldova, Ukraine | `geo.json`, `order` |
| "3,000 kilometres of Australia" | 3,090 km | `geo.json`, `km` |

Shortest crossings: Laos 22 km, Nepal 22, Andorra 23, Timor-Leste 23, Moldova 49, Bosnia 51, Bangladesh 65, Brunei 66.

What is counted: the 193 UN members. Borders are Natural Earth 1:10m, except that Crimea is counted with Ukraine; the line
does not touch Crimea, so the number does not depend on it. Kosovo, Taiwan, Palestine and Western Sahara are not UN members and
are not counted. The order in the picture is the order in which each country is first met. "Nothing beats it" means nothing
in this search; a line hidden between the tested ones cannot be excluded with mathematical certainty.
