// Whose work the real roads are made from. These lines have to stay wherever the game goes: they are what the licences ask for
import {SONGS} from './music.js';
export const CREDITS=[
  ['Roads and houses','© OpenStreetMap contributors, under the Open Database License. openstreetmap.org/copyright'],
  ['Heights of the land','Copernicus DEM GLO-30 and GLO-90. © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018, provided under COPERNICUS by the European Union and ESA. All rights reserved.'],
  ['Colour of the ground','Contains modified Copernicus Sentinel data 2026 (Sentinel-2).'],
  ['Where the trees stand','High Resolution Canopy Height Maps by Meta and World Resources Institute, CC BY 4.0. Source imagery © 2016 Maxar.'],
  ['What grows where','© ESA WorldCover project 2021. Contains modified Copernicus Sentinel data (2021) processed by the ESA WorldCover consortium. CC BY 4.0.'],
  ['Skies, rocks, walls and trees','Poly Haven and ambientCG, CC0.'],
  ['Snow, clouds, film and wing','Parts of the code after Thin Air by Hridya Agrawal (github.com/hridaya423/thinair), used with permission.'],
  ['Ice halo and puddle waves','After the snow and water of Wobble FX by David Xu (github.com/dxu/wobble-fx), MIT licence.'],
  ['Snowboard, carving and replay','Parts after Downhill by ethanplusai (github.com/ethanplusai/downhill), MIT licence.'],
  ['Music',SONGS.map(s=>`${s.t} by ${s.by}, made from ${s.from} (${s.p.replace('https://','')})`).join('. ')+'. All CC BY 3.0, creativecommons.org/licenses/by/3.0. Made smaller and evened out in loudness for the game.']];
