# The five roads at the quality of the snow course: work list

Order: how much the eye gains for the work. Each step can be shown alone as before and after (`?finish=light,film` in the address shows only those steps, `?finish=none` the road as it was).
Costs in milliseconds are guesses from the number of texture looks at 1920 x 1080 on the owner's RTX card. Nothing here has been timed on a card. Numbers in steps 4 to 9 are starting values, not yet looked at in a picture.

## What held the roads back

| road | first | second | third |
|---|---|---|---|
| Khenifra | sun gives level ground 0.4 of the sky's light: overcast look | clouds of the scan are flat and grey, no mist in the valleys | far hills are smooth shapes with a paint of dots |
| Canyon | shade crushed to black by the film, orange over everything | cliffs are one material without beds | the far land ends in a drawn silhouette |
| Coast | same film and shade | glare of the sun covers a third of the picture | rock faces and sea stacks lack ledges |
| Agadir | sun 0.38 of the sky | sky turquoise and empty | far hills, city without haze between the houses |
| Taghazout | sun 0.37 of the sky | sky turquoise and empty | crowns of the trees dark and coarse |

The cause of the first column: `build/sky.mjs` works out `Es` as light over pi and `sunE` as light, then sets `sunE * height = Es * outweigh`. So the sun is pi times weaker than was meant (measured from the files: 0.264 to 0.286 against 0.72 on the three Moroccan roads by day, 0.24 against 0.72 every morning, 0.22 against 0.72 every evening). Coast and canyon by day come from an older builder and have 0.25 against 0.23.

## Step 1. finish.js: light, film, air, sky, shade of the clouds, small low clouds (ready)

What it brings: the whole difference in `look/<road>.jpg` (day) and `look/times.jpg` (morning, evening, night; there the light on the land is still that of the day). Files: `finish.js`, and for each road by day and in the morning `out/clouds/<folder>/air.dat` and `clouds.jpg`. Evening and night keep their scanned skies.
Put in with `node plug.mjs <folder of the game> write`; without `write` it only looks whether all places are there.
It also mends an old fault: since commit dc4f261 the lowest degree of the sky and the far sea stay as bright by night as by day (`skyRim` in shaders.js is not darkened by times.js); see look/times.jpg, last row.

| part | place in code | cost against now | Low and phones | Medium | High, Ultra |
|---|---|---|---|---|---|
| light (sun as strong as meant) | main.js line 91, 465, shift.js `this.to` | none | yes | yes | yes |
| film (curve, local lift, open shade) | post: comp() | 8 looks more a dot, about .1 ms | 1 look | 5 looks | 9 looks |
| haze (thins out with height, lit by the sky) | common: fog() | none, two powers more | yes | yes | yes |
| sky (clouds lit by the real sun) | world: fsSky, skyIn; rider: visor | none | yes | yes | yes |
| shade of the clouds | shadowW, fsFar | one look a dot, about .1 ms | no | yes | yes |
| low clouds, small way | dust: fsU | 9 or 13 steps where they are seen, about .4 to .9 ms | no | no | yes |

The clouds are baked 4096 wide (`node skybake.mjs <road> 4096 [morning]`, about 30 s each; the scans in use now are 8192).
Weakest: the evening is paler than it was (its violet turns grey blue under the new film). If that is missed, raise `dusk` in film() or bake a warm evening sky of our own.

## Step 2. Fix the sun at its source (half an hour, then a long bake)

`build/sky.mjs`: multiply `sunE` by pi where it is set. The light that bounces off sunlit ground is baked with the old, weak sun, so shade beside a sunlit wall is still too cold and dark; step 1 opens it in the film instead. A new bake (`build/times.mjs`, `build/world.mjs`) with the stronger sun gives warm bounce light on banks, walls and house fronts. After it, set `light.what` and `r` in finish.js so that the ratio stays, and halve `film.open`.
Gain: Khenifra's banks and Agadir's cuttings. Cost at run time: none. Every level gets it.

## Step 3. Relief of the far land (half a day; the pictures and the shader text are there)

What: the far mesh has a point every 30 to 200 m, so hills look like cushions. `relief.mjs <road>` makes two pictures of 1024 x 1024: `rel_0.jpg` 8 km round the road at 8 m a dot, `rel_1.jpg` 24 to 40 km at 24 to 40 m a dot. Red and green: slope to the east and north, blue: how far a place stands out or lies in. The three Moroccan roads take the real heights (Copernicus GLO-30, already in the build cache of the worktree morocco-real), worn a little by rivers; coast and canyon take their far mesh.
How to switch it on for a road:
1. copy `out/rel-<road>-0.jpg`, `-1.jpg` to `assets-<road>/rel_0.jpg`, `rel_1.jpg` and add `rel_` to `own` in the run file;
2. in the run file `RELIEF:['rel_0.jpg','rel_1.jpg'],` and in main.js `...(RUN.SNOW||[])],0,false,true),tex([picture(TDIR)]` becomes `...(RUN.SNOW||RUN.RELIEF||[])],0,false,true),tex([picture(TDIR)]` (not RUN.SNOW itself: main.js takes that for a snow course);
3. `?finish=light,film,haze,sky,shade,low,relief` to look at it, then `'relief'` in LEVELS of finish.js.
The text goes into `fsFar` (shaders.js line 850) before `N=normalize(N-cd.yzw*(2.3*veg+.22+1.7*rock)*.256` and has been through the checker on all five roads. Looked at in one processor picture (Khenifra, metre 2600): the slope at 300 to 900 m gets ribs, the hills behind change little, because the paint of `fsFar` and the haze cover them. So the gain is modest until the paint follows the relief. The canyon's pictures are the weakest: its far mesh has large parts cut away that nobody sees, and beside those the rivers run wrong.
Cost: two looks a dot on far land, about .1 ms, and 11 MB on the card (tGN is made for all its layers alike). Medium, High, Ultra; Low and phones not.
Later: let rock show where blue is high and the slope is steep.

## Step 4. Low clouds and sea mist with peak-clouds.js (two days)

It replaces the step `low` of finish.js on High and Ultra. What has to change in peak-clouds.js first:
1. It reads the sun from peak-const.js as a constant (`SUN_`). On the roads the sun stands elsewhere and moves with the time of day: take `F.sun.xyz` in the picture shader and a second row of the small buffer `u` in the compute shader, and the colour from `F.sunE` instead of `warm_`.
2. `line` starts at `run.LIP`; the roads have none, so the whole road counts, which is right.
3. Its height map comes from `landGrids(height, o)`; for a road, raster the far mesh as `lay()` in relief.mjs does (that function is ready) into `clouds_land.dat`.
4. tools/kept-back.mjs keeps peak-clouds.js and peak-const.js out of releases: both have to come off that list.
5. finish.js has to leave out `low` where the big clouds run.
6. shift.js: call `light(all)` anew while the sun changes; by night the layer is lit by the moon at .35.

| road | CLOUDSEA | when |
|---|---|---|
| Khenifra | top 1150, bottom 1030, mid [1100,1900], span 8192, cover .72, wind from weather, speed 2 | morning full, late afternoon thin (.55), after rain full |
| Coast | top -62, bottom -149, mid [-2500,-800], span 8192, cover .50, speed 4 | morning and evening; lies on the sea from 1.5 km on, touches the foot of the cliffs |
| Taghazout, Agadir | top -68, bottom -149, cover .48 | morning (the real Atlantic mist of these places), cleared by noon |
| Canyon | none; dust instead: haze floor 60, H 120, mist 2.5e-4 on windy rides | wind over .8 |

Rule for all: none nearer than 400 m to the road, so nobody rides blind. Cost: that of the snow course (its report), 1 to 2 ms on High. Medium: its own level `medium`. Low and phones: none, or step `low` with 5 steps on phones that are fast enough.

## Step 5. Real mountains to the horizon for Khenifra, Agadir, Canyon (three days)

Now: `skyline.js` draws three silhouettes into the sky (shaders.js fsSky, the part with `land_`). They have no light, clouds shine through them. finish.js takes them out together with the old sky; the far mesh reaches 16 to 20 km, and beyond is haze.
1. Heights: `build/geo.mjs` already reads Copernicus GLO-90 to 140 km (build/skyline.mjs). Take 20 to 70 km from it in cells of 90 m; for the canyon, which is no real place, `ridge()` and `erode()` of build/peak/terra.mjs with beds of 40 to 90 m.
2. Rivers wear on it for 8 to 10 steps so that slopes get ribs (build/peak/alps.mjs has the same for the snow course).
3. Mesh with few triangles where it is flat: `rtin` as in build/peak/mesh.mjs. 60,000 to 90,000 triangles a road, cut away where nobody on the road can see them (sky/seen.mjs).
4. A mesh of its own, `farther`, drawn as `far` is; main.js line 169 decides by name which pipeline it gets. No shade map, sun share from the horizon bake (build/peak/light.mjs).
5. Paint: `fsFar`, with the relief of step 3 at 40 m a dot. Khenifra: dark cedar on north slopes, bare grey limestone higher up. Agadir: ochre and grey of the High Atlas behind the city. Canyon: red and cream beds, flat tops. The colour from above (sat_1) reaches as far as the far mesh does; beyond it the paint goes by height and slope.
Files: about 1 to 2 MB a road. Cost: .1 to .2 ms. Medium and up. Low and phones: the silhouettes of now, but lit: colour by `fog()` at the distance of each range.

## Step 6. Better cliffs for canyon and coast (three to four days)

1. Beds: `build/peak/cliffs.mjs` hangs a sheet of its own along an edge, so it can overhang and have ledges and chimneys. First the places that TEST and SURVEY of the run files look at, then the sea stacks of the coast.
2. Paint: `rock_()` of peak-rock.js without its snow, with the colours of the road: canyon [.46,.27,.17], [.55,.38,.25], [.33,.20,.14]; coast [.34,.29,.22], [.25,.21,.16]. The sheets cliff_side and rock_face_03 are there already (tG layers 2 and 4), each laid on at 14 m, 3.6 m and, near by, .9 m.
3. Contact: tufts and stones on the ledges (scatter.mjs), rubble at the foot: that is what makes a wall stand on the ground.
Cost: 150,000 to 250,000 triangles near the canyon's walls, paint as now. High and Ultra: all; Medium: half the triangles; Low and phones: beds only as paint.

## Step 7. Trees, bushes, grass (two to three days)

1. Leaves let light through: in `fsTree` and `fsLeaf` add `E*alb*vec3f(1.05,1.15,.45)*pow(sat(dot(-V,L)),3.)*.55*sh`. With the stronger sun this is the biggest gain for coast and Taghazout, where one rides into the sun and crowns stand black before it.
2. Crowns shade themselves: darker toward the middle and the foot by `a.w` as the spruces of the snow course do (peak-trees.js).
3. Khenifra's cedars: the spruce kit (forest/gen) with flat layers, blue green, without snow.
4. Loud greens of agave and shrub on Taghazout: `leaf:'1.32,1.27,.92'` to `'1.12,1.10,.86'` in its pictures().
Cost: 1 to 3 none; more triangles only on High and Ultra.

## Step 8. Ground near by (two days)

1. The banks of Khenifra and Agadir (`fsTerr`) show one scan at one size, as if smeared. Two sizes and beds as in snow.js, stones that throw shade, a dark damp foot.
2. The strip between asphalt and grass: a real lip, gravel, dry leaves blown against it.
3. In the evening-warm light of Taghazout the open ground turns loud orange (look/taghazout.jpg, first row): take a quarter of the colour out of `above()` there (`rich:1.0` in place of 1.28 in its pictures()).
Cost: about 6 looks a dot near by, .2 ms; Medium half of it, Low none.

## Step 9. Water (one day)

The sun is stronger now, so the glitter on the sea will be too (most in the evening, twice the light): look at it on the card first, and hold it down in seaHQ if it burns out. Let the haze's `sea` number lift the far band. The surf stays as it is.

## What each level gets in the end

| | Low, all phones | Medium | High | Ultra |
|---|---|---|---|---|
| light, film, haze, sky | yes, 1 look | yes, 5 looks | yes, 9 | yes, 9 |
| shade of clouds | no | yes | yes | yes |
| relief of far land | the coarse picture | both | both | both |
| low clouds | none | peak-clouds medium | high | ultra |
| far mountains | lit silhouettes | mesh | mesh | mesh |
| cliffs | paint | half | all | all |
| leaves with light | yes | yes | yes | yes |