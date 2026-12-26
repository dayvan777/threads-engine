# shadow: the total eclipse of 2 August 2027 as a departure board

Calculated for this reel by `calc/eclipse.py` from the JPL ephemeris DE421, not read off a map: the cone of the Moon's shadow (Sun 696,000 km, Moon 0.272281 Earth radii) against the ground of the WGS84 ellipsoid, for every place on its own. Local times follow the clock rules in force in December 2026.

| Said or shown | Number | How sure |
|---|---|---|
| longest darkness | 6 min 23.0 s at 26.9° N 31.0° E, 10:00 UTC | [EclipseWise](https://eclipsewise.com/solar/SEpath/2001-2100/SE2027Aug02Tpath.html) has 6 min 23 s |
| "6 minutes and 20 seconds", "near Luxor" | Luxor 6:20.5, Sohag 6:21.8 | Luxor itself is not the maximum, so the reel says "near" |
| lands in Morocco at 8:44 | 08:44:24.5 UTC, coast near Larache | Morocco is on UTC+0 for good since 20 September 2026 ([The New Arab](https://www.newarab.com/news/morocco-turns-back-clock-permanent-return-gmt), [time.is](https://time.is/time_zone_news/morocco_changes_time_zone_to_permanent_gmt)); older guides still print 9:44 |
| half a minute later in Spain, at 10:45 | 08:44:54.5 UTC at Cape Trafalgar, 30 s later | summer time, UTC+2 ([EUR-Lex](https://eur-lex.europa.eu/eli/C/2026/1660/oj/eng)) |
| faster than a rifle bullet | shadow 4,571 km/h over the ground at Gibraltar, 3,993 at Oran | the bullet in the picture flies 3,400 km/h, about what a 5.56 mm rifle gives it at the muzzle. The board over Algeria shows the true speed of each moment; it falls below the bullet's only at about 10:04 local time, near the Tunisian border |
| slower over Egypt | 2,402 km/h at Luxor, the lowest on the path | the shadow alone crosses that place at 3,730 km/h, the ground turns with the Earth at 1,507 km/h, not quite the same way |
| Tripoli is cut in two | the edge passes 32.91° N at 13.18° E and 32.88° N at 13.27° E | ± 1 to 1.5 km, because the rim of the Moon is not smooth; harbour about 58 s, Mitiga airport 49 s, Martyrs' Square none. Others: [30 s to 1 min 05 s](https://orbitalradar.com/eclipse/2027-august-2/tripoli), ["coast of Tripoli just inside"](https://www.space.com/where-will-total-solar-eclipse-2027-be-visible-maps), [Tajura 46 s](https://absoluteeclipse.eu/de/pages/solar-eclipses-in/libya) |
| off the line | Giza 164 km, Tunis 112, Seville 72, Algiers 14 | they get a deep partial eclipse: dim, but day |
| no longer one until 2114 | 3 June 2114: 6 min 31 s by this calculation, 6 min 32 s by NASA | the 62 total eclipses in between are all shorter than 6 min 23 s |
| timetable | see `eclipse.json` | ± 1 to 2 s; check: Ceuta 4:48 (Spain's [IGN](https://astronomia.ign.es/en/eclipses-de-sol-y-luna/eclipse-total-sol-de-2-de-agosto-2027) 4:48), Málaga 1:51 (1:48), Cádiz 2:53 (2:54), Melilla 4:33 (4:34) |

Other sources read: [Wikipedia](https://en.wikipedia.org/wiki/Solar_eclipse_of_August_2,_2027), [Space.com](https://www.space.com/total-solar-eclipse-2027-everything-you-need-to-know-where-when-to-see), [its guide](https://www.space.com/total-solar-eclipse-2027-complete-guide-where-when-how-to-see-it), [Sky & Telescope](https://skyandtelescope.org/astronomy-news/plan-for-the-2027-eclipse-of-the-century-one-year-from-now/), [Eclipsophile](https://eclipsophile.com/tse2027/) (cloud over Luxor in August: 0.7 %), [Ahram Online](https://english.ahram.org.eg/News/583060.aspx), Egypt's clock: [timeanddate](https://www.timeanddate.com/time/change/egypt?year=2027).

Clock rules can change before August 2027 (Morocco's did this year). Check them again before a reminder is posted.

What is drawn, not true to scale: the Moon stands far too close to the Earth (written in the picture); its size is right. In the temple the Sun is drawn about five times too big; Venus, Mercury and Jupiter stand in their true directions but closer together. The columns follow the great papyrus columns of Karnak (21 m), the signs on them are ornament, not a text. Relief is exaggerated. The chart: one column for every total eclipse from 2027 to 2114, its height is the longest darkness, the rope hangs at 6 min 23 s. No borders are drawn.

Data and licences: relief ETOPO 2022 (NOAA). City lights after NASA's Black Marble, strewn inside its 10 km cells, towns from GeoNames (CC BY 4.0). Streets of Tripoli **© OpenStreetMap contributors** (ODbL), so the credit belongs in the picture or in the caption. River: Natural Earth. Stars: d3-celestial (BSD). Letters of the board: Barlow Condensed, signs on the columns: Noto Sans Egyptian Hieroglyphs (both OFL). Sounds: ElevenLabs, made for this reel (`sfx_eleven.py`).
