// Drawn icons, so they look the same on every phone and computer. 24 x 24, one line weight; class f = filled.
const P = {
  surge: '<path class="f" d="M4 4h5l6 8-6 8H4l6-8zM13 4h3l6 8-6 8h-3l6-8z"/>',
  missile: '<path class="f" d="M21 3c-6 0-10 3-13 8l5 5c5-3 8-7 8-13z"/><path d="M8 11 4 12l-1 4 5-2M13 16l-1 4-4 1 2-5M6 18l-3 3"/>',
  shield: '<path d="M12 2.5 20 6v6c0 5-3.5 8-8 9.500C7.500 20 4 17 4 12V6z"/><path class="f" d="M12 6v11.500c-2.600-1.200-4.600-3-4.600-5.800V8z"/>',
  shock: '<circle class="f" cx="12" cy="12" r="3"/><path d="M7.500 16.500a6.400 6.400 0 0 1 0-9M16.500 7.500a6.400 6.400 0 0 1 0 9M4.500 19.500a10.600 10.600 0 0 1 0-15M19.500 4.500a10.600 10.600 0 0 1 0 15"/>',
  oil: '<path class="f" d="M12 2.500c4 5 6 7.600 6 10.500a6 6 0 0 1-12 0c0-2.900 2-5.500 6-10.500z"/><path d="M4 21h16"/>',
  grapple: '<path d="M12 21V9M12 9l-3-3 3-4 3 4zM5 11c0 5 3 7 7 7s7-2 7-7M5 11l-2 3M5 11l3 2M19 11l2 3M19 11l-3 2"/>',
  ghost: '<path d="M5 21V11a7 7 0 0 1 14 0v10l-3.500-2.500L12 21l-3.500-2.500z"/><circle class="f" cx="9.500" cy="11" r="1.500"/><circle class="f" cx="14.500" cy="11" r="1.500"/>',
  repair: '<path class="f" d="M21 6.500a5.500 5.500 0 0 1-7.600 5.100L7 18a2.500 2.500 0 1 1-3.500-3.500L9.900 8.100A5.500 5.500 0 0 1 16.500 2l-3 3.200 1 3 3 1z"/>',
  leap: '<path d="M3 20c3-9 6-13 9-13s4 3 5 6"/><path class="f" d="m13 12 8-1-4 7z"/><path d="M3 21h18"/>',
  emp: '<path class="f" d="M13.500 2 5 13.500h5.500L9.500 22 19 9.800h-6z"/>',
  warp: '<path d="M12 21a9 9 0 1 1 9-9 6 6 0 0 1-6 6 4.500 4.500 0 0 1-4.500-4.500A2.500 2.500 0 0 1 13 11"/>',
  rail: '<path d="M8 3 5 21M16 3l3 18M7.500 7h9M6.700 12h10.600M6 17h12"/>',
  titan: '<path class="f" d="M7 7h10l4 13H3z"/><path d="M9 7a3 3 0 1 1 6 0"/>',
  well: '<ellipse cx="12" cy="12" rx="10" ry="4"/><circle class="f" cx="12" cy="12" r="3.200"/><path d="M12 2v3.500M12 18.500V22"/>',
  blaze: '<path class="f" d="M12 2c1 4 6 6.500 6 12a6 6 0 0 1-12 0c0-2.500 1.200-4 2.500-5.500.3 1.800 1 2.700 2 3C9.800 8.500 10.500 5 12 2z"/>',
  riot: '<path class="f" d="M12 1.500 14.500 8 21 6l-3 6 4.500 4.500-6.500.500L14 23l-3-5-6.500 3L6 14.500 1.500 11 8 9.500z"/>',
  slam: '<path d="M2 12h12M10 7l5 5-5 5"/><path class="f" d="m19 3 1 5 3-1-2 5 2 5-3-1-1 5-2-5z"/>',
  orb: '<path class="f" d="m1.500 8.500 4.500-1.400L8.800 17l-4.400 1.300zM22.500 8.500 18 7.100 15.200 17l4.400 1.300z"/><rect class="f" x="9" y="4.500" width="6" height="13" rx="1.200"/>',
  on: '<path class="f" d="M3 9h4l5-5v16l-5-5H3z"/><path d="M15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>', off: '<path class="f" d="M3 9h4l5-5v16l-5-5H3z"/><path d="m16 9 5 6M21 9l-5 6"/>',
  gfx: '<path d="M3 5h18v12H3zM8 21h8"/><path class="f" d="m5 15 4-5 3 3 3-4 4 6z"/>', info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7v.500"/>',
  friends: '<circle class="f" cx="9" cy="8" r="3.500"/><path class="f" d="M2 20c0-4 3-6 7-6s7 2 7 6z"/><path d="M16 5a3.500 3.500 0 0 1 0 6.500M18.500 14.500c2 .8 3.500 2.600 3.500 5.500"/>',
};
Object.assign(P, {
  bomb: '<circle class="f" cx="10.500" cy="14" r="7.500"/><path d="M15.500 8.500 18 6M18 6c1-1.500 2-2 3.500-1.500"/>', skull: '<path class="f" fill-rule="evenodd" d="M12 2.500a8.500 8.500 0 0 0-5 15.300V21h10v-3.200A8.500 8.500 0 0 0 12 2.500zM8.700 9.200a2 2 0 1 1 0 4 2 2 0 0 1 0-4zm6.600 0a2 2 0 1 1 0 4 2 2 0 0 1 0-4z"/>',
  bio: '<circle cx="12" cy="8" r="4"/><circle cx="7.500" cy="15.500" r="4"/><circle cx="16.500" cy="15.500" r="4"/><circle class="f" cx="12" cy="13" r="2.200"/>', target: '<circle cx="12" cy="12" r="7"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/>',
  cop: '<path class="f" d="M12 2.500 20 6v6c0 5-3.500 8-8 9.500C7.500 20 4 17 4 12V6z"/>', exit: '<path d="M10 4H5v16h5"/><path class="f" d="M13 6.500 20.500 12 13 17.500V14H8.500v-4H13z"/>', crown: '<path class="f" d="M3 18 2 7l5.500 4L12 4l4.500 7L22 7l-1 11z"/>',
  nitro: '<path class="f" d="M13 2 5 14h6l-1 8 9-13h-6z"/>', armor: '<path class="f" d="M12 2.500 20 6v6c0 5-3.500 8-8 9.500C7.500 20 4 17 4 12V6z"/>', eye: '<path d="M2 12c3-5 6.500-7 10-7s7 2 10 7c-3 5-6.500 7-10 7s-7-2-10-7z"/><circle class="f" cx="12" cy="12" r="3"/>',
});
/** The same drawing as a picture file in one colour, for badges in the 3D scene. */
export const iconSvg = (k, c) => `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${(P[k] || '').replaceAll('class="f"', `fill="${c}" stroke="none"`)}</svg>`;
export const icon = k => P[k] ? `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${P[k]}</svg>` : '';
