# drain: how much ocean must you drain to walk from London to New York?

Own calculation on ETOPO 2022 (NOAA NCEI, 60 arc-second surface; 15 arc-second tiles for the two narrow straits).
Two places are joined at the highest sea level at which a continuous strip of ground at or above that level links them.

| Claim in the reel | Figure | Where it comes from |
|---|---|---|
| Paris at 35 m down | -35.2 m (15"); -30 m on the coarser 60" grid | `calc/drain_check15.py`, `calc/drain.py` |
| Asia touches America "around fifty metres" | -45 m in ETOPO; papers put the Bering sill at 50-53 m, so the round 50 is used | `calc/drain_check15.py`; PMC9910591, Caltech eaay2935 |
| 1% of the ocean | 1.33% of 1,337.6 million km3 at -50 m | `calc/drain_route.py` |
| "sixteen thousand kilometres" | 15,597 km, cheapest path on a grid at -50 m; the on-screen counter runs to 15,597 | `calc/drain_route.py` |
| Straight across: 829 m | -829 m with the Bering way closed; the sill is between London and the Faroes | `calc/drain_direct.py` |
| Australia at thirteen hundred | -1,344 m | `calc/drain.py` |
| Antarctica at thirty-three hundred | -3,346 m, 76.5% of the water gone | `calc/drain.py`, `calc/drain_route.py` |
| Hawaii at 5,196 m | -5,196 m, 98.5% gone | `calc/drain.py` |
| "almost four kilometres deep" | mean depth of the Atlantic about 3.6 km (3.7 km for the whole ocean here) | general reference |

Check against a known value: Gibraltar comes out at -283 m; the Camarinal Sill is quoted at about 280 m.

Simplifications: the same drop is applied everywhere, basins cut off by a sill are drawn as if they drained too, the sea floor
does not rebound, lakes and rivers are ignored, Antarctica counts with its ice surface. Deep-sea depths are partly inferred from
satellite gravity, so the metre in "5,196" is the dataset's, not a survey's. Heights in the picture are exaggerated and
compressed (sign(h)*|h|^0.6).
