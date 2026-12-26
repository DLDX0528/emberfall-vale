# Emberfall Vale

An original open-world courier adventure in one static page. You are the
vale's courier on festival day: cross a whole valley — snowy north, pine
hills, a river with a stone bridge, Lake Lumen, desert east — on foot or
on your brass-and-teal trike, following the gold route from quest to quest.

## Play

Open `game/index.html` in desktop Chrome (or serve the folder with any
static server). No build step, no network requests, no assets to load:
every sprite is drawn in code and every sound is synthesized live.

- **W A S D / arrows** — walk or drive
- **Shift** — run / boost the trike
- **E** — talk to people, hop on or off the trike
- **Click / J** — swing your sword at thorn sprites
- **F** — ring the courier bell: villagers wave back, deer bound off,
  thorn sprites get knocked back a step
- **M** — full map of the vale with your route and every landmark

## The world

- One continuous 3600×2600 valley: Lanternwick village and its
  clocktower, Old Bram's windmill, Stone Bridge, the Lake Lumen
  lighthouse, the Ember Shrine, Starwatch Observatory, Sun Arch and
  Mistfall, threaded together by dirt roads.
- A six-quest chain: gather ember seeds, deliver them by trike, cross
  the bridge, light the lighthouse, clear the shrine, bring the ember
  home for the Festival of Embers (fireworks included).
- Six named villagers with dialogue and name tags, wooden way-signs at
  every landmark, festival lanterns that bloom at dusk, drifting cloud
  shadows, bird skeins, pollen and fireflies, a hidden set of 12
  moonpetals, thorn-sprite combat, wading shallows, a day/night cycle
  with a working clocktower clock, butterflies, chimney smoke and
  synthesized music.
- A lived-in vale: wheat and vegetable fields by the village and mill,
  snow-capped peaks walling the north, cacti and combed dunes in the
  Shimmering Sands, a grazing sheep flock, ducks drifting Lake Lumen,
  foam scallops on the shore and ember motes spiralling off the shrine
  crystal.
- Navigation that reads at a glance: minimap and full map show the whole
  courier route (village → windmill → bridge → lighthouse → shrine →
  home) under the bright current leg, a compass rose, painted forests,
  snow peaks and dunes; off-screen quest targets ride the screen edge
  as a gold arrow with the distance.
- Landmark discovery: ride within sight of any of the 8 named places and
  it is discovered — a banner, a burst of embers, a gold ring on the map
  and a running count in the HUD. Exploration itself is a collectible,
  alongside the moonpetals. Scarecrows (one with a crow) guard the wheat,
  hay bales dot the stubble and split-rail fences edge the fields.
- Ember the courier cat trots at your heel on foot and rides in the
  trike crate, teal scarf flying. Lanternwick is dressing for the
  festival: striped market stalls at the village gates, a ribboned
  maypole on the green, prayer flags and worn stone steps at the
  shrine, reed beds fringing the Ember River and fish leaping in
  silver arcs where the road crosses it.
- Festival skies: five striped hot-air balloons bob on tethers over the
  village, bridge, shrine, lighthouse and observatory — pennant strings
  swaying, burner glow blooming at dusk, shadows sliding below — while
  ember-petals drift down across the vale and deer graze the pinewood
  edge and lake meadow, heads dipping, ears flicking.
- Festival eve, everywhere you look: children fly diamond kites with
  fluttering bow tails over the bridge meadow and the shrine road, a
  fisher's rowboat drifts below Stone Bridge (lantern at the bow, rod
  out over lotus lily pads, a second boat on Lake Lumen), and sky
  lanterns rise from every landmark as the light fades — a slow river
  of ember-light rehearsing for tonight.

## Layout

- `game/` — the playable static game (`index.html` + ES modules in
  `game/src/`: world data, renderer, HUD/maps, audio, game logic).
- `screenshots/` — four real renders of the game (cover, full map,
  trike crossing Stone Bridge, shrine at dusk).
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` via `vendor/makefun-game.ts`.
- `vendor/makefun-game.ts` — the make.fun kit library, unchanged.

MIT licensed. Built for make.fun's best-open-world-game bounty.
