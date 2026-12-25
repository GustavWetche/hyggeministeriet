# Sources and licences for the Industry game

All routes are simplified to about 4 km (internet cables about 5 km) and rounded to two decimals. They show roughly where things run and must not be used to locate anything on the ground or at sea. Each file keeps the licence of its source.

| File | Contents | Source | Licence |
|---|---|---|---|
| gas.json | Gas transmission pipelines | Global Energy Monitor, Global Gas Infrastructure Tracker. Interim data from github.com/GlobalEnergyMonitor/oil-and-gas-maps, 25 December 2026 | CC BY 4.0 |
| oil.json | Oil and NGL pipelines | Global Energy Monitor, Global Oil Infrastructure Tracker. Same repository and date | CC BY 4.0 |
| lng.json | LNG import terminals | Global Energy Monitor, Global Gas Infrastructure Tracker. Same repository and date | CC BY 4.0 |
| net.json | Submarine internet cables | TeleGeography, Submarine Cable Map, via github.com/JesseCallahanBryant/undersea-cables, 12 March 2026 | CC BY-NC-SA 3.0. Non-commercial use only |
| power.json | Power lines of 345 kV and above in 50 countries | OpenStreetMap contributors, via github.com/lyralai/global-power-lines, July 2026 | ODbL 1.0 |
| cities.json | 46,500 towns with at least 5,000 people, and a brightness factor per country | GeoNames, via the npm package all-the-cities 3.1.0. Brightness uses electricity use per person from the CIA World Factbook | CC BY 4.0 |
| forces.json: land, sea, air | Tanks, ships and aircraft per country | Global Firepower 2026 (globalfirepower.com), read 25 December 2026. Not an official source | Figures quoted with credit |
| forces.json: p, pl, ps, pa | Active personnel, by branch where given | CIA World Factbook, via github.com/factbook/factbook.json | Public domain |
| sim.json: plants | Power plant capacity per country, added up in squares of a quarter of a degree, without names | World Resources Institute, Global Power Plant Database (development version, github.com/wri/global-power-plant-database), data from 2021 or earlier | CC BY 4.0 |
| sim.json: i | Population and electricity use | CIA World Factbook, via github.com/factbook/factbook.json | Public domain |
| sim.json: land | Which country each sea cable lands in, worked out from net.json | TeleGeography, as net.json | CC BY-NC-SA 3.0. Non-commercial use only |
| sim.json: g, hv, hub | Which countries share a power grid, approximate capacity of some cross-border links, and cities with large data centres | Entered by hand from general knowledge as game values. Not checked against an official list | – |

The glow around towns is a model based on population and electricity use. It is not a satellite image. Some population figures are several years old.

Changes made: removed everything not in use, removed cancelled, shelved and retired projects, removed military pipelines, merged line segments, simplified the routes and shortened some text fields.
