# Sources and licences for the Industry game

All routes are simplified to about 4 km (internet cables about 5 km) and rounded to two decimals. They show roughly where things run and must not be used to locate anything on the ground or at sea. Each file keeps the licence of its source.

| File | Contents | Source | Licence |
|---|---|---|---|
| gas.json, lights.json | Gas transmission pipelines | Global Energy Monitor, Global Gas Infrastructure Tracker. Interim data from github.com/GlobalEnergyMonitor/oil-and-gas-maps, 25 December 2026 | CC BY 4.0 |
| oil.json | Oil and NGL pipelines | Global Energy Monitor, Global Oil Infrastructure Tracker. Same repository and date | CC BY 4.0 |
| lng.json | LNG import terminals | Global Energy Monitor, Global Gas Infrastructure Tracker. Same repository and date | CC BY 4.0 |
| net.json | Submarine internet cables | TeleGeography, Submarine Cable Map, via github.com/JesseCallahanBryant/undersea-cables, 12 March 2026 | CC BY-NC-SA 3.0. Non-commercial use only |
| power.json | Power lines of 345 kV and above in 50 countries | OpenStreetMap contributors, via github.com/lyralai/global-power-lines, July 2026 | ODbL 1.0 |

The points in lights.json are placed near pipelines and power lines and at random, and do not show real cities. That file mixes data from Global Energy Monitor and OpenStreetMap and is offered under ODbL 1.0.

Changes made: removed everything not in use, removed cancelled, shelved and retired projects, removed military pipelines, merged line segments, simplified the routes and shortened some text fields.
