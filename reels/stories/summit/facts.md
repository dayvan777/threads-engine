# summit: the mountain with a view of 7 countries

Own calculation: line of sight on ETOPO 2022 at 15 arc-seconds, standard refraction (k = 0.13), eye 2 m above the summit.

| Claim in the reel | Figure | Where it comes from |
|---|---|---|
| 7 countries from Hochschwab (2,277 m) | Austria, Slovenia (160 km), Croatia (202), Hungary (200), Slovakia (281), Czechia (198 in the direction shown, 242 at most), Germany (182 shown, 223 at most) | `calc/view.c`, `calc/viewmask.c`, `build_geo.py` |
| "almost 60,000 peaks" | 59,763 local summits: a world pass at 60" where many borders are close, then 15" passes over central Europe, the Caucasus, Pamir, the Caribbean and the African rift. The lists hold 67,007 different points, some of them the same peak on two grids | `calc/view.c` |
| "Nothing on Earth beats it" | nobody got more than 7. Checked again with all 7,974 central European peaks raised by 70 m (the grid flattens summits): still no 8; 18 points tie at 7, five of them on or beside Hochschwab | same |
| Everest gets 5 | China (336 km), India (455), Nepal (376), Bangladesh (374), Bhutan (346) | same |
| "almost four times higher" | 8,849 / 2,277 = 3.9 | |

"On a perfectly clear day" means geometry only: haze normally hides anything beyond 100-150 km. The 15" grid flattens summits
(Hochschwab 2,207 m, Everest 8,586 m), so both are given their true height. Only UN members are counted. Two summits near
Kopaonik in Serbia also reach 7 and would have 8 with Kosovo counted. The skyline panel is the computed highest visible
point in every direction, stretched vertically, coloured by the country it lies in.
