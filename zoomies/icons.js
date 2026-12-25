// The menus' icons, drawn here because emoji look different on every phone and vanish on some buttons. 24 x 24.
import { OUT } from "./paint.js";

const INK = "#fff8ec", GOLD = "#ffd23f";
const shine = `fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="1.3"`, dark = `fill="${OUT}" stroke="none"`, thin = `stroke="${OUT}" stroke-width="1.2"`;
const STAR = "M12 3.2l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 17l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8z";
const medal = (fill, n) => `<path d="M7 3h4l2.5 6h-4zM17 3h-4l-2.5 6h4z" fill="#ff6b6b"/><circle cx="12" cy="14.5" r="6.3" fill="${fill}"/><path d="${n}" fill="none" ${thin} stroke-width="1.8"/>`;

// A city's icon, by map id: what you'd know the city by at the size of a letter. No two may look alike.
export const CITY_ICONS = {
  paris: `<path d="M11 3h2l.8 7 1.6 5 3.8 6h-4.4c-.3-2-1.3-3-2.8-3s-2.500 1-2.800 3H4.800l3.800-6 1.600-5z" fill="#d9a066"/><path d="M8.800 10.200h6.400M7.300 15h9.400" ${thin}/>`,
  mumbai: `<path d="M4 16V9.500C4 6 6 4.500 9 4.500h6l5 6.500v5z" fill="#ffd23f"/><path d="M4 12.500h16V17H4z" fill="#4fc46a"/><path d="M13.500 7h1.200l3 4h-4.200zM7 7.500h3.800V11H7z" fill="#dff3ff" ${thin}/><circle cx="7.500" cy="18" r="2.600" fill="#c9bfe6"/><circle cx="17" cy="18" r="2.600" fill="#c9bfe6"/>`,
  tokyo: `<path d="M6 9h3v12H6zM15 9h3v12h-3z" fill="#ff5a4f"/><path d="M4.500 10.500h15v2.800h-15z" fill="#ff5a4f"/><path d="M2.800 3.500c5 1.500 13.400 1.500 18.400 0l-1 4.200H3.800z" fill="#ff5a4f"/>`,
  newyork: `<path d="M5 10.500L1.500 6.500l5 .5L6.500 2l3.700 3L12 1l1.800 4 3.700-3v5l5-.5L19 10.500z" fill="#7fcfb0"/><path d="M6 9.500h12v3H6z" fill="#7fcfb0"/><path d="M7.500 12.500h9V16c0 3-2 5.500-4.500 5.500S7.500 19 7.500 16z" fill="#a9e6cd"/><path d="M10 15v.8M14 15v.8M10.500 18.700h3" fill="none" ${thin}/>`,
  london: `<path d="M7.500 11h9V21.500h-9z" fill="#e3cf9f"/><path d="M8 5.500L12 1.500l4 4z" fill="#6f87a8"/><path d="M5.500 5.500h13v10h-13z" fill="#e3cf9f"/><circle cx="12" cy="10.500" r="3.900" fill="#fff" ${thin}/><path d="M12 8.300v2.300l1.700 1" fill="none" ${thin}/>`,
  cairo: `<circle cx="18.5" cy="5.500" r="3" fill="#ffd23f"/><path d="M10.500 4.500l10.500 16H2z" fill="#f0c878"/><path d="M10.500 4.500l-2 16H2z" fill="#b9813f"/><path d="M12 12h3M11.500 16h6.500" fill="none" ${thin}/>`,
  rio: `<path d="M2 20c2.500-1 3-6.500 6-6.500 2 0 2.800 1.500 4 2.500C13 12 13.500 6 17 6c3.200 0 3 9 5 14z" fill="#6fae7c"/><path d="M7.500 12L16 4.500" fill="none" ${thin} stroke-width="1.500"/><rect x="8.200" y="7.800" width="6" height="4" rx="1.500" fill="#ffd23f"/>`,
  istanbul: `<path d="M8 12h8v10H8z" fill="#e8d6b4"/><path d="M6 7.8L12 1l6 6.8z" fill="#6f95b5"/><path d="M6.8 7.8h10.4V12H6.8z" fill="#e8d6b4"/><path d="M9.3 9.4v1.2M12 9.4v1.2M14.7 9.4v1.2M12 14.5v1.2M12 22v-2.5" fill="none" ${thin}/>`,
  sydney: `<path d="M20.500 16.500c-.2-4-1.500-6.500-5-8.500 1 3 .5 6-.5 8.500z" fill="#fffdf5"/><path d="M8.500 16.500c-.5-5.500-2.500-9-7-11.500 2.500 4 2.700 8 2.500 11.500z" fill="#fffdf5"/><path d="M16.500 16.500C16 9.500 13 5 6.500 2.500 9.500 7 10 12 8.500 16.500z" fill="#fffdf5"/><path d="M2 16.500h20l1 4H1z" fill="#e0a184"/>`,
  sanfrancisco: `<path d="M1 12Q4.500 10 6 3.500q1 9 6 9t6-9q1.500 6.500 5 8.500v3Q19.500 13 18 9q-1 6-6 6T6 9q-1.500 4-5 6z" fill="#f0643c"/><path d="M4 2.500h4V21.500H4zM16 2.500h4V21.500h-4z" fill="#f0643c"/><path d="M1 14.500h22v3.300H1z" fill="#f0643c"/>`,
  venice: `<path d="M6 2.500h2.800v13H6z" fill="#fffdf5"/><path d="M6 6.800l2.800-2v3L6 9.800zM6 12.500l2.800-2v3L6 15.500z" fill="#ff6b6b" stroke="none"/><path d="M1 11c1.500 3 4.500 3.800 9 3.800 4 0 6.500-.6 8.500-2.300l1.800 2C18.500 19 14.500 20.500 10 20.500 5 20.500 1 17 1 11z" fill="#6f86c0"/><path d="M17 13.500c1.200-3 1.300-6 .8-10 2.200-1.500 4.700-.8 5.200 1.500l-1.700.8v7l-2 2.700z" fill="#eef3fa"/><path d="M20.300 7.800h2.200M20.300 10h2.200M20.300 12.200h2.200" ${thin}/>`,
  reykjavik: `<path d="M1.5 21.5V18.5L4.5 17V21.5zM7.5 21.5V11.0L10.5 9.5V21.5zM13.5 21.5V9.5L16.5 11.0V21.5zM19.5 21.5V17L22.5 18.5V21.5z" fill="#f1f2f4"/><path d="M4.5 21.5V15.5L7.5 14V21.5zM16.5 21.5V14L19.5 15.5V21.5z" fill="#aebdd0"/><path d="M10 21.5V5.500L12 1.500l2 4v16z" fill="#aebdd0"/><path d="M12 8v4" fill="none" ${thin}/>`,
  mexicocity: `<path d="M2 13h20v8.500H2z" fill="#fffdf5"/><path d="M5 13C5 7.500 8 4.500 12 4.500S19 7.500 19 13z" fill="#ff9a3d"/><path d="M12 5c-2 2-2.600 5-2.600 8h5.200c0-3-.6-6-2.600-8z" fill="#ffd23f" ${thin}/><path d="M12 4.500V1.500" fill="none"/><path d="M9.500 21.500V18.500a2.500 2.500 0 0 1 5 0v3z" fill="#8f7fd6" ${thin}/><path d="M5.500 16.500v2.500M18.500 16.500v2.500" fill="none" ${thin}/>`,
  capetown: `<path d="M6.500 19.500h5v3H4.500zM12.500 19.500h5l2 3h-7z" fill="#8a8496"/><path d="M12 1.500c4 0 6 2.500 6 5.700 0 1.800 1.500 3 2 5.800l1.500 5-3-1.200c-1 2.700-3.200 4.200-6.500 4.200s-5.500-1.500-6.500-4.200l-3 1.200 1.500-5c.5-2.800 2-4 2-5.800C6 4 8 1.500 12 1.500z" fill="#3a3547"/><path d="M12 3c3 0 4.500 1.700 4.500 4.300 0 2.500 1.300 3.700 1.300 6.700 0 3.800-2.300 6-5.800 6s-5.800-2.200-5.800-6c0-3 1.300-4.200 1.300-6.700C7.500 4.700 9 3 12 3z" fill="#fffdf5" stroke="none"/><path d="M12 2.500c2.300 0 3.300 1.600 3.300 3.700S14 10 12 10 8.700 8.300 8.700 6.200s1-3.700 3.300-3.700z" fill="#3a3547" stroke="none"/><path d="M9.700 4.300q.8-.7 1.500 0M12.800 4.300q.7-.7 1.500 0" fill="none" stroke="#ff9aa8" stroke-width="1.200"/><circle cx="10.300" cy="6.300" r=".7" fill="#fffdf5" stroke="none"/><circle cx="13.700" cy="6.300" r=".7" fill="#fffdf5" stroke="none"/><path d="M10.800 7.300h2.400L12 10.300z" fill="#c9c4d2" stroke="none"/><path d="M8.500 18.800C7 14.500 8 12 12 12s5 2.500 3.500 6.800" fill="none" ${thin}/>`,
  amsterdam: `<path d="M9 11h6l2.500 11h-11z" fill="#c4745a"/><path d="M8.500 11.500C8.500 8 10 6.500 12 6.500s3.500 1.500 3.500 5z" fill="#8a5a48"/><path d="M3 1.500l2.500-.5L12.500 8.500 19 1l2.500 2L14 9.800l7.500 6-2 2.200-7.300-6.500L5 18l-2.200-2 7.200-6.200z" fill="#fffdf5"/><path d="M12 22v-3.500" ${thin}/>`,
  beijing: `<path d="M12 1v3" fill="none"/><path d="M12 3c1 3 3 4.500 6 5.500H6C9 7.500 11 6 12 3z" fill="#5b8fe0"/><path d="M8 8.500h8c.5 2 2 3.200 4 4H4c2-.8 3.500-2 4-4z" fill="#5b8fe0"/><path d="M6.500 12.500h11V18h-11z" fill="#ff5a4f"/><path d="M10 13v4.500M14 13v4.500" ${thin}/><path d="M2.500 18h19v3.500h-19z" fill="#fffdf5"/>`,
};
// Pictures: flat colours with a dark outline and a pale rim, like the cats, so they read on any button. A shape
// without its own stroke gets both.
const PICTURES = {
  ...CITY_ICONS,
  star: `<path d="${STAR}" fill="${GOLD}"/>`,
  starOff: `<path d="${STAR}" fill="#6f639c"/>`,
  fish: `<path d="M15.500 12l5.500-5v10z" fill="#5fa8d3"/><ellipse cx="10.500" cy="12" rx="7.800" ry="5.400" fill="#8fd0f0"/><circle cx="6.500" cy="11" r="1.200" ${dark}/><path d="M11.500 9q2 3 0 6" ${shine}/>`,
  bot: `<path d="M5 10L5.500 3.500 10 7.500h4l4.500-4L19 10z" fill="#b9c6dc"/><rect x="3.500" y="7.500" width="17" height="12.500" rx="4" fill="#dfe8f5"/><rect x="6" y="10" width="12" height="5" rx="2.500" ${dark}/><circle cx="9" cy="12.500" r="1.400" fill="#5ff0e0" stroke="none"/><circle cx="15" cy="12.500" r="1.400" fill="#5ff0e0" stroke="none"/><path d="M9.500 17.500h5" fill="none" ${thin}/>`,
  lock: `<path d="M7.500 11V8a4.500 4.500 0 0 1 9 0v3h-2.600V8a1.900 1.900 0 0 0-3.800 0v3z" fill="#dfe4ec"/><rect x="4.500" y="10.500" width="15" height="10" rx="2.500" fill="${GOLD}"/><circle cx="12" cy="14.800" r="1.500" ${dark}/><path d="M12 15v2.700" ${thin}/>`,
  unlock: `<path d="M7.500 11V7a4.500 4.500 0 0 1 8.800-1.300l-2.500.8A1.900 1.900 0 0 0 10.100 7v4z" fill="#dfe4ec"/><rect x="4.500" y="10.500" width="15" height="10" rx="2.500" fill="#7cf07c"/><circle cx="12" cy="14.800" r="1.500" ${dark}/><path d="M12 15v2.700" ${thin}/>`,
  cat: `<path d="M4 12L4.500 3.500 10 7.500h4l5.500-4L20 12c.5 5-3 8.500-8 8.500S3.500 17 4 12z" fill="#ff9d45"/><circle cx="8.700" cy="12.500" r="1.300" ${dark}/><circle cx="15.300" cy="12.500" r="1.300" ${dark}/><path d="M12 15v1m-2.300 1.300q1.300.8 2.300-1.300 1 2.100 2.300 1.300" fill="none" ${thin}/>`,
  hat: `<path d="M7 4h10l-1 13H8z" fill="#8f7fd6"/><path d="M7.600 12.500h8.800l-.3 4H7.900z" fill="#ff6b6b" ${thin}/><path d="M3 16.500h18v3.500H3z" fill="#8f7fd6"/>`,
  collar: `<path d="M3.500 5c1 9 16 9 17 0l-2.700-1c-1.500 5.500-10.100 5.500-11.600 0z" fill="#ff6b6b"/><circle cx="12" cy="15.800" r="4.700" fill="${GOLD}"/><path d="M9 15.500h6M12 17v2" ${thin}/>`,
  glasses: `<path d="M2 9.500h20" fill="none"/><circle cx="7" cy="12.500" r="4.700" fill="#8fd0f0"/><circle cx="17" cy="12.500" r="4.700" fill="#8fd0f0"/><path d="M5 12.500l2-2.200M15 12.500l2-2.200" ${shine}/>`,
  wings: `<path d="M12 11C9 3 2.500 2 2 5.500 1.500 10 5 13 12 13zM12 11c3-8 9.500-9 10-5.500.5 4.500-3 7.500-10 7.500z" fill="#5b9bff"/><path d="M12 12.500C6 12.500 4 15 5 18s5.500 2.500 7-3.500zM12 12.500c6 0 8 2.500 7 5.500s-5.500 2.500-7-3.500z" fill="#ff7ac0"/><path d="M12 9v9" fill="none"/>`,
  gold: medal(GOLD, "M10.700 12.800l1.500-1V17.500"),
  silver: medal("#dfe4ec", "M10 12.700c.8-2 4-1.300 3.500.8-.3 1.300-2.500 2.500-3.500 3.800h4"),
  bronze: medal("#e39a5c", "M10.200 12h3.600l-2 2.200c3 0 2.500 3.300 0 3.300q-1.200 0-1.900-.8"),
  paw: `<ellipse cx="12" cy="16" rx="5" ry="4.300" fill="#c9bfe6"/><circle cx="5.500" cy="11.500" r="2" fill="#c9bfe6"/><circle cx="9.500" cy="7" r="2.200" fill="#c9bfe6"/><circle cx="14.500" cy="7" r="2.200" fill="#c9bfe6"/><circle cx="18.500" cy="11.500" r="2" fill="#c9bfe6"/>`,
  trophy: `<path d="M7 5H3.500c0 4 1.500 6.500 5 7M17 5h3.500c0 4-1.500 6.500-5 7" fill="none"/><path d="M6.500 3.500h11c0 6-1.500 10-4.300 10.800V17h3v3.500H7.800V17h3v-2.700C8 13.500 6.500 9.500 6.500 3.500z" fill="${GOLD}"/>`,
  flame: `<path d="M12.500 3c.5 4 5.500 6 5.500 11.500a6 6 0 0 1-12 0c0-3 1.500-4.500 2.500-6.500.8 1 1.200 1.800 1.500 2.800C11.500 9 12.500 6 12.500 3z" fill="#ff8a3d"/><path d="M12 13c1 1.500 2.300 2.300 2.300 4a2.300 2.300 0 0 1-4.600 0c0-1.700 1.300-2.500 2.300-4z" fill="${GOLD}" stroke="none"/>`,
};
// Glyphs: one flat colour, the button's own text colour, so they are as readable as its words.
const GLYPHS = {
  bolt: `<path d="M14.500 2L4.500 13.500h6L9 22l10.500-12h-6.200z" fill="currentColor" stroke="none"/>`,
  hanger: `<path d="M9 7a3 3 0 1 1 4 2.800c-.7.3-1 .7-1 1.700M12 11.500l9 6.500c1 .8.500 2-.6 2H3.600c-1.100 0-1.600-1.200-.6-2z"/>`,
  back: `<path d="M20 12H4.500M11 5l-7 7 7 7"/>`,
  sound: `<path d="M3 9h4l5-4.500v15L7 15H3z" fill="currentColor"/><path d="M15.500 9q2 3 0 6M18.500 6q4 6 0 12"/>`,
  soundOff: `<path d="M3 9h4l5-4.500v15L7 15H3z" fill="currentColor"/><path d="M16 9.500l5 5m0-5l-5 5"/>`,
  music: `<path d="M9 17.500V5.500l10-2v12"/><ellipse cx="6.500" cy="17.500" rx="2.700" ry="2.200" fill="currentColor"/><ellipse cx="16.500" cy="15.500" rx="2.700" ry="2.200" fill="currentColor"/>`,
  musicOff: `<path d="M9 17.500V5.500l10-2v12"/><ellipse cx="6.500" cy="17.500" rx="2.700" ry="2.200" fill="currentColor"/><ellipse cx="16.500" cy="15.500" rx="2.700" ry="2.200" fill="currentColor"/><path d="M3 3l18 18"/>`,
  share: `<path d="M12 15V3.500M7.500 7.500L12 3l4.500 4.500M6 11.500H4.500v9h15v-9H18"/>`,
  check: `<path d="M4.500 12.500l5 5 10-11"/>`,
  pause: `<path d="M8 5v14M16 5v14" stroke-width="4"/>`,
  play: `<path d="M7 4.500v15L19.500 12z" fill="currentColor"/>`,
  restart: `<path d="M19.500 12a7.500 7.500 0 1 1-2.500-5.600M17.500 2.500v4.200h-4.200"/>`,
  home: `<path d="M3 11.500L12 4l9 7.500M5.500 10v10h13V10M10 20v-5.500h4V20"/>`,
  flag: `<path d="M6 21V4M6 4.500c4-2.500 7 2.500 12 0v8.500c-5 2.500-8-2.500-12 0"/>`,
  leave: `<path d="M13 4H5v16h8M10 12h11M17 8l4 4-4 4"/>`,
};
export const ICONS = [...Object.keys(PICTURES), ...Object.keys(GLYPHS)];

const group = (stroke, width, shapes) => `<g fill="none" stroke="${stroke}" stroke-width="${width}">${shapes}</g>`;
export function icon(name) {
  const t = document.createElement("template"), pic = PICTURES[name];
  t.innerHTML = `<svg class="ico" data-name="${name}" viewBox="0 0 24 24" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round" overflow="visible">${pic ? group(INK, 4, pic) + group(OUT, 1.7, pic) : group("currentColor", 2.4, GLYPHS[name])}</svg>`;
  return t.content.firstChild;
}
