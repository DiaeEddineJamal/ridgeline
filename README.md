# Ridgeline

A downhill longboard game: two mountain roads, a low sun, and a rider who has to be beaten to the bottom. Race Nico or Aicha, race up to five friends live, or ride without a finish line.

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
| In the air: Indy grab, Method grab, Stalefish | ↑, Space + ↑, Shift + ↑ | Y, RB + Y, LB + Y |
| In the air: Nosegrab, Airwalk, Tailgrab | the same key again while he holds that grab | the same button again |
| In the air: 360 shove-it, kickflip, 360 flip | ←, Space + ←, Shift + ← | X, RB + X, LB + X |
| In the air: backside 360, cork 360, frontside 360 | →, Space + →, Shift + → | B, RB + B, LB + B |
| In the air: backflip, front flip, rodeo | ↓, Space + ↓, Shift + ↓ | A, RB + A, LB + A |
| Start over | R | |
| Pause | Esc | Start |
| Film a clip | C | |

Tap the slide to tighten your line, hold it to slow down.

There are six kinds of jump, from a bump across the road that lasts under a second to a mega ramp that gives nearly two and a half. An orange ramp stands behind a car that has broken down: take it and you fly over the car. The keys of the tricks are shown at the bottom of the picture before every ramp and in the air (Settings, Controls turns that off), and all fifteen are listed under Tricks in the pause menu.

Hold a grab to earn more. Press its key again while you hold it, with Space or Shift still down if you used one, and the hand goes over to another place: Indy to Nosegrab, Method to Airwalk, Stalefish to Tailgrab. A second press of a spin or a flip adds another turn. Come down in the middle of one and you fall.

Tricks go together: hold a grab during a spin or a flip, or press the next trick before the first is over and it follows. A grab waits until the board is caught. Different tricks in one jump pay more. On a ramp and in the air Shift and LB only choose tricks and spend no Flow.

On a phone, four buttons with the names of the tricks come up while you are in the air; push the steering ring to the left for the second trick of each, to the right for the third.

## How it is made

Plain JavaScript modules and WebGPU, with no game engine and no libraries. The Windows app is a small [Tauri](https://tauri.app) shell around the same files.

The roads to Taghazout, to Agadir and through the mountains of Khenifra follow the real ones. Roads and houses: © OpenStreetMap contributors (ODbL). The colour of the ground: contains modified Copernicus Sentinel data 2026. Every tree stands where the canopy height map of Meta and World Resources Institute has one (CC BY 4.0, source imagery © 2016 Maxar). Heights: Copernicus DEM GLO-30 and GLO-90, © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018, provided under COPERNICUS by the European Union and ESA. Land cover: © ESA WorldCover project 2021 (CC BY 4.0). Skies, surfaces, rocks and trees: Poly Haven (CC0).

To run it from the source, serve this folder with any static web server and open `index.html` in a browser that has WebGPU. To build the installer you need Node and Rust:

```
npm install
npm run app
```

The races with friends go through a small room server on Cloudflare Workers, in [`server/`](server). It passes on where everybody is and keeps nothing once the room is empty.
