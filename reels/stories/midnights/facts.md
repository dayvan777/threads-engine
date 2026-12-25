# midnights: New Year 2027 takes 26 hours

All times are for 31 December 2026 and 1 January 2027, from the IANA time zone database with its 2026 changes (`calc/midnights.py`, results in `calc/midnights.json`). People: UN World Population Prospects 2024 country totals for 2026, spread inside countries that have several zones by the GPW v4 population grid.

| Claim in the reel | Figure | Where it comes from |
|---|---|---|
| 2027 starts in London, on Christmas Island | Kiritimati (Christmas Island), Kiribati, UTC+14: first midnight 31 Dec 10:00 UTC. Its villages: London, Tabwakea, Banana, Poland; Paris is an abandoned site | [Wikiwand](https://wikiwand.com/en/articles/Kiritimati), [City Population](https://citypopulation.de/en/kiribati/cities/linephoenix/) |
| 26 hours, 38 midnights | from UTC+14 to UTC−12; 38 different moments on land, the last one on an island without people | `calc/midnights.py` |
| 3 New Zealand, 5 Sydney, 9 Tokyo | 11:00, 13:00 and 15:00 UTC. Samoa stopped using summer time in 2021, so it shares No. 3 with New Zealand | `calc/midnights.py`, [Time in Samoa](https://en.wikipedia.org/wiki/Time_in_Samoa) |
| 10 is the smallest, under 200 people | UTC+8:45, 15:15 UTC: Caiguna, Cocklebiddy, Madura, Mundrabilla, Eucla, Border Village on the Eyre Highway. Not an official zone, but the clocks there show it. Eucla: 37 people in the 2021 census | [Wikiwand](https://www.wikiwand.com/en/articles/UTC%2B08%3A45), [Eucla](https://en.wikipedia.org/wiki/Eucla,_Western_Australia), [IANA list](https://lists.iana.org/hyperkitty/list/tz@iana.org/message/CHK4UPQTJBXS3R3WFWI4ARLZD3TYG567/) |
| 1.7 billion in the same second | UTC+8, 16:00 UTC: 1,665 million (China, Philippines, Malaysia, Taiwan, Singapore, Perth, central Indonesia, Mongolia) | `calc/midnights.py`, [UN figures](https://statranker.org/?p=12160) |
| After India half of humanity is in 2027 | 18:30 UTC: 49.9 % of 8,304 million | `calc/midnights.py` |
| New York is having lunch | 1:30 PM on 31 December | UTC−5 |
| 24, the other London, 14 hours late | 00:00 UTC, 14 hours after Kiritimati; 87 % already celebrating. Morocco is on GMT since 20 September 2026, so it belongs to No. 24 | [time.is](https://time.is/time_zone_news/morocco_changes_time_zone_to_permanent_gmt) |
| 9 out of 10 before Times Square | 91.6 % are in 2027 before 05:00 UTC | `calc/midnights.py` |
| The last midnight, nobody lives there | Baker and Howland Islands, UTC−12, 12:00 UTC on 1 January. On Kiritimati, about 2,100 km away, it is already 2 AM on 2 January | [Baker Island](https://en.wikipedia.org/wiki/Baker_Island), [National Geographic](https://www.nationalgeographic.com/culture/article/new-year-map-first-last-countries-international-date-line), [Atlas Obscura](https://atlasobscura.com/articles/the-last-place-to-experience-2016-will-be-an-abandoned-island-full-of-bird-poop) |
| Meyerton, abandoned 1942 | settlement of 1935; the colonists were taken off on 31 January 1942 | [Meyerton](https://en.wikipedia.org/wiki/Meyerton,_Baker_Island), [Colonization Project](https://en.wikipedia.org/wiki/American_Equatorial_Islands_Colonization_Project) |

Changes of 2026 that move people between midnights: Alberta stays on UTC−6 (No. 31), British Columbia on UTC−7 (No. 32): [timeanddate](https://www.timeanddate.com/news/time/alberta-permanent-dst.html), [Time in British Columbia](https://en.wikipedia.org/wiki/Time_in_British_Columbia).

What is drawn: each dot of land light is a real town (GeoNames), small columns are people (GPW v4), the edge of night is the real position of the sun, the glowing line is the meridian where it is midnight by the mean sun (time zones follow borders instead, so countries light up as a whole, some before the line and some after it). The two islands are drawn from OpenStreetMap outlines; heights on them are exaggerated. Fireworks are decoration.

Sources of data: © OpenStreetMap contributors (ODbL), GeoNames (CC BY 4.0), ETOPO 2022 (NOAA), GPW v4 (CIESIN), Natural Earth. Tune: "Auld Lang Syne", public domain. Sound effects made with ElevenLabs.
