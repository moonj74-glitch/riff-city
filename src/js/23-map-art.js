/* Neighborhood map art in the comic style of Crate Lane: ink outlines, halftone
   shading, and buildings drawn from a fixed three-quarter view (front face, darker
   side face, roof). Each place is drawn around (0, 0) with its base near y = 20. */
(function (RC) {
  'use strict';
  const INK = '#1B1530';
  const art = {};

  art.defs = () => `<defs>
    <pattern id="mp-dots" width="12" height="12" patternUnits="userSpaceOnUse"><circle cx="6" cy="6" r="1.8" fill="#C9A978" fill-opacity="0.55"/></pattern>
    <pattern id="mp-grass" width="10" height="10" patternUnits="userSpaceOnUse"><circle cx="5" cy="5" r="2" fill="#4E9A58" fill-opacity="0.55"/></pattern>
    <pattern id="mp-shade" width="7" height="7" patternUnits="userSpaceOnUse"><circle cx="3.5" cy="3.5" r="1.6" fill="${INK}" fill-opacity="0.3"/></pattern>
    <pattern id="mp-brick" width="22" height="11" patternUnits="userSpaceOnUse"><rect width="22" height="11" fill="#C9603F"/><path d="M0 0.5 H22 M0 5.5 H22 M11 0 V5.5 M0.5 5.5 V11" stroke="#9E432C" stroke-width="1.2"/></pattern>
    <pattern id="mp-brick2" width="22" height="11" patternUnits="userSpaceOnUse"><rect width="22" height="11" fill="#8E5BB3"/><path d="M0 0.5 H22 M0 5.5 H22 M11 0 V5.5 M0.5 5.5 V11" stroke="#6C3F8E" stroke-width="1.2"/></pattern>
    <pattern id="mp-siding" width="12" height="9" patternUnits="userSpaceOnUse"><rect width="12" height="9" fill="#3E8FA0"/><path d="M0 8.5 H12" stroke="#2C6C79" stroke-width="1.5"/></pattern>
    <pattern id="mp-awning" width="16" height="14" patternUnits="userSpaceOnUse"><rect width="8" height="14" fill="#E4577F"/><rect x="8" width="8" height="14" fill="#FBEBD1"/></pattern>
    <pattern id="mp-planks" width="40" height="8" patternUnits="userSpaceOnUse"><rect width="40" height="8" fill="#B87A48"/><path d="M0 0.5 H40 M20 0 V8" stroke="#8C5A32" stroke-width="1.2"/></pattern>
  </defs>`;

  // A three-quarter box: front face, side face to the right, flat roof. x,y = front top-left.
  const box = (x, y, w, hgt, d, front, side, roof) =>
    `<path d="M${x + w} ${y} L${x + w + d} ${y - d * 0.6} V${y + hgt - d * 0.6} L${x + w} ${y + hgt}Z" fill="${side}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
     <path d="M${x + w} ${y} L${x + w + d} ${y - d * 0.6} V${y + hgt - d * 0.6} L${x + w} ${y + hgt}Z" fill="url(#mp-shade)"/>
     <path d="M${x} ${y} L${x + d} ${y - d * 0.6} H${x + w + d} L${x + w} ${y}Z" fill="${roof}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
     <rect x="${x}" y="${y}" width="${w}" height="${hgt}" fill="${front}" stroke="${INK}" stroke-width="3"/>`;
  const win = (x, y, w, hgt, lit) => `<rect x="${x}" y="${y}" width="${w}" height="${hgt}" rx="1.5" fill="${lit ? '#FFE8A8' : '#6E86B8'}" stroke="${INK}" stroke-width="2.2"/>` +
    (lit ? '' : `<path d="M${x + 2} ${y + hgt - 3} L${x + w - 3} ${y + 2}" stroke="#FFFFFF" stroke-opacity="0.6" stroke-width="2"/>`);
  const shadow = (w) => `<ellipse cx="6" cy="22" rx="${w}" ry="9" fill="${INK}" fill-opacity="0.18"/>`;

  art.place = (kind, o) => {
    o = o || {};
    const lit = Boolean(o.lit);
    switch (kind) {
      case 'brownstone': return shadow(88) +
        box(-70, -96, 128, 116, 22, 'url(#mp-brick)', '#8F3E28', '#4A3B5C') +
        `<rect x="-74" y="-102" width="136" height="9" fill="#E9D8B8" stroke="${INK}" stroke-width="2.5"/>` +
        [-58, -18, 22].map((x) => win(x, -84, 22, 22, lit) + win(x, -50, 22, 22, lit && x !== -18)).join('') +
        `<path d="M-60 -60 H-34 M-60 -27 H-34 M-58 -60 V-26 M-36 -60 V-26" stroke="${INK}" stroke-width="2" fill="none"/>` +
        `<rect x="-14" y="-18" width="26" height="38" fill="#2E2A55" stroke="${INK}" stroke-width="2.5"/><circle cx="7" cy="2" r="2" fill="#FFE8A8"/>` +
        `<path d="M-26 20 H24 V12 H-22 Z" fill="#9C8F86" stroke="${INK}" stroke-width="2.5"/><path d="M-22 12 H20 V6 H-18Z" fill="#B7AAA0" stroke="${INK}" stroke-width="2"/>` +
        (lit ? `<g class="m-boombox"><rect x="28" y="8" width="24" height="12" rx="2" fill="#E4577F" stroke="${INK}" stroke-width="2"/><circle cx="34" cy="14" r="3.2" fill="${INK}"/><circle cx="46" cy="14" r="3.2" fill="${INK}"/></g>` : '');
      case 'tower': return shadow(56) +
        box(-42, -122, 78, 142, 18, '#E2C08E', '#B28C5C', '#4A3B5C') +
        [0, 1, 2, 3].map((r) => win(-32, -108 + r * 30, 18, 18, lit && r % 2 === 0) + win(-4, -108 + r * 30, 18, 18, lit && r !== 2)).join('') +
        `<path d="M-24 -132 V-150 M-4 -132 V-150 M10 -134 V-152" stroke="${INK}" stroke-width="3"/>` +
        `<rect x="-30" y="-178" width="44" height="30" rx="3" fill="#9C6B43" stroke="${INK}" stroke-width="3"/><path d="M-30 -168 H14 M-30 -158 H14" stroke="#7A4F2C" stroke-width="2"/>` +
        `<path d="M-34 -178 L-8 -196 L18 -178Z" fill="#7A4F2C" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>` +
        (lit ? `<path d="M-40 -126 Q-10 -114 34 -136" fill="none" stroke="${INK}" stroke-width="1.5"/>` + [-32, -20, -8, 4, 16, 28].map((x, i) => `<circle cx="${x}" cy="${-126 + Math.sin(i) * 3 + i * -1.2}" r="3" fill="${['#FFE8A8', '#E4577F', '#7FD3DD'][i % 3]}" stroke="${INK}" stroke-width="1"/>`).join('') : '');
      case 'shop': return shadow(96) +
        box(-82, -72, 150, 92, 24, '#F2E3C6', '#C7B08A', '#4A3B5C') +
        `<rect x="-86" y="-84" width="158" height="20" rx="3" fill="#2E8C99" stroke="${INK}" stroke-width="3"/><text x="-7" y="-69.5" text-anchor="middle" class="mp-sign" fill="#FFFFFF" textLength="120" lengthAdjust="spacingAndGlyphs">SPIN CYCLE</text>` +
        `<rect x="-74" y="-56" width="132" height="46" fill="#BFE3EA" stroke="${INK}" stroke-width="2.5"/>` +
        [-50, -8, 34].map((x) => `<circle cx="${x}" cy="-33" r="17" fill="#FFFFFF" stroke="${INK}" stroke-width="3"/><circle cx="${x}" cy="-33" r="10" fill="${lit ? '#7FD3DD' : '#9DB6C9'}" stroke="${INK}" stroke-width="2"/>` +
          (lit ? `<path d="M${x - 6} -31 Q${x} -38 ${x + 6} -31" stroke="#FFFFFF" stroke-width="2" fill="none" class="m-spin"/>` : '')).join('') +
        `<rect x="-74" y="-8" width="132" height="6" fill="${INK}" fill-opacity="0.15"/>`;
      case 'hall': return shadow(98) +
        `<path d="M-100 34 H104 M-100 46 H104" stroke="${INK}" stroke-width="4"/><path d="M-100 40 H104" stroke="#9C98AE" stroke-width="5"/>` +
        [-90, -60, -30, 0, 30, 60, 90].map((x) => `<path d="M${x} 30 V50" stroke="${INK}" stroke-width="3"/>`).join('') +
        box(-80, -80, 140, 100, 22, 'url(#mp-brick2)', '#5C3880', '#4A3B5C') +
        `<path d="M-88 -80 L-10 -122 L68 -80Z" fill="#E9B44C" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M68 -80 L-10 -122 L12 -135 L90 -93Z" fill="#C08D2E" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>` +
        `<circle cx="-10" cy="-96" r="9" fill="#FFE8A8" stroke="${INK}" stroke-width="2.5"/>` +
        `<path d="M-26 20 V-14 Q-10 -34 6 -14 V20Z" fill="#2E2A55" stroke="${INK}" stroke-width="2.5"/>` +
        win(-66, -58, 22, 26, lit) + win(34, -58, 22, 26, lit);
      case 'studio': return shadow(78) +
        box(-62, -84, 112, 104, 20, '#3E3A62', '#29264A', '#4A3B5C') +
        `<path d="M-6 -96 V-146" stroke="${INK}" stroke-width="4"/><path d="M-20 -112 H8 M-14 -126 H2" stroke="${INK}" stroke-width="3"/><circle cx="-6" cy="-150" r="7" class="m-on" stroke="${INK}" stroke-width="2"/>` +
        `<rect x="-44" y="-66" width="76" height="24" rx="4" fill="${lit ? '#E4577F' : '#7B5566'}" stroke="${INK}" stroke-width="3"/><text x="-6" y="-49" text-anchor="middle" class="mp-sign" fill="#FFFFFF" textLength="56" lengthAdjust="spacingAndGlyphs">ON AIR</text>` +
        win(-48, -32, 26, 22, lit) + win(10, -32, 26, 22, lit) +
        `<rect x="-14" y="-10" width="20" height="30" fill="#14102A" stroke="${INK}" stroke-width="2.5"/>`;
      case 'stage': return shadow(104) +
        `<path d="M-84 -112 V8 M76 -112 V8 M-84 -112 H76" stroke="#5A566C" stroke-width="7" fill="none"/><path d="M-84 -112 H76" stroke="${INK}" stroke-width="2"/>` +
        [-60, -30, 0, 30, 56].map((x, i) => `<path d="M${x} -110 l-6 12 h12z" fill="${INK}"/><path d="M${x} -98 L${x + (i - 2) * 14} -10" stroke="${lit ? '#FFE8A8' : '#C9C5D6'}" stroke-opacity="${lit ? 0.55 : 0.25}" stroke-width="10"/>`).join('') +
        box(-96, -6, 172, 26, 20, 'url(#mp-planks)', '#7A4F2C', '#C98A4E') +
        `<rect x="-112" y="-60" width="26" height="62" fill="#2A2640" stroke="${INK}" stroke-width="3"/><circle cx="-99" cy="-42" r="8" fill="#5A566C" stroke="${INK}" stroke-width="2"/><circle cx="-99" cy="-16" r="6" fill="#5A566C" stroke="${INK}" stroke-width="2"/>` +
        `<rect x="84" y="-60" width="26" height="62" fill="#2A2640" stroke="${INK}" stroke-width="3"/><circle cx="97" cy="-42" r="8" fill="#5A566C" stroke="${INK}" stroke-width="2"/><circle cx="97" cy="-16" r="6" fill="#5A566C" stroke="${INK}" stroke-width="2"/>` +
        `<rect x="-40" y="-22" width="70" height="14" rx="3" fill="#E4577F" stroke="${INK}" stroke-width="2.5"/><text x="-5" y="-11.5" text-anchor="middle" class="mp-sign" fill="#FFFFFF" font-size="10" textLength="58" lengthAdjust="spacingAndGlyphs">FESTIVAL</text>`;
      case 'shopfront': return shadow(72) +
        box(-62, -78, 112, 98, 18, 'url(#mp-brick)', '#8F3E28', '#4A3B5C') +
        `<rect x="-66" y="-94" width="120" height="18" rx="3" fill="#2E2A55" stroke="${INK}" stroke-width="3"/><text x="-6" y="-80.5" text-anchor="middle" class="mp-sign" fill="#FFE8A8" textLength="84" lengthAdjust="spacingAndGlyphs">RECORDS</text>` +
        `<path d="M-64 -74 H52 L48 -60 H-60Z" fill="url(#mp-awning)" stroke="${INK}" stroke-width="2.5"/>` +
        `<rect x="-52" y="-54" width="62" height="44" fill="#BFE3EA" stroke="${INK}" stroke-width="2.5"/><circle cx="-21" cy="-32" r="15" fill="${INK}"/><circle cx="-21" cy="-32" r="4.5" fill="#E4577F"/>` +
        `<rect x="20" y="-46" width="24" height="66" fill="#3E6FB8" stroke="${INK}" stroke-width="2.5"/>`;
      case 'arcade': return shadow(80) +
        box(-66, -84, 118, 104, 20, '#2A2148', '#1B1532', '#4A3B5C') +
        `<rect x="-70" y="-108" width="126" height="28" rx="6" fill="#14102A" stroke="${INK}" stroke-width="3"/>` +
        `<text x="-7" y="-87.5" text-anchor="middle" class="mp-neon" fill="${lit ? '#FF7AB6' : '#C76A98'}" textLength="96" lengthAdjust="spacingAndGlyphs">ARCADE</text>` +
        `<path d="M-66 -78 H52" stroke="#FFE8A8" stroke-width="3" stroke-dasharray="3 6"/>` +
        [[-54, '#E4577F'], [-24, '#2E8C99'], [6, '#E9B44C']].map(([x, c]) => `<rect x="${x}" y="-62" width="24" height="40" rx="2" fill="#4B4078" stroke="${INK}" stroke-width="2"/><rect x="${x + 4}" y="-58" width="16" height="12" fill="${c}"/><circle cx="${x + 12}" cy="-36" r="2.5" fill="#FFE8A8"/>`).join('') +
        `<path d="M-60 -16 H46" stroke="#FFE8A8" stroke-opacity="0.35" stroke-width="2"/>` +
        `<rect x="34" y="-12" width="16" height="32" fill="#14102A" stroke="${INK}" stroke-width="2.5"/>` +
        `<path d="M-54 -2 l3 6 6 1 -4.5 4 1 6 -5.5 -3 -5.5 3 1 -6 -4.5 -4 6 -1Z" fill="#FFD27A" stroke="${INK}" stroke-width="1.5"/>`;
      default: return '';
    }
  };

  const tree = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s || 1})"><ellipse cx="4" cy="20" rx="20" ry="6" fill="${INK}" fill-opacity="0.15"/><rect x="-4" y="0" width="8" height="20" fill="#7A4F2C" stroke="${INK}" stroke-width="2.5"/><circle cx="0" cy="-12" r="20" fill="#4E9A58" stroke="${INK}" stroke-width="3"/><circle cx="-7" cy="-18" r="7" fill="#6FBF6F"/></g>`;
  const lamp = (x, y) => `<g transform="translate(${x} ${y})"><path d="M0 0 V-34" stroke="${INK}" stroke-width="3.5"/><circle cx="0" cy="-38" r="6" fill="#FFE8A8" stroke="${INK}" stroke-width="2.5"/></g>`;
  const ROAD = 'M170 470 C 240 330, 260 260, 330 240 S 480 470, 520 480 S 700 470, 760 440 S 650 260, 610 225 S 790 190, 850 175';

  // The ground: paper, a park, sidewalks, roads with lane marks, trees and lamps.
  art.ground = () => `${art.defs()}
    <rect width="1000" height="620" fill="#F1DFBF"/><rect width="1000" height="620" fill="url(#mp-dots)"/>
    <path d="M700 0 H1000 V300 Q900 330 820 260 Q760 210 700 120Z" fill="#A9D49A" stroke="${INK}" stroke-width="3"/><path d="M700 0 H1000 V300 Q900 330 820 260 Q760 210 700 120Z" fill="url(#mp-grass)"/>
    <path d="M0 0 H250 Q210 70 120 90 Q50 100 0 150Z" fill="#9BC7E3" stroke="${INK}" stroke-width="3"/><path d="M30 40 q12 -6 24 0 t24 0 M120 30 q12 -6 24 0 t24 0 M60 90 q12 -6 24 0 t24 0" stroke="#FFFFFF" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M0 580 H1000 M60 0 V620 M940 0 V620" stroke="${INK}" stroke-width="30" fill="none"/><path d="M0 580 H1000 M60 0 V620 M940 0 V620" stroke="#E8D3AE" stroke-width="24" fill="none"/>
    <path d="M0 580 H1000 M60 0 V620 M940 0 V620" stroke="#C9AE84" stroke-width="2" stroke-dasharray="2 22" fill="none"/>
    <path d="${ROAD}" stroke="${INK}" stroke-width="40" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="${ROAD}" stroke="#5E5873" stroke-width="32" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="${ROAD}" stroke="#FFE8A8" stroke-width="3" stroke-dasharray="14 14" fill="none" stroke-linecap="round"/>
    <g fill="#FFFFFF" fill-opacity="0.85">${[0, 1, 2, 3, 4].map((i) => `<rect x="${492 + i * 9}" y="462" width="5" height="34" transform="rotate(8 520 480)"/>`).join('')}</g>
    ${tree(716, 122, 0.85)}${tree(982, 236, 0.8)}${tree(984, 30, 0.75)}${tree(860, 262, 0.75)}
    ${tree(440, 560, 0.8)}${tree(660, 560, 0.85)}${tree(24, 330, 0.8)}${tree(470, 120, 0.8)}${tree(24, 470, 0.75)}
    ${lamp(252, 566)}${lamp(410, 410)}${lamp(690, 520)}${lamp(560, 300)}${lamp(890, 420)}
    <g transform="translate(912 330)"><rect x="-12" y="-36" width="24" height="36" fill="#E9B44C" stroke="${INK}" stroke-width="2.5"/><text y="-14" text-anchor="middle" class="mp-sign" font-size="11" fill="${INK}">BUS</text></g>`;

  RC.mapArt = art;
})(globalThis.RC || (globalThis.RC = {}));
