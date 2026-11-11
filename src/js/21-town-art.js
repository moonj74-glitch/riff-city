/* Crate Lane artwork: a comic / graphic-novel block in an elevated three-quarter view,
   drawn as SVG with ink outlines, flat warm colors and halftone shading. All original. */
(function (RC) {
  'use strict';
  const art = {};
  const INK = '#1B1838';
  const esc = (s) => RC.ui.esc(s);
  art.W = 1200;
  art.H = 800;

  // Shared pattern definitions: halftone dots, bricks, pavers.
  art.defs = () => `<defs>
    <pattern id="ht-warm" width="10" height="10" patternUnits="userSpaceOnUse"><circle cx="5" cy="5" r="2.1" fill="#EFB16F"/></pattern>
    <pattern id="ht-shade" width="7" height="7" patternUnits="userSpaceOnUse"><circle cx="3.5" cy="3.5" r="1.7" fill="${INK}" fill-opacity="0.28"/></pattern>
    <pattern id="ht-light" width="8" height="8" patternUnits="userSpaceOnUse"><circle cx="4" cy="4" r="1.6" fill="#FFFFFF" fill-opacity="0.35"/></pattern>
    <pattern id="bricks" width="44" height="22" patternUnits="userSpaceOnUse"><rect width="44" height="22" fill="#D2694A"/><path d="M0 0.5 H44 M0 11.5 H44 M22 0 V11 M0 11 V22 M44 11 V22" stroke="#A84A33" stroke-width="2"/></pattern>
    <pattern id="bricks-dark" width="40" height="20" patternUnits="userSpaceOnUse"><rect width="40" height="20" fill="#B9663F"/><path d="M0 0.5 H40 M0 10.5 H40 M20 0 V10 M0 10 V20 M40 10 V20" stroke="#8E4A2C" stroke-width="2"/></pattern>
    <pattern id="pavers" width="60" height="30" patternUnits="userSpaceOnUse"><rect width="60" height="30" fill="#DCC29C"/><path d="M0 0.5 H60 M0 15.5 H60 M30 0 V15 M0 15 V30 M60 15 V30" stroke="#C4A57B" stroke-width="2"/></pattern>
    <pattern id="tiles" width="50" height="40" patternUnits="userSpaceOnUse"><rect width="50" height="40" fill="#EDDDBE"/><path d="M0 0.5 H50 M0.5 0 V40" stroke="#D2BD97" stroke-width="2"/></pattern>
    <pattern id="planks" width="270" height="16" patternUnits="userSpaceOnUse"><rect width="270" height="16" fill="#B87A48"/><path d="M0 0.5 H270" stroke="#8C5A32" stroke-width="2"/><path d="M90 0 V16 M200 0 V16" stroke="#8C5A32" stroke-width="1.5"/></pattern>
    <pattern id="awning" width="40" height="30" patternUnits="userSpaceOnUse"><rect width="20" height="30" fill="#E4577F"/><rect x="20" width="20" height="30" fill="#FBEBD1"/></pattern>
  </defs>`;

  // ---------- Comic figure: centered at x=0 with feet at y=0, about 170 units tall ----------
  const SKIN = ['#F6D3B3', '#E8B48A', '#C98B5E', '#9A6440', '#6B4329'];
  const HAIR = ['#1F1A24', '#5B3A21', '#B5651D', '#E3B44A', '#E8338A'];
  const TOPS = ['#2E56E8', '#E8338A', '#12A383', '#FFB81C', '#7A4DE0', '#1B1838'];
  art.comicFigure = (o) => {
    const skin = o.skinColor || SKIN[(o.skin || 0) % SKIN.length];
    const hairC = o.hairHex || HAIR[(o.hairColor || 0) % HAIR.length];
    const top = o.topColor || TOPS[(o.top || 0) % TOPS.length];
    const pants = o.pants || '#2E2A55';
    const limb = (d, color, w) => `<path d="${d}" stroke="${INK}" stroke-width="${w + 5}" stroke-linecap="round" fill="none"/><path d="${d}" stroke="${color}" stroke-width="${w}" stroke-linecap="round" fill="none"/>`;
    const hairBack = { 1: `<circle cx="0" cy="-128" r="27" fill="${hairC}" stroke="${INK}" stroke-width="3"/>`,
      3: `<path d="M-24 -132 Q-27 -96 -20 -88 L20 -88 Q27 -96 24 -132Z" fill="${hairC}" stroke="${INK}" stroke-width="3"/>` }[o.hair] || '';
    const hairFront = {
      0: `<path d="M-21 -128 Q-20 -152 0 -153 Q20 -152 21 -128 Q12 -141 0 -140 Q-10 -142 -21 -128Z" fill="${hairC}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`,
      1: `<path d="M-21 -131 Q-19 -150 0 -151 Q19 -150 21 -131 Q10 -140 0 -139 Q-10 -140 -21 -131Z" fill="${hairC}" stroke="${INK}" stroke-width="3"/>`,
      2: `<circle cx="0" cy="-158" r="9" fill="${hairC}" stroke="${INK}" stroke-width="3"/><path d="M-21 -129 Q-20 -151 0 -151 Q20 -151 21 -129 Q11 -141 0 -140 Q-11 -141 -21 -129Z" fill="${hairC}" stroke="${INK}" stroke-width="3"/>`,
      3: `<path d="M-23 -122 Q-24 -153 0 -153 Q24 -153 23 -122 Q16 -141 0 -140 Q-16 -141 -23 -122Z" fill="${hairC}" stroke="${INK}" stroke-width="3"/>`,
      4: `<path d="M-19 -136 Q-15 -149 0 -149 Q15 -149 19 -136 Q10 -142 0 -142 Q-10 -142 -19 -136Z" fill="${hairC}" fill-opacity="0.5"/>`,
    }[o.hair] || '';
    const acc = o.accessory;
    const shades = acc === 'shades' || acc === 'neon-shades';
    const lens = acc === 'neon-shades' ? '#FF5FAB' : INK;
    const eyes = shades
      ? `<rect x="-15" y="-131" width="12" height="8" rx="3" fill="${lens}" stroke="${INK}" stroke-width="1.5"/><rect x="3" y="-131" width="12" height="8" rx="3" fill="${lens}" stroke="${INK}" stroke-width="1.5"/><path d="M-3 -128 H3" stroke="${INK}" stroke-width="2.5"/>${acc === 'neon-shades' ? '<path d="M-13 -129 L-9 -126 M5 -129 L9 -126" stroke="#FFFFFF" stroke-width="1.5"/>' : ''}`
      : `<ellipse cx="-7.5" cy="-127" rx="2.8" ry="3.6" fill="${INK}"/><ellipse cx="7.5" cy="-127" rx="2.8" ry="3.6" fill="${INK}"/><circle cx="-6.5" cy="-128.2" r="0.9" fill="#fff"/><circle cx="8.5" cy="-128.2" r="0.9" fill="#fff"/>
         <path d="M-12 -134 Q-8 -136 -4 -134 M4 -134 Q8 -136 12 -134" stroke="${INK}" stroke-width="2" fill="none" stroke-linecap="round"/>`;
    const glasses = acc === 'glasses' ? `<circle cx="-7.5" cy="-127" r="6" fill="none" stroke="${INK}" stroke-width="2.2"/><circle cx="7.5" cy="-127" r="6" fill="none" stroke="${INK}" stroke-width="2.2"/><path d="M-1.5 -127 H1.5" stroke="${INK}" stroke-width="2"/>` : '';
    const mouth = `<path d="M-6 -117 Q0 -112 6 -117" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>`;
    const headAcc = {
      headphones: `<path d="M-23 -128 Q-23 -158 0 -158 Q23 -158 23 -128" fill="none" stroke="${INK}" stroke-width="4"/><rect x="-29" y="-134" width="10" height="16" rx="4" fill="#E8338A" stroke="${INK}" stroke-width="2.5"/><rect x="19" y="-134" width="10" height="16" rx="4" fill="#E8338A" stroke="${INK}" stroke-width="2.5"/>`,
      beanie: `<path d="M-22 -134 Q-21 -160 0 -160 Q21 -160 22 -134Z" fill="#12A383" stroke="${INK}" stroke-width="3"/><rect x="-24" y="-139" width="48" height="9" rx="3" fill="#0E8A6E" stroke="${INK}" stroke-width="2.5"/>`,
      cap: `<path d="M-21 -136 Q-20 -158 0 -158 Q20 -158 21 -136Z" fill="#FFB81C" stroke="${INK}" stroke-width="3"/><path d="M0 -138 L30 -138 Q30 -132 20 -132 L0 -132Z" fill="#FFB81C" stroke="${INK}" stroke-width="2.5"/>`,
      crown: `<path d="M-16 -150 L-13 -166 L-6 -156 L0 -168 L6 -156 L13 -166 L16 -150Z" fill="#FFB81C" stroke="${INK}" stroke-width="2.5"/>`,
      'gold-phones': `<path d="M-23 -128 Q-23 -158 0 -158 Q23 -158 23 -128" fill="none" stroke="${INK}" stroke-width="5"/><path d="M-23 -128 Q-23 -158 0 -158 Q23 -158 23 -128" fill="none" stroke="#FFD27A" stroke-width="2.5"/><rect x="-30" y="-135" width="11" height="18" rx="4" fill="#FFB81C" stroke="${INK}" stroke-width="2.5"/><rect x="19" y="-135" width="11" height="18" rx="4" fill="#FFB81C" stroke="${INK}" stroke-width="2.5"/>`,
      visor: `<path d="M-22 -141 Q0 -151 22 -141 L22 -134 Q0 -144 -22 -134Z" fill="#2E8C99" stroke="${INK}" stroke-width="2.5"/><path d="M-2 -138 L30 -140 Q29 -131 18 -131 L-2 -132Z" fill="#7FD3DD" stroke="${INK}" stroke-width="2.5"/>`,
    }[acc] || '';
    const chest = {
      star: `<path d="M12 -78 l3 6 6 1 -4.5 4 1 6 -5.5 -3 -5.5 3 1 -6 -4.5 -4 6 -1Z" fill="#FFB81C" stroke="${INK}" stroke-width="1.5"/>`,
      'record-pin': `<circle cx="12" cy="-74" r="7" fill="${INK}"/><circle cx="12" cy="-74" r="2.6" fill="#E4577F"/>`,
      'five-pin': `<rect x="4" y="-82" width="16" height="16" rx="3" fill="#2E56E8" stroke="${INK}" stroke-width="2"/><text x="12" y="-69.5" text-anchor="middle" font-size="12" font-weight="700" fill="#FFFFFF">5</text>`,
      lanyard: `<path d="M-9 -98 L0 -72 L9 -98" fill="none" stroke="#E4577F" stroke-width="2.5"/><rect x="-7" y="-74" width="14" height="17" rx="2" fill="#FBEBD1" stroke="${INK}" stroke-width="2"/>`,
    }[o.chest || acc] || '';
    const hand = o.hold === 'record'
      ? `<g transform="translate(26 -66)"><rect x="-16" y="-16" width="32" height="32" fill="#E9B44C" stroke="${INK}" stroke-width="2.5"/><circle r="12" fill="${INK}"/><circle r="4" fill="#E4577F"/></g>`
      : o.hold === 'bass'
        ? `<g transform="translate(18 -58) rotate(-28)"><rect x="-3" y="-78" width="6" height="64" fill="#5A3A2A" stroke="${INK}" stroke-width="2"/><path d="M-16 -16 Q-22 6 -10 18 Q0 24 10 18 Q22 6 16 -16 Q8 -20 0 -14 Q-8 -20 -16 -16Z" fill="#C8463A" stroke="${INK}" stroke-width="3"/><rect x="-6" y="-2" width="12" height="4" fill="${INK}"/></g>`
        : '';
    return `<g class="cf">
      <ellipse class="cf-shadow" cx="0" cy="0" rx="26" ry="7" fill="${INK}" fill-opacity="0.22"/>
      <g class="cf-bob">
        <g class="cf-leg cf-leg-l" style="transform-origin:-8px -50px">${limb('M-8 -52 L-9 -10', pants, 11)}<path d="M-19 -8 Q-19 -14 -9 -14 Q-1 -14 -1 -6 L-1 -2 L-19 -2Z" fill="${INK}"/></g>
        <g class="cf-leg cf-leg-r" style="transform-origin:8px -50px">${limb('M8 -52 L9 -10', pants, 11)}<path d="M1 -6 Q1 -14 9 -14 Q19 -14 19 -8 L19 -2 L1 -2Z" fill="${INK}"/></g>
        <g class="cf-arm cf-arm-l" style="transform-origin:-17px -92px">${limb('M-17 -92 Q-24 -74 -24 -58', top, 8)}<circle cx="-24" cy="-56" r="5" fill="${skin}" stroke="${INK}" stroke-width="2.2"/></g>
        <path d="M-19 -100 Q0 -106 19 -100 L17 -52 Q0 -48 -17 -52Z" fill="${top}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
        <path d="M6 -102 Q16 -100 19 -100 L17 -52 Q10 -50 4 -50Z" fill="url(#ht-shade)"/>
        ${chest}
        <g class="cf-arm cf-arm-r" style="transform-origin:17px -92px">${limb('M17 -92 Q24 -74 24 -58', top, 8)}<circle cx="24" cy="-56" r="5" fill="${skin}" stroke="${INK}" stroke-width="2.2"/></g>
        ${hand}
        <rect x="-5" y="-110" width="10" height="10" fill="${skin}" stroke="${INK}" stroke-width="2"/>
        <g class="cf-head">${hairBack}<circle cx="0" cy="-127" r="20" fill="${skin}" stroke="${INK}" stroke-width="3"/>
          <path d="M6 -144 Q19 -138 19 -122 Q15 -110 6 -108 Q13 -122 6 -144Z" fill="url(#ht-shade)"/>
          ${hairFront}${eyes}${glasses}${mouth}
          <circle cx="-12" cy="-119" r="3" fill="#E8338A" fill-opacity="0.22"/><circle cx="12" cy="-119" r="3" fill="#E8338A" fill-opacity="0.22"/>${headAcc}</g>
      </g>
    </g>`;
  };

  // ---------- Static world ----------
  const sign = (x, y, w, h2, text, fill, color, size) => `<rect x="${x}" y="${y}" width="${w}" height="${h2}" rx="6" fill="${fill}" stroke="${INK}" stroke-width="4"/>
    <text x="${x + w / 2}" y="${y + h2 / 2 + size * 0.36}" text-anchor="middle" class="t-sign" font-size="${size}" fill="${color}" textLength="${Math.min(w - 22, text.length * size * 0.52).toFixed(0)}" lengthAdjust="spacingAndGlyphs">${esc(text)}</text>`;
  const records = (x, y, n) => {
    const cols = ['#E4577F', '#2E56E8', '#E9B44C', '#12A383', '#7A4DE0', '#F6E7C8'];
    let s = '';
    for (let i = 0; i < n; i++) s += `<rect x="${x + i * 12}" y="${y - (i % 3) * 3}" width="20" height="26" fill="${cols[i % cols.length]}" stroke="${INK}" stroke-width="2.2" transform="rotate(${-8 + (i % 4) * 4} ${x + i * 12 + 10} ${y + 13})"/>`;
    return s;
  };
  const bulbs = (x1, x2, y, sag) => {
    let s = `<path d="M${x1} ${y} Q${(x1 + x2) / 2} ${y + sag} ${x2} ${y}" stroke="${INK}" stroke-width="2" fill="none"/>`;
    for (let i = 1; i < 10; i++) {
      const t = i / 10;
      const bx = x1 + (x2 - x1) * t;
      const by = (1 - t) * (1 - t) * y + 2 * (1 - t) * t * (y + sag) + t * t * y;
      s += `<circle class="bulb${i % 2 ? ' b2' : ''}" cx="${bx}" cy="${by + 5}" r="5" stroke="${INK}" stroke-width="1.5"/>`;
    }
    return s;
  };
  art.world = () => `
    <g class="w-sky" aria-hidden="true">
      <rect width="1200" height="200" fill="#F7D9A8"/><rect width="1200" height="200" fill="url(#ht-warm)" opacity="0.55"/>
      <circle cx="1090" cy="64" r="40" fill="#FFE8A8" stroke="${INK}" stroke-width="3"/>
      <path d="M0 200 V120 H60 V90 H110 V130 H170 V70 H230 V110 H300 V95 H380 V130 H460 V80 H520 V120 H600 V100 H690 V60 H740 V115 H820 V90 H900 V125 H980 V85 H1040 V120 H1120 V100 H1200 V200Z" fill="#E7A887" stroke="${INK}" stroke-width="2.5"/>
      <path d="M0 200 V120 H60 V90 H110 V130 H170 V70 H230 V110 H300 V95 H380 V130 H460 V80 H520 V120 H600 V100 H690 V60 H740 V115 H820 V90 H900 V125 H980 V85 H1040 V120 H1120 V100 H1200 V200Z" fill="url(#ht-shade)" opacity="0.5"/>
    </g>
    <g class="w-ground" aria-hidden="true">
      <rect y="336" width="1200" height="90" fill="url(#tiles)"/>
      <rect y="420" width="1200" height="380" fill="url(#pavers)"/>
      <path d="M0 422 H1200" stroke="#A88B62" stroke-width="6"/>
      <path d="M860 470 Q1000 440 1200 455 V800 H820Z" fill="#CFB28C" stroke="#A88B62" stroke-width="3"/>
      <path d="M860 470 Q1000 440 1200 455 V800 H820Z" fill="url(#ht-light)"/>
      <ellipse cx="560" cy="790" rx="120" ry="14" fill="#C4A57B"/>
    </g>
    <g class="w-shop" aria-hidden="true">
      <path d="M52 112 L76 94 H554 L530 112Z" fill="#8E3A29" stroke="${INK}" stroke-width="3"/><path d="M60 108 L78 96 H546 L530 108Z" fill="url(#ht-shade)"/>
      <path d="M530 112 L554 94 V322 L530 340Z" fill="#A24A33" stroke="${INK}" stroke-width="3"/><path d="M530 112 L554 94 V322 L530 340Z" fill="url(#ht-shade)"/>
      <rect x="52" y="112" width="478" height="228" fill="url(#bricks)" stroke="${INK}" stroke-width="4"/>
      <rect x="52" y="112" width="478" height="22" fill="#A9442F" stroke="${INK}" stroke-width="3"/>
      <rect x="470" y="134" width="60" height="206" fill="url(#ht-shade)"/>
      ${sign(130, 142, 320, 40, 'CRATE LANE RECORDS', '#F6E7C8', '#C8463A', 30)}
      <rect x="108" y="200" width="264" height="132" fill="#5A3A2A" stroke="${INK}" stroke-width="4"/>
      <rect x="118" y="212" width="244" height="110" fill="#BFE3E8" stroke="${INK}" stroke-width="3"/>
      <g id="window-display" transform="translate(118 212)"></g>
      <path d="M128 216 L160 216 L128 260Z M300 316 L356 240 L356 270 L322 316Z" fill="#FFFFFF" fill-opacity="0.4"/>
      <path d="M100 186 H380 L370 206 Q362 214 354 206 Q346 214 338 206 Q330 214 322 206 Q314 214 306 206 Q298 214 290 206 Q282 214 274 206 Q266 214 258 206 Q250 214 242 206 Q234 214 226 206 Q218 214 210 206 Q202 214 194 206 Q186 214 178 206 Q170 214 162 206 Q154 214 146 206 Q138 214 130 206 Q122 214 114 206 Z" fill="url(#awning)" stroke="${INK}" stroke-width="3"/>
      <rect x="392" y="196" width="78" height="144" fill="#2F5E8C" stroke="${INK}" stroke-width="4"/>
      <rect x="404" y="210" width="54" height="52" fill="#BFE3E8" stroke="${INK}" stroke-width="3"/>
      <rect x="410" y="270" width="42" height="18" rx="3" fill="#F6E7C8" stroke="${INK}" stroke-width="2"/><text x="431" y="284" text-anchor="middle" class="t-small" fill="#C8463A">OPEN</text>
      <circle cx="458" cy="300" r="4" fill="#E9B44C" stroke="${INK}" stroke-width="2"/>
      <rect x="384" y="334" width="94" height="10" fill="#C4A57B" stroke="${INK}" stroke-width="3"/>
    </g>
    <g class="w-alley" aria-hidden="true"><rect x="530" y="150" width="60" height="190" fill="#7C5B4B" stroke="${INK}" stroke-width="3"/><rect x="530" y="150" width="60" height="190" fill="url(#ht-shade)"/></g>
    <g class="w-archive" aria-hidden="true">
      <path d="M582 150 L606 132 H874 L850 150Z" fill="#1F5E68" stroke="${INK}" stroke-width="3"/><path d="M590 146 L608 135 H866 L850 146Z" fill="url(#ht-shade)"/>
      <rect x="582" y="150" width="268" height="190" fill="#2E8C99" stroke="${INK}" stroke-width="4"/>
      <rect x="800" y="150" width="50" height="190" fill="url(#ht-shade)"/>
      ${sign(604, 162, 224, 34, 'NEIGHBORHOOD ARCHIVE', '#F6E7C8', '#1F5E68', 21)}
      <rect x="614" y="208" width="204" height="96" fill="#5A3A2A" stroke="${INK}" stroke-width="4"/>
      <rect x="624" y="216" width="184" height="80" fill="#F2E4C4" stroke="${INK}" stroke-width="2"/>
      <path d="M624 256 H808" stroke="${INK}" stroke-width="3"/>
      ${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => `<rect x="${632 + i * 17}" y="${222 + (i % 2) * 4}" width="12" height="${30 - (i % 2) * 4}" fill="${['#E4577F', '#2E56E8', '#E9B44C', '#12A383', '#7A4DE0'][i % 5]}" stroke="${INK}" stroke-width="1.8"/>`).join('')}
      ${[0, 1, 2, 3, 4, 5, 6].map((i) => `<rect x="${640 + i * 22}" y="${262}" width="16" height="30" fill="${['#F6E7C8', '#E9B44C', '#F6E7C8'][i % 3]}" stroke="${INK}" stroke-width="1.8"/>`).join('')}
      <rect x="606" y="300" width="220" height="12" fill="#8C5A32" stroke="${INK}" stroke-width="3"/>
    </g>
    <g class="w-wall" aria-hidden="true">
      <path d="M850 168 L874 150 H1042 L1018 168Z" fill="#8E4A2C" stroke="${INK}" stroke-width="3"/>
      <rect x="850" y="168" width="168" height="172" fill="url(#bricks-dark)" stroke="${INK}" stroke-width="4"/>
      <g id="poster-thumbs"></g>
    </g>
    <g class="w-court" aria-hidden="true">
      <path d="M1018 230 L1042 212 H1200 V230Z" fill="#C9A77C" stroke="${INK}" stroke-width="3"/>
      <rect x="1018" y="230" width="182" height="110" fill="#E7C9A0" stroke="${INK}" stroke-width="4"/>
      <path d="M1018 250 Q1050 226 1080 248 Q1110 222 1140 246 Q1170 224 1200 244 V280 Q1170 268 1140 284 Q1110 266 1080 286 Q1050 268 1018 284Z" fill="#5E9E5A" stroke="${INK}" stroke-width="3"/>
      <rect x="1146" y="200" width="16" height="140" fill="#7A5232" stroke="${INK}" stroke-width="3"/>
      <circle cx="1154" cy="186" r="46" fill="#4F8F4C" stroke="${INK}" stroke-width="4"/><circle cx="1154" cy="186" r="46" fill="url(#ht-shade)" opacity="0.6"/>
    </g>`;

  // Props that actors walk in front of or behind; each has a sort y.
  art.props = () => [
    { y: 398, svg: `<g aria-hidden="true"><rect x="146" y="368" width="108" height="34" fill="#B07A47" stroke="${INK}" stroke-width="3.5"/><path d="M146 380 H254 M146 391 H254" stroke="#8C5A32" stroke-width="2"/>${records(152, 348, 8)}<circle cx="160" cy="404" r="7" fill="${INK}"/><circle cx="240" cy="404" r="7" fill="${INK}"/></g>` },
    { y: 394, svg: `<g aria-hidden="true"><rect x="640" y="358" width="140" height="18" fill="#C98A4E" stroke="${INK}" stroke-width="3.5"/><rect x="648" y="376" width="10" height="20" fill="#8C5A32" stroke="${INK}" stroke-width="2.5"/><rect x="762" y="376" width="10" height="20" fill="#8C5A32" stroke="${INK}" stroke-width="2.5"/>
      <rect x="656" y="342" width="40" height="18" fill="#F6E7C8" stroke="${INK}" stroke-width="2.5" transform="rotate(-6 676 351)"/><rect x="712" y="344" width="44" height="16" fill="#E9B44C" stroke="${INK}" stroke-width="2.5"/><rect x="730" y="330" width="22" height="16" fill="#2E8C99" stroke="${INK}" stroke-width="2.5"/></g>` },
    { y: 432, svg: `<g aria-hidden="true"><rect x="58" y="402" width="22" height="30" rx="5" fill="#C8463A" stroke="${INK}" stroke-width="3"/><rect x="52" y="398" width="34" height="8" rx="3" fill="#A9442F" stroke="${INK}" stroke-width="2.5"/></g>` },
    { y: 404, svg: `<g aria-hidden="true"><path d="M486 404 L500 352 H540 L554 404" fill="none" stroke="${INK}" stroke-width="4"/><path d="M494 396 L504 356 H536 L546 396Z" fill="#2E2A55" stroke="${INK}" stroke-width="3"/>
      <text x="520" y="372" text-anchor="middle" class="t-sign" font-size="11" fill="#FFE8A8" textLength="34" lengthAdjust="spacingAndGlyphs">TONIGHT</text><text x="520" y="385" text-anchor="middle" class="t-small" fill="#FFFFFF" font-size="8" textLength="40" lengthAdjust="spacingAndGlyphs">new window</text></g>` },
    { y: 340, svg: `<g aria-hidden="true"><circle cx="546" cy="324" r="13" fill="none" stroke="${INK}" stroke-width="3"/><circle cx="580" cy="324" r="13" fill="none" stroke="${INK}" stroke-width="3"/><path d="M546 324 L560 306 H574 L580 324 M560 306 L566 324 M556 300 H566 M574 306 L572 298 H580" fill="none" stroke="#E4577F" stroke-width="3.5" stroke-linecap="round"/></g>` },
    { y: 168, svg: `<g aria-hidden="true" class="cat"><path d="M972 166 q-4 -18 8 -20 l4 -8 4 8 q8 -2 10 2 l5 -8 2 10 q6 8 -2 16Z" fill="#1B1838"/><circle cx="992" cy="152" r="2" fill="#FFE8A8"/><circle cx="999" cy="152" r="2" fill="#FFE8A8"/><path d="M972 164 q-14 2 -12 -14" fill="none" stroke="#1B1838" stroke-width="3" stroke-linecap="round"/></g>` },
    { y: 404, svg: `<g aria-hidden="true">${[596, 836].map((x) => `<path d="M${x} 400 l4 -20 h20 l4 20z" fill="#C98A4E" stroke="${INK}" stroke-width="3"/><circle cx="${x + 8}" cy="${374}" r="9" fill="#4F8F4C" stroke="${INK}" stroke-width="2.5"/><circle cx="${x + 18}" cy="${370}" r="10" fill="#5E9E5A" stroke="${INK}" stroke-width="2.5"/><circle cx="${x + 13}" cy="${364}" r="4" fill="#E4577F"/>`).join('')}</g>` },
    { y: 634, svg: `<g aria-hidden="true"><rect x="430" y="612" width="124" height="14" rx="4" fill="#5E9E5A" stroke="${INK}" stroke-width="3.5"/><rect x="430" y="594" width="124" height="12" rx="4" fill="#5E9E5A" stroke="${INK}" stroke-width="3"/><rect x="440" y="624" width="8" height="14" fill="${INK}"/><rect x="536" y="624" width="8" height="14" fill="${INK}"/></g>` },
    { y: 606, svg: `<g aria-hidden="true"><rect x="606" y="430" width="10" height="176" fill="#3D3A6B" stroke="${INK}" stroke-width="3"/><path d="M596 430 H626 L620 412 H602Z" fill="#E9B44C" stroke="${INK}" stroke-width="3"/><circle cx="611" cy="404" r="10" fill="#FFE8A8" stroke="${INK}" stroke-width="3"/><rect x="598" y="600" width="26" height="8" fill="#3D3A6B" stroke="${INK}" stroke-width="2.5"/></g>` },
    { y: 690, svg: `<g aria-hidden="true">
      <path d="M900 560 H1170 V640 H900Z" fill="url(#planks)" stroke="${INK}" stroke-width="4"/>
      <path d="M900 640 H1170 V690 H900Z" fill="#8C5A32" stroke="${INK}" stroke-width="4"/><path d="M900 640 H1170 V690 H900Z" fill="url(#ht-shade)"/>
      <rect x="896" y="470" width="10" height="220" fill="#3D3A6B" stroke="${INK}" stroke-width="3"/><rect x="1164" y="470" width="10" height="220" fill="#3D3A6B" stroke="${INK}" stroke-width="3"/>
      ${bulbs(901, 1169, 476, 46)}
      <rect x="1100" y="566" width="46" height="46" rx="4" fill="${INK}"/><circle cx="1123" cy="589" r="14" fill="#3D3A6B" stroke="#6E6A9E" stroke-width="3"/>
      <path d="M960 630 V578 M948 578 H972" stroke="${INK}" stroke-width="4"/><circle cx="960" cy="574" r="6" fill="#6E6A9E" stroke="${INK}" stroke-width="2.5"/></g>` },
    { y: 770, svg: `<g aria-hidden="true">${[960, 1020, 1080].map((x) => `<path d="M${x} 742 h30 v-26 h-30z" fill="#E4577F" stroke="${INK}" stroke-width="3"/><path d="M${x + 2} 742 v18 M${x + 28} 742 v18" stroke="${INK}" stroke-width="3"/>`).join('')}</g>` },
    { y: 800, svg: `<g aria-hidden="true"><rect x="20" y="726" width="86" height="56" rx="6" fill="#B07A47" stroke="${INK}" stroke-width="3.5"/><circle cx="44" cy="716" r="20" fill="#4F8F4C" stroke="${INK}" stroke-width="3"/><circle cx="78" cy="710" r="24" fill="#5E9E5A" stroke="${INK}" stroke-width="3"/><circle cx="64" cy="726" r="6" fill="#E4577F" stroke="${INK}" stroke-width="2"/></g>` },
  ];

  // Places the player cannot walk through (x, y, w, h), in world units.
  art.obstacles = [
    [0, 0, 1200, 352],          // buildings and walls
    [144, 360, 112, 46],        // record crate
    [636, 356, 148, 42],        // archive table
    [50, 396, 40, 38],          // hydrant
    [484, 352, 72, 54],         // sidewalk sign
    [592, 360, 32, 42],         // planter
    [832, 360, 32, 42],         // planter
    [426, 590, 132, 48],        // bench
    [596, 590, 30, 22],         // lamp post base
    [892, 556, 284, 136],       // stage
    [954, 712, 160, 52],        // chairs
    [16, 700, 94, 100],         // planter
  ];
  art.bounds = { x1: 20, y1: 352, x2: 1180, y2: 790 };

  // ---------- Poster wall (all fictional Riff City community posters) ----------
  art.POSTERS = [
    { id: 'block', title: 'BLOCK PARTY', sub: 'Saturday · bring a beat', color: '#E9B44C', detail: 'grid-bricks', detailLabel: 'The bricks behind the dancers form a 16-step drum grid' },
    { id: 'waltz', title: 'WALTZ NIGHT', sub: 'Junction Hall · 1 2 3', color: '#2E8C99', detail: 'waltz-shoes', detailLabel: 'Shoe prints in a ONE two three box step' },
    { id: 'roof', title: 'ROOFTOP FESTIVAL', sub: 'Lights at sundown', color: '#E4577F', detail: 'moon-record', detailLabel: 'The moon is drawn as a record' },
  ];
  // A poster in a 200 x 280 box. Detail hit areas get a data-detail attribute.
  art.poster = (p, opts) => {
    opts = opts || {};
    const found = (opts.found || []).includes(p.detail);
    const ring = (cx, cy, r) => (found ? `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#E4577F" stroke-width="5" stroke-dasharray="8 5"/>` : '');
    const body = {
      block: `<rect x="20" y="96" width="160" height="96" fill="#C77C55" stroke="${INK}" stroke-width="3"/>
        ${[0, 1, 2, 3].map((r) => [0, 1, 2, 3, 4, 5, 6, 7].map((c) => `<rect x="${26 + c * 19}" y="${102 + r * 22}" width="16" height="18" fill="${(r === 1 && c % 2 === 0) || (r === 3 && (c === 2 || c === 6)) ? '#1B1838' : '#D88E66'}" stroke="#8E4A2C" stroke-width="1.5"/>`).join('')).join('')}
        <path d="M60 200 l-10 40 M70 200 l12 40 M130 200 l-12 40 M140 200 l10 40" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
        <circle cx="65" cy="186" r="12" fill="#F6D3B3" stroke="${INK}" stroke-width="3"/><circle cx="135" cy="186" r="12" fill="#9A6440" stroke="${INK}" stroke-width="3"/>
        <rect data-detail="grid-bricks" x="20" y="96" width="160" height="96" fill="transparent"/>${ring(100, 144, 86)}`,
      waltz: `<circle cx="100" cy="150" r="44" fill="#F6E7C8" stroke="${INK}" stroke-width="3"/><path d="M78 130 q22 -24 44 0 q-22 44 -44 0Z" fill="#E4577F" stroke="${INK}" stroke-width="3"/>
        <g data-detail="waltz-shoes"><path d="M40 222 q8 -10 16 0 q-8 12 -16 0Z M80 238 q8 -10 16 0 q-8 12 -16 0Z M120 222 q8 -10 16 0 q-8 12 -16 0Z" fill="${INK}"/>
        <text x="48" y="212" class="t-small" fill="${INK}">1</text><text x="88" y="262" class="t-small" fill="${INK}">2</text><text x="128" y="212" class="t-small" fill="${INK}">3</text><rect x="30" y="196" width="120" height="72" fill="transparent"/></g>${ring(90, 232, 60)}`,
      roof: `<path d="M14 250 V196 H60 V176 H110 V206 H150 V186 H186 V250Z" fill="#1B1838"/>
        <g data-detail="moon-record"><circle cx="140" cy="122" r="30" fill="#1B1838" stroke="#F6E7C8" stroke-width="3"/><circle cx="140" cy="122" r="22" fill="none" stroke="#3D3A6B" stroke-width="2"/><circle cx="140" cy="122" r="9" fill="#E9B44C"/><circle cx="140" cy="122" r="2.5" fill="#F6E7C8"/></g>${ring(140, 122, 42)}
        ${[30, 60, 90].map((x, i) => `<path d="M${x} 180 l-14 70 h28z" fill="#FFE8A8" fill-opacity="${0.4 + i * 0.1}"/>`).join('')}`,
    }[p.id];
    return `<svg viewBox="0 0 200 280" class="poster-svg" role="img" aria-label="${esc(p.title + ' poster, a made-up Riff City poster')}">
      <rect width="200" height="280" fill="${p.color}" stroke="${INK}" stroke-width="6"/>
      <rect x="10" y="10" width="180" height="260" fill="none" stroke="${INK}" stroke-width="2"/>
      <text x="100" y="52" text-anchor="middle" class="t-sign" font-size="${p.title.length > 12 ? 22 : 30}" fill="${INK}">${esc(p.title)}</text>
      <text x="100" y="78" text-anchor="middle" class="t-small" fill="${INK}">${esc(p.sub)}</text>
      ${body}</svg>`;
  };
  art.posterThumbs = () => art.POSTERS.map((p, i) => `<g transform="translate(${862 + i * 50} ${190 + (i % 2) * 10}) scale(0.22)">${art.poster(p).replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '')}</g>`).join('');

  // ---------- The shop window display ----------
  // Renders into a 244 x 110 box. town: the installed (or previewed) display.
  art.windowDisplay = (d) => {
    if (!d) {
      return `<rect width="244" height="110" fill="#3D3A6B" fill-opacity="0.08"/>
        <rect x="60" y="20" width="124" height="70" rx="6" fill="#F6E7C8" stroke="${INK}" stroke-width="3" transform="rotate(-3 122 55)"/>
        <text x="122" y="44" text-anchor="middle" class="t-sign" font-size="15" fill="#C8463A" transform="rotate(-3 122 55)">NEW DISPLAY SOON</text>
        <text x="122" y="62" text-anchor="middle" class="t-small" fill="${INK}" transform="rotate(-3 122 55)">One song, many forms?</text>
        <text x="122" y="84" text-anchor="middle" class="t-sign" font-size="22" fill="#2E56E8" transform="rotate(-3 122 55)">?</text>`;
    }
    const K = RC.kase;
    const order = RC.model.CASE.ORDER;
    const sleeve = { columbia: '#E9B44C', sun: '#E4577F', decca: '#2E56E8' };
    const head = K.HEADLINES[d.headline].text;
    let s = `<rect width="244" height="110" fill="#FFF6E0"/>
      <rect x="6" y="5" width="232" height="22" rx="4" fill="${INK}"/>
      <text x="122" y="21" text-anchor="middle" class="t-sign" font-size="${head.length > 30 ? 10.5 : 14}" fill="#FFE8A8" textLength="${Math.min(222, head.length * (head.length > 30 ? 10.5 : 14) * 0.5).toFixed(0)}" lengthAdjust="spacingAndGlyphs">${esc(head.toUpperCase())}</text>`;
    order.forEach((id, i) => {
      const feat = id === d.featured;
      const x = 18 + i * 76;
      const y = feat ? 32 : 42;
      const size = feat ? 60 : 46;
      s += `<g class="wd-card${feat ? ' feat' : ''}" transform="translate(${x + (60 - size) / 2} ${y})">
        <rect width="${size}" height="${size}" fill="${sleeve[id]}" stroke="${INK}" stroke-width="${feat ? 3.5 : 2.5}"/>
        <circle cx="${size / 2}" cy="${size / 2}" r="${size * 0.34}" fill="${INK}"/><circle cx="${size / 2}" cy="${size / 2}" r="${size * 0.11}" fill="#F6E7C8"/>
        <rect x="${size / 2 - 22}" y="${size + 3}" width="44" height="13" rx="2" fill="#FFFFFF" stroke="${INK}" stroke-width="1.5"/>
        <text x="${size / 2}" y="${size + 13}" text-anchor="middle" class="t-tiny" fill="${INK}">${esc(K.CARDS[id].label + ' ' + K.CARDS[id].year)}</text></g>`;
      if (i < 2) s += `<path d="M${x + 64} 66 h8 M${x + 68} 62 l4 4 -4 4" stroke="${INK}" stroke-width="2.5" fill="none"/>`;
    });
    const featCount = { columbia: 'IN 3', sun: 'IN 4', decca: '3 → 4' }[d.featured];
    s += `<rect x="186" y="84" width="52" height="20" rx="10" fill="#E4577F" stroke="${INK}" stroke-width="2"/><text x="212" y="98" text-anchor="middle" class="t-sign" font-size="11" fill="#FFFFFF">${featCount}</text>`;
    return s;
  };

  // Second case: the window display for "Counting in Five" (four cards, one featured).
  const FIVE_COLOR = { istanbul: '#12A383', take5: '#2E56E8', chart: '#E9B44C', quartet: '#7A4DE0' };
  const FIVE_TAG = { istanbul: 'Istanbul 1958', take5: 'Take Five 1959', chart: 'Hit 1961', quartet: 'Quartet' };
  // Dots grouped the way each card counts: 2+2+2+3 for nine, 3+2 for five.
  const dots = (groups, x, y, r, gap, fill) => {
    let out = '';
    let cx = x;
    groups.forEach((n) => {
      for (let i = 0; i < n; i++) { out += `<circle cx="${cx.toFixed(1)}" cy="${y}" r="${(i === 0 ? r * 1.35 : r).toFixed(2)}" fill="${fill}"/>`; cx += r * 2.6; }
      cx += gap;
    });
    return out;
  };
  const glyph5 = (id, size) => {
    const c = size / 2;
    if (id === 'istanbul') return `<text x="${c}" y="${c + size * 0.12}" text-anchor="middle" class="t-sign" font-size="${size * 0.5}" fill="#FFFFFF" stroke="${INK}" stroke-width="1.5">9</text>${dots([2, 2, 2, 3], size * 0.12, size * 0.82, size * 0.03, size * 0.05, INK)}`;
    if (id === 'take5') return `<circle cx="${c}" cy="${c}" r="${size * 0.36}" fill="${INK}"/><circle cx="${c}" cy="${c}" r="${size * 0.15}" fill="#F6E7C8"/><text x="${c}" y="${c + size * 0.06}" text-anchor="middle" class="t-tiny" font-size="${size * 0.16}" fill="${INK}">5/4</text>`;
    if (id === 'chart') {
      const b = [0.3, 0.45, 0.62, 0.8].map((hh, i) => `<rect x="${size * (0.14 + i * 0.19)}" y="${size * (0.88 - hh * 0.8)}" width="${size * 0.13}" height="${size * hh * 0.8}" fill="#FFFFFF" stroke="${INK}" stroke-width="1.5"/>`).join('');
      return b + `<path d="M${size * 0.12} ${size * 0.5} L${size * 0.86} ${size * 0.14}" stroke="#C8463A" stroke-width="${size * 0.05}" stroke-linecap="round"/>`;
    }
    return [0, 1, 2, 3].map((i) => `<circle cx="${size * (0.2 + (i % 2) * 0.6)}" cy="${size * (0.3 + Math.floor(i / 2) * 0.42)}" r="${size * 0.15}" fill="${['#F6E7C8', '#E4577F', '#E9B44C', '#12A383'][i]}" stroke="${INK}" stroke-width="1.5"/>`).join('');
  };
  art.windowDisplay2 = (d) => {
    const K = RC.kase2;
    const head = K.HEADLINES[d.headline].text;
    const fs = head.length > 28 ? 10.5 : 14;
    let s = `<rect width="244" height="110" fill="#EAF2FF"/>
      <rect x="6" y="5" width="232" height="22" rx="4" fill="${INK}"/>
      <text x="122" y="21" text-anchor="middle" class="t-sign" font-size="${fs}" fill="#FFE8A8" textLength="${Math.min(222, head.length * fs * 0.5).toFixed(0)}" lengthAdjust="spacingAndGlyphs">${esc(head.toUpperCase())}</text>`;
    RC.model.CASE2.CARDS.forEach((id, i) => {
      const feat = id === d.featured;
      const size = feat ? 42 : 34;
      const x = 8 + i * 58 + (50 - size) / 2;
      const y = feat ? 30 : 36;
      s += `<g class="wd-card${feat ? ' feat' : ''}" transform="translate(${x} ${y})">
        <rect width="${size}" height="${size}" fill="${FIVE_COLOR[id]}" stroke="${INK}" stroke-width="${feat ? 3.5 : 2.5}"/>${glyph5(id, size)}
        <rect x="${size / 2 - 26}" y="${size + 3}" width="52" height="13" rx="2" fill="#FFFFFF" stroke="${INK}" stroke-width="1.5"/>
        <text x="${size / 2}" y="${size + 13}" text-anchor="middle" class="t-tiny" fill="${INK}">${esc(FIVE_TAG[id])}</text></g>`;
    });
    const badge = { istanbul: '2+2+2+3', take5: '3 + 2', chart: 'NO. 25', quartet: '4 PLAYERS' }[d.featured];
    const bx = 8 + RC.model.CASE2.CARDS.indexOf(d.featured) * 58 + 25;
    s += `<rect x="${bx - 30}" y="${30 + 42 + 18}" width="60" height="16" rx="8" fill="#E4577F" stroke="${INK}" stroke-width="2"/><text x="${bx}" y="${30 + 42 + 30}" text-anchor="middle" class="t-sign" font-size="10" fill="#FFFFFF">${badge}</text>`;
    return s;
  };
  // Card art for the second case's evidence cards (original drawings).
  art.card5 = (id) => `<svg viewBox="0 0 100 100" class="ev-svg" aria-hidden="true"><rect width="100" height="100" fill="${FIVE_COLOR[id]}"/>${glyph5(id, 100)}</svg>`;
  art.FIVE_COLOR = FIVE_COLOR;

  // A short speech bubble above a point (decorative; the same text is announced in the page).
  art.bubble = (x, y, text) => {
    const words = String(text).split(' ');
    const lines = [];
    let line = '';
    words.forEach((w) => { if ((line + ' ' + w).trim().length > 26) { lines.push(line.trim()); line = w; } else line += ' ' + w; });
    if (line.trim()) lines.push(line.trim());
    const w = Math.min(260, 20 + Math.max(...lines.map((l) => l.length)) * 7.6);
    const hgt = 14 + lines.length * 18;
    const bx = Math.max(10, Math.min(1190 - w, x - w / 2));
    const by = y - hgt - 18;
    return `<g class="bubble" aria-hidden="true"><path d="M${bx} ${by} h${w} v${hgt} H${Math.min(bx + w - 14, Math.max(bx + 14, x + 10))} l-10 16 l-2 -16 H${bx}Z" fill="#FFFFFF" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
      ${lines.map((l, i) => `<text x="${bx + w / 2}" y="${by + 22 + i * 18}" text-anchor="middle" class="t-bubble">${esc(l)}</text>`).join('')}</g>`;
  };

  RC.townArt = art;
})(globalThis.RC || (globalThis.RC = {}));
