# Ridgeline

A downhill longboard game: mountain roads, a snow mountain, a low sun, and a rider who has to be beaten to the bottom. Race Nico or Aicha, race up to five friends live, or ride without a finish line.

![The menu, over a live ride](docs/menu.jpg)

**[Download for Windows](https://github.com/DiaeEddineJamal/ridgeline/releases/latest/download/Ridgeline-setup.exe)**. Once it is installed, it updates itself.

**[Play in the browser](https://ridgeline.ridgeline-game.workers.dev)**, on a computer or a phone, upright or sideways. It can be installed from its menu too, and friends there can race friends with the Windows app.

## Race friends

Up to six riders in one race, each on their own computer. One of you creates a race under Play, Race friends, and gets a code of five letters. The others join with it. Everybody sets off at the same second and meets the same cars in the same places.

![Four friends go into the first bend against the sun](docs/friends.jpg)

| | |
|---|---|
| ![The countdown](docs/start.jpg) | ![Between two cars at 52 mph](docs/traffic.jpg) |
| ![Three riders in a row](docs/pack.jpg) | ![Aicha slides past falling rocks in the canyon](docs/canyon-rocks.jpg) |

## Two roads, two riders

The coast is open from the start. Win there to open the canyon, which has sharper bends and falling rocks.

![A slide at 55 mph into the canyon](docs/canyon.jpg)

Ride as Nico, as Aicha or as your own rider, and choose the colours of the shirt, jeans, helmet and wheels.

![Customize](docs/customize.jpg)

- Race on easy, medium or hard, or ride endless. After a fall you go on from there: three times in a race, five times on an endless ride
- Shirts and long hair that move with the wind, and falls worked out body part by body part
- Four picture qualities, from laptops with built-in graphics to large screens, with adjustable motion blur
- Films your ride as a clip

## Controls

| | Keyboard | Gamepad |
|---|---|---|
| Steer | ← → | Left stick |
| Tuck, to go faster | ↑ | Left trigger |
| Slide | Space | A |
| Spend Flow | Shift | LB |
| In the air: 360 shove-it, or kickflip | ←, or Space + ← | X, or RB + X |
| In the air: Indy grab, or Method grab | ↑, or Space + ↑ | Y, or RB + Y |
| In the air: backflip, or front flip | ↓, or Space + ↓ | A, or RB + A |
| In the air: backside 360, or frontside 360 | →, or Space + → | B, or RB + B |
| In the air: 360 flip | ← and → together | X and B |
| In the air: rodeo | ↓ and → together | A and B |
| In the air: cork 360 | ↓ and ← together | A and X |
| In the air: the next grab | ↑ again while he holds one | Y again |
| Start over | R | |
| Pause | Esc | Start |
| First or third person | C | View (left of Start) |
| Film a clip | G | |

Tap the slide to tighten your line, hold it to slow down.

There are six kinds of jump, from a bump across the road that lasts under a second to a mega ramp that gives nearly two and a half. An orange ramp stands behind a car that has broken down: take it and you fly over the car. The keys of the tricks are shown at the bottom of the picture before every ramp and in the air (Settings, Controls turns that off), and all fifteen are listed under Tricks in the pause menu.

An arrow does a trick, Space with it does the other one, and two arrows together make one trick of both.

Hold a grab to earn more, and press ↑ again for the next one: Indy, Nosegrab, Stalefish, Tailgrab, Method, Airwalk, and round. Hold it during a spin or a flip and it is one trick. The same arrow again adds another turn, another arrow later on comes after it. Come down in the middle of a turn and you fall.

On a phone, four buttons with the names of the tricks come up while you are in the air. Push the steering ring to a side for the other trick of each, and tap two buttons together for one trick of both.

## How it is made

Plain JavaScript modules and WebGPU, with no game engine and no libraries. The Windows app is a small [Tauri](https://tauri.app) shell around the same files.

The roads to Taghazout, to Agadir and through the mountains of Khenifra follow the real ones. Roads and houses: © OpenStreetMap contributors (ODbL). The colour of the ground: contains modified Copernicus Sentinel data 2026. Every tree stands where the canopy height map of Meta and World Resources Institute has one (CC BY 4.0, source imagery © 2016 Maxar). Heights: Copernicus DEM GLO-30 and GLO-90, © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018, provided under COPERNICUS by the European Union and ESA. Land cover: © ESA WorldCover project 2021 (CC BY 4.0). Skies, surfaces, rocks and trees: Poly Haven (CC0).

To run it from the source, serve this folder with any static web server and open `index.html` in a browser that has WebGPU. To build the installer you need Node and Rust:

```
npm install
npm run app
```

The races with friends go through a small room server on Cloudflare Workers, in [`server/`](server). It passes on where everybody is and keeps nothing once the room is empty.
