import { MENU_ICONS, GAME_ICON_KEYS, PRICE_THEMES } from '../_lib/render.js';
import { json } from '../_lib/store.js';
export async function onRequestGet() {
  const menu = {};
  for (const [k, [label, fn]] of Object.entries(MENU_ICONS)) menu[k] = { label, svg: fn() };
  return json({ menu, games: GAME_ICON_KEYS, themes: PRICE_THEMES });
}
