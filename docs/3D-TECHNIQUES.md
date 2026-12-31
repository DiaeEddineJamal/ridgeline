# Ridgeline: the 3D techniques

How the game's 3D is built, for every map, and what makes it look real. Written from the code of the released version (commit `711b622`, 1.0.15).

**Engine:** none. Plain JavaScript and **WebGPU** with our own shaders, no libraries. The Windows app is a **Tauri** shell around the same files.

## 1. What makes it look real: the keywords

| Area | Techniques |
|---|---|
| **Real places** (Taghazout, Agadir, Khenifra) | OpenStreetMap roads and houses, elevation models, satellite ground colour, canopy-height tree placement, land-cover maps, scanned CC0 assets |
| **Light** | physically based rendering (PBR), HDR, HDRI skies, image-based lighting, reflection probes, path-traced light baking, light probes, screen-space global illumination, ambient occlusion |
| **Shadows** | layered (cascaded) shadow maps, soft shadows (PCSS/PCF), capsule shadows, analytic shadows, cloud shadows |
| **Materials** | scanned textures, normal and roughness maps, triplanar and detail mapping, procedural wear, subsurface scattering, translucency, hair shading |
| **Air and water** | aerial perspective, height fog, volumetric light, god rays, volumetric clouds, FFT ocean, planar and screen-space reflections |
| **Snow** | snow shader with crystal glints, parallax occlusion mapping, deformable terrain, persistent tracks, GPU particles |
| **Characters** | dual quaternion skinning, inverse kinematics, damped-spring animation, cloth simulation (Verlet, position based), strand hair, XPBD ragdoll |
| **Camera and film** | handheld camera, speed-dependent field of view, temporal anti-aliasing, motion blur, bloom, auto exposure, ACES tone mapping, 3D LUT grading, lens flare, film grain |
| **Speed** | GPU instancing, GPU-driven culling, level of detail, dithered cross-fade, impostors, dynamic resolution, temporal upsampling |

## 2. The six maps

The game's map list (`roads.js`) holds six maps: five roads and the snow mountain. The grey test course is a developer tool, not a map.

| Map | Real or invented | World data | Length | Riding | Times of day | Weather |
|---|---|---|---|---|---|---|
| Coast | Invented | Hand-written shape formulas | 3.9 km | Corridor | 4 | Clear, wind, rain, storm |
| Canyon | Invented | Hand-written road pieces and formulas | 5.1 km | Corridor | 4 | Clear, wind, rain, storm |
| Taghazout | Real | OSM, DEM, satellite, canopy, land cover | 4.8 km | Corridor | 4 | Clear, wind, rain, storm |
| Agadir | Real | As above | 3.6 km | Corridor | 4 | Clear, wind, rain, storm |
| Khenifra | Real | As above | 4.6 km | Corridor | 4 | Clear, wind, rain, storm |
| Snow mountain | Invented | Design tables and generated mountains | 7.2 km | Free riding | 4 | Clear, wind, light snow, snowfall, snowstorm, blizzard |

The four times are late afternoon, morning, evening and night. On the roads you can pick any weather or leave it "as it comes", where each map has its own odds (Taghazout and Agadir never draw a storm by chance; the canyon's wind carries sand). All five roads have **traffic** and **randomly placed ramps and bumps** (`game.js`, `ramps.js`); the snow mountain has no cars and **hand-placed jumps**.

### Coast (`run-coast.js`)
- **Parametric terrain:** tables set how high the hillside stands and how wide the seaward ledge is along the road; **fBm noise** roughens them, and gullies let bands of sun through.
- **Coastline function** and **procedural mountain range**, with **sea stacks** and FFT sea.
- **Hidden terrain** for someone who falls far down the bank (`lee.js`).
- Dressing: groves and scrub, poles and wires, gulls, falling rocks, sea mist.

### Canyon (`run-canyon.js`)
- **Modular road design:** straights and bends by length, radius and slope, with flat hairpins and a gorge (`course.js`).
- **Rock walls** built from layered beds and joints (`build/rock.mjs`), red **strata** on the far buttes.
- A **tunnel** with sprayed-concrete surface and baked lamp light (`lining.js`); the sea shows from the rim.
- **Hazards:** falling rocks with bouncing **rigid-body-style motion** (`rocks.js`, `run-canyon-rocks.js`).
- **Height-based dust haze** on the canyon floor, raised by wind (`mist.js`).

### Taghazout (`run-taghazout.js`)
- Real road from the argan hills into the surf village, with the Atlantic ahead.
- **Procedural village** in its own style: arches, pergolas, rubble-stone bases (`build/town.mjs`).
- **Street props:** café tables, market stalls, jars, scooters, zebra crossing, kerbs.
- Argan and olive groves, agave, prickly pear, **palms** near the shore; gulls.
- Street lamps and lit windows at night; sea mist, blown sand.

### Agadir (`run-agadir.js`)
- Real road from the old Kasbah round its hill, down to the marina and bay.
- **City style:** more balconies, taller white blocks, Kasbah walls (`build/town.mjs`, `build/places.mjs`).
- A low **white guard wall** where the ground drops beside the road.
- Argan, olive and pine woods, **palm avenues**, the same street props, lamps, gulls, sea mist.

### Khenifra (`run-khenifra.js`)
- Real road RP7311 in the Middle Atlas, from a high plateau through cedars to the Oum er-Rbia springs. No sea.
- **Blender-built Atlas cedars** and holm oaks, some trees autumn-coloured.
- **Custom colour palette:** red earth, darker green grass, higher cut banks.
- Village houses with more bare, unplastered floors and tiled roofs.
- **Volumetric low clouds** in the valleys; rain is the most likely weather.

### Snow mountain (`run-peak.js`)
- **Free-riding terrain** with twelve ways down, three flights and overhanging **cliff meshes**.
- **Hydraulically eroded** surrounding ranges, a **sea of clouds** and a **frozen lake** with cracks in the ice.
- **Glacier features:** icefall, seracs, crevasses, wind pillows.
- Snow-laden spruces, ski village, chairlift, race gates and signs.
- **Deformable snow** with carved tracks and falling-snow weather (`deep.js`, `snowfall.js`).

Every map also shares the techniques in sections 3 to 9.

## 3. Building the 3D world

The world is built in two stages: **offline baking** (scripts in `build/` compute shapes and light in advance) and **real-time rendering** (the game draws them with WebGPU, no engine).

**How "open" is it?** The roads are **corridor worlds**: detailed beside the asphalt, scenery beyond. The snow mountain is the **free-riding** area: a 7 km line that you can leave by up to about 186 m to each side, with twelve ways down. It is an invented mountain, not a real place.

### 3.1 Real-world data (Taghazout, Agadir, Khenifra)

| Technique | How we do it | Why it looks real | Files |
|---|---|---|---|
| **OpenStreetMap (GIS) road import** | Road, houses and map features fetched once. The line is smoothed with a **Gaussian filter**, too-tight bends are opened, then sampled every 4 m. | The bends follow the real road. | `build/line.mjs`, `build/geo.mjs` |
| **DEM terrain (elevation data)** | Copernicus GLO-30/GLO-90 heights, **bilinear interpolation**. They give the road's gradient, the side slopes and the land. | Real hills and valleys. | `build/geo.mjs`, `build/place.mjs` |
| **Satellite albedo (ground colour)** | Sentinel-2 cloudless pictures at 10 m per pixel; close-up texture adds the grain. | Every field and river bed has its true colour. | `build/sat.mjs`, `real.js` |
| **Canopy height map** | Meta/WRI data at 1 m says where trees stand and how tall. | Trees grow where they really grow. | `build/sat.mjs`, `build/place.mjs` |
| **Land cover classification** | ESA WorldCover sets how thick the vegetation is; the plant kinds are chosen per place. | Natural spread of green and bare land. | `build/plant.mjs` |
| **Signed distance field (SDF) town plan** | A 1024 × 1024 picture stores the distance to the edge of each street, garden and track. | Edges stay sharp close up. | `build/plan.mjs` |
| **Real skyline** | The horizon's shape is computed from the 90 m heights. | The distant ridge matches the place. | `build/skyline.mjs`, `skyline.js` |

The coast and canyon roads are our own inventions, not real places.

### 3.2 Road, terrain and buildings

| Technique | How we do it | Why it looks real / runs fast | Files |
|---|---|---|---|
| **Spline-style road path** | The road is a list of curvature and gradient values, walked in 0.5 m steps. Asphalt half-width is 3.75 m. | Smooth bends; physics and picture use the same road. | `world.js`, `course.js`, `real.js` |
| **Procedural cross-section** | A formula builds shoulder, ditch, cut bank and downhill slope, roughened with **fractal noise (fBm)**. Ground strips have rows about 0.6 m apart. | Looks like a road cut into a hill. | `real.js`, `build/place.mjs` |
| **Cubic B-spline smoothing** | Coarse heights are blended smoothly. | No blocky steps from 30 m data. | `build/world.mjs`, `peak-ground.js` |
| **Adaptive triangulation (RTIN)** | Triangles are halved only where the shape needs it. | Detail on ridges, few triangles on flats. | `build/peak/mesh.mjs` |
| **Procedural buildings** | OSM outlines become houses with local walls, roofs, stairs and balconies; big blocks are split into single houses. | Towns read as Moroccan villages. | `build/town.mjs` |
| **Texture atlas** | 16 windows and doors, modelled in **Blender**, rendered onto one 4 × 4 sheet with **normal maps** (fake surface relief). | Rich fronts at low cost. | `build/blender/openings.py` |
| **Texture splatting with PBR scans** | Poly Haven photo-scans (asphalt, gravel, grass, rock) blended on the ground; extra maps give height, **roughness** and **ambient occlusion**. | Surfaces look like real materials. | `shaders.js`, `matter.js`, `build/matter.mjs` |
| **Endless loop tunnel** | A lit tunnel joins the road's end to its start; the jump happens mid-bend, out of sight. | Endless riding with no seam. | `loop.js`, `world.js` |

### 3.3 Vegetation

| Technique | How we do it | Why it looks real / runs fast | Files |
|---|---|---|---|
| **GPU instancing** | One plant or stone shape is drawn thousands of times, each copy stored as seven numbers (place, size, turn, lean, light). | Dense nature at low cost. | `see.js`, `main.js` |
| **Alpha-card foliage** | Cedar boughs and palm leaves are built in Blender and rendered onto transparent sheets. | Fine leaves from very few triangles. | `build/blender/cedar.py`, `palms.py` |
| **Impostors / billboards** | Distant trees are flat pictures (cedars seen from three sides, or one that turns to face you). | Forests to the horizon. | `build/blender/cards.py`, `yonder.js` |
| **Level of detail (LOD) with dithered cross-fade** | Simpler shapes farther away (trees change at 36 and 115 m at base settings); old and new dissolve dot by dot. | No visible "popping". | `woods.js`, `air.js` |
| **GPU-driven culling and indirect draw** | Where much grows, a **compute shader** chooses visible plants and their detail. | Frees the processor. | `sift.js` |
| **Frustum culling** | Anything outside the camera view is skipped. | Speed. | `see.js`, `woods.js` |
| **Procedural scattering** | Seeded rules grow plants in groups with clearings; the same on every computer. | Natural, not evenly spaced. | `wild.js` |
| **GPU procedural vegetation** | Beyond the roadside the graphics card places trees, bushes, grass and stones from slope, height, satellite colour and distance to roads and houses; High and Ultra only; trees reach 1,500 m (more on Ultra). | A full countryside with no loading. | `yonder.js` |
| **Wind vertex animation and leaf translucency** | Boughs sway; sunlight shines through leaves. | Living, soft foliage. | `shaders.js`, `nature.js` |

### 3.4 Rock, far land and sea

| Technique | How we do it | Why it looks real | Files |
|---|---|---|---|
| **Procedural rock strata + displacement** | Hard and soft beds, joints and ledges are painted and also pushed into steep banks. | Cliffs look layered, not smooth. | `cliffs.js` |
| **Triplanar mapping** | A finer rock texture is projected from three sides. | No stretching on steep faces. | `shaders.js` |
| **Far-terrain mesh** | A light mesh from 5 to 70 km holding only what can be seen from the road: real heights for the Moroccan roads, generated mountains for coast and canyon. | True depth on the horizon. | `build/roads/far.mjs`, `farther.js` |
| **Far detail normal maps** | Pictures add slopes and ribs between the mesh points (not on Low or phones). | Distant hills keep their relief. | `farther.js` |
| **Hydraulic erosion (stream power)** | Invented ranges are lifted, then carved by simulated rivers, with harder rock forming cliffs. | Mountains have believable valleys. | `build/peak/terra.mjs` |
| **FFT ocean (Tessendorf)** | Three 256 × 256 wave grids, computed on the graphics card every frame, with foam on crests (High and Ultra). | Moving swell and glitter. | `ocean.js` |

### 3.5 The snow mountain (the open world)

| Technique | How we do it | Why it looks real / runs fast | Files |
|---|---|---|---|
| **Designed heightfield** | Tables describe ridge, gully, icefall, glacier, forest, village, gorge, valley and lake. Ground is stored every 1 m for 200 m each side. | Varied ride; board and picture use the same numbers. | `peak-mount.js`, `build/peak/mount.mjs`, `field.mjs` |
| **Multi-resolution background terrain** | Cells of 10 m, then 40 m, farther out. | A mountain range all round. | `build/peak/land.mjs`, `alps.mjs` |
| **Separate cliff meshes** | Vertical sheets with ledges and chimneys that can overhang, which a height grid cannot. | Real-looking limestone walls. | `build/peak/cliffs.mjs` |
| **Procedural assets** | Snow-laden spruces, chalets, ski lift, gates and ice towers (**seracs**) are generated by code. | A lived-in ski area. | `build/peak/spruce.mjs`, `kit.mjs`, `things.mjs`, `ice.mjs` |
| **Geometry clipmaps (deformable snow)** | Nested fine grids follow the rider (cells of about 4–9 cm, by quality); tracks are pressed into them. | You ride *in* the snow, not on it. | `deep.js`, `drifts.js`, `tracks.js` |
| **Volumetric ray-marched clouds** | A 3D-noise cloud layer, drawn at half resolution and blended over several frames. | A sea of clouds with depth and soft light. | `peak-clouds.js` |
| **Baked shadow and occlusion maps** | 1 m per pixel along the run, 5 m far out. | Shade from trees and peaks reaches very far. | `build/peak/light.mjs`, `peak-rock.js` |

### 3.6 Loading and file size

| Technique | How we do it | Files |
|---|---|---|
| **Chunked streaming** | The world is cut into pieces (240 m on the real roads, about 400 m on the mountain) and loaded piece by piece. | `main.js`, `build/place.mjs` |
| **Geometry compression** | Values are stored as differences (**delta encoding**), split into byte columns, then **deflated** inside PNG files. | `build/lib.mjs`, `unpack.js` |
| **Compact HDR formats** | Light is stored as **RGB9E5** or half floats. | `build/lib.mjs` |
| **BC7 texture compression** | On computers textures stay compressed on the graphics card, a quarter of the memory; 2048 pixels on High, 4096 on Ultra. | `fine.js` |
| **Mipmaps and anisotropic filtering (8×)** | Smaller texture copies for distance; sharp ground at flat viewing angles. | `main.js` |
| **Quality scaling** | Four levels change detail distance, shadow size and plant density. | `quality.js` |

Some mountain and rock methods (clouds, snow grids, trees, house fronts, rock) are adapted, with permission and credit, from **Thin Air** by Hridya Agrawal.

## 4. Riders: body, animation, cloth and hair

### 4.1 How the characters were made

There are three riders to play: **your own rider**, **Nico** and **Aicha**. All three come from **one base character**.

| Step | What was done | Files |
|---|---|---|
| **Base model** | One mesh of 102,776 points in named parts: shirt, trousers, shoes, gloves, helmet, skin, arms, belt, laces, and the board with its trucks and wheels | `assets/rider.json` |
| **Rig** | A **skeleton** of 64 bones (pelvis, three spine bones, clavicles, arms, legs, every finger). Each point is bound to up to 4 bones (**skin weights**) | `assets/rider.json` |
| **Base animation** | Three stored clips (toe-side slide, heel-side slide, standing up), 313 frames each at 60 a second | `assets/rider.json` |
| **Baked per frame** | For each of the 939 frames: the cloth shape, the soft light on the body, the fine creases and the shade cast on the ground, saved compactly | `assets/rider.json`, `unpack.js` |
| **Skin and clothes textures** | Drawn ahead of time: tan line, arm hair, veins, creases, freckles; denim or canvas with seams, pockets and wear | `shaders.js` |
| **Gear** | Full-face helmet with a smoked visor, and slide gloves with stitched leather palms | `shaders.js` |
| **Aicha** | **Body morphing** at load: narrower shoulders, smaller hands, closer-cut shirt, her own chest, hips and thighs; drawn at 1.55 m against Nico's 1.72 m | `riders.js` |
| **Personality** | Colours you choose, and per-rider numbers for lean, crouch, arm movement, head carriage and timing | `riders.js`, `motion.js` |

The helmet and visor mean there is **no facial animation**: all expression comes from the body.

**Where the record stops.** The base model and its clips were already in the project when version control began ("Low Sun as received", 22 December 2026). Code comments name Blender scripts that prepared them (`bl/export.py`, `bl/ease.py`, `bl/armshape.py`, `bl/skinmaps.py`), but those scripts and the source files are not in the repository. So how the body was sculpted and rigged, and whether the clips were **motion-captured** or **keyframed by hand**, is not recorded.

### 4.2 Body and skeleton

| Technique | How we do it | Why it looks real | Files |
|---|---|---|---|
| **Skeletal animation** | The 64 bones move the mesh | Every joint bends on its own | `skeleton.js`, `main.js` |
| **Dual quaternion skinning** | Bone turns are blended as rotations | Joints twist without collapsing like a candy wrapper | `shaders.js` |
| **Hip volume correction** | Aicha's jeans are pulled halfway back to a plain blend at the hips | No swelling in the deep tuck | `shaders.js` |
| **GPU compute skinning** | The graphics card poses the mesh, then recomputes **normals** (which way each spot faces) | Correct light on every fold | `shaders.js` |
| **Twist bones** | Extra bones share the turn of the upper arm and forearm | The wrist does not pinch | `skeleton.js`, `motion.js` |
| **Level of detail** | Lighter versions of the body for distance | Detail goes where you can see it | `main.js` |

### 4.3 Animation: how we made them move like people

The three clips are only the starting pose. Code changes it in every picture, following the ride. The goal set for this: joints move like an athletic person's, neither floppy nor stiff.

**Weight and timing**

- **Procedural animation with damped springs**: every body part chases its goal like a weight on a spring, each at its own speed. In tricks, feet and board react fastest, then hips, then chest and arms, so nothing moves as one block (`motion.js`, `stunt.js`).
- **Overlapping action and follow-through**: in the air the head goes first, then shoulders, hips and legs, and the arms trail behind.
- **Anticipation**: you crouch before a ramp, look round before a slide, and drop the shoulder so the hand is down before the board swings.
- **Immediate response**: a key press moves chest and head at once; the body's weight follows.

**Never standing still**

- **Idle noise**: every second or two the weight moves somewhere else, on timers that never form a beat.
- **Additive layers**: the road comes up through the knees, shoulders fight the board when grip is about to go, and now and then the chin lifts to look down the road.
- **Living arms**: arms have weight. Hands stay behind in a bend, float as the ground falls away, keep feeling for balance (each hand differently) and sometimes catch it with a quick swing. Elbow, wrist and fingers follow (`arms.js`).

**Blending and reference**

- **Crossfading**: clips and poses flow into each other, mixed joint by joint so limbs keep their length (`skeleton.js`).
- **Video reference**: jump and trick poses were set from slow-motion pictures of real skaters and snowboarders, joined by smooth **Hermite curves** (`stunt.js`).
- **Activity poses**: separate body work for tuck, slide, snowboard toe-side and heel-side (`stance.js`) and hanging under the wing (`hang.js`).

**Anatomy fixes**

- **Two-bone inverse kinematics (IK)**: we say where a foot or hand must be and the code solves the knee or elbow, so feet stay on the deck, a sliding hand stays flat on the road and a grab really reaches the board.
- **Joint limits and a motion check**: a test measures how far, how fast and how suddenly every joint moves. Knees, for example, stop at 146° (`build/joints.js`).
- **Self-intersection avoidance**: the back knee stays 14 cm clear of the front shin, knees swing round the board, hands do not cross your face in first person.
- **Stance from real riding**: the front foot sits at 18° in a tuck, 8° in left bends and 28° in right bends, looking into the turn.
- **Volume preservation**: a leg shape inside the trousers stops a shin from shrinking thinner than a real one (`legs.js`).
- **Hands in first person**: palms down, in line with the arm, fingers loose and nearly straight.

### 4.4 Cloth

The **shirt is simulated live**. Trousers use stored shapes and painted-on creases.

**Two layers**

- **Stored shapes (blend shapes)**: every animation frame has a cloth shape already worked out, saved compactly as mixes of 96 basic shapes.
- **Proxy-mesh (cage) simulation**: a light net of about 600 points, 3.6 cm apart, drives the detailed shirt. Only the net's *difference* from the stored shape is applied, so fine folds survive. Net points are spread by **farthest-point sampling**; weights are **moving least squares** style (`cloth.js`).

**The solver** runs on the processor (CPU), in the spirit of **position based dynamics**:

| Ingredient | What we do |
|---|---|
| **Verlet integration** | Speed is taken from where a point was a moment ago; stable and cheap |
| **Fixed time step** | 240 steps a second (120 on Low), up to 480 and more in hard falls |
| **Distance constraints** | Threads hold their length; they hardly stretch but give easily when squeezed, so cloth folds |
| **Strain limiting** | No thread gets more than 10% longer |
| **Bending constraints** | Neighbouring triangles resist sharp folding |
| **Looser-than-body cut** | Net lengths are 5.5–9% longer than the body, leaving cloth to move |
| **Soft pose targets** | While riding, damped springs pull each point towards it; loose areas lag and swing |

**Wind.** The force grows with the square of speed, starting above 3 m/s. **Value noise** sends gusts running down the shirt. In falls, **aerodynamic drag** depends on how each triangle faces the air.

**Collisions**

- While riding, the net collides with an estimated body under the shirt, with **friction** and limits on how far each area may slide or lift: little at the collar, most at hem and sleeve ends. Forearms and hands press it down.
- In a fall the cloth is free: gravity, the road with friction, rounded slabs for the trunk and **capsules** (sausage shapes) for neck and limbs. The collar stays on the neck, and a still shirt goes to **sleep** to stop twitching.

**Finishing touches**

- **Shader wind flutter**: ripples of 2–5 mm at loose edges, too small for the net. Riders without a live net get all their flapping this way (`shaders.js`).
- **Tension-driven wrinkles**: creases finer than the mesh appear where cloth is squeezed, wider on denim than cotton.
- **Smoothing pass**: the lower back is "ironed" and the sewn hem is stiffer and heavier.
- **Determinism**: no clock and no dice, so the same ride gives the same cloth.
- **Simulation level of detail**: far riders get fewer steps or only the stored shape.

The wing overhead is not particle cloth. It is a **procedural mesh**, shaped on the graphics card from spring-driven values: opening, folding, rippling tips and collapse (`sail.js`).

### 4.5 Hair (Aicha)

- **Guide strands**: 11 chains of 9 points, simulated at 240 steps a second with gravity, air drag, wake eddies, stiffness at the root and hair friction.
- **Follow-the-leader length constraint** (Müller 2012): hair never stretches.
- **Capsule collision** against back, shoulders, neck, arms and helmet; it also rests on the live shirt.
- **Strand interpolation**: the graphics card draws 1,100 strands between the guides, gathered in thin locks.
- **Kajiya-Kay / Marschner shading**: two highlights, pale and brown, as real hair has (`hair.js`, `shaders.js`).

### 4.6 Rider surface detail

- **Precomputed per-pose ambient occlusion**: how much sky each spot of the body sees, traced in advance.
- Painted skin and denim details, dirt after falls, rain soaking and helmet droplets.

## 5. Movement and physics

### 5.1 On the road

This is **arcade-style physics** in road coordinates (distance along, distance across), not a full tyre simulation (`game.js`).

- **Gravity on the slope**, boosted for game feel, against **quadratic air drag**; the tuck has less than half the drag.
- **Grip limit**: a bend needs sideways force (speed² × curvature). Ask more than the wheels give and you run wide.
- **Power slides** hold more and burn speed. Warning shake and wheel chatter come before the limit.

### 5.2 Snow, jumps and flight

- **Carving with skid**: the board's heading and travel direction are separate; edge grip decides how much it slips. Ice and loose snow feel different (`carve.js`).
- **Board deformation**: the snowboard bends on landings and collects snow (`board.js`).
- **Ballistic jumps**: ramps from a small bump to about 2.5 s of air, with gravity slightly lighter than real.
- **Tricks**: 15 of them. Pulling the body in spins it faster (**angular momentum**). A late finish means a fall; landings are clean, shaky or failed (`tricks.js`).
- **Speed wing flight model**: dive, climb, **stall**, banked turns, **ground effect**, spirals, rolls and loops; free fall has its own drag (`glide.js`, `wing.js`).

### 5.3 Ragdoll falls

When a rider crashes, animation hands over to physics (`body.js`).

| Technique | How we do it |
|---|---|
| **Rigid-body ragdoll** | 16 stiff parts with human weights and balance (75 kg), from biomechanics studies |
| **XPBD solver** (extended position based dynamics) | 240 steps × 4 substeps a second |
| **Joint limits** | Knees and elbows hinge like real ones, within measured ranges |
| **Active ragdoll** | Muscles reach out to brake, cover the head, turn the body over, then go limp or dazed |
| **Capsule self-collision, soft flesh, friction** | Limbs do not pass through each other; road, earth and metal grip differently |
| **World collision** | Terrain, rock walls, rails, trunks, rocks, cars and other riders |

The fall starts from the exact riding pose and speed. The board flies off separately. **Seeded randomness** from crash place and speed makes the same crash fall the same way.

### 5.4 Rider-to-rider contact

- **Ellipse overlap test** and **impulse response**: a small bounce and some rubbing (`contact.js`).
- **Inverted pendulum balance**: a bumped rider corrects with ankles, hips and flailing arms, and falls only past a limit or after a very hard hit.

### 5.5 Time steps

| System | Step |
|---|---|
| Ride and arms | 1/120 s or finer |
| Hair | 1/240 s |
| Shirt | 1/240 s (1/120 on Low), finer in falls |
| Ragdoll | about 1/960 s |

Small steps keep motion stable and much the same at any frame rate.

## 6. Camera and replay

### 6.1 Chase camera

Files: `game.js`.

- **Spring-smoothed follow** that slides in behind you and turns **into the bend before you reach it** (**look-ahead**).
- **Speed-dependent field of view**: the lens widens from 61° to 75°, more in a slide or a flow streak.
- **Simulated handheld camera**, as if a second skater films you: drift, tremble, road knocks, the push of passing cars, lag when you accelerate. Its strength is adjustable.
- **Camera roll** and **shake** with bends, speed and impacts.
- **Crash camera**: follows the body, zooms to keep it framed, avoids trunks and poles.
- **Slow motion** as the rider leaves the board and at hard knocks.

### 6.2 First person

- **Wide lens**, 96° to 105° with speed (`eyes.js`).
- **Spring "neck"** that absorbs bumps and landings; the horizon tips at most 25°.
- Looks into turns, and down at the board during tricks.
- Your own head is hidden; a smooth move switches views.

### 6.3 Replay

- **State recording**: poses and positions saved 60 times a second and interpolated, rather than re-simulating your key presses (`replay.js`).
- **Automatic director**: picks highlights, chooses among lead, side long-lens, low and far cameras, prefers a clear view and uses slow motion.
- **MP4 export** with **WebCodecs** (`clip.js`).

### 6.4 Ghost and friends

- **Ghost**: your key presses and positions, 14 bytes a sample, replayed as a see-through rider with **Hermite interpolation** (`ghost.js`).
- **Multiplayer**: friends send updates 15 times a second. Their rider runs from the same inputs and is eased towards where they say they are (**input replication, dead reckoning and smoothing**, `friends.js`).

## 7. Making it look real: light and materials

The game draws with **WebGPU** and its own shaders (small programs on the graphics card), with **forward rendering**: each surface is lit as it is drawn.

### 7.1 What happens in one frame

1. Snow relief, tracks and sea waves are updated; bodies are bent to their pose (**compute skinning**).
2. **Shadow maps** are drawn; out-of-view objects are dropped (**culling**); the **mirror** picture is drawn if needed.
3. Main pass: colour, depth and **motion vectors** (how far each pixel moved).
4. Wet-road reflections, clouds, haze, bounce light and dust.
5. **Temporal anti-aliasing**, upscaling, motion blur.
6. **Bloom**, lens effects, exposure, then the final film pass.

Files: `main.js` (`frame`), `shaders.js`.

### 7.2 Light

| Technique | How we do it, and why it looks real | Files |
|---|---|---|
| **Physically based rendering (PBR)** | **GGX** highlights with **Smith** visibility and **Fresnel**: rough things give wide dull shine, grazing angles shine more. | `shaders.js` |
| **HDR rendering** | Light is kept brighter than white until the end, so the sun can be far stronger than shade. | `main.js` |
| **HDRI skies** | Scanned real skies (Poly Haven, free CC0), sun cut out and lit separately. | `build/sky.mjs`, `build/skies.mjs` |
| **Image-based lighting** / **reflection probes** | A 360° picture every 20 m of road, sharp plus five blurred versions, so shine reflects the hills and trees of that spot. | `build/world.mjs`, `shaders.js` |
| **Light baking** with a **path tracer** | Our own Rust ray tracer (with a **BVH**, a fast ray-search tree) works out sunlight and bounced sky light beforehand (144 rays, 3 bounces per road point in the main build). Soft light for almost no frame time. | `build/tracer`, `build/times.mjs` |
| **Light probes** | Six-direction light samples along the road, so riders and cars take the colour of where they are (sampled every 3 m). | `light.js` |
| **Screen-space global illumination** (**visibility bitmask**) | Computers, Medium up: light bouncing between nearby things (red earth glowing on the rider, blue on snow), plus fine contact shadows. | `bounce.js` |
| **Ambient occlusion** (**SSAO**) | Phones, Medium up: darkens corners and undersides. | `shaders.js` |
| **Reversed-Z depth buffer** | Depth is stored "backwards" for more precision far away, so the distance does not flicker. | `main.js` |
| **Multi-bounce occlusion** | Folds in pale cloth and snow holes are tinted, never black. | `shaders.js` |

### 7.3 Shadows

- **Shadow mapping** in layers: a fine map close by, a wider one (to about 130 m) and one only for riders. Farther off, the baked sun value takes over.
- **Soft shadows** (**PCSS / PCF**): edges soften with distance from what casts them, so a wheel's shadow is crisp and a tree's is soft.
- **Capsule shadows**: each rider is also 18 rounded bars that block sky light, so feet and board sit on the road.
- **Analytic shadows**: cars, cones and stones are computed from simple shapes, with no grain.
- **Cloud shadows** drift over the land.

Files: `shaders.js`, `light.js`, `finish.js`.

### 7.4 Materials and detail

| Technique | How and why | Files |
|---|---|---|
| **Scanned textures**, **normal mapping** | Real rock, gravel, bark and leaves; the normal map fakes small bumps that catch the sun. | `shaders.js`, `matter.js` |
| **Triplanar mapping** and **detail textures** | A second fine rock layer projected from three sides, so cliffs hold up close without stretching. | `shaders.js` |
| **Roughness maps** | Shine varies with dust, fresh breaks, zinc and water. Missing maps were derived from the scans. | `matter.js`, `build/matter.mjs` |
| **Procedural materials** | Road wear is calculated: tyre tracks, oil, patches, sealed cracks, worn paint. Shoes, gloves and helmet get stitches and scuffs. Little visible repetition. | `shaders.js` |
| **Specular anti-aliasing** | Bumps too small for a pixel become roughness, so nothing sparkles at speed. | `matter.js` |
| **Subsurface scattering** (approximation), **translucency** | Skin reddens at the shadow edge; leaves and thin cloth let light through. | `shaders.js` |
| **Sheen**, **rim lighting**, **clear coat** | Cloth fuzz and skin glow against the sun; the helmet has a glossy coat. | `shaders.js`, `matter.js` |
| **Kajiya–Kay / Marschner hair shading** | Two highlights along each strand, as on real hair. | `shaders.js`, `hair.js` |
| **Anisotropic filtering** (8×), **BC7 compression** | Sharp ground at a shallow angle; on computers textures take a quarter of the memory. | `main.js`, `fine.js` |

### 7.5 Camera and film look

| Technique | How and why | Files |
|---|---|---|
| **Temporal anti-aliasing (TAA)** | The picture shifts a fraction of a pixel each frame (**Halton jitter**); frames are blended along motion vectors, with **variance clipping** against ghost trails. Wires and twigs are "locked" so they do not flicker. | `shaders.js`, `calm.js` |
| **FXAA-style edge smoothing**, **contrast-adaptive sharpening** | Removes leftover stairs, restores crispness. | `shaders.js` |
| **Per-object motion blur** | Uses motion vectors; riders stay sharp. Settings: off, light, normal, strong. The road texture is also pre-streaked. | `shaders.js`, `quality.js` |
| **Bloom** | Only what is brighter than the film can hold glows. | `shine.js` |
| **Auto exposure** | Brightness adapts smoothly, like eyes. | `shaders.js` |
| **ACES tone mapping**, **local tone mapping** | Film-like curve; shade lifted, sky held back. | `shaders.js` |
| **Colour grading** with a **3D LUT** | A 32×32×32 colour table per road and hour. | `grade.js` |
| **Physically based lens flare** | Ghost reflections are calculated from a real 50 mm lens design; starburst, dirt and goggle glints (computers, Medium up). | `lens.js` |
| **Chromatic aberration**, **lens distortion**, **vignette**, **film grain** | The small flaws of a real camera. | `shaders.js`, `grade.js` |
| **HDR display output** | On HDR screens, sun and glints go brighter than white. | `main.js` |

## 8. Weather, snow, water and effects

### 8.1 Air, sky and clouds

| Technique | How and why | Files |
|---|---|---|
| **Aerial perspective** / **height fog** | Haze thickens in hollows, thins uphill and takes the sky's colour, which gives distance. | `shaders.js`, `finish.js` |
| **Volumetric lighting** (**ray marching**, **Henyey–Greenstein** scattering) | The line of sight is stepped through, asking the shadow map where the sun reaches; glow toward the sun. Quarter resolution. | `shaders.js` |
| **God rays** | High/Ultra on computers: light shafts through trees and ridges, gathered over frames (16/22 samples, out to 620/760 m). | `beams.js` |
| **Volumetric clouds** | Ray-marched sea of clouds, low cloud and sea mist from **3D noise**, at 1/4 to 1/2 resolution with 9–32 steps. Desert dust in the canyon. | `peak-clouds.js`, `mist.js` |
| **Night sky** | Stars, Milky Way, moon; street lamps, lit windows, headlights. | `times.js` |

### 8.2 Times of day and weather

- Each road has **day, morning, evening and night**, with its own sky and **re-baked lighting**, not just a colour filter (`build/times.mjs`).
- Changing time mid-ride (computers) loads in the background and **cross-fades** over a few seconds. The sun sets before the moon rises, so shadows never jump (`shift.js`).
- **Seeded procedural weather**: showers, gusts and lightning come from a seed, so friends in a race see the same. Road wetness builds and dries, and affects grip (`weather.js`).
- On the mountain it snows instead: from clear to blizzard (`snowfall.js`).

### 8.3 Water and wet road

| Technique | How and why | Files |
|---|---|---|
| **FFT ocean** (**Tessendorf**, **JONSWAP** spectrum) | High/Ultra computers: waves of three sizes (256×256 each) added on the graphics card, with foam where crests fold. | `ocean.js` |
| **Scrolling normal maps** | The cheaper sea on other levels. | `shaders.js` |
| **Fresnel reflection, refraction, absorption** | Mirror-like at a shallow angle, seabed visible in shallows; fake **caustics** and surf. | `shaders.js` |
| **Wet surfaces** | Darker and glossier; puddles grow in hollows; raindrop ripples. | `air.js`, `matter.js` |
| **Screen-space reflections** | High/Ultra: the finished picture is searched for what a wet road mirrors, then streaked. | `air.js` |
| **Planar reflection** (**oblique near plane**) | The scene is drawn again, small, from under the surface, for wet road (High/Ultra) and ice (Medium up). This also shows undersides the screen method cannot. | `mirror.js` |

### 8.4 Snow

- **Snow shader**: groomed ridges, wind crust, ice and powder; **crystal glints**; blue light inside hollows (`snow.js`).
- **Parallax occlusion mapping**: fine relief with its own shadows without extra triangles (`snow.js`).
- **Deformable terrain**: a detailed mesh follows the rider (**geometry clipmap**), so he sinks in and leaves a groove (`deep.js`).
- **Snow tracks**: redrawn as strokes into maps that travel with the camera, so they stay sharp; wind slowly fills them (`tracks.js`).
- **Wind drifts** generated once on the graphics card (`drifts.js`).
- **One snow map** drives picture, handling, spray and sound (`snowkind.js`).

### 8.5 Particles and effects

| Effect | Technique | Files |
|---|---|---|
| Snow spray, clods, veils | **GPU particles**: written once at birth, then the card computes where each one is. The amount follows how much snow the edge digs. | `powder.js`, `powder.wgsl.js` |
| Shade inside the spray | **Volumetric self-shadowing** in a 24×24×16 grid (High/Ultra). | `puffshade.js` |
| Rain, snowfall, insects | A box of particles that travels with the camera, stretched by speed; far rain as curtains. | `fx.js`, `air.js` |
| Water and snow on the lens | Drops that show the picture upside down; frost on goggles. | `air.js`, `peak-air.js` |
| Slide dust and marks | **Particles** and **decals** on the asphalt, with a cap on how much dust may cover the screen. | `fx.js` |
| Splashes | Wheels splash exactly where a puddle is drawn. | `splash.js` |

## 9. Performance: fast on every device

### 9.1 Four quality levels (computers)

| Setting | Low | Medium | High | Ultra |
|---|---|---|---|---|
| Base picture size | 1280×720 | 1600×900 | 1920×1080 | 1920×1080 |
| Size may move (per side) | 50–100% | 60–100% | 65–100% | 77–140% |
| World / rider shadow map | 1024 / 1024 | 2048 / 1024 | 2048 / 2048 | 4096 / 2048 |
| Extra close shadow map | no | yes | yes | yes |
| Textures | half | full | up to 2048 | up to 4096 |
| Detail distance | 0.36× | 0.62× | 1× | 1.9× |
| Cloth steps a second (you / rival) | 120 / stored shape | 240 / 120 | 240 / 180 | 240 / 240 |
| Haze samples | 6 | 10 | 14 | 20 |
| Bounce light (steps) | no | 5, shade only | 10 | 13 |
| Lens flare | simple | 7 ghosts | 14 ghosts + lamps | 14 ghosts + lamps |
| Snow track maps | 1 × 1024 | 2 × 1024 | 3 × 1536 | 3 × 2048 |
| Rain amount | 0.3× | 0.6× | 1× | 1.6× |
| Wet-road reflections, FFT sea, god rays | no | no | yes | yes |
| Extra woods and undergrowth | no | a little | much | most |

**Phones** have their own four levels: fewer pixels (0.56 to 1.7 million), half-size textures for scenery, and no planar reflections, FFT sea, god rays, lens ghosts or bounce light. If loading runs out of memory, the game reloads with smaller textures. Files: `quality.js`, `phone.js`.

### 9.2 Keeping the frame rate steady

- **Automatic benchmark**: a short **compute shader** test picks Low, Medium or High (never Ultra by itself) before loading (`quality.js`).
- **Dynamic resolution**: picture size follows the measured GPU time (`pace.js`).
- **Frame pacing**: the promised rate is the screen's rate divided by a whole number (between 28 and 92; 60 at most on phones). Smaller pictures come first, fewer frames second (`pace.js`, `even.js`).
- **Temporal upsampling**: fewer pixels are drawn and the full-size picture is rebuilt from several frames (`shaders.js`).

### 9.3 Drawing less

| Technique | How | Files |
|---|---|---|
| **Frustum culling** | Every object has a surrounding ball; what is outside the view is skipped. | `see.js` |
| **GPU-driven culling**, **indirect drawing** | The graphics card picks which plants and stones to draw. Script time went from 13 to 5 ms a frame. | `sift.js` |
| **Instancing** | One shape drawn thousands of times in one command. | `main.js` |
| **Level of detail (LOD)** | Simpler bodies, trees and land with distance. | `woods.js`, `main.js` |
| **Dithered LOD cross-fade** | Shapes dissolve into each other dot by dot, so nothing pops. | `woods.js` |
| **Billboards / impostors**, **procedural scattering** | Far trees are flat cards, placed by a rule computed each frame; the farthest are only paint. | `yonder.js`, `wild.js` |
| **Depth pre-pass** for foliage | Only the front leaf is lit. | `shaders.js` |
| **Reduced-resolution effects** | Haze at quarter size; occlusion, road reflections and clouds at half or less. | `shaders.js`, `peak-clouds.js` |
| **Time slicing** | Shadow maps, cloud data and time-of-day changes are spread over several frames. | `main.js`, `shift.js` |
| **Compact formats** | **RGB9E5** for baked HDR light, **RG11B10** for glow. | `main.js` |

## 10. Sources and credits

| What | Source |
|---|---|
| Roads and houses of the three Moroccan maps | OpenStreetMap contributors (ODbL) |
| Heights | Copernicus DEM GLO-30 and GLO-90 |
| Ground colour | Copernicus Sentinel-2 |
| Tree places and heights | Meta and World Resources Institute canopy height maps (CC BY 4.0) |
| Land cover | ESA WorldCover 2021 (CC BY 4.0) |
| Skies, surfaces, rocks, trees | Poly Haven and ambientCG (CC0) |
| Parts of snow, clouds, film, wing, lean, camera and stunts | Thin Air by Hridya Agrawal, used with permission |
| Ice halo and puddle waves | Wobble FX by David Xu (MIT) |
| Snowboard, carving and replay ideas | Downhill by ethanplusai (MIT) |

The exact credit lines the licences require are in `credits.js`.

*Method note: this document was written from the code, its comments and the commit history. The game was not run for it, so "why it looks real" describes what each technique is meant to do.*
