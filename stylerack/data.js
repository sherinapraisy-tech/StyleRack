/* ==========================================================================
   StyleRack — Product Catalog (156 Items) & Procedural SVG Garment Engine
   ========================================================================== */

(function (global) {
  'use strict';

  /**
   * Curated 20+ colour palette (spread evenly across the catalog).
   */
  const COLOR_PALETTE = {
    ivory: { name: 'Ivory', hex: '#F3EDE0' },
    black: { name: 'Charcoal Black', hex: '#262830' },
    navy: { name: 'Midnight Navy', hex: '#1F3A5F' },
    emerald: { name: 'Emerald', hex: '#0F6B5C' },
    mustard: { name: 'Mustard', hex: '#D49B27' },
    teal: { name: 'Peacock Teal', hex: '#197B85' },
    maroon: { name: 'Deep Maroon', hex: '#7A2538' },
    olive: { name: 'Olive Sage', hex: '#687849' },
    lavender: { name: 'Lavender', hex: '#B39DDB' },
    peach: { name: 'Warm Peach', hex: '#F2A68D' },
    skyBlue: { name: 'Sky Blue', hex: '#7EB2DD' },
    mint: { name: 'Fresh Mint', hex: '#88CBB6' },
    charcoal: { name: 'Slate Charcoal', hex: '#434856' },
    denimBlue: { name: 'Denim Blue', hex: '#3B6491' },
    camel: { name: 'Camel Tan', hex: '#C69766' },
    pink: { name: 'Blossom Pink', hex: '#E88AA5' },
    rust: { name: 'Terracotta Rust', hex: '#BC5A3A' },
    white: { name: 'Crisp White', hex: '#F7F8FA' },
    grey: { name: 'Heather Grey', hex: '#9BA2AE' },
    lilac: { name: 'Soft Lilac', hex: '#C8A8D8' }
  };

  let svgUidCounter = 0;

  /**
   * Adjusts a hex colour lighter (+percent) or darker (-percent).
   */
  function shadeColor(hex, percent) {
    const clean = (hex || '#0F6B5C').replace('#', '');
    const full = clean.length === 3
      ? clean.split('').map(c => c + c).join('')
      : clean.padEnd(6, '0');
    const num = parseInt(full, 16);
    const amt = Math.round(2.55 * percent);
    const r = Math.min(255, Math.max(0, (num >> 16) + amt));
    const g = Math.min(255, Math.max(0, ((num >> 8) & 0x00FF) + amt));
    const b = Math.min(255, Math.max(0, (num & 0x0000FF) + amt));
    return '#' + (0x1000000 + r * 0x10000 + g * 0x100 + b).toString(16).slice(1);
  }

  /**
   * Generates a soft pastel backdrop complementary to the garment colour.
   */
  function getPastelBg(hex) {
    const clean = (hex || '#0F6B5C').replace('#', '');
    const num = parseInt(clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean, 16);
    const r = (num >> 16) & 255;
    const g = (num >> 8) & 255;
    const b = num & 255;
    // Blend 84% warm ivory-white with 16% garment colour for varied soft pastels
    const pr = Math.round(248 * 0.84 + r * 0.16);
    const pg = Math.round(244 * 0.84 + g * 0.16);
    const pb = Math.round(238 * 0.84 + b * 0.16);
    return `rgb(${pr}, ${pg}, ${pb})`;
  }

  /**
   * Builds SVG <defs> for patterns, ombré gradients, and clip paths.
   */
  function buildPatternDefs(uid, baseHex, darkHex, lightHex, pattern) {
    const p = (pattern || 'solid').toLowerCase();
    let patternDef = '';
    let fillRef = baseHex;

    if (p === 'stripes') {
      patternDef = `
        <pattern id="pat-${uid}" width="12" height="12" patternUnits="userSpaceOnUse">
          <rect width="12" height="12" fill="${baseHex}"/>
          <rect x="0" y="0" width="4" height="12" fill="${lightHex}" opacity="0.55"/>
          <rect x="6" y="0" width="1.5" height="12" fill="${darkHex}" opacity="0.3"/>
        </pattern>`;
      fillRef = `url(#pat-${uid})`;
    } else if (p === 'checks') {
      patternDef = `
        <pattern id="pat-${uid}" width="16" height="16" patternUnits="userSpaceOnUse">
          <rect width="16" height="16" fill="${baseHex}"/>
          <rect x="0" y="0" width="8" height="16" fill="${darkHex}" opacity="0.24"/>
          <rect x="0" y="0" width="16" height="8" fill="${lightHex}" opacity="0.28"/>
          <line x1="0" y1="8" x2="16" y2="8" stroke="${darkHex}" stroke-width="0.7" opacity="0.35"/>
          <line x1="8" y1="0" x2="8" y2="16" stroke="${darkHex}" stroke-width="0.7" opacity="0.35"/>
        </pattern>`;
      fillRef = `url(#pat-${uid})`;
    } else if (p === 'polka dots') {
      patternDef = `
        <pattern id="pat-${uid}" width="16" height="16" patternUnits="userSpaceOnUse">
          <rect width="16" height="16" fill="${baseHex}"/>
          <circle cx="4" cy="4" r="2.2" fill="${lightHex}" opacity="0.82"/>
          <circle cx="12" cy="12" r="2.2" fill="${lightHex}" opacity="0.82"/>
        </pattern>`;
      fillRef = `url(#pat-${uid})`;
    } else if (p === 'floral') {
      patternDef = `
        <pattern id="pat-${uid}" width="24" height="24" patternUnits="userSpaceOnUse">
          <rect width="24" height="24" fill="${baseHex}"/>
          <g opacity="0.82">
            <circle cx="8" cy="8" r="2" fill="${lightHex}"/>
            <circle cx="12" cy="8" r="2" fill="${lightHex}"/>
            <circle cx="10" cy="6" r="2" fill="${lightHex}"/>
            <circle cx="10" cy="10" r="2" fill="${lightHex}"/>
            <circle cx="10" cy="8" r="1.3" fill="#F4C95D"/>
            <path d="M16 18 Q19 15 21 18 Q18 21 16 18Z" fill="${darkHex}" opacity="0.55"/>
          </g>
        </pattern>`;
      fillRef = `url(#pat-${uid})`;
    } else if (p === 'embroidered border') {
      patternDef = `
        <pattern id="pat-${uid}" width="18" height="18" patternUnits="userSpaceOnUse">
          <rect width="18" height="18" fill="${baseHex}"/>
          <circle cx="9" cy="9" r="1.1" fill="#E8C678" opacity="0.4"/>
        </pattern>`;
      fillRef = `url(#pat-${uid})`;
    } else if (p === 'ombré' || p === 'ombre') {
      patternDef = `
        <linearGradient id="pat-${uid}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${lightHex}"/>
          <stop offset="55%" stop-color="${baseHex}"/>
          <stop offset="100%" stop-color="${darkHex}"/>
        </linearGradient>`;
      fillRef = `url(#pat-${uid})`;
    }

    return { patternDef, fillRef };
  }

  /**
   * Renders a close-up fabric & stitching swatch for angle === 'detail'.
   */
  function renderDetailView(uid, type, baseHex, darkHex, lightHex, fillRef, pattern) {
    const p = (pattern || 'solid').toLowerCase();
    const isEmbroidered = p === 'embroidered border';
    const isAccessory = ['handbag', 'tote bag', 'backpack', 'wallet', 'belt', 'watch', 'sunglasses', 'jhumkas', 'necklace', 'bangles', 'perfume bottle', 'lipstick', 'compact', 'shoes', 'sandals'].includes(type);
    const label = isAccessory ? 'Craft & Finish Detail' : 'Fabric Weave & Seam Detail';

    return `
      <g>
        <defs>
          <clipPath id="detail-clip-${uid}">
            <circle cx="120" cy="134" r="82"/>
          </clipPath>
        </defs>
        <circle cx="120" cy="134" r="86" fill="#FFFFFF" stroke="${darkHex}" stroke-width="1.5" opacity="0.9"/>
        <g clip-path="url(#detail-clip-${uid})">
          <rect x="34" y="48" width="172" height="172" fill="${fillRef}"/>
          <g transform="scale(1.35) translate(-30,-30)" opacity="0.4">
            <path d="M20 40 H220 M20 56 H220 M20 72 H220 M20 88 H220 M20 104 H220 M20 120 H220 M20 136 H220 M20 152 H220" stroke="${lightHex}" stroke-width="1.2" stroke-dasharray="3 3"/>
            <path d="M40 20 V220 M56 20 V220 M72 20 V220 M88 20 V220 M104 20 V220 M120 20 V220 M136 20 V220 M152 20 V220" stroke="${darkHex}" stroke-width="1" stroke-dasharray="2 4"/>
          </g>
          <path d="M36 142 Q120 126 204 142" fill="none" stroke="${darkHex}" stroke-width="2.4"/>
          <path d="M36 148 Q120 132 204 148" fill="none" stroke="${lightHex}" stroke-width="1.4" stroke-dasharray="5 4"/>
          ${isEmbroidered ? `
            <path d="M36 168 Q60 154 84 168 T132 168 T180 168 T210 168" fill="none" stroke="#E5C16C" stroke-width="3"/>
            <circle cx="60" cy="160" r="3" fill="#E5C16C"/><circle cx="108" cy="160" r="3" fill="#E5C16C"/><circle cx="156" cy="160" r="3" fill="#E5C16C"/>
          ` : `
            <circle cx="120" cy="122" r="9" fill="${darkHex}" stroke="${lightHex}" stroke-width="1.5"/>
            <circle cx="117" cy="120" r="1.3" fill="#FFFFFF"/><circle cx="123" cy="120" r="1.3" fill="#FFFFFF"/>
            <circle cx="117" cy="124" r="1.3" fill="#FFFFFF"/><circle cx="123" cy="124" r="1.3" fill="#FFFFFF"/>
          `}
        </g>
        <circle cx="120" cy="134" r="82" fill="none" stroke="${darkHex}" stroke-width="2.5"/>
        <rect x="46" y="232" width="148" height="22" rx="11" fill="#FFFFFF" opacity="0.92" stroke="${darkHex}" stroke-width="0.8"/>
        <text x="120" y="246" text-anchor="middle" font-family="Poppins, sans-serif" font-size="9.5" font-weight="600" fill="#1E1F26">${label}</text>
      </g>`;
  }

  /**
   * Renders boutique wooden/brass hanger wrapper when angle === 'styled'.
   */
  function renderHangerBackdrop(isStyled) {
    if (!isStyled) return '';
    return `
      <g class="garment-hanger">
        <path d="M120 12 C120 5 128 5 128 11 C128 15 120 17 120 22" fill="none" stroke="#9B7A4B" stroke-width="2.6" stroke-linecap="round"/>
        <path d="M120 22 L66 48 Q60 51 64 55 L176 55 Q180 51 174 48 Z" fill="#C9A26B" stroke="#8C6A3B" stroke-width="1.4"/>
        <line x1="74" y1="53" x2="166" y2="53" stroke="#E5C99B" stroke-width="1.2"/>
      </g>`;
  }

  /**
   * Generates a complete inline SVG illustration for every garment type,
   * supporting base colour, derived shadow/highlight tones, 7 patterns, and 4 angles.
   */
  function garmentSVG(type, colorHex, pattern = 'solid', angle = 'front', bgHex = null) {
    const uid = ++svgUidCounter;
    const t = (type || 'dress').toLowerCase().trim();
    const baseHex = colorHex || '#0F6B5C';
    const darkHex = shadeColor(baseHex, -26);
    const deeperHex = shadeColor(baseHex, -40);
    const lightHex = shadeColor(baseHex, 24);
    const bg = bgHex || getPastelBg(baseHex);
    const a = (angle || 'front').toLowerCase();
    const p = (pattern || 'solid').toLowerCase();
    const { patternDef, fillRef } = buildPatternDefs(uid, baseHex, darkHex, lightHex, p);
    const trimGold = '#E4BE67';
    const embStroke = p === 'embroidered border' ? trimGold : lightHex;

    let bodyMarkup = '';

    if (a === 'detail') {
      bodyMarkup = renderDetailView(uid, t, baseHex, darkHex, lightHex, fillRef, p);
    } else {
      const isBack = a === 'back';
      const isStyled = a === 'styled';
      const yShift = isStyled ? 24 : 0;
      const scaleTransform = isStyled ? 'transform="translate(12, 22) scale(0.9)"' : '';

      switch (t) {
        /* ==================== WOMEN'S DRESSES & ETHNIC ==================== */
        case 'dress':
        case 'frock':
        case 'party dress': {
          const isParty = t === 'party dress';
          const isFrock = t === 'frock';
          bodyMarkup = `
            ${renderHangerBackdrop(isStyled)}
            <g ${scaleTransform}>
              <!-- Sleeves / Straps -->
              ${isFrock
                ? `<path d="M84 52 Q64 56 66 78 L84 78 Z M156 52 Q176 56 174 78 L156 78 Z" fill="${fillRef}" stroke="${darkHex}" stroke-width="1.6"/>`
                : `<path d="M88 46 L76 74 L92 78 Z M152 46 L164 74 L148 78 Z" fill="${fillRef}" stroke="${darkHex}" stroke-width="1.6"/>`
              }
              <!-- Bodice -->
              <path d="M86 48 Q120 ${isBack ? 54 : 68} 154 48 L148 110 L92 110 Z" fill="${fillRef}" stroke="${darkHex}" stroke-width="1.8"/>
              <!-- Flared Skirt -->
              <path d="M92 110 L${isParty ? 46 : 56} 228 Q120 242 ${isParty ? 194 : 184} 228 L148 110 Z" fill="${fillRef}" stroke="${darkHex}" stroke-width="1.8"/>
              ${isParty ? `<path d="M62 204 Q120 218 178 204" fill="none" stroke="${lightHex}" stroke-width="2" stroke-dasharray="4 3"/>` : ''}
              <!-- Waistband / Bow -->
              <rect x="91" y="106" width="58" height="8" rx="3" fill="${darkHex}"/>
              ${isBack
                ? `<line x1="120" y1="54" x2="120" y2="128" stroke="${deeperHex}" stroke-width="1.8" stroke-dasharray="3 2"/>`
                : `<path d="M104 110 Q120 118 136 110" fill="none" stroke="${lightHex}" stroke-width="1.5"/>`
              }
              <!-- Skirt folds -->
              <path d="M106 116 L90 230 M120 116 L120 234 M134 116 L150 230" stroke="${darkHex}" stroke-width="1.1" opacity="0.4"/>
              <path d="M58 223 Q120 237 182 223" fill="none" stroke="${embStroke}" stroke-width="${p === 'embroidered border' ? 3.5 : 1.4}"/>
            </g>`;
          break;
        }

        case 'midi-dress':
        case 'maxi-dress': {
          const hemY = t === 'maxi-dress' ? 250 : 234;
          const skirtTopW = 92;
          bodyMarkup = `
            ${renderHangerBackdrop(isStyled)}
            <g ${scaleTransform}>
              <path d="M82 44 L64 82 L84 90 L94 64 L146 64 L156 90 L176 82 L158 44 Z" fill="${fillRef}" stroke="${darkHex}" stroke-width="1.7"/>
              <path d="M${skirtTopW} 44 Q120 ${isBack ? 52 : 70} 148 44 L144 106 L96 106 Z" fill="${fillRef}" stroke="${darkHex}" stroke-width="1.8"/>
              <path d="M96 106 L62 ${hemY} Q120 ${hemY + 14} 178 ${hemY} L144 106 Z" fill="${fillRef}" stroke="${darkHex}" stroke-width="1.8"/>
              <rect x="95" y="102" width="50" height="7" rx="3" fill="${darkHex}"/>
              ${isBack
                ? `<path d="M106 48 Q120 76 134 48" fill="${bg}" stroke="${darkHex}" stroke-width="1.5"/><line x1="120" y1="76" x2="120" y2="136" stroke="${deeperHex}" stroke-width="1.6"/>`
                : `<path d="M104 46 L120 72 L136 46" fill="${bg}" stroke="${darkHex}" stroke-width="1.5"/>`
              }
              <path d="M106 114 L92 ${hemY} M120 114 L120 ${hemY + 6} M134 114 L148 ${hemY}" stroke="${darkHex}" stroke-width="1.1" opacity="0.38"/>
              <path d="M64 ${hemY - 6} Q120 ${hemY + 8} 176 ${hemY - 6}" fill="none" stroke="${embStroke}" stroke-width="${p === 'embroidered border' ? 4 : 1.5}"/>
            </g>`;
          break;
        }

        case 'saree': {
          bodyMarkup = `
            ${renderHangerBackdrop(isStyled)}
            <g ${scaleTransform}>
              <!-- Blouse -->
              <path d="M88 46 L72 78 L90 84 L96 66 L96 92 L144 92 L144 66 L150 84 L168 78 L152 46 Q120 62 88 46 Z" fill="${darkHex}" stroke="${deeperHex}" stroke-width="1.6"/>
              <!-- Draped Skirt Pleats -->
              <path d="M84 98 L68 248 Q120 258 172 248 L156 98 Z" fill="${fillRef}" stroke="${darkHex}" stroke-width="1.8"/>
              <path d="M104 102 L98 250 M116 102 L114 252 M128 102 L130 252 M140 102 L144 250" stroke="${darkHex}" stroke-width="1.3" opacity="0.45"/>
              <!-- Draped Pallu across torso/shoulder -->
              ${isBack
                ? `<path d="M90 46 L154 98 L168 228 L118 220 L84 110 Z" fill="${fillRef}" stroke="${darkHex}" stroke-width="1.8"/>`
                : `<path d="M86 46 L112 46 L160 112 L156 154 L76 122 Z" fill="${fillRef}" stroke="${darkHex}" stroke-width="1.8"/>`
              }
              <!-- Zari / Embroidered Border -->
              <path d="M69 238 Q120 248 171 238 L172 248 Q120 258 68 248 Z" fill="${trimGold}" opacity="0.9"/>
              <path d="M86 46 L160 112" stroke="${trimGold}" stroke-width="5" opacity="0.85"/>
              <path d="M110 46 L158 100" stroke="${lightHex}" stroke-width="1.4" opacity="0.6"/>
            </g>`;
          break;
        }

        case 'lehenga': {
          bodyMarkup = `
            ${renderHangerBackdrop(isStyled)}
            <g ${scaleTransform}>
              <!-- Choli -->
              <path d="M88 44 L72 72 L88 80 L94 64 L94 90 L146 90 L146 64 L152 80 L168 72 L152 44 Q120 62 88 44 Z" fill="${fillRef}" stroke="${darkHex}" stroke-width="1.8"/>
              <!-- Flared Kalidar Lehenga Skirt -->
              <path d="M90 104 L46 244 Q120 262 194 244 L150 104 Z" fill="${fillRef}" stroke="${darkHex}" stroke-width="1.8"/>
              <rect x="89" y="100" width="62" height="8" rx="3" fill="${trimGold}"/>
              <!-- Panel Gores -->
              <path d="M102 108 L76 249 M114 108 L104 253 M126 108 L136 253 M138 108 L164 249" stroke="${darkHex}" stroke-width="1.2" opacity="0.45"/>
              <!-- Dupatta Drape -->
              <path d="M86 46 Q68 122 86 196 L96 192 Q80 122 96 48 Z" fill="${lightHex}" opacity="0.72" stroke="${darkHex}" stroke-width="1.2"/>
              <path d="M50 232 Q120 250 190 232 L194 244 Q120 262 46 244 Z" fill="${trimGold}" opacity="0.85"/>
            </g>`;
          break;
        }

        case 'anarkali': {
          bodyMarkup = `
            ${renderHangerBackdrop(isStyled)}
            <g ${scaleTransform}>
              <path d="M86 42 L56 122 L74 128 L92 78 L92 102 L148 102 L148 78 L166 128 L184 122 L154 42 Q120 56 86 42 Z" fill="${fillRef}" stroke="${darkHex}" stroke-width="1.8"/>
              <path d="M92 102 L48 248 Q120 264 192 248 L148 102 Z" fill="${fillRef}" stroke="${darkHex}" stroke-width="1.8"/>
              <rect x="91" y="98" width="58" height="7" rx="2" fill="${trimGold}"/>
              ${!isBack ? `<path d="M110 48 L120 74 L130 48" fill="${bg}" stroke="${trimGold}" stroke-width="2"/>` : `<path d="M108 46 Q120 68 132 46" fill="${bg}" stroke="${darkHex}" stroke-width="1.6"/>`}
              <path d="M102 106 L74 250 M120 106 L120 256 M138 106 L166 250" stroke="${darkHex}" stroke-width="1.1" opacity="0.4"/>
              <path d="M52 238 Q120 254 188 238" fill="none" stroke="${trimGold}" stroke-width="4"/>
            </g>`;
          break;
        }

        case 'kurti':
        case 'kurta':
        case 'kids kurta': {
          const isMens = t === 'kurta' || t === 'kids kurta';
          bodyMarkup = `
            ${renderHangerBackdrop(isStyled)}
            <g ${scaleTransform}>
              <!-- Sleeves + Body -->
              <path d="M82 46 L46 130 L64 138 L86 84 L86 226 L112 226 L112 204 L112 226 L154 226 L154 84 L176 138 L194 130 L158 46 Z" fill="${fillRef}" stroke="${darkHex}" stroke-width="1.8"/>
              <!-- Side Slits -->
              <line x1="86" y1="168" x2="86" y2="226" stroke="${deeperHex}" stroke-width="2.4"/>
              <line x1="154" y1="168" x2="154" y2="226" stroke="${deeperHex}" stroke-width="2.4"/>
              <!-- Mandarin Collar & Placket -->
              <path d="M102 42 Q120 50 138 42 L134 54 Q120 60 106 54 Z" fill="${darkHex}" stroke="${deeperHex}" stroke-width="1.2"/>
              ${!isBack ? `
                <rect x="115" y="54" width="10" height="46" rx="2" fill="${lightHex}" stroke="${darkHex}" stroke-width="1.2"/>
                <circle cx="120" cy="64" r="2" fill="${isMens ? trimGold : darkHex}"/>
                <circle cx="120" cy="76" r="2" fill="${isMens ? trimGold : darkHex}"/>
                <circle cx="120" cy="88" r="2" fill="${isMens ? trimGold : darkHex}"/>
              ` : `<path d="M86 68 H154" stroke="${darkHex}" stroke-width="1.2" opacity="0.5"/>`}
              <path d="M86 218 H154" stroke="${embStroke}" stroke-width="${p === 'embroidered border' ? 4 : 1.5}"/>
            </g>`;
          break;
        }

        /* ==================== TOPS, BLOUSES, TEES, SHIRTS ==================== */
        case 'blouse':
        case 'top':
        case 'crop-top': {
          const bottomY = t === 'crop-top' ? 142 : 186;
          const sleeveLen = t === 'blouse' ? 116 : 92;
          bodyMarkup = `
            ${renderHangerBackdrop(isStyled)}
            <g ${scaleTransform}>
              <path d="M84 48 L56 ${sleeveLen} L76 ${sleeveLen + 8} L90 80 L90 ${bottomY} Q120 ${bottomY + 8} 150 ${bottomY} L150 80 L164 ${sleeveLen + 8} L184 ${sleeveLen} L156 48 Q120 ${isBack ? 54 : 74} 84 48 Z" fill="${fillRef}" stroke="${darkHex}" stroke-width="1.8"/>
              ${!isBack
                ? `<path d="M98 50 Q120 76 142 50" fill="none" stroke="${darkHex}" stroke-width="1.8"/>
                   ${t === 'blouse' ? `<line x1="120" y1="64" x2="120" y2="${bottomY}" stroke="${darkHex}" stroke-width="1.3"/><circle cx="120" cy="84" r="2" fill="${lightHex}"/><circle cx="120" cy="108" r="2" fill="${lightHex}"/><circle cx="120" cy="132" r="2" fill="${lightHex}"/>` : ''}`
                : `<path d="M104 50 Q120 62 136 50" fill="none" stroke="${darkHex}" stroke-width="1.6"/>`
              }
              <path d="M90 ${bottomY - 6} Q120 ${bottomY + 2} 150 ${bottomY - 6}" fill="none" stroke="${embStroke}" stroke-width="2"/>
            </g>`;
          break;
        }

        case 't-shirt': {
          bodyMarkup = `
            ${renderHangerBackdrop(isStyled)}
            <g ${scaleTransform}>
              <path d="M80 46 L44 88 L66 106 L82 86 L82 214 L158 214 L158 86 L174 106 L196 88 L160 46 Q120 ${isBack ? 52 : 64} 80 46 Z" fill="${fillRef}" stroke="${darkHex}" stroke-width="1.8"/>
              <path d="M96 46 Q120 ${isBack ? 54 : 68} 144 46" fill="none" stroke="${darkHex}" stroke-width="4"/>
              <line x1="82" y1="204" x2="158" y2="204" stroke="${darkHex}" stroke-width="1.2" stroke-dasharray="3 2"/>
              ${!isBack ? `<rect x="130" y="92" width="18" height="20" rx="2" fill="${lightHex}" opacity="0.35" stroke="${darkHex}" stroke-width="1.2"/>` : `<line x1="82" y1="64" x2="158" y2="64" stroke="${darkHex}" stroke-width="1" opacity="0.35"/>`}
            </g>`;
          break;
        }

        case 'polo': {
          bodyMarkup = `
            ${renderHangerBackdrop(isStyled)}
            <g ${scaleTransform}>
              <path d="M80 46 L46 88 L68 106 L84 86 L84 216 L156 216 L156 86 L172 106 L194 88 L160 46 Z" fill="${fillRef}" stroke="${darkHex}" stroke-width="1.8"/>
              <path d="M98 44 L120 62 L142 44 L136 38 L104 38 Z" fill="${darkHex}" stroke="${deeperHex}" stroke-width="1.3"/>
              ${!isBack ? `
                <rect x="114" y="60" width="12" height="36" fill="${lightHex}" stroke="${darkHex}" stroke-width="1.2"/>
                <circle cx="120" cy="70" r="2.2" fill="${deeperHex}"/><circle cx="120" cy="84" r="2.2" fill="${deeperHex}"/>
              ` : ''}
              <path d="M48 86 L68 102 M192 86 L172 102" stroke="${lightHex}" stroke-width="3"/>
            </g>`;
          break;
        }

        case 'shirt': {
          bodyMarkup = `
            ${renderHangerBackdrop(isStyled)}
            <g ${scaleTransform}>
              <path d="M78 46 L42 142 L62 150 L82 94 L82 222 Q120 232 158 222 L158 94 L178 150 L198 142 L162 46 Z" fill="${fillRef}" stroke="${darkHex}" stroke-width="1.8"/>
              <!-- Collar -->
              <path d="M96 42 L120 60 L144 42 L134 36 L106 36 Z" fill="${lightHex}" stroke="${darkHex}" stroke-width="1.4"/>
              ${!isBack ? `
                <rect x="115" y="58" width="10" height="164" fill="${lightHex}" opacity="0.45" stroke="${darkHex}" stroke-width="1"/>
                <circle cx="120" cy="74" r="2" fill="${deeperHex}"/><circle cx="120" cy="98" r="2" fill="${deeperHex}"/><circle cx="120" cy="122" r="2" fill="${deeperHex}"/><circle cx="120" cy="146" r="2" fill="${deeperHex}"/><circle cx="120" cy="170" r="2" fill="${deeperHex}"/>
                <path d="M132 90 H150 V110 Q141 116 132 110 Z" fill="${lightHex}" opacity="0.45" stroke="${darkHex}" stroke-width="1.2"/>
              ` : `
                <path d="M80 70 H160 M120 70 V100" stroke="${darkHex}" stroke-width="1.3" opacity="0.5"/>
              `}
            </g>`;
          break;
        }

        /* ==================== CO-ORDS & LOUNGE SETS ==================== */
        case 'co-ord set':
        case 'lounge set': {
          bodyMarkup = `
            ${renderHangerBackdrop(isStyled)}
            <g ${scaleTransform}>
              <!-- Top -->
              <path d="M84 36 L54 88 L72 96 L86 70 L86 126 L154 126 L154 70 L168 96 L186 88 L156 36 Z" fill="${fillRef}" stroke="${darkHex}" stroke-width="1.7"/>
              <path d="M100 36 Q120 50 140 36" fill="none" stroke="${darkHex}" stroke-width="2.5"/>
              <!-- Matching Bottoms -->
              <path d="M86 134 L154 134 L164 250 L132 250 L120 176 L108 250 L76 250 Z" fill="${fillRef}" stroke="${darkHex}" stroke-width="1.7"/>
              <rect x="86" y="132" width="68" height="9" rx="3" fill="${darkHex}"/>
              ${!isBack ? `<path d="M116 136 Q120 152 112 158 M124 136 Q120 152 128 158" fill="none" stroke="${lightHex}" stroke-width="1.8"/>` : ''}
            </g>`;
          break;
        }

        /* ==================== BOTTOMS ==================== */
        case 'jeans':
        case 'trousers':
        case 'palazzo':
        case 'leggings':
        case 'track pants': {
          const isJeans = t === 'jeans';
          const isPalazzo = t === 'palazzo';
          const isLeggings = t === 'leggings';
          const isTrack = t === 'track pants';
          const legOuter = isPalazzo ? 174 : isLeggings ? 148 : 158;
          const legOuterL = 240 - legOuter;
          const stitchColor = isJeans ? '#E09F52' : darkHex;
          bodyMarkup = `
            ${renderHangerBackdrop(isStyled)}
            <g ${scaleTransform}>
              <path d="M78 44 L162 44 L${legOuter} 248 L${isPalazzo ? 132 : 126} 248 L120 124 L${isPalazzo ? 108 : 114} 248 L${legOuterL} 248 Z" fill="${fillRef}" stroke="${darkHex}" stroke-width="1.8"/>
              <!-- Waistband -->
              <rect x="78" y="42" width="84" height="14" rx="2" fill="${darkHex}"/>
              ${isJeans ? `
                <rect x="90" y="42" width="4" height="14" fill="${lightHex}"/><rect x="118" y="42" width="4" height="14" fill="${lightHex}"/><rect x="146" y="42" width="4" height="14" fill="${lightHex}"/>
                ${!isBack
                  ? `<path d="M120 56 V96 Q120 104 112 106" fill="none" stroke="${stitchColor}" stroke-width="1.8"/>
                     <path d="M80 76 Q96 76 98 58 M160 76 Q144 76 142 58" fill="none" stroke="${stitchColor}" stroke-width="1.8"/>
                     <circle cx="120" cy="49" r="3" fill="#D4B475"/>`
                  : `<path d="M86 68 H110 V94 L98 102 L86 94 Z M130 68 H154 V94 L142 102 L130 94 Z" fill="${fillRef}" stroke="${stitchColor}" stroke-width="1.7"/>`
                }
              ` : isTrack ? `
                <line x1="80" y1="56" x2="${legOuterL + 4}" y2="246" stroke="${lightHex}" stroke-width="4"/>
                <line x1="160" y1="56" x2="${legOuter - 4}" y2="246" stroke="${lightHex}" stroke-width="4"/>
                <path d="M116 49 Q120 68 112 74 M124 49 Q120 68 128 74" fill="none" stroke="${lightHex}" stroke-width="2"/>
              ` : `
                <line x1="100" y1="62" x2="96" y2="242" stroke="${darkHex}" stroke-width="1.1" opacity="0.45"/>
                <line x1="140" y1="62" x2="144" y2="242" stroke="${darkHex}" stroke-width="1.1" opacity="0.45"/>
              `}
            </g>`;
          break;
        }

        case 'shorts': {
          bodyMarkup = `
            ${renderHangerBackdrop(isStyled)}
            <g ${scaleTransform}>
              <path d="M74 64 L166 64 L176 174 L132 174 L120 132 L108 174 L64 174 Z" fill="${fillRef}" stroke="${darkHex}" stroke-width="1.8"/>
              <rect x="74" y="60" width="92" height="14" rx="2" fill="${darkHex}"/>
              ${!isBack
                ? `<line x1="120" y1="74" x2="120" y2="112" stroke="${lightHex}" stroke-width="1.5"/>
                   <path d="M76 94 Q92 94 94 74 M164 94 Q148 94 146 74" fill="none" stroke="${lightHex}" stroke-width="1.5"/>`
                : `<rect x="86" y="88" width="24" height="26" rx="2" fill="none" stroke="${darkHex}" stroke-width="1.5"/><rect x="130" y="88" width="24" height="26" rx="2" fill="none" stroke="${darkHex}" stroke-width="1.5"/>`
              }
            </g>`;
          break;
        }

        case 'skirt': {
          bodyMarkup = `
            ${renderHangerBackdrop(isStyled)}
            <g ${scaleTransform}>
              <path d="M84 62 L156 62 L188 214 Q120 228 52 214 Z" fill="${fillRef}" stroke="${darkHex}" stroke-width="1.8"/>
              <rect x="84" y="58" width="72" height="12" rx="2" fill="${darkHex}"/>
              <path d="M98 70 L84 218 M112 70 L108 220 M128 70 L132 220 M142 70 L156 218" stroke="${darkHex}" stroke-width="1.2" opacity="0.45"/>
              ${isBack ? `<line x1="120" y1="58" x2="120" y2="104" stroke="${deeperHex}" stroke-width="1.8"/>` : ''}
              <path d="M56 206 Q120 220 184 206" fill="none" stroke="${embStroke}" stroke-width="3"/>
            </g>`;
          break;
        }

        case 'dungarees': {
          bodyMarkup = `
            ${renderHangerBackdrop(isStyled)}
            <g ${scaleTransform}>
              <rect x="84" y="42" width="12" height="40" fill="${darkHex}"/>
              <rect x="144" y="42" width="12" height="40" fill="${darkHex}"/>
              <path d="M84 78 L156 78 L160 120 L168 234 L132 234 L120 164 L108 234 L72 234 L80 120 Z" fill="${fillRef}" stroke="${darkHex}" stroke-width="1.8"/>
              <circle cx="90" cy="82" r="4" fill="#D4B475"/><circle cx="150" cy="82" r="4" fill="#D4B475"/>
              ${!isBack ? `<rect x="102" y="90" width="36" height="28" rx="4" fill="${lightHex}" opacity="0.4" stroke="${darkHex}" stroke-width="1.5"/>` : ''}
            </g>`;
          break;
        }

        /* ==================== MENSWEAR FORMAL & OUTERWEAR ==================== */
        case 'sherwani':
        case 'kids sherwani': {
          bodyMarkup = `
            ${renderHangerBackdrop(isStyled)}
            <g ${scaleTransform}>
              <path d="M82 42 L46 138 L66 144 L84 88 L82 234 L118 224 L158 234 L156 88 L174 144 L194 138 L158 42 Z" fill="${fillRef}" stroke="${darkHex}" stroke-width="1.8"/>
              <path d="M100 36 Q120 46 140 36 L136 50 Q120 58 104 50 Z" fill="${darkHex}" stroke="${trimGold}" stroke-width="1.4"/>
              ${!isBack ? `
                <line x1="120" y1="52" x2="120" y2="222" stroke="${trimGold}" stroke-width="2.2"/>
                <circle cx="120" cy="70" r="2.8" fill="${trimGold}"/><circle cx="120" cy="92" r="2.8" fill="${trimGold}"/><circle cx="120" cy="114" r="2.8" fill="${trimGold}"/><circle cx="120" cy="136" r="2.8" fill="${trimGold}"/><circle cx="120" cy="158" r="2.8" fill="${trimGold}"/>
                <polygon points="134,84 146,84 142,74" fill="${trimGold}"/>
              ` : `<line x1="120" y1="56" x2="120" y2="222" stroke="${darkHex}" stroke-width="1.4"/>`}
            </g>`;
          break;
        }

        case 'nehru jacket': {
          bodyMarkup = `
            ${renderHangerBackdrop(isStyled)}
            <g ${scaleTransform}>
              <path d="M92 42 L76 86 L82 204 L158 204 L164 86 L148 42 Q120 52 92 42 Z" fill="${fillRef}" stroke="${darkHex}" stroke-width="1.8"/>
              <path d="M100 36 Q120 46 140 36 L136 50 Q120 58 104 50 Z" fill="${darkHex}"/>
              ${!isBack ? `
                <line x1="120" y1="50" x2="120" y2="202" stroke="${darkHex}" stroke-width="1.6"/>
                <circle cx="120" cy="72" r="2.6" fill="#D4B475"/><circle cx="120" cy="96" r="2.6" fill="#D4B475"/><circle cx="120" cy="120" r="2.6" fill="#D4B475"/><circle cx="120" cy="144" r="2.6" fill="#D4B475"/>
                <rect x="132" y="84" width="18" height="5" fill="${lightHex}"/>
                <rect x="90" y="148" width="20" height="5" fill="${darkHex}"/><rect x="130" y="148" width="20" height="5" fill="${darkHex}"/>
              ` : `<rect x="102" y="152" width="36" height="7" rx="3" fill="${darkHex}"/>`}
            </g>`;
          break;
        }

        case 'blazer':
        case 'suit': {
          const isSuit = t === 'suit';
          bodyMarkup = `
            ${renderHangerBackdrop(isStyled)}
            <g ${scaleTransform}>
              ${isSuit ? `<path d="M88 156 L152 156 L158 258 L128 258 L120 186 L112 258 L82 258 Z" fill="${fillRef}" stroke="${darkHex}" stroke-width="1.8"/>` : ''}
              <path d="M82 44 L48 144 L68 150 L84 96 L84 ${isSuit ? 186 : 210} L156 ${isSuit ? 186 : 210} L156 96 L172 150 L192 144 L158 44 Z" fill="${fillRef}" stroke="${darkHex}" stroke-width="1.8"/>
              ${!isBack ? `
                <polygon points="96,44 120,108 144,44" fill="#FFFFFF" opacity="0.9"/>
                <path d="M96 44 L86 82 L120 112 L154 82 L144 44" fill="${darkHex}" opacity="0.72"/>
                <circle cx="120" cy="126" r="3" fill="${deeperHex}"/><circle cx="120" cy="148" r="3" fill="${deeperHex}"/>
                <rect x="132" y="88" width="16" height="4" fill="${lightHex}"/>
              ` : `<line x1="120" y1="54" x2="120" y2="${isSuit ? 184 : 208}" stroke="${darkHex}" stroke-width="1.4"/>`}
            </g>`;
          break;
        }

        /* ==================== KNITS & OUTERWEAR ==================== */
        case 'hoodie':
        case 'kids hoodie': {
          bodyMarkup = `
            ${renderHangerBackdrop(isStyled)}
            <g ${scaleTransform}>
              <!-- Hood -->
              <path d="M90 50 Q92 18 120 18 Q148 18 150 50 Z" fill="${darkHex}" stroke="${deeperHex}" stroke-width="1.6"/>
              <path d="M78 48 L44 138 L66 146 L84 92 L84 214 L156 214 L156 92 L174 146 L196 138 L162 48 Z" fill="${fillRef}" stroke="${darkHex}" stroke-width="1.8"/>
              <!-- Ribbed cuffs & hem -->
              <rect x="84" y="202" width="72" height="12" fill="${darkHex}"/>
              ${!isBack ? `
                <path d="M112 52 V82 M128 52 V82" stroke="${lightHex}" stroke-width="2.4" stroke-linecap="round"/>
                <path d="M94 148 L146 148 L152 186 L88 186 Z" fill="${lightHex}" opacity="0.32" stroke="${darkHex}" stroke-width="1.5"/>
              ` : ''}
            </g>`;
          break;
        }

        case 'cardigan': {
          bodyMarkup = `
            ${renderHangerBackdrop(isStyled)}
            <g ${scaleTransform}>
              <path d="M80 46 L44 142 L64 148 L82 94 L82 216 L158 216 L158 94 L176 148 L196 142 L160 46 Z" fill="${fillRef}" stroke="${darkHex}" stroke-width="1.8"/>
              ${!isBack ? `
                <path d="M102 46 L120 96 L138 46" fill="${bg}" stroke="${darkHex}" stroke-width="1.6"/>
                <rect x="115" y="96" width="10" height="120" fill="${darkHex}" opacity="0.45"/>
                <circle cx="120" cy="110" r="3.2" fill="${deeperHex}"/><circle cx="120" cy="136" r="3.2" fill="${deeperHex}"/><circle cx="120" cy="162" r="3.2" fill="${deeperHex}"/><circle cx="120" cy="188" r="3.2" fill="${deeperHex}"/>
                <rect x="90" y="162" width="20" height="24" rx="3" fill="${lightHex}" opacity="0.35" stroke="${darkHex}" stroke-width="1.3"/>
                <rect x="130" y="162" width="20" height="24" rx="3" fill="${lightHex}" opacity="0.35" stroke="${darkHex}" stroke-width="1.3"/>
              ` : `<line x1="82" y1="204" x2="158" y2="204" stroke="${darkHex}" stroke-width="8"/>`}
            </g>`;
          break;
        }

        case 'sweater': {
          bodyMarkup = `
            ${renderHangerBackdrop(isStyled)}
            <g ${scaleTransform}>
              <path d="M80 48 L44 140 L64 148 L82 92 L82 214 L158 214 L158 92 L176 148 L196 140 L160 48 Z" fill="${fillRef}" stroke="${darkHex}" stroke-width="1.8"/>
              <path d="M98 46 Q120 62 142 46" fill="none" stroke="${darkHex}" stroke-width="6"/>
              <rect x="82" y="200" width="76" height="14" fill="${darkHex}"/>
              <!-- Cable knit texture -->
              <path d="M104 74 Q98 94 104 114 Q110 134 104 154 Q98 174 104 192 M136 74 Q142 94 136 114 Q130 134 136 154 Q142 174 136 192" fill="none" stroke="${lightHex}" stroke-width="2.4" opacity="0.55"/>
            </g>`;
          break;
        }

        case 'jacket':
        case 'raincoat': {
          const isRain = t === 'raincoat';
          bodyMarkup = `
            ${renderHangerBackdrop(isStyled)}
            <g ${scaleTransform}>
              ${isRain ? `<path d="M92 48 Q96 20 120 20 Q144 20 148 48 Z" fill="${darkHex}"/>` : ''}
              <path d="M80 46 L44 140 L64 148 L82 92 L82 ${isRain ? 236 : 210} L158 ${isRain ? 236 : 210} L158 92 L176 148 L196 140 L160 46 Z" fill="${fillRef}" stroke="${darkHex}" stroke-width="1.8"/>
              <path d="M96 42 L106 32 L134 32 L144 42 L136 52 L104 52 Z" fill="${darkHex}"/>
              ${!isBack ? `
                <line x1="120" y1="52" x2="120" y2="${isRain ? 234 : 206}" stroke="${deeperHex}" stroke-width="2.5"/>
                <rect x="90" y="148" width="20" height="22" rx="3" fill="${darkHex}" opacity="0.35"/>
                <rect x="130" y="148" width="20" height="22" rx="3" fill="${darkHex}" opacity="0.35"/>
              ` : `<path d="M82 78 Q120 88 158 78" fill="none" stroke="${darkHex}" stroke-width="2"/>`}
            </g>`;
          break;
        }

        case 'long coat': {
          bodyMarkup = `
            ${renderHangerBackdrop(isStyled)}
            <g ${scaleTransform}>
              <path d="M80 42 L44 146 L66 152 L82 96 L74 248 L166 248 L158 96 L174 152 L196 146 L160 42 Z" fill="${fillRef}" stroke="${darkHex}" stroke-width="1.8"/>
              ${!isBack ? `
                <path d="M98 42 L86 84 L120 108 L154 84 L142 42" fill="${darkHex}" opacity="0.75"/>
                <rect x="78" y="128" width="84" height="10" rx="3" fill="${darkHex}"/>
                <circle cx="110" cy="114" r="3" fill="${deeperHex}"/><circle cx="130" cy="114" r="3" fill="${deeperHex}"/>
                <circle cx="110" cy="154" r="3" fill="${deeperHex}"/><circle cx="130" cy="154" r="3" fill="${deeperHex}"/>
              ` : `<path d="M82 82 Q120 96 158 82" fill="none" stroke="${darkHex}" stroke-width="2"/><rect x="78" y="128" width="84" height="10" rx="3" fill="${darkHex}"/>`}
            </g>`;
          break;
        }

        case 'furry coat': {
          bodyMarkup = `
            ${renderHangerBackdrop(isStyled)}
            <g ${scaleTransform}>
              <path d="M78 44 Q64 48 56 80 Q44 104 46 144 Q56 152 68 148 L80 96 Q74 164 78 228 Q120 238 162 228 Q166 164 160 96 L172 148 Q184 152 194 144 Q196 104 184 80 Q176 48 162 44 Q120 56 78 44 Z" fill="${fillRef}" stroke="${darkHex}" stroke-width="2" stroke-dasharray="8 3"/>
              <ellipse cx="102" cy="52" rx="18" ry="12" fill="${lightHex}" stroke="${darkHex}" stroke-width="1.4"/>
              <ellipse cx="138" cy="52" rx="18" ry="12" fill="${lightHex}" stroke="${darkHex}" stroke-width="1.4"/>
              <path d="M90 112 Q105 120 120 112 Q135 120 150 112 M86 164 Q105 172 120 164 Q135 172 154 164" fill="none" stroke="${lightHex}" stroke-width="2" opacity="0.65"/>
            </g>`;
          break;
        }

        case 'puffer jacket': {
          bodyMarkup = `
            ${renderHangerBackdrop(isStyled)}
            <g ${scaleTransform}>
              <path d="M80 44 L42 138 L66 146 L82 94 L82 212 L158 212 L158 94 L174 146 L198 138 L160 44 Z" fill="${fillRef}" stroke="${darkHex}" stroke-width="1.8"/>
              <rect x="94" y="30" width="52" height="18" rx="6" fill="${darkHex}"/>
              <!-- Horizontal quilted baffles -->
              <path d="M82 76 Q120 82 158 76 M82 106 Q120 112 158 106 M82 136 Q120 142 158 136 M82 166 Q120 172 158 166 M82 196 Q120 202 158 196" fill="none" stroke="${darkHex}" stroke-width="2"/>
              ${!isBack ? `<line x1="120" y1="48" x2="120" y2="212" stroke="${deeperHex}" stroke-width="2.4"/>` : ''}
            </g>`;
          break;
        }

        case 'shawl':
        case 'scarf': {
          const isScarf = t === 'scarf';
          bodyMarkup = `
            ${renderHangerBackdrop(isStyled)}
            <g ${scaleTransform}>
              ${isScarf ? `
                <path d="M78 72 Q120 46 162 72 Q170 96 152 114 L144 218 L112 218 L118 118 L92 204 L62 196 L88 114 Q70 96 78 72 Z" fill="${fillRef}" stroke="${darkHex}" stroke-width="1.8"/>
                <path d="M64 198 L60 214 M72 200 L68 216 M80 202 L76 218 M116 218 L116 234 M126 218 L126 234 M138 218 L138 234" stroke="${darkHex}" stroke-width="2"/>
              ` : `
                <path d="M56 54 L184 54 L196 220 L44 220 Z" fill="${fillRef}" stroke="${darkHex}" stroke-width="1.8"/>
                <path d="M56 76 Q120 92 184 76 M50 186 Q120 202 190 186" fill="none" stroke="${embStroke}" stroke-width="3"/>
                <path d="M50 220 L50 238 M66 220 L66 238 M82 220 L82 238 M98 220 L98 238 M114 220 L114 238 M130 220 L130 238 M146 220 L146 238 M162 220 L162 238 M178 220 L178 238" stroke="${darkHex}" stroke-width="2"/>
              `}
            </g>`;
          break;
        }

        /* ==================== INNERWEAR ==================== */
        case 'innerwear vest':
        case 'vest':
        case 'camisole':
        case 'thermal top': {
          const isThermal = t === 'thermal top';
          const isCami = t === 'camisole';
          bodyMarkup = `
            ${renderHangerBackdrop(isStyled)}
            <g ${scaleTransform}>
              ${isThermal ? `
                <path d="M82 48 L46 142 L64 148 L84 94 L84 214 L156 214 L156 94 L176 148 L194 142 L158 48 Q120 64 82 48 Z" fill="${fillRef}" stroke="${darkHex}" stroke-width="1.7"/>
              ` : isCami ? `
                <line x1="92" y1="42" x2="92" y2="76" stroke="${darkHex}" stroke-width="2.5"/>
                <line x1="148" y1="42" x2="148" y2="76" stroke="${darkHex}" stroke-width="2.5"/>
                <path d="M84 74 Q120 92 156 74 L160 208 L80 208 Z" fill="${fillRef}" stroke="${darkHex}" stroke-width="1.7"/>
                <path d="M84 74 Q120 92 156 74" fill="none" stroke="${lightHex}" stroke-width="4" stroke-dasharray="3 2"/>
              ` : `
                <path d="M88 46 L100 46 Q120 82 140 46 L152 46 Q150 86 160 102 L160 218 L80 218 L80 102 Q90 86 88 46 Z" fill="${fillRef}" stroke="${darkHex}" stroke-width="1.7"/>
              `}
            </g>`;
          break;
        }

        case 'briefs': {
          bodyMarkup = `
            <g ${scaleTransform}>
              <path d="M62 82 L178 82 L182 134 Q152 152 138 192 L102 192 Q88 152 58 134 Z" fill="${fillRef}" stroke="${darkHex}" stroke-width="1.8"/>
              <rect x="62" y="76" width="116" height="18" rx="3" fill="${darkHex}"/>
              <text x="120" y="89" text-anchor="middle" font-family="Poppins, sans-serif" font-size="8.5" font-weight="600" fill="#FFFFFF" letter-spacing="2">STYLERACK</text>
              ${!isBack ? `<path d="M104 102 Q120 144 104 176 M136 102 Q120 144 136 176" fill="none" stroke="${darkHex}" stroke-width="1.5"/>` : ''}
            </g>`;
          break;
        }

        /* ==================== BAGS & ACCESSORIES ==================== */
        case 'handbag':
        case 'tote bag': {
          const isTote = t === 'tote bag';
          bodyMarkup = `
            <g ${scaleTransform}>
              <path d="${isTote ? 'M88 94 Q88 32 120 32 Q152 32 152 94' : 'M94 94 Q94 48 120 48 Q146 48 146 94'}" fill="none" stroke="${darkHex}" stroke-width="5.5" stroke-linecap="round"/>
              <path d="${isTote ? 'M64 94 L176 94 L168 232 Q120 240 72 232 Z' : 'M58 96 L182 96 L192 220 Q120 232 48 220 Z'}" fill="${fillRef}" stroke="${darkHex}" stroke-width="2"/>
              ${!isBack ? `
                <path d="M58 96 Q120 132 182 96" fill="${darkHex}" opacity="0.22"/>
                <rect x="112" y="114" width="16" height="14" rx="3" fill="${trimGold}" stroke="${deeperHex}" stroke-width="1.2"/>
              ` : `<rect x="86" y="132" width="68" height="4" rx="2" fill="${darkHex}"/>`}
            </g>`;
          break;
        }

        case 'backpack': {
          bodyMarkup = `
            <g ${scaleTransform}>
              <path d="M104 48 Q120 26 136 48" fill="none" stroke="${darkHex}" stroke-width="5" stroke-linecap="round"/>
              <rect x="64" y="50" width="112" height="174" rx="44" fill="${fillRef}" stroke="${darkHex}" stroke-width="2"/>
              ${!isBack ? `
                <rect x="78" y="138" width="84" height="68" rx="14" fill="${lightHex}" opacity="0.45" stroke="${darkHex}" stroke-width="1.6"/>
                <line x1="88" y1="154" x2="152" y2="154" stroke="${deeperHex}" stroke-width="2.4"/>
              ` : `
                <path d="M84 68 Q72 138 82 204 M156 68 Q168 138 158 204" fill="none" stroke="${darkHex}" stroke-width="9" stroke-linecap="round"/>
              `}
            </g>`;
          break;
        }

        case 'wallet': {
          bodyMarkup = `
            <g ${scaleTransform}>
              <rect x="42" y="84" width="156" height="108" rx="14" fill="${fillRef}" stroke="${darkHex}" stroke-width="2"/>
              <rect x="49" y="91" width="142" height="94" rx="10" fill="none" stroke="${lightHex}" stroke-width="1.3" stroke-dasharray="4 3"/>
              ${!isBack ? `
                <rect x="148" y="124" width="52" height="28" rx="8" fill="${darkHex}"/>
                <circle cx="164" cy="138" r="5" fill="${trimGold}"/>
              ` : `<rect x="54" y="102" width="132" height="18" rx="3" fill="${darkHex}" opacity="0.35"/>`}
            </g>`;
          break;
        }

        case 'belt': {
          bodyMarkup = `
            <g ${scaleTransform}>
              <ellipse cx="120" cy="142" rx="76" ry="44" fill="none" stroke="${darkHex}" stroke-width="18"/>
              <ellipse cx="120" cy="136" rx="76" ry="44" fill="none" stroke="${fillRef}" stroke-width="16"/>
              <rect x="40" y="122" width="26" height="28" rx="4" fill="none" stroke="#D4B475" stroke-width="4.5"/>
              <line x1="40" y1="136" x2="58" y2="136" stroke="#D4B475" stroke-width="3"/>
              <circle cx="156" cy="176" r="2.2" fill="#FFFFFF"/><circle cx="170" cy="170" r="2.2" fill="#FFFFFF"/>
            </g>`;
          break;
        }

        case 'watch': {
          bodyMarkup = `
            <g ${scaleTransform}>
              <rect x="96" y="34" width="48" height="212" rx="8" fill="${fillRef}" stroke="${darkHex}" stroke-width="1.8"/>
              <circle cx="120" cy="140" r="44" fill="${trimGold}" stroke="${darkHex}" stroke-width="2"/>
              <circle cx="120" cy="140" r="36" fill="${isBack ? darkHex : '#FFFFFF'}" stroke="${darkHex}" stroke-width="1.4"/>
              ${!isBack ? `
                <line x1="120" y1="140" x2="120" y2="116" stroke="#1E1F26" stroke-width="2.6" stroke-linecap="round"/>
                <line x1="120" y1="140" x2="138" y2="148" stroke="#0F6B5C" stroke-width="2" stroke-linecap="round"/>
                <circle cx="120" cy="140" r="3" fill="#1E1F26"/>
              ` : `<text x="120" y="144" text-anchor="middle" font-family="Poppins, sans-serif" font-size="8" fill="#FFFFFF">STYLERACK</text>`}
              <rect x="164" y="133" width="6" height="14" rx="2" fill="${trimGold}"/>
            </g>`;
          break;
        }

        case 'sunglasses': {
          bodyMarkup = `
            <g ${scaleTransform}>
              <path d="M36 118 Q68 106 102 120 Q120 124 138 120 Q172 106 204 118 L194 162 Q168 176 142 162 Q130 148 120 132 Q110 148 98 162 Q72 176 46 162 Z" fill="${fillRef}" stroke="${darkHex}" stroke-width="2.5"/>
              <path d="M52 126 Q72 118 94 128 L90 154 Q70 162 54 152 Z" fill="${deeperHex}" opacity="0.82"/>
              <path d="M146 128 Q168 118 188 126 L186 152 Q170 162 150 154 Z" fill="${deeperHex}" opacity="0.82"/>
              <line x1="58" y1="132" x2="72" y2="146" stroke="#FFFFFF" stroke-width="2" opacity="0.45" stroke-linecap="round"/>
              <line x1="154" y1="132" x2="168" y2="146" stroke="#FFFFFF" stroke-width="2" opacity="0.45" stroke-linecap="round"/>
            </g>`;
          break;
        }

        case 'jhumkas': {
          bodyMarkup = `
            <g ${scaleTransform}>
              ${[78, 162].map(cx => `
                <circle cx="${cx}" cy="86" r="10" fill="${fillRef}" stroke="${darkHex}" stroke-width="1.8"/>
                <path d="M${cx - 24} 148 Q${cx} 96 ${cx + 24} 148 Z" fill="${fillRef}" stroke="${darkHex}" stroke-width="1.8"/>
                <path d="M${cx - 22} 148 Q${cx} 156 ${cx + 22} 148" fill="none" stroke="${trimGold}" stroke-width="3"/>
                <circle cx="${cx - 16}" cy="158" r="4" fill="#FFFDF8" stroke="${darkHex}" stroke-width="1"/>
                <circle cx="${cx - 5}" cy="162" r="4" fill="#FFFDF8" stroke="${darkHex}" stroke-width="1"/>
                <circle cx="${cx + 6}" cy="162" r="4" fill="#FFFDF8" stroke="${darkHex}" stroke-width="1"/>
                <circle cx="${cx + 16}" cy="158" r="4" fill="#FFFDF8" stroke="${darkHex}" stroke-width="1"/>
              `).join('')}
            </g>`;
          break;
        }

        case 'necklace': {
          bodyMarkup = `
            <g ${scaleTransform}>
              <path d="M68 58 Q68 164 120 176 Q172 164 172 58" fill="none" stroke="${trimGold}" stroke-width="4"/>
              <path d="M84 74 Q84 150 120 160 Q156 150 156 74" fill="none" stroke="${trimGold}" stroke-width="2.5"/>
              <polygon points="120,164 136,184 120,214 104,184" fill="${fillRef}" stroke="${darkHex}" stroke-width="2"/>
              <circle cx="120" cy="186" r="6" fill="${lightHex}"/>
              <circle cx="98" cy="164" r="5" fill="${fillRef}" stroke="${darkHex}" stroke-width="1.4"/>
              <circle cx="142" cy="164" r="5" fill="${fillRef}" stroke="${darkHex}" stroke-width="1.4"/>
            </g>`;
          break;
        }

        case 'bangles': {
          bodyMarkup = `
            <g ${scaleTransform}>
              ${[0, 14, 28, 42].map((dy, i) => `
                <ellipse cx="120" cy="${114 + dy}" rx="64" ry="22" fill="none" stroke="${i % 2 === 0 ? trimGold : fillRef}" stroke-width="9"/>
                <ellipse cx="120" cy="${114 + dy}" rx="64" ry="22" fill="none" stroke="${darkHex}" stroke-width="1.2"/>
              `).join('')}
            </g>`;
          break;
        }

        case 'hat':
        case 'cap': {
          const isCap = t === 'cap';
          bodyMarkup = `
            <g ${scaleTransform}>
              ${isCap ? `
                <path d="M62 152 Q62 84 120 84 Q178 84 178 152 Z" fill="${fillRef}" stroke="${darkHex}" stroke-width="2"/>
                <path d="M120 84 L120 152 M88 92 Q100 120 92 152 M152 92 Q140 120 148 152" fill="none" stroke="${darkHex}" stroke-width="1.3"/>
                ${!isBack ? `<path d="M58 152 Q120 176 204 166 Q160 144 58 152 Z" fill="${darkHex}"/>` : `<rect x="98" y="138" width="44" height="10" rx="5" fill="${lightHex}"/>`}
              ` : `
                <path d="M84 146 L94 86 Q120 76 146 86 L156 146 Z" fill="${fillRef}" stroke="${darkHex}" stroke-width="2"/>
                <ellipse cx="120" cy="154" rx="88" ry="20" fill="${fillRef}" stroke="${darkHex}" stroke-width="2"/>
                <path d="M86 134 Q120 142 154 134 L156 144 Q120 152 84 144 Z" fill="${darkHex}"/>
              `}
            </g>`;
          break;
        }

        case 'shoes':
        case 'sandals': {
          const isSandal = t === 'sandals';
          bodyMarkup = `
            <g ${scaleTransform}>
              ${isSandal ? `
                <path d="M44 176 L196 176 L192 192 L48 192 Z" fill="${darkHex}"/>
                <path d="M52 176 L52 198 L72 198 L76 176 Z" fill="${deeperHex}"/>
                <path d="M56 176 Q74 128 92 176 M124 176 Q146 134 174 176" fill="none" stroke="${fillRef}" stroke-width="11" stroke-linecap="round"/>
                <path d="M62 146 H102" stroke="${trimGold}" stroke-width="3"/>
              ` : `
                <path d="M48 134 L84 114 L106 134 Q146 144 194 168 L196 184 L44 184 Z" fill="${fillRef}" stroke="${darkHex}" stroke-width="2"/>
                <rect x="42" y="182" width="156" height="14" rx="6" fill="#FFFFFF" stroke="${darkHex}" stroke-width="1.6"/>
                <line x1="108" y1="138" x2="122" y2="130" stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round"/>
                <line x1="120" y1="145" x2="134" y2="137" stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round"/>
              `}
            </g>`;
          break;
        }

        /* ==================== BEAUTY ==================== */
        case 'perfume bottle': {
          bodyMarkup = `
            <g ${scaleTransform}>
              <rect x="102" y="48" width="36" height="28" rx="4" fill="${trimGold}" stroke="${darkHex}" stroke-width="1.5"/>
              <rect x="110" y="76" width="20" height="12" fill="${darkHex}"/>
              <rect x="72" y="88" width="96" height="128" rx="18" fill="${fillRef}" stroke="${darkHex}" stroke-width="2"/>
              <rect x="82" y="98" width="76" height="108" rx="12" fill="${lightHex}" opacity="0.35"/>
              <rect x="92" y="124" width="56" height="44" rx="4" fill="#FFFFFF" stroke="${darkHex}" stroke-width="1"/>
              <text x="120" y="146" text-anchor="middle" font-family="Playfair Display, serif" font-size="10" font-weight="700" fill="#1E1F26">ATELIER</text>
              <text x="120" y="158" text-anchor="middle" font-family="Poppins, sans-serif" font-size="7" fill="#0F6B5C">EAU DE PARFUM</text>
            </g>`;
          break;
        }

        case 'lipstick': {
          bodyMarkup = `
            <g ${scaleTransform}>
              <path d="M106 86 L134 64 L134 118 L106 118 Z" fill="${fillRef}" stroke="${darkHex}" stroke-width="1.6"/>
              <rect x="100" y="118" width="40" height="32" fill="${trimGold}" stroke="${darkHex}" stroke-width="1.4"/>
              <rect x="96" y="150" width="48" height="74" rx="6" fill="#262830" stroke="${darkHex}" stroke-width="1.6"/>
              <rect x="104" y="158" width="8" height="58" rx="3" fill="#FFFFFF" opacity="0.18"/>
            </g>`;
          break;
        }

        case 'compact': {
          bodyMarkup = `
            <g ${scaleTransform}>
              <circle cx="120" cy="100" r="46" fill="${trimGold}" stroke="${darkHex}" stroke-width="2"/>
              <circle cx="120" cy="100" r="38" fill="#E8F1F5" stroke="${darkHex}" stroke-width="1.2"/>
              <line x1="102" y1="84" x2="124" y2="106" stroke="#FFFFFF" stroke-width="3" opacity="0.7" stroke-linecap="round"/>
              <circle cx="120" cy="176" r="48" fill="${darkHex}" stroke="${deeperHex}" stroke-width="2"/>
              <circle cx="120" cy="176" r="38" fill="${fillRef}"/>
            </g>`;
          break;
        }

        /* Default fallback silhouette */
        default: {
          bodyMarkup = `
            ${renderHangerBackdrop(isStyled)}
            <g ${scaleTransform}>
              <path d="M84 48 L56 124 L76 130 L90 86 L90 214 L150 214 L150 86 L164 130 L184 124 L156 48 Q120 62 84 48 Z" fill="${fillRef}" stroke="${darkHex}" stroke-width="1.8"/>
            </g>`;
        }
      }
    }

    return `
      <svg class="garment-svg" viewBox="0 0 240 280" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${t} illustration in ${p} pattern">
        <defs>${patternDef}</defs>
        <rect width="240" height="280" rx="16" fill="${bg}"/>
        <ellipse cx="120" cy="258" rx="66" ry="8" fill="${darkHex}" opacity="0.1"/>
        ${bodyMarkup}
      </svg>`;
  }

  /* ========================================================================
     PRODUCT CATALOG BUILDER (156 Distinct Indian-Market Products)
     ======================================================================== */
  function buildProduct(cfg) {
    const [
      id, name, category, subCategory, gender, type, pattern, colorKeys,
      price, offerPrice, style, occasion, season, tags, sizes, rating,
      reviewsCount, isNew, fastDelivery, description, detailsOverride
    ] = cfg;

    const colors = colorKeys.map(k => COLOR_PALETTE[k] || { name: k, hex: '#0F6B5C' });
    const defaultColor = colors[0].name;
    const discount = Math.max(0, Math.round(((price - offerPrice) / price) * 100));

    const defaultDetails = {
      neckline: 'Round Neck',
      design: pattern.charAt(0).toUpperCase() + pattern.slice(1),
      quantity: '1 Piece',
      belt: 'No',
      fitType: 'Regular Fit',
      length: 'Standard',
      sleeveLength: 'Regular',
      fabric: 'Cotton Blend',
      stretch: 'Slight Stretch',
      fabricWeight: 'Medium Weight',
      chestPad: 'No'
    };

    return {
      id,
      name,
      category,
      subCategory,
      gender,
      type,
      pattern,
      defaultColor,
      colors,
      price,
      offerPrice,
      discount,
      style,
      occasion,
      season,
      tags,
      sizes,
      rating,
      reviewsCount,
      isNew,
      fastDelivery,
      description,
      details: Object.assign(defaultDetails, detailsOverride || {})
    };
  }

  const W_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
  const M_SIZES = ['S', 'M', 'L', 'XL', 'XXL'];
  const K_SIZES = ['2-3Y', '4-5Y', '6-7Y', '8-9Y', '10-12Y'];
  const FREE_SIZE = ['Free Size'];
  const SHOE_SIZES = ['UK 4', 'UK 5', 'UK 6', 'UK 7', 'UK 8', 'UK 9', 'UK 10'];

  const RAW_PRODUCTS = [
    /* ---------- WOMEN (46 items) ---------- */
    ['SRW001', 'Emerald Satin Wrap Midi Dress', 'Dresses', 'Midi Dresses', 'women', 'midi-dress', 'solid', ['emerald', 'navy', 'maroon'], 2499, 1399, 'Elegant', 'Party Night Out', 'Winter', ['Velvet Evenings', 'Holiday Edit', 'Christmas'], W_SIZES, 4.8, 312, true, true, 'Draped satin midi dress with a flattering waist tie and fluid flare.', { neckline: 'V-Neck', fitType: 'Tailored Fit', length: 'Midi', sleeveLength: 'Short Sleeve', fabric: 'Poly Satin' }],
    ['SRW002', 'Blossom Floral Georgette Dress', 'Dresses', 'Day Dresses', 'women', 'dress', 'floral', ['peach', 'lavender', 'mint'], 1899, 999, 'Sweet', 'Coffee & Brunch Dates', 'Spring', ['Spring Blooms', 'Brunch Edit'], W_SIZES, 4.6, 204, true, true, 'Breezy floral skater dress with soft gathered bodice and flared skirt.', { neckline: 'Sweetheart', fitType: 'Fit & Flare', length: 'Knee Length', fabric: 'Georgette' }],
    ['SRW003', 'Ivory Tiered Cotton Maxi Dress', 'Dresses', 'Maxi Dresses', 'women', 'maxi-dress', 'solid', ['ivory', 'skyBlue', 'pink'], 2699, 1499, 'Vacation', 'Vacation', 'Summer', ['Resort Ready', 'Breezy'], W_SIZES, 4.7, 178, false, true, 'Breathable tiered maxi dress crafted from pure combed cotton.', { neckline: 'Square Neck', length: 'Maxi', sleeveLength: 'Cap Sleeve', fabric: '100% Cotton' }],
    ['SRW004', 'Polka Retro Tie-Waist Midi Dress', 'Dresses', 'Midi Dresses', 'women', 'midi-dress', 'polka dots', ['navy', 'black', 'rust'], 2199, 1199, 'Retro', 'Coffee & Brunch Dates', 'All Season', ['Retro Polka', 'French'], W_SIZES, 4.5, 149, false, true, 'Classic Parisian polka dots paired with a softly cinched A-line cut.', { neckline: 'Scoop Neck', belt: 'Yes (Attached)', length: 'Midi', fabric: 'Crepe' }],
    ['SRW005', 'Maroon Velvet Evening Maxi Dress', 'Dresses', 'Party Dresses', 'women', 'maxi-dress', 'ombré', ['maroon', 'emerald', 'charcoal'], 3499, 1899, 'Party', 'Party Night Out', 'Winter', ['Velvet Evenings', 'Red & Brown Christmassy Vibe', 'Merry in Red'], W_SIZES, 4.9, 410, true, true, 'Plush ombré evening gown made for candlelit holiday soirées.', { neckline: 'Sweetheart', fitType: 'Slim Fit', length: 'Maxi', fabric: 'Stretch Velvet', chestPad: 'Yes' }],
    ['SRW006', 'Lilac Puff-Sleeve Mini Dress', 'Dresses', 'Day Dresses', 'women', 'dress', 'checks', ['lilac', 'mint', 'peach'], 1599, 549, 'Sweet', 'Coffee & Brunch Dates', 'Summer', ['Under 590', 'Gingham'], W_SIZES, 4.4, 96, true, false, 'Gingham check mini dress with playful puff sleeves and flared skirt.', { neckline: 'Square Neck', length: 'Mini', sleeveLength: 'Puff Sleeve', fabric: 'Cotton Poplin' }],
    ['SRW007', 'Kanjeevaram Zari Silk Saree', 'Sarees', 'Festive Sarees', 'women', 'saree', 'embroidered border', ['teal', 'maroon', 'mustard'], 4999, 2799, 'Festive', 'Wedding Guest Looks', 'All Season', ['Festive', 'Wedding Edit'], FREE_SIZE, 4.9, 520, true, true, 'Rich woven silk-blend saree featuring an ornate zari pallu and matching blouse piece.', { length: '5.5m + 0.8m Blouse', fabric: 'Art Silk', stretch: 'Non-Stretch', design: 'Woven Zari Border' }],
    ['SRW008', 'Ivory & Gold Organza Saree', 'Sarees', 'Party Sarees', 'women', 'saree', 'floral', ['ivory', 'lavender', 'pink'], 3899, 2199, 'Elegant', 'Wedding Guest Looks', 'Spring', ['Organza', 'Festive & Holidays'], FREE_SIZE, 4.7, 184, false, true, 'Featherlight sheer organza saree speckled with delicate floral motifs.', { length: '5.5m + 0.8m Blouse', fabric: 'Organza Silk', fabricWeight: 'Lightweight' }],
    ['SRW009', 'Rust Embroidered Georgette Saree', 'Sarees', 'Festive Sarees', 'women', 'saree', 'embroidered border', ['rust', 'emerald', 'navy'], 3299, 1799, 'Festive', 'Festive & Holidays', 'Winter', ['Red & Brown Christmassy Vibe', 'Festive'], FREE_SIZE, 4.6, 132, true, true, 'Warm terracotta saree finished with scalloped threadwork along the border.', { fabric: 'Georgette', length: '5.5m + 0.8m Blouse' }],
    ['SRW010', 'Midnight Zari Bridal Lehenga Set', 'Lehengas', 'Festive Lehengas', 'women', 'lehenga', 'embroidered border', ['navy', 'maroon', 'emerald'], 6999, 3999, 'Festive', 'Wedding Guest Looks', 'Winter', ['Wedding Edit', 'Festive'], W_SIZES, 4.9, 267, true, true, 'Grand flared kalidar lehenga paired with matching choli and sheer dupatta.', { quantity: '3 Pieces (Skirt, Choli, Dupatta)', fabric: 'Raw Silk Blend', chestPad: 'Yes' }],
    ['SRW011', 'Mustard Mirror-Work Lehenga', 'Lehengas', 'Haldi & Sangeet', 'women', 'lehenga', 'floral', ['mustard', 'pink', 'mint'], 5499, 2999, 'Festive', 'Wedding Guest Looks', 'All Season', ['Sangeet', 'Wedding'], W_SIZES, 4.8, 193, false, true, 'Sunlit mustard lehenga with flared pleats, fitted choli, and tasseled dupatta.', { quantity: '3 Pieces', fabric: 'Silk Chanderi' }],
    ['SRW012', 'Peach Ombré Silk Anarkali Gown', 'Kurtas', 'Anarkalis', 'women', 'anarkali', 'ombré', ['peach', 'lavender', 'mint'], 3299, 1799, 'Festive', 'Festive & Holidays', 'All Season', ['Festive', 'Wedding Guest Looks'], W_SIZES, 4.7, 215, true, true, 'Floor-sweeping kalidar anarkali with delicate gold neckline detailing.', { neckline: 'Keyhole Neck', length: 'Floor Length', sleeveLength: 'Full Sleeve', fabric: 'Chanderi Silk' }],
    ['SRW013', 'Emerald Foil-Print Anarkali', 'Kurtas', 'Anarkalis', 'women', 'anarkali', 'embroidered border', ['emerald', 'maroon', 'teal'], 2999, 1599, 'Festive', 'Festive & Holidays', 'Winter', ['Festive & Holidays', 'Christmas'], W_SIZES, 4.8, 176, true, true, 'Regal emerald anarkali with festive border detailing and flared hem.', { length: 'Ankle Length', sleeveLength: 'Three-Quarter', fabric: 'Viscose Rayon' }],
    ['SRW014', 'Mustard Straight Cotton Kurti', 'Kurtas', 'Daily Kurtis', 'women', 'kurti', 'floral', ['mustard', 'white', 'teal'], 1199, 549, 'Casual', 'Office Chic', 'Summer', ['Under 590', 'Everyday Ethnic'], W_SIZES, 4.5, 342, false, true, 'Crisp breathable everyday kurti with mandarin collar and side slits.', { neckline: 'Mandarin Collar', length: 'Knee Length', sleeveLength: 'Three-Quarter', fabric: 'Pure Cotton' }],
    ['SRW015', 'Sky Blue Chikankari Kurti', 'Kurtas', 'Ethnic Kurtis', 'women', 'kurti', 'embroidered border', ['skyBlue', 'ivory', 'pink'], 1499, 799, 'Elegant', 'Office Chic', 'Summer', ['Chikankari', 'Office'], W_SIZES, 4.7, 289, true, true, 'Pastel sky kurti highlighted with fine traditional stitchwork along the hem.', { neckline: 'Notch Neck', fabric: 'Cotton Mulmul' }],
    ['SRW016', 'French Bell-Sleeve Satin Blouse', 'Tops & Blouses', 'Blouses', 'women', 'blouse', 'solid', ['ivory', 'black', 'emerald'], 1499, 799, 'French', 'Office Chic', 'All Season', ['Bell Sleeves', 'French', 'Leather, Ties & Bows'], W_SIZES, 4.6, 168, true, true, 'Fluid blouse featuring flared bell sleeves and subtle front button placket.', { neckline: 'V-Neck', sleeveLength: 'Bell Sleeve', fabric: 'Satin Crepe' }],
    ['SRW017', 'Camel Ribbed Bell-Sleeve Top', 'Tops & Blouses', 'Casual Tops', 'women', 'top', 'solid', ['camel', 'rust', 'black'], 999, 499, 'Retro', 'Coffee & Brunch Dates', 'Autumn', ['Bell Sleeves', 'Under 590', 'Red & Brown Christmassy Vibe'], W_SIZES, 4.5, 198, false, true, 'Soft-stretch ribbed top designed with statement flared cuffs.', { sleeveLength: 'Bell Sleeve', fabric: 'Cotton Rib', stretch: 'High Stretch' }],
    ['SRW018', 'Charcoal Sequin Party Crop Top', 'Tops & Blouses', 'Crop Tops', 'women', 'crop-top', 'solid', ['charcoal', 'maroon', 'emerald'], 1299, 589, 'Party', 'Party Night Out', 'Winter', ['Under 590', 'Velvet Evenings'], W_SIZES, 4.6, 241, true, true, 'Sleek cropped top ideal for pairing with high-rise skirts or tailored pants.', { length: 'Cropped', sleeveLength: 'Short Sleeve', fabric: 'Stretch Blend' }],
    ['SRW019', 'Mint Striped Poplin Shirt Top', 'Tops & Blouses', 'Work Tops', 'women', 'top', 'stripes', ['mint', 'skyBlue', 'white'], 1099, 549, 'Casual', 'Office Chic', 'Summer', ['Under 590', 'Office'], W_SIZES, 4.4, 121, false, true, 'Crisp striped workday top with relaxed shoulders and breathable weave.', { fabric: 'Cotton Poplin' }],
    ['SRW020', 'Lavender Tie-Neck Chiffon Blouse', 'Tops & Blouses', 'Blouses', 'women', 'blouse', 'polka dots', ['lavender', 'ivory', 'pink'], 1399, 699, 'French', 'Office Chic', 'All Season', ['Leather, Ties & Bows', 'Bell Sleeves'], W_SIZES, 4.6, 117, true, false, 'Graceful sheer-lined blouse with soft bow neckline and pleated cuffs.', { neckline: 'Tie-Neck', sleeveLength: 'Long Sleeve', fabric: 'Chiffon' }],
    ['SRW021', 'Olive Linen Tailored Co-ord Set', 'Co-ords', 'Pants Co-ords', 'women', 'co-ord set', 'solid', ['olive', 'camel', 'ivory'], 2799, 1599, 'Elegant', 'Coffee & Brunch Dates', 'Summer', ['Co-ord', 'Vacation'], W_SIZES, 4.8, 224, true, true, 'Matching boxy linen top and wide-leg trousers for effortless polish.', { quantity: '2 Pieces', fabric: 'Linen Cotton Blend' }],
    ['SRW022', 'Rust Check Tweed Co-ord Set', 'Co-ords', 'Winter Co-ords', 'women', 'co-ord set', 'checks', ['rust', 'camel', 'charcoal'], 3199, 1799, 'Retro', 'Winter City Looks', 'Winter', ['Red & Brown Christmassy Vibe', 'Winter'], W_SIZES, 4.7, 146, true, true, 'Warm heritage-check cropped top and tailored trousers.', { quantity: '2 Pieces', fabric: 'Tweed Blend' }],
    ['SRW023', 'Denim Blue High-Rise Straight Jeans', 'Jeans', 'Women Jeans', 'women', 'jeans', 'solid', ['denimBlue', 'black', 'charcoal'], 2199, 1199, 'Casual', 'Coffee & Brunch Dates', 'All Season', ['Denim Days', 'Everyday'], W_SIZES, 4.7, 488, false, true, 'Classic 5-pocket straight jeans with contrast amber topstitching.', { fitType: 'Straight Fit', length: 'Full Length', fabric: '99% Cotton 1% Elastane' }],
    ['SRW024', 'Charcoal Flared Vintage Jeans', 'Jeans', 'Women Jeans', 'women', 'jeans', 'solid', ['charcoal', 'denimBlue', 'white'], 2299, 1299, 'Retro', 'Coffee & Brunch Dates', 'All Season', ['Denim Days', 'Retro'], W_SIZES, 4.6, 179, true, true, '70s-inspired flared denim with flattering high-rise waist.', { fitType: 'Flared', fabric: 'Denim' }],
    ['SRW025', 'Camel Pleated Wide-Leg Trousers', 'Bottoms', 'Trousers', 'women', 'trousers', 'solid', ['camel', 'black', 'ivory'], 1899, 999, 'Elegant', 'Office Chic', 'All Season', ['Office', 'Leather, Ties & Bows'], W_SIZES, 4.7, 205, false, true, 'Tailored pleated trousers with crisp front crease and side pockets.', { fitType: 'Wide Leg', fabric: 'Poly Viscose' }],
    ['SRW026', 'Ivory Wide-Leg Cotton Palazzo', 'Bottoms', 'Palazzos', 'women', 'palazzo', 'embroidered border', ['ivory', 'peach', 'mint'], 1299, 549, 'Vacation', 'Vacation', 'Summer', ['Under 590', 'Ethnic'], W_SIZES, 4.5, 163, false, true, 'Breezy wide-cut palazzos finished with subtle hem embroidery.', { fabric: 'Combed Cotton' }],
    ['SRW027', 'Black Velvet Pleated Midi Skirt', 'Bottoms', 'Skirts', 'women', 'skirt', 'solid', ['black', 'maroon', 'emerald'], 1799, 899, 'Party', 'Party Night Out', 'Winter', ['Velvet Evenings', 'Holiday Edit'], W_SIZES, 4.8, 192, true, true, 'Swishy accordion-pleated skirt with comfortable elasticated waist.', { length: 'Midi', fabric: 'Velvet Knit' }],
    ['SRW028', 'Tartan Check A-Line Mini Skirt', 'Bottoms', 'Skirts', 'women', 'skirt', 'checks', ['maroon', 'navy', 'olive'], 1399, 579, 'Retro', 'Winter City Looks', 'Winter', ['Under 590', 'Red & Brown Christmassy Vibe', 'Merry in Red'], W_SIZES, 4.6, 155, true, true, 'Festive woven check mini skirt crafted for winter layering.', { length: 'Mini', fabric: 'Brushed Twill' }],
    ['SRW029', 'Charcoal High-Waist Active Leggings', 'Loungewear & Leggings', 'Leggings', 'women', 'leggings', 'solid', ['charcoal', 'black', 'navy'], 999, 449, 'Casual', 'Gym & Lounge', 'All Season', ['Under 590', 'Gym'], W_SIZES, 4.7, 390, false, true, 'Squat-proof four-way stretch leggings with wide supportive waistband.', { stretch: 'High Stretch', fabric: 'Nylon Spandex' }],
    ['SRW030', 'Pink Cloud Fleece Lounge Set', 'Loungewear & Leggings', 'Lounge Sets', 'women', 'lounge set', 'solid', ['pink', 'mint', 'grey'], 1999, 1099, 'Sweet', 'Gym & Lounge', 'Winter', ['Cosy Knit Club', 'Lounge'], W_SIZES, 4.8, 274, true, true, 'Ultra-soft two-piece matching sweatshirt and drawstring jogger set.', { quantity: '2 Pieces', fabric: 'Cotton Fleece' }],
    ['SRW031', 'Camel Double-Breasted Long Coat', 'Jackets & Coats', 'Coats', 'women', 'long coat', 'solid', ['camel', 'black', 'charcoal'], 4499, 2499, 'Elegant', 'Winter City Looks', 'Winter', ['Winter City', 'Outerwear'], W_SIZES, 4.9, 240, true, true, 'Timeless belted trench-style long coat with structured storm lapels.', { belt: 'Yes (Tie Belt)', length: 'Longline', fabric: 'Wool Blend' }],
    ['SRW032', 'Ivory Teddy Furry Winter Coat', 'Jackets & Coats', 'Teddy Coats', 'women', 'furry coat', 'solid', ['ivory', 'camel', 'pink'], 3899, 2199, 'Sweet', 'Winter City Looks', 'Winter', ['Cosy Knit Club', 'Winter'], W_SIZES, 4.8, 305, true, true, 'Plush shearling-feel teddy coat with oversized notched collar.', { fabric: 'Faux Shearling' }],
    ['SRW033', 'Denim Blue Cropped Trucker Jacket', 'Jackets & Coats', 'Jackets', 'women', 'jacket', 'solid', ['denimBlue', 'black', 'ivory'], 2499, 1349, 'Casual', 'Coffee & Brunch Dates', 'All Season', ['Denim Days', 'Casual'], W_SIZES, 4.7, 219, false, true, 'Classic washed denim jacket with flap chest pockets and metal buttons.', { length: 'Cropped', fabric: '100% Cotton Denim' }],
    ['SRW034', 'Black Faux-Leather Biker Jacket', 'Jackets & Coats', 'Leather Jackets', 'women', 'jacket', 'solid', ['black', 'maroon', 'camel'], 3299, 1799, 'Party', 'Party Night Out', 'Winter', ['Leather, Ties & Bows', 'Winter City'], W_SIZES, 4.8, 286, true, true, 'Edgy asymmetric zip biker jacket with silver-tone hardware.', { fabric: 'Vegan PU Leather' }],
    ['SRW035', 'Mustard Cable-Knit Cardigan', 'Knitwear', 'Cardigans', 'women', 'cardigan', 'solid', ['mustard', 'ivory', 'olive'], 1999, 1099, 'Sweet', 'Winter City Looks', 'Winter', ['Cosy Knit Club', 'Knitwear'], W_SIZES, 4.7, 190, true, true, 'Chunky button-up cardigan with deep patch pockets and ribbed trim.', { neckline: 'V-Neck', fabric: 'Acrylic Wool Blend' }],
    ['SRW036', 'Rust Fair-Isle Winter Sweater', 'Sweaters & Hoodies', 'Sweaters', 'women', 'sweater', 'checks', ['rust', 'emerald', 'navy'], 1799, 999, 'Festive', 'Festive & Holidays', 'Winter', ['Red & Brown Christmassy Vibe', 'Cosy Knit Club', 'Christmas'], W_SIZES, 4.8, 268, true, true, 'Toasty crew-neck winter pullover woven with festive geometric motifs.', { fabric: 'Soft Knit Wool' }],
    ['SRW037', 'Mint Pastel Oversized Hoodie', 'Sweaters & Hoodies', 'Hoodies', 'women', 'hoodie', 'solid', ['mint', 'lavender', 'grey'], 1599, 849, 'Casual', 'Gym & Lounge', 'Winter', ['Cosy Knit Club', 'Casual'], W_SIZES, 4.6, 173, false, true, 'Brushed fleece drop-shoulder hoodie with kangaroo pocket.', { fitType: 'Oversized', fabric: 'Cotton Fleece' }],
    ['SRW038', 'Peach Lace-Trim Silk Camisole', 'Innerwear', 'Camisoles', 'women', 'camisole', 'solid', ['peach', 'black', 'ivory'], 699, 349, 'Sweet', 'Gym & Lounge', 'All Season', ['Under 590', 'Layering'], W_SIZES, 4.5, 134, false, true, 'Delicate lace-trimmed layering camisole with adjustable straps.', { sleeveLength: 'Sleeveless', fabric: 'Modal Satin' }],
    ['SRW039', 'Charcoal Thermal Crew-Neck Top', 'Innerwear', 'Thermals', 'women', 'thermal top', 'solid', ['charcoal', 'ivory', 'black'], 899, 449, 'Casual', 'Winter City Looks', 'Winter', ['Under 590', 'Winter'], W_SIZES, 4.6, 189, false, true, 'Heat-retaining waffle-knit inner thermal designed for cold mornings.', { sleeveLength: 'Full Sleeve', fabric: 'Thermal Cotton' }],
    ['SRW040', 'Navy Polka Tie-Front Crop Top', 'Tops & Blouses', 'Crop Tops', 'women', 'crop-top', 'polka dots', ['navy', 'rust', 'white'], 999, 489, 'French', 'Vacation', 'Summer', ['Under 590', 'Leather, Ties & Bows'], W_SIZES, 4.5, 112, true, true, 'Breezy cropped tie-front top in playful retro polka dots.', { length: 'Cropped', fabric: 'Viscose' }],
    ['SRW041', 'Emerald Velvet Blazer', 'Jackets & Coats', 'Blazers', 'women', 'blazer', 'solid', ['emerald', 'black', 'maroon'], 3299, 1899, 'Elegant', 'Party Night Out', 'Winter', ['Velvet Evenings', 'Office Chic'], W_SIZES, 4.8, 165, true, true, 'Structured velvet blazer with satin-faced lapels and flap pockets.', { fabric: 'Stretch Velvet' }],
    ['SRW042', 'White Broderie Summer Dress', 'Dresses', 'Day Dresses', 'women', 'dress', 'embroidered border', ['white', 'skyBlue', 'peach'], 2199, 1249, 'Vacation', 'Vacation', 'Summer', ['Vacation', 'Summer'], W_SIZES, 4.7, 198, true, true, 'Airy white cotton dress finished with scalloped eyelet embroidery.', { fabric: '100% Cotton' }],
    ['SRW043', 'Maroon Festive Silk Kurti', 'Kurtas', 'Festive Kurtis', 'women', 'kurti', 'embroidered border', ['maroon', 'emerald', 'mustard'], 1699, 899, 'Festive', 'Festive & Holidays', 'Winter', ['Merry in Red', 'Red & Brown Christmassy Vibe'], W_SIZES, 4.7, 211, true, true, 'Rich maroon straight kurti accented with antique gold hem trim.', { fabric: 'Silk Viscose' }],
    ['SRW044', 'Lavender Striped Lounge Set', 'Loungewear & Leggings', 'Sleepwear', 'women', 'lounge set', 'stripes', ['lavender', 'skyBlue', 'pink'], 1699, 899, 'Sweet', 'Gym & Lounge', 'All Season', ['Lounge', 'Sleepwear'], W_SIZES, 4.6, 144, false, true, 'Breathable pastel-striped cotton pyjama top and relaxed bottoms.', { quantity: '2 Pieces', fabric: '100% Cotton' }],
    ['SRW045', 'Sky Blue Quilted Puffer Jacket', 'Jackets & Coats', 'Puffers', 'women', 'puffer jacket', 'solid', ['skyBlue', 'ivory', 'black'], 3499, 1999, 'Casual', 'Winter City Looks', 'Winter', ['Winter City', 'Outerwear'], W_SIZES, 4.7, 178, true, true, 'Lightweight insulated puffer jacket with high funnel collar.', { fabric: 'Recycled Poly Fill' }],
    ['SRW046', 'Camel Ribbed Knit Midi Dress', 'Dresses', 'Knit Dresses', 'women', 'midi-dress', 'solid', ['camel', 'olive', 'black'], 2399, 1299, 'Elegant', 'Winter City Looks', 'Winter', ['Cosy Knit Club', 'Winter City'], W_SIZES, 4.8, 207, false, true, 'Body-skimming ribbed knit midi dress for effortless winter styling.', { fabric: 'Viscose Nylon Knit' }],

    /* ---------- MEN (44 items) ---------- */
    ['SRM001', 'Crisp White Oxford Formal Shirt', "Men's Shirts", 'Formal Shirts', 'men', 'shirt', 'solid', ['white', 'skyBlue', 'navy'], 1799, 899, 'Formal', 'Office Chic', 'All Season', ['Office', 'Formal'], M_SIZES, 4.7, 412, false, true, 'Tailored button-down Oxford shirt crafted from breathable long-staple cotton.', { neckline: 'Button-Down Collar', fabric: '100% Oxford Cotton' }],
    ['SRM002', 'Navy & Ivory Striped Linen Shirt', "Men's Shirts", 'Casual Shirts', 'men', 'shirt', 'stripes', ['navy', 'olive', 'skyBlue'], 1999, 1099, 'Vacation', 'Vacation', 'Summer', ['Vacation', 'Linen'], M_SIZES, 4.6, 238, true, true, 'Airy woven linen-cotton striped shirt made for sunlit weekends.', { fabric: 'Linen Cotton' }],
    ['SRM003', 'Rust Tartan Flannel Check Shirt', "Men's Shirts", 'Flannel Shirts', 'men', 'shirt', 'checks', ['rust', 'navy', 'emerald'], 1699, 899, 'Casual', 'Winter City Looks', 'Winter', ['Red & Brown Christmassy Vibe', 'Winter'], M_SIZES, 4.8, 305, true, true, 'Brushed double-pocket flannel check shirt with warm soft-touch finish.', { fabric: 'Brushed Flannel' }],
    ['SRM004', 'Emerald Satin Evening Shirt', "Men's Shirts", 'Party Shirts', 'men', 'shirt', 'solid', ['emerald', 'black', 'maroon'], 1899, 999, 'Party', 'Party Night Out', 'Winter', ['Christmas', 'Party'], M_SIZES, 4.7, 164, true, true, 'Lustrous slim-fit evening shirt with hidden-placket crisp tailoring.', { fitType: 'Slim Fit', fabric: 'Cotton Satin' }],
    ['SRM005', 'Denim Blue Chambray Work Shirt', "Men's Shirts", 'Casual Shirts', 'men', 'shirt', 'solid', ['denimBlue', 'charcoal', 'olive'], 1599, 849, 'Casual', 'Coffee & Brunch Dates', 'All Season', ['Denim Days', 'Casual'], M_SIZES, 4.5, 189, false, true, 'Soft-washed chambray shirt with twin utility chest pockets.', { fabric: 'Cotton Chambray' }],
    ['SRM006', 'Charcoal Heavyweight Crew T-Shirt', "Men's T-shirts", 'Crew Neck', 'men', 't-shirt', 'solid', ['charcoal', 'white', 'olive'], 899, 449, 'Casual', 'Gym & Lounge', 'All Season', ['Under 590', 'Basics'], M_SIZES, 4.7, 512, false, true, '240 GSM combed cotton crew-neck tee that keeps its shape wash after wash.', { fabric: '100% Combed Cotton', fabricWeight: 'Heavyweight' }],
    ['SRM007', 'Mustard Vintage Striped T-Shirt', "Men's T-shirts", 'Striped Tees', 'men', 't-shirt', 'stripes', ['mustard', 'navy', 'rust'], 999, 499, 'Retro', 'Coffee & Brunch Dates', 'Summer', ['Under 590', 'Retro'], M_SIZES, 4.5, 146, true, true, 'Retro-inspired yarn-dyed striped jersey T-shirt.', { fabric: 'Cotton Jersey' }],
    ['SRM008', 'Mint Piqué Classic Polo T-Shirt', "Men's T-shirts", 'Polo Shirts', 'men', 'polo', 'solid', ['mint', 'navy', 'white'], 1299, 589, 'Casual', 'Coffee & Brunch Dates', 'Summer', ['Under 590', 'Smart Casual'], M_SIZES, 4.6, 274, false, true, 'Breathable honeycomb piqué polo with tipped ribbed collar.', { neckline: 'Polo Collar', fabric: 'Cotton Piqué' }],
    ['SRM009', 'Navy Tipped Collar Polo', "Men's T-shirts", 'Polo Shirts', 'men', 'polo', 'solid', ['navy', 'maroon', 'grey'], 1399, 699, 'Formal', 'Office Chic', 'All Season', ['Smart Casual', 'Office'], M_SIZES, 4.7, 198, true, true, 'Structured two-button polo with contrast collar tipping.', { fabric: 'Mercerized Cotton' }],
    ['SRM010', 'Black Graphic Pocket T-Shirt', "Men's T-shirts", 'Casual Tees', 'men', 't-shirt', 'solid', ['black', 'navy', 'camel'], 799, 399, 'Casual', 'Gym & Lounge', 'All Season', ['Under 590', 'Everyday'], M_SIZES, 4.4, 223, false, true, 'Relaxed-fit everyday tee with tonal stitched chest pocket.', { fabric: 'Cotton Blend' }],
    ['SRM011', 'Denim Blue Selvedge Straight Jeans', 'Jeans', 'Men Jeans', 'men', 'jeans', 'solid', ['denimBlue', 'charcoal', 'black'], 2499, 1399, 'Casual', 'Coffee & Brunch Dates', 'All Season', ['Denim Days', 'Essentials'], M_SIZES, 4.8, 467, false, true, 'Classic 5-pocket straight-leg jeans with signature copper rivets.', { fitType: 'Straight Fit', fabric: 'Rigid Stretch Denim' }],
    ['SRM012', 'Charcoal Tapered Stretch Jeans', 'Jeans', 'Men Jeans', 'men', 'jeans', 'solid', ['charcoal', 'denimBlue', 'navy'], 2299, 1249, 'Casual', 'Party Night Out', 'All Season', ['Denim Days', 'Slim'], M_SIZES, 4.6, 291, true, true, 'Modern tapered-fit denim with comfortable stretch recovery.', { fitType: 'Tapered Slim', fabric: '98% Cotton 2% Lycra' }],
    ['SRM013', 'Camel Pleated Chino Trousers', 'Bottoms', 'Men Trousers', 'men', 'trousers', 'solid', ['camel', 'navy', 'olive'], 1999, 1099, 'Formal', 'Office Chic', 'All Season', ['Office', 'Smart Casual'], M_SIZES, 4.7, 319, false, true, 'Wrinkle-resistant cotton twill chinos tailored for all-day comfort.', { fitType: 'Tailored Fit', fabric: 'Stretch Cotton Twill' }],
    ['SRM014', 'Charcoal Tailored Wool Trousers', 'Bottoms', 'Formal Trousers', 'men', 'trousers', 'checks', ['charcoal', 'navy', 'black'], 2499, 1399, 'Formal', 'Office Chic', 'Winter', ['Formal', 'Office'], M_SIZES, 4.7, 152, true, true, 'Micro-check formal trousers with crisp front crease.', { fabric: 'Poly Wool Blend' }],
    ['SRM015', 'Olive Cargo Utility Shorts', 'Bottoms', 'Shorts', 'men', 'shorts', 'solid', ['olive', 'camel', 'navy'], 1199, 549, 'Vacation', 'Vacation', 'Summer', ['Under 590', 'Summer'], M_SIZES, 4.5, 187, false, true, 'Durable cotton-twill chino shorts with roomy welt pockets.', { length: 'Above Knee', fabric: 'Cotton Twill' }],
    ['SRM016', 'Grey Heather Track Pants', 'Loungewear & Leggings', 'Track Pants', 'men', 'track pants', 'solid', ['grey', 'black', 'navy'], 1299, 579, 'Casual', 'Gym & Lounge', 'All Season', ['Under 590', 'Gym'], M_SIZES, 4.6, 358, false, true, 'Tapered fleece-lined joggers with side-stripe detail and zip pockets.', { fabric: 'Cotton Terry' }],
    ['SRM017', 'Ivory Chikankari Festive Kurta', "Men's Ethnic", 'Kurtas', 'men', 'kurta', 'embroidered border', ['ivory', 'skyBlue', 'mint'], 2299, 1299, 'Festive', 'Festive & Holidays', 'All Season', ["Men's Festive Edit", 'Festive'], M_SIZES, 4.8, 340, true, true, 'Artisanal embroidered cotton kurta with mandarin collar and side slits.', { neckline: 'Mandarin Collar', fabric: 'Pure Cotton' }],
    ['SRM018', 'Teal Jacquard Silk Kurta', "Men's Ethnic", 'Festive Kurtas', 'men', 'kurta', 'solid', ['teal', 'maroon', 'mustard'], 2599, 1449, 'Festive', 'Wedding Guest Looks', 'Winter', ["Men's Festive Edit", 'Wedding'], M_SIZES, 4.8, 214, true, true, 'Lustrous woven silk-blend kurta finished with antique brass buttons.', { fabric: 'Silk Jacquard' }],
    ['SRM019', 'Mustard Cotton Pathani Kurta', "Men's Ethnic", 'Kurtas', 'men', 'kurta', 'solid', ['mustard', 'olive', 'black'], 1899, 999, 'Festive', 'Festive & Holidays', 'All Season', ["Men's Festive Edit", 'Casual Ethnic'], M_SIZES, 4.6, 178, false, true, 'Relaxed straight-cut festive kurta in breathable slub cotton.', { fabric: 'Slub Cotton' }],
    ['SRM020', 'Ivory & Gold Royal Sherwani', "Men's Ethnic", 'Sherwanis', 'men', 'sherwani', 'embroidered border', ['ivory', 'maroon', 'navy'], 6999, 4199, 'Festive', 'Wedding Guest Looks', 'Winter', ["Men's Festive Edit", 'Wedding'], M_SIZES, 4.9, 189, true, true, 'Structured wedding sherwani with ornate gold piping and pocket square.', { neckline: 'Mandarin Collar', fabric: 'Silk Brocade' }],
    ['SRM021', 'Maroon Velvet Wedding Sherwani', "Men's Ethnic", 'Sherwanis', 'men', 'sherwani', 'solid', ['maroon', 'emerald', 'charcoal'], 6499, 3799, 'Festive', 'Wedding Guest Looks', 'Winter', ["Men's Festive Edit", 'Merry in Red'], M_SIZES, 4.9, 142, true, true, 'Tailored ceremonial sherwani crafted in rich deep maroon velvet.', { fabric: 'Silk Velvet' }],
    ['SRM022', 'Navy Brocade Nehru Jacket', "Men's Ethnic", 'Nehru Jackets', 'men', 'nehru jacket', 'floral', ['navy', 'maroon', 'mustard'], 2699, 1499, 'Festive', 'Wedding Guest Looks', 'All Season', ["Men's Festive Edit", 'Layering'], M_SIZES, 4.8, 265, true, true, 'Sleeveless festive waistcoat tailored to layer effortlessly over kurtas or shirts.', { sleeveLength: 'Sleeveless', fabric: 'Woven Brocade' }],
    ['SRM023', 'Olive Linen Nehru Jacket', "Men's Ethnic", 'Nehru Jackets', 'men', 'nehru jacket', 'solid', ['olive', 'camel', 'ivory'], 2299, 1249, 'Elegant', 'Festive & Holidays', 'Summer', ["Men's Festive Edit", 'Summer Wedding'], M_SIZES, 4.7, 162, false, true, 'Lightweight linen Nehru waistcoat with welt chest pocket.', { fabric: 'Pure Linen' }],
    ['SRM024', 'Midnight Navy Tailored Blazer', "Men's Suits & Blazers", 'Blazers', 'men', 'blazer', 'solid', ['navy', 'charcoal', 'camel'], 4999, 2799, 'Formal', 'Office Chic', 'All Season', ['Formal', 'Wedding'], M_SIZES, 4.8, 289, false, true, 'Sharp two-button single-breasted blazer with notched lapels.', { fitType: 'Tailored Slim', fabric: 'Wool Poly Twill' }],
    ['SRM025', 'Camel Textured Check Blazer', "Men's Suits & Blazers", 'Blazers', 'men', 'blazer', 'checks', ['camel', 'grey', 'navy'], 5299, 2999, 'Elegant', 'Winter City Looks', 'Winter', ['Winter City', 'Smart Casual'], M_SIZES, 4.7, 134, true, true, 'Heritage windowpane check blazer ideal for winter brunches and receptions.', { fabric: 'Tweed Wool Blend' }],
    ['SRM026', 'Charcoal Two-Piece Executive Suit', "Men's Suits & Blazers", 'Suits', 'men', 'suit', 'solid', ['charcoal', 'navy', 'black'], 7999, 4499, 'Formal', 'Office Chic', 'All Season', ['Formal', 'Wedding'], M_SIZES, 4.9, 211, true, true, 'Matched jacket and flat-front trouser suit tailored for boardrooms and galas.', { quantity: '2 Pieces (Jacket & Trousers)', fabric: 'Super 120s Blend' }],
    ['SRM027', 'Navy Pinstripe Wedding Suit', "Men's Suits & Blazers", 'Suits', 'men', 'suit', 'stripes', ['navy', 'charcoal', 'black'], 8499, 4799, 'Formal', 'Wedding Guest Looks', 'All Season', ['Wedding', 'Formal'], M_SIZES, 4.8, 127, false, true, 'Refined pinstripe two-piece suit with crisp satin lining.', { quantity: '2 Pieces', fabric: 'Wool Blend' }],
    ['SRM028', 'Olive Fleece Pullover Hoodie', 'Sweaters & Hoodies', 'Men Hoodies', 'men', 'hoodie', 'solid', ['olive', 'black', 'maroon'], 1799, 999, 'Casual', 'Winter City Looks', 'Winter', ['Cosy Knit Club', 'Winter'], M_SIZES, 4.7, 384, true, true, 'Warm brushed-fleece hoodie with double-lined hood and pouch pocket.', { fabric: '320 GSM Cotton Fleece' }],
    ['SRM029', 'Charcoal Zip-Up Bomber Jacket', 'Jackets & Coats', 'Men Jackets', 'men', 'jacket', 'solid', ['charcoal', 'olive', 'navy'], 2999, 1699, 'Casual', 'Winter City Looks', 'Winter', ['Winter City', 'Outerwear'], M_SIZES, 4.8, 295, true, true, 'Sleek matte-shell bomber jacket with ribbed collar and metal zipper.', { fabric: 'Twill Nylon' }],
    ['SRM030', 'Denim Blue Sherpa-Lined Jacket', 'Jackets & Coats', 'Men Jackets', 'men', 'jacket', 'solid', ['denimBlue', 'black', 'camel'], 3499, 1999, 'Casual', 'Winter City Looks', 'Winter', ['Denim Days', 'Winter'], M_SIZES, 4.8, 226, true, true, 'Rugged winter trucker jacket built for crisp evenings.', { fabric: 'Heavyweight Denim' }],
    ['SRM031', 'Navy Quilted Puffer Jacket', 'Jackets & Coats', 'Men Puffers', 'men', 'puffer jacket', 'solid', ['navy', 'olive', 'black'], 3699, 2099, 'Casual', 'Winter City Looks', 'Winter', ['Winter City', 'Christmas'], M_SIZES, 4.7, 241, false, true, 'Insulated baffled puffer jacket offering warmth without bulk.', { fabric: 'Ripstop Nylon' }],
    ['SRM032', 'Maroon Merino Crew Sweater', 'Sweaters & Hoodies', 'Men Sweaters', 'men', 'sweater', 'solid', ['maroon', 'navy', 'camel'], 1999, 1099, 'Elegant', 'Festive & Holidays', 'Winter', ['Cosy Knit Club', 'Red & Brown Christmassy Vibe'], M_SIZES, 4.7, 173, true, true, 'Fine-gauge knitted pullover ideal over collared Oxford shirts.', { fabric: 'Merino Acrylic Blend' }],
    ['SRM033', 'Camel Cable-Knit Cardigan', 'Knitwear', 'Men Cardigans', 'men', 'cardigan', 'solid', ['camel', 'charcoal', 'olive'], 2499, 1349, 'Retro', 'Winter City Looks', 'Winter', ['Cosy Knit Club', 'Knitwear'], M_SIZES, 4.6, 118, false, true, 'Button-down heritage knit cardigan with horn-finish buttons.', { fabric: '100% Cotton Knit' }],
    ['SRM034', 'White Combed Cotton Inner Vest', 'Innerwear', 'Men Vests', 'men', 'innerwear vest', 'solid', ['white', 'grey', 'black'], 499, 249, 'Casual', 'Gym & Lounge', 'All Season', ['Under 590', 'Essentials'], M_SIZES, 4.7, 610, false, true, 'Ribbed breathable 100% combed cotton sleeveless vest.', { sleeveLength: 'Sleeveless', fabric: '100% Combed Cotton' }],
    ['SRM035', 'Navy Modal Trunks & Briefs', 'Innerwear', 'Men Briefs', 'men', 'briefs', 'solid', ['navy', 'black', 'grey'], 599, 299, 'Casual', 'Gym & Lounge', 'All Season', ['Under 590', 'Essentials'], M_SIZES, 4.8, 495, false, true, 'Ultra-soft micro-modal briefs with anti-roll soft waistband.', { fabric: 'Micro Modal' }],
    ['SRM036', 'Charcoal Thermal Base Top', 'Innerwear', 'Men Thermals', 'men', 'thermal top', 'solid', ['charcoal', 'white', 'navy'], 899, 469, 'Casual', 'Winter City Looks', 'Winter', ['Under 590', 'Winter'], M_SIZES, 4.6, 208, false, true, 'Lightweight thermal layering tee crafted for sub-zero travel.', { fabric: 'Thermal Cotton Blend' }],
    ['SRM037', 'Black Hooded Monsoon Raincoat', 'Jackets & Coats', 'Rainwear', 'men', 'raincoat', 'solid', ['black', 'navy', 'olive'], 1999, 1099, 'Casual', 'Winter City Looks', 'Monsoon', ['Outerwear', 'Travel'], M_SIZES, 4.6, 165, false, true, 'Seam-sealed waterproof hooded raincoat with storm snap flap.', { fabric: 'Waterproof Polyester' }],
    ['SRM038', 'Camel Tailored Overcoat', 'Jackets & Coats', 'Long Coats', 'men', 'long coat', 'solid', ['camel', 'charcoal', 'black'], 5499, 3199, 'Elegant', 'Winter City Looks', 'Winter', ['Winter City', 'Formal'], M_SIZES, 4.8, 139, true, true, 'Full-length tailored overcoat engineered for sharp winter layering.', { fabric: 'Wool Melton' }],
    ['SRM039', 'Sky Blue Linen Casual Shirt', "Men's Shirts", 'Linen Shirts', 'men', 'shirt', 'solid', ['skyBlue', 'white', 'mint'], 1899, 999, 'Vacation', 'Vacation', 'Summer', ['Vacation', 'Summer'], M_SIZES, 4.7, 211, false, true, 'Sun-washed pure linen shirt with relaxed spread collar.', { fabric: '100% European Linen' }],
    ['SRM040', 'Olive Mandarin Collar Shirt', "Men's Shirts", 'Casual Shirts', 'men', 'shirt', 'solid', ['olive', 'white', 'rust'], 1599, 849, 'Casual', 'Coffee & Brunch Dates', 'All Season', ['Casual', 'Brunch'], M_SIZES, 4.6, 179, true, true, 'Modern band-collar cotton shirt that transitions effortlessly from desk to dinner.', { neckline: 'Mandarin Collar', fabric: 'Slub Cotton' }],
    ['SRM041', 'Black & White Polka Party Shirt', "Men's Shirts", 'Party Shirts', 'men', 'shirt', 'polka dots', ['black', 'navy', 'maroon'], 1699, 899, 'Party', 'Party Night Out', 'All Season', ['Party', 'Retro'], M_SIZES, 4.5, 114, true, true, 'Playful micro-dot satin-finish shirt built for weekend nights.', { fabric: 'Viscose Satin' }],
    ['SRM042', 'Rust Corduroy Overshirt Jacket', 'Jackets & Coats', 'Overshirts', 'men', 'jacket', 'solid', ['rust', 'camel', 'olive'], 2499, 1349, 'Retro', 'Winter City Looks', 'Autumn', ['Red & Brown Christmassy Vibe', 'Retro'], M_SIZES, 4.7, 148, true, true, 'Textured fine-wale corduroy shacket with dual chest pockets.', { fabric: 'Cotton Corduroy' }],
    ['SRM043', 'White & Grey Melange Hoodie', 'Sweaters & Hoodies', 'Men Hoodies', 'men', 'hoodie', 'ombré', ['grey', 'navy', 'charcoal'], 1899, 999, 'Casual', 'Gym & Lounge', 'Winter', ['Cosy Knit Club', 'Lounge'], M_SIZES, 4.6, 166, true, true, 'Dip-dyed ombré fleece pullover hoodie with soft brushed interior.', { fabric: 'Cotton Fleece' }],
    ['SRM044', 'Navy Printed Festive Kurta', "Men's Ethnic", 'Kurtas', 'men', 'kurta', 'floral', ['navy', 'teal', 'ivory'], 2199, 1199, 'Festive', 'Festive & Holidays', 'All Season', ["Men's Festive Edit", 'Festive'], M_SIZES, 4.7, 193, true, true, 'Subtle tonal floral-printed festive kurta with tailored cuffs.', { fabric: 'Cotton Silk' }],

    /* ---------- KIDS (28 items) ---------- */
    ['SRK001', 'Peach Smocked Cotton Frock', 'Kids', 'Girls Dresses', 'kids', 'frock', 'floral', ['peach', 'pink', 'mint'], 1099, 549, 'Sweet', 'Coffee & Brunch Dates', 'Summer', ['Under 590', 'Kids'], K_SIZES, 4.8, 192, true, true, 'Soft breathable cotton frock with playful puff sleeves and floral print.', { fabric: '100% Soft Cotton' }],
    ['SRK002', 'Emerald Velvet Kids Party Dress', 'Kids', 'Girls Partywear', 'kids', 'party dress', 'embroidered border', ['emerald', 'maroon', 'pink'], 1899, 1099, 'Party', 'Festive & Holidays', 'Winter', ['Christmas', 'Kids'], K_SIZES, 4.9, 215, true, true, 'Festive tiered party dress with satin sash and twinkling border trim.', { fabric: 'Velvet & Tulle' }],
    ['SRK003', 'Mustard Kids Festive Kurta Set', 'Kids', 'Boys Ethnic', 'kids', 'kids kurta', 'embroidered border', ['mustard', 'teal', 'ivory'], 1399, 749, 'Festive', 'Wedding Guest Looks', 'All Season', ['Festive', 'Kids'], K_SIZES, 4.8, 174, true, true, 'Soft cotton-silk kids kurta with comfortable elastic-waist bottom.', { fabric: 'Cotton Silk' }],
    ['SRK004', 'Maroon Junior Velvet Sherwani', 'Kids', 'Boys Ethnic', 'kids', 'kids sherwani', 'embroidered border', ['maroon', 'navy', 'ivory'], 2499, 1499, 'Festive', 'Wedding Guest Looks', 'Winter', ['Wedding', 'Kids'], K_SIZES, 4.9, 148, true, true, 'Adorable structured festive sherwani with pocket square detail.', { fabric: 'Silk Velvet' }],
    ['SRK005', 'Denim Blue Classic Kids Dungarees', 'Kids', 'Playwear', 'kids', 'dungarees', 'solid', ['denimBlue', 'olive', 'camel'], 1499, 799, 'Casual', 'Vacation', 'All Season', ['Denim Days', 'Kids'], K_SIZES, 4.7, 231, false, true, 'Sturdy soft-washed denim dungarees with adjustable buckle straps.', { fabric: 'Soft Cotton Denim' }],
    ['SRK006', 'Sky Blue Cosy Kids Hoodie', 'Kids', 'Winterwear', 'kids', 'kids hoodie', 'solid', ['skyBlue', 'pink', 'mustard'], 1099, 549, 'Casual', 'Winter City Looks', 'Winter', ['Under 590', 'Cosy Knit Club'], K_SIZES, 4.7, 188, true, true, 'Warm cotton-fleece hoodie for playground mornings and winter outings.', { fabric: 'Brushed Fleece' }],
    ['SRK007', 'Lilac Polka Puff-Sleeve Frock', 'Kids', 'Girls Dresses', 'kids', 'frock', 'polka dots', ['lilac', 'pink', 'skyBlue'], 999, 499, 'Sweet', 'Coffee & Brunch Dates', 'Summer', ['Under 590', 'Kids'], K_SIZES, 4.6, 134, false, true, 'Cheerful polka-dot cotton dress designed for effortless twirling.', { fabric: '100% Cotton' }],
    ['SRK008', 'Mint Striped Kids T-Shirt', 'Kids', 'Tops & Tees', 'kids', 't-shirt', 'stripes', ['mint', 'mustard', 'navy'], 599, 299, 'Casual', 'Vacation', 'Summer', ['Under 590', 'Kids'], K_SIZES, 4.5, 240, false, true, 'Tag-free soft jersey tee with vibrant yarn-dyed stripes.', { fabric: '100% Organic Cotton' }],
    ['SRK009', 'Camel Kids Cable-Knit Sweater', 'Kids', 'Winterwear', 'kids', 'sweater', 'solid', ['camel', 'rust', 'emerald'], 1299, 699, 'Sweet', 'Winter City Looks', 'Winter', ['Cosy Knit Club', 'Kids'], K_SIZES, 4.8, 162, true, true, 'Itch-free warm knitted pullover for festive winter celebrations.', { fabric: 'Combed Cotton Knit' }],
    ['SRK010', 'Pink Tulle Sparkle Party Dress', 'Kids', 'Girls Partywear', 'kids', 'party dress', 'solid', ['pink', 'lavender', 'ivory'], 1999, 1149, 'Party', 'Party Night Out', 'All Season', ['Party', 'Kids'], K_SIZES, 4.8, 199, true, true, 'Layered soft tulle party dress lined in breathable cotton.', { fabric: 'Soft Net & Cotton' }],
    ['SRK011', 'Olive Kids Cargo Shorts', 'Kids', 'Bottoms', 'kids', 'shorts', 'solid', ['olive', 'denimBlue', 'camel'], 799, 399, 'Casual', 'Vacation', 'Summer', ['Under 590', 'Kids'], K_SIZES, 4.5, 129, false, true, 'Elasticated pull-on cotton shorts ready for active play.', { fabric: 'Cotton Twill' }],
    ['SRK012', 'Mustard Hooded Kids Raincoat', 'Kids', 'Outerwear', 'kids', 'raincoat', 'polka dots', ['mustard', 'skyBlue', 'pink'], 1299, 699, 'Casual', 'Winter City Looks', 'Monsoon', ['Rainwear', 'Kids'], K_SIZES, 4.7, 175, false, true, 'Cheerful polka-dot hooded raincoat with easy snap buttons.', { fabric: 'Waterproof Shell' }],
    ['SRK013', 'Rust Tartan Kids Check Shirt', 'Kids', 'Boys Shirts', 'kids', 'shirt', 'checks', ['rust', 'navy', 'emerald'], 999, 499, 'Casual', 'Festive & Holidays', 'Winter', ['Under 590', 'Red & Brown Christmassy Vibe'], K_SIZES, 4.6, 141, true, true, 'Soft flannel check shirt perfect for Christmas family photos.', { fabric: 'Cotton Flannel' }],
    ['SRK014', 'Ivory Kids Chikankari Kurta', 'Kids', 'Ethnic', 'kids', 'kids kurta', 'embroidered border', ['ivory', 'peach', 'skyBlue'], 1499, 799, 'Festive', 'Festive & Holidays', 'All Season', ['Festive', 'Kids'], K_SIZES, 4.8, 118, true, true, 'Breathable pastel festive kurta with delicate threadwork.', { fabric: 'Cotton Mul' }],
    ['SRK015', 'Pink Teddy Furry Kids Coat', 'Kids', 'Winterwear', 'kids', 'furry coat', 'solid', ['pink', 'ivory', 'camel'], 1999, 1199, 'Sweet', 'Winter City Looks', 'Winter', ['Cosy Knit Club', 'Kids'], K_SIZES, 4.9, 164, true, true, 'Plush teddy-fleece winter coat that feels like a warm hug.', { fabric: 'Faux Shearling' }],
    ['SRK016', 'Navy Kids Quilted Puffer', 'Kids', 'Winterwear', 'kids', 'puffer jacket', 'solid', ['navy', 'mustard', 'emerald'], 1899, 1099, 'Casual', 'Winter City Looks', 'Winter', ['Winter City', 'Kids'], K_SIZES, 4.7, 142, true, true, 'Featherlight warm puffer jacket with protective chin guard.', { fabric: 'Poly Fill Nylon' }],
    ['SRK017', 'Lavender Kids Fleece Lounge Set', 'Kids', 'Loungewear', 'kids', 'lounge set', 'polka dots', ['lavender', 'mint', 'peach'], 1299, 649, 'Sweet', 'Gym & Lounge', 'Winter', ['Lounge', 'Kids'], K_SIZES, 4.7, 155, false, true, 'Cozy two-piece printed sweatshirt and jogger sleep/lounge set.', { quantity: '2 Pieces', fabric: 'Cotton Terry' }],
    ['SRK018', 'Denim Blue Kids Stretch Jeans', 'Kids', 'Bottoms', 'kids', 'jeans', 'solid', ['denimBlue', 'charcoal', 'black'], 1199, 589, 'Casual', 'Coffee & Brunch Dates', 'All Season', ['Under 590', 'Denim Days'], K_SIZES, 4.6, 203, false, true, 'Soft-stretch kids jeans with adjustable inner waist elastic.', { fabric: 'Cotton Elastane Denim' }],
    ['SRK019', 'Red & Berry Kids Festive Frock', 'Kids', 'Girls Partywear', 'kids', 'frock', 'checks', ['maroon', 'emerald', 'navy'], 1399, 749, 'Festive', 'Festive & Holidays', 'Winter', ['Christmas', 'Merry in Red'], K_SIZES, 4.8, 177, true, true, 'Heritage plaid party frock tailored for holiday gatherings.', { fabric: 'Brushed Cotton' }],
    ['SRK020', 'Sky Blue Kids Dungaree Shorts', 'Kids', 'Playwear', 'kids', 'dungarees', 'stripes', ['skyBlue', 'denimBlue', 'mint'], 1299, 699, 'Sweet', 'Vacation', 'Summer', ['Summer', 'Kids'], K_SIZES, 4.6, 119, false, true, 'Striped cotton overall dungarees for carefree summer play.', { fabric: '100% Cotton' }],
    ['SRK021', 'Emerald Kids Piqué Polo', 'Kids', 'Tops & Tees', 'kids', 'polo', 'solid', ['emerald', 'navy', 'white'], 799, 399, 'Casual', 'Coffee & Brunch Dates', 'All Season', ['Under 590', 'Kids'], K_SIZES, 4.5, 132, false, true, 'Smart collared cotton piqué polo shirt for boys and girls.', { fabric: 'Cotton Piqué' }],
    ['SRK022', 'Peach Kids Knit Cardigan', 'Kids', 'Winterwear', 'kids', 'cardigan', 'solid', ['peach', 'ivory', 'mustard'], 1199, 589, 'Sweet', 'Winter City Looks', 'Winter', ['Under 590', 'Cosy Knit Club'], K_SIZES, 4.7, 128, true, true, 'Soft button-up cardigan perfect for layering over dresses and tees.', { fabric: 'Combed Cotton' }],
    ['SRK023', 'Charcoal Kids Jogger Track Pants', 'Kids', 'Bottoms', 'kids', 'track pants', 'solid', ['charcoal', 'navy', 'olive'], 899, 449, 'Casual', 'Gym & Lounge', 'All Season', ['Under 590', 'Kids'], K_SIZES, 4.6, 184, false, true, 'Breathable French terry joggers with reinforced knees.', { fabric: 'Cotton Terry' }],
    ['SRK024', 'White & Gold Kids Lehenga Set', 'Kids', 'Girls Ethnic', 'kids', 'lehenga', 'embroidered border', ['ivory', 'pink', 'mustard'], 2299, 1349, 'Festive', 'Wedding Guest Looks', 'All Season', ['Wedding', 'Kids'], K_SIZES, 4.8, 112, true, true, 'Lightweight festive kids lehenga choli crafted for easy movement.', { quantity: '3 Pieces', fabric: 'Chanderi Cotton' }],
    ['SRK025', 'Navy Kids Nehru Jacket', 'Kids', 'Boys Ethnic', 'kids', 'nehru jacket', 'solid', ['navy', 'maroon', 'olive'], 1299, 699, 'Festive', 'Wedding Guest Looks', 'All Season', ['Festive', 'Kids'], K_SIZES, 4.7, 108, true, true, 'Smart mandarin-collar festive waistcoat for junior celebrations.', { fabric: 'Cotton Silk' }],
    ['SRK026', 'Pink Printed Kids Hoodie', 'Kids', 'Winterwear', 'kids', 'kids hoodie', 'polka dots', ['pink', 'lavender', 'mint'], 1149, 579, 'Sweet', 'Winter City Looks', 'Winter', ['Under 590', 'Kids'], K_SIZES, 4.6, 137, true, true, 'Playful polka-dotted fleece hoodie with ribbed cuffs.', { fabric: 'Cotton Fleece' }],
    ['SRK027', 'Olive Kids Checked Skirt', 'Kids', 'Girls Bottoms', 'kids', 'skirt', 'checks', ['olive', 'maroon', 'navy'], 899, 449, 'Sweet', 'Coffee & Brunch Dates', 'All Season', ['Under 590', 'Kids'], K_SIZES, 4.5, 94, false, true, 'Swishy pleated check skirt with soft elasticated waistband.', { fabric: 'Cotton Twill' }],
    ['SRK028', 'White Kids Thermal Set Top', 'Kids', 'Innerwear', 'kids', 'thermal top', 'solid', ['white', 'grey', 'skyBlue'], 599, 299, 'Casual', 'Winter City Looks', 'Winter', ['Under 590', 'Kids'], K_SIZES, 4.7, 211, false, true, 'Skin-friendly waffle-knit thermal top keeping little ones snug.', { fabric: 'Pure Cotton Thermal' }],

    /* ---------- ACCESSORIES, FOOTWEAR, BAGS, JEWELLERY & BEAUTY (38 items) ---------- */
    ['SRA001', 'Camel Structured Top-Handle Handbag', 'Bags', 'Handbags', 'women', 'handbag', 'solid', ['camel', 'black', 'emerald'], 2499, 1299, 'Elegant', 'Office Chic', 'All Season', ['Bags', 'Office'], FREE_SIZE, 4.8, 326, true, true, 'Trapeze vegan-leather satchel with gold clasp and detachable strap.', { fabric: 'Structured Vegan Leather' }],
    ['SRA002', 'Emerald Quilted Crossbody Handbag', 'Bags', 'Handbags', 'women', 'handbag', 'checks', ['emerald', 'maroon', 'ivory'], 2199, 1199, 'Party', 'Party Night Out', 'Winter', ['Bags', 'Christmas'], FREE_SIZE, 4.7, 184, true, true, 'Quilted evening handbag accented with brushed gold hardware.', { fabric: 'Quilted PU' }],
    ['SRA003', 'Ivory Heavy Canvas Tote Bag', 'Bags', 'Tote Bags', 'unisex', 'tote bag', 'solid', ['ivory', 'olive', 'navy'], 999, 499, 'Casual', 'Coffee & Brunch Dates', 'All Season', ['Under 590', 'Bags'], FREE_SIZE, 4.6, 412, false, true, 'Roomy 16oz organic cotton canvas tote built for laptops and errands.', { fabric: '16oz Cotton Canvas' }],
    ['SRA004', 'Navy Laptop Commuter Backpack', 'Bags', 'Backpacks', 'unisex', 'backpack', 'solid', ['navy', 'charcoal', 'olive'], 2299, 1249, 'Casual', 'Office Chic', 'All Season', ['Bags', 'Travel'], FREE_SIZE, 4.8, 298, true, true, 'Water-repellent travel backpack with padded 15-inch laptop sleeve.', { fabric: 'Ballistic Nylon' }],
    ['SRA005', 'Camel Hand-Stitched Bifold Wallet', 'Bags', 'Wallets', 'men', 'wallet', 'solid', ['camel', 'black', 'maroon'], 999, 449, 'Formal', 'Office Chic', 'All Season', ['Under 590', 'Accessories'], FREE_SIZE, 4.7, 365, false, true, 'Slim RFID-shielded bifold wallet with contrast perimeter stitching.', { fabric: 'Full-Grain Vegan Leather' }],
    ['SRA006', 'Black Classic Pin-Buckle Belt', 'Bags', 'Belts', 'unisex', 'belt', 'solid', ['black', 'camel', 'maroon'], 799, 349, 'Formal', 'Office Chic', 'All Season', ['Under 590', 'Leather, Ties & Bows'], FREE_SIZE, 4.6, 289, false, true, 'Smooth reversible strap belt finished with a brushed metal buckle.', { fabric: 'Leatherette' }],
    ['SRA007', 'Emerald Dial Minimalist Watch', 'Jewellery', 'Watches', 'unisex', 'watch', 'solid', ['emerald', 'navy', 'camel'], 2999, 1499, 'Elegant', 'Office Chic', 'All Season', ['Watches', 'Gifting'], FREE_SIZE, 4.8, 244, true, true, 'Sunray dial analogue wristwatch paired with a stitched leather strap.', { fabric: 'Stainless Steel & Leather' }],
    ['SRA008', 'Charcoal Classic Chronograph Watch', 'Jewellery', 'Watches', 'men', 'watch', 'solid', ['charcoal', 'black', 'navy'], 3499, 1799, 'Formal', 'Party Night Out', 'All Season', ['Watches', 'Gifting'], FREE_SIZE, 4.8, 198, true, true, 'Precision quartz dress watch with scratch-resistant mineral glass.', { fabric: 'Alloy & Vegan Strap' }],
    ['SRA009', 'Tortoise Retro Polarized Sunglasses', 'Jewellery', 'Eyewear', 'unisex', 'sunglasses', 'solid', ['camel', 'black', 'emerald'], 1199, 499, 'Retro', 'Vacation', 'Summer', ['Under 590', 'Vacation'], FREE_SIZE, 4.7, 310, false, true, 'UV400 polarized lenses housed in sculpted vintage-style frames.', { fabric: 'Acetate & UV400 Lens' }],
    ['SRA010', 'Black Cat-Eye UV Sunglasses', 'Jewellery', 'Eyewear', 'women', 'sunglasses', 'solid', ['black', 'maroon', 'ivory'], 1099, 449, 'French', 'Vacation', 'Summer', ['Under 590', 'French'], FREE_SIZE, 4.6, 175, true, true, 'Chic sculpted cat-eye sunglasses offering 100% UVA/UVB protection.', { fabric: 'Acetate' }],
    ['SRA011', 'Pearl-Drop Gold Jhumka Earrings', 'Jewellery', 'Earrings', 'women', 'jhumkas', 'embroidered border', ['mustard', 'emerald', 'maroon'], 499, 199, 'Festive', 'Wedding Guest Looks', 'All Season', ['Accessories from 90', 'Under 590', 'Festive'], FREE_SIZE, 4.8, 524, true, true, 'Antique gold-plated dome jhumkas finished with delicate faux-pearl drops.', { fabric: 'Brass Alloy & Pearls' }],
    ['SRA012', 'Emerald Kundan Bridal Necklace', 'Jewellery', 'Necklaces', 'women', 'necklace', 'embroidered border', ['emerald', 'maroon', 'pink'], 1499, 699, 'Festive', 'Wedding Guest Looks', 'All Season', ['Festive', 'Jewellery'], FREE_SIZE, 4.9, 261, true, true, 'Layered heritage necklace set with jewel-toned centerpiece.', { fabric: 'Gold-Toned Brass' }],
    ['SRA013', 'Ruby & Gold Festive Bangles Set', 'Jewellery', 'Bangles', 'women', 'bangles', 'embroidered border', ['maroon', 'mustard', 'emerald'], 599, 249, 'Festive', 'Festive & Holidays', 'All Season', ['Accessories from 90', 'Under 590'], FREE_SIZE, 4.7, 318, false, true, 'Set of 4 intricately detailed celebratory bangles with glossy enamel.', { quantity: 'Set of 4', fabric: 'Brass Alloy' }],
    ['SRA014', 'Mint Enamel Everyday Hoop Jhumkas', 'Jewellery', 'Earrings', 'women', 'jhumkas', 'solid', ['mint', 'peach', 'skyBlue'], 299, 129, 'Sweet', 'Coffee & Brunch Dates', 'All Season', ['Accessories from 90', 'Under 590'], FREE_SIZE, 4.6, 205, true, true, 'Featherlight pastel-enamel mini jhumkas for daily ethnic charm.', { fabric: 'Enamel Coated Alloy' }],
    ['SRA015', 'Minimalist Gold Bar Pendant Necklace', 'Jewellery', 'Necklaces', 'women', 'necklace', 'solid', ['mustard', 'ivory', 'pink'], 399, 179, 'Elegant', 'Office Chic', 'All Season', ['Accessories from 90', 'Under 590'], FREE_SIZE, 4.6, 289, false, true, 'Dainty everyday chain necklace with subtle geometric charm.', { fabric: '18K Plated Alloy' }],
    ['SRA016', 'Camel Wide-Brim Sun Hat', 'Jewellery', 'Hats & Caps', 'women', 'hat', 'solid', ['camel', 'ivory', 'black'], 999, 449, 'Vacation', 'Vacation', 'Summer', ['Under 590', 'Vacation'], FREE_SIZE, 4.7, 152, false, true, 'Structured woven sun hat with ribbon band for resort getaways.', { fabric: 'Woven Straw Blend' }],
    ['SRA017', 'Navy Cotton Twill Baseball Cap', 'Jewellery', 'Hats & Caps', 'unisex', 'cap', 'solid', ['navy', 'olive', 'black'], 599, 249, 'Casual', 'Gym & Lounge', 'All Season', ['Accessories from 90', 'Under 590'], FREE_SIZE, 4.6, 344, false, true, 'Breathable 6-panel cotton cap with adjustable strap closure.', { fabric: '100% Cotton Twill' }],
    ['SRA018', 'Rust & Camel Tartan Winter Scarf', 'Knitwear', 'Scarves', 'unisex', 'scarf', 'checks', ['rust', 'navy', 'emerald'], 899, 399, 'Retro', 'Winter City Looks', 'Winter', ['Under 590', 'Red & Brown Christmassy Vibe'], FREE_SIZE, 4.8, 276, true, true, 'Cozy brushed-acrylic plaid scarf with hand-twisted fringe ends.', { fabric: 'Brushed Cashmere-Feel Acrylic' }],
    ['SRA019', 'Ivory Pashmina-Feel Festive Shawl', 'Knitwear', 'Shawls', 'women', 'shawl', 'embroidered border', ['ivory', 'maroon', 'teal'], 1599, 849, 'Elegant', 'Festive & Holidays', 'Winter', ['Festive', 'Winter City'], FREE_SIZE, 4.9, 231, true, true, 'Generous woven wrap adorned with subtle paisley border trim.', { fabric: 'Wool Viscose Blend' }],
    ['SRA020', 'White Minimalist Court Shoes', 'Bags', 'Footwear', 'unisex', 'shoes', 'solid', ['white', 'black', 'navy'], 2199, 1199, 'Casual', 'Coffee & Brunch Dates', 'All Season', ['Footwear', 'Everyday'], SHOE_SIZES, 4.7, 390, false, true, 'Cushioned low-top vegan leather sneakers for all-day walking.', { fabric: 'Vegan Leather & Rubber Sole' }],
    ['SRA021', 'Camel Block-Heel Strappy Sandals', 'Bags', 'Footwear', 'women', 'sandals', 'solid', ['camel', 'black', 'peach'], 1699, 899, 'Elegant', 'Party Night Out', 'All Season', ['Footwear', 'Party'], SHOE_SIZES, 4.6, 214, true, true, 'Cushioned-insole strappy sandals built for effortless evening wear.', { fabric: 'Soft PU & Cushion Sole' }],
    ['SRA022', 'Emerald Botanical Eau de Parfum', 'Beauty & Fragrance', 'Perfumes', 'unisex', 'perfume bottle', 'solid', ['emerald', 'lavender', 'amber'], 1499, 799, 'Elegant', 'Party Night Out', 'All Season', ['Beauty', 'Gifting'], FREE_SIZE, 4.8, 312, true, true, 'Crisp bergamot, white cedar, and green tea notes in a 50ml glass flacon.', { quantity: '50 ml', fabric: 'Fine Fragrance' }],
    ['SRA023', 'Lavender Bloom Mist Perfume', 'Beauty & Fragrance', 'Perfumes', 'women', 'perfume bottle', 'solid', ['lavender', 'pink', 'ivory'], 1299, 649, 'Sweet', 'Coffee & Brunch Dates', 'Spring', ['Beauty', 'Gifting'], FREE_SIZE, 4.7, 195, false, true, 'Soft floral eau de parfum blending French lavender, jasmine, and vanilla.', { quantity: '50 ml', fabric: 'Fine Fragrance' }],
    ['SRA024', 'Maroon Velvet Matte Lipstick', 'Beauty & Fragrance', 'Lipsticks', 'women', 'lipstick', 'solid', ['maroon', 'rust', 'pink'], 599, 299, 'Party', 'Party Night Out', 'All Season', ['Accessories from 90', 'Under 590', 'Merry in Red'], FREE_SIZE, 4.8, 468, true, true, 'High-pigment creamy matte lipstick enriched with shea butter.', { quantity: '4.2 g', fabric: 'Cruelty-Free Matte' }],
    ['SRA025', 'Peach Nude Satin Lipstick', 'Beauty & Fragrance', 'Lipsticks', 'women', 'lipstick', 'solid', ['peach', 'pink', 'rust'], 549, 249, 'Sweet', 'Office Chic', 'All Season', ['Accessories from 90', 'Under 590'], FREE_SIZE, 4.7, 355, false, true, 'Hydrating satin-finish everyday peach-nude lip colour.', { quantity: '4.2 g', fabric: 'Hydrating Satin' }],
    ['SRA026', 'Ivory Silk-Touch Powder Compact', 'Beauty & Fragrance', 'Face Makeup', 'women', 'compact', 'solid', ['ivory', 'camel', 'peach'], 699, 349, 'Elegant', 'Office Chic', 'All Season', ['Under 590', 'Beauty'], FREE_SIZE, 4.6, 224, false, true, 'Micro-milled setting compact with mirror and plush applicator puff.', { quantity: '10 g', fabric: 'Oil-Control Mineral' }],
    ['SRA027', 'Rose Gold Hair & Wrist Scrunchie Trio', 'Jewellery', 'Hair & Accessories', 'women', 'bangles', 'polka dots', ['pink', 'mint', 'lavender'], 199, 90, 'Sweet', 'Gym & Lounge', 'All Season', ['Accessories from 90', 'Under 590'], FREE_SIZE, 4.7, 412, false, true, 'Gentle satin-smooth hair ties & wrist accents that prevent breakage.', { quantity: 'Pack of 3', fabric: 'Satin Blend' }],
    ['SRA028', 'Silver Geometric Stud & Bangle Duo', 'Jewellery', 'Everyday Jewellery', 'women', 'bangles', 'solid', ['grey', 'white', 'navy'], 249, 99, 'Casual', 'Office Chic', 'All Season', ['Accessories from 90', 'Under 590'], FREE_SIZE, 4.5, 198, false, true, 'Sleek minimalist daily bangle stack in tarnish-resistant finish.', { fabric: 'Rhodium Plated' }],
    ['SRA029', 'Navy Woven Leatherette Belt', 'Bags', 'Belts', 'men', 'belt', 'checks', ['navy', 'camel', 'black'], 699, 299, 'Casual', 'Coffee & Brunch Dates', 'All Season', ['Accessories from 90', 'Under 590'], FREE_SIZE, 4.6, 167, false, true, 'Braided stretch-weave casual belt for chinos and denim.', { fabric: 'Braided Elastic & PU' }],
    ['SRA030', 'Pink Mini Crossbody Sling Bag', 'Bags', 'Handbags', 'women', 'handbag', 'solid', ['pink', 'ivory', 'lavender'], 1399, 589, 'Sweet', 'Coffee & Brunch Dates', 'All Season', ['Under 590', 'Bags'], FREE_SIZE, 4.7, 229, true, true, 'Compact everyday sling with magnetic flap and card organizer.', { fabric: 'Textured Vegan Leather' }],
    ['SRA031', 'Charcoal Canvas Weekender Tote', 'Bags', 'Tote Bags', 'unisex', 'tote bag', 'stripes', ['charcoal', 'navy', 'camel'], 1499, 749, 'Vacation', 'Vacation', 'All Season', ['Bags', 'Travel'], FREE_SIZE, 4.7, 158, false, true, 'Oversized striped carryall with zip closure and inner pocket.', { fabric: 'Heavy Cotton Canvas' }],
    ['SRA032', 'Mustard Embroidered Potli Bag', 'Bags', 'Ethnic Bags', 'women', 'handbag', 'embroidered border', ['mustard', 'maroon', 'emerald'], 899, 449, 'Festive', 'Wedding Guest Looks', 'All Season', ['Under 590', 'Festive'], FREE_SIZE, 4.8, 286, true, true, 'Drawstring festive silk potli finished with pearl handle.', { fabric: 'Silk Brocade' }],
    ['SRA033', 'Olive Suede Desert Shoes', 'Bags', 'Footwear', 'men', 'shoes', 'solid', ['olive', 'camel', 'charcoal'], 2499, 1349, 'Retro', 'Coffee & Brunch Dates', 'Winter', ['Footwear', 'Smart Casual'], SHOE_SIZES, 4.7, 174, true, true, 'Cushioned suede-finish lace-up casual shoes with crepe-look sole.', { fabric: 'Faux Suede' }],
    ['SRA034', 'Rust Terracotta Knit Beanie Cap', 'Jewellery', 'Winter Caps', 'unisex', 'cap', 'solid', ['rust', 'mustard', 'charcoal'], 499, 199, 'Casual', 'Winter City Looks', 'Winter', ['Accessories from 90', 'Under 590', 'Cosy Knit Club'], FREE_SIZE, 4.6, 211, true, true, 'Soft ribbed winter knit cap for frosty morning commutes.', { fabric: 'Soft Acrylic Knit' }],
    ['SRA035', 'Sky Blue Pastel Silk Scarf', 'Knitwear', 'Scarves', 'women', 'scarf', 'floral', ['skyBlue', 'peach', 'mint'], 599, 279, 'French', 'Vacation', 'Spring', ['Accessories from 90', 'Under 590', 'French'], FREE_SIZE, 4.7, 165, false, true, 'Silky square-drape floral neck & bag scarf.', { fabric: 'Satin Twill' }],
    ['SRA036', 'Gold-Rimmed Aviator Sunglasses', 'Jewellery', 'Eyewear', 'men', 'sunglasses', 'solid', ['mustard', 'black', 'navy'], 1299, 549, 'Classic', 'Vacation', 'All Season', ['Under 590', 'Accessories'], FREE_SIZE, 4.7, 294, false, true, 'Timeless metal-frame aviators with polarized glare-blocking lenses.', { fabric: 'Stainless Frame' }],
    ['SRA037', 'Black Velvet Bow Hair & Collar Tie', 'Jewellery', 'Ties & Bows', 'women', 'necklace', 'solid', ['black', 'maroon', 'emerald'], 299, 119, 'French', 'Party Night Out', 'Winter', ['Accessories from 90', 'Under 590', 'Leather, Ties & Bows'], FREE_SIZE, 4.8, 176, true, true, 'Plush velvet ribbon bow accessory crafted for blouses and collars.', { fabric: 'Velvet Ribbon' }],
    ['SRA038', 'Charcoal Classic Leather Card Wallet', 'Bags', 'Wallets', 'unisex', 'wallet', 'solid', ['charcoal', 'navy', 'camel'], 499, 199, 'Formal', 'Office Chic', 'All Season', ['Accessories from 90', 'Under 590'], FREE_SIZE, 4.6, 253, false, true, 'Ultra-slim 6-slot minimalist cardholder for sleek front pockets.', { fabric: 'Vegan Leather' }],

    /* ---------- BONUS VARIETY TO REACH 156+ ITEMS ---------- */
    ['SRW047', 'Teal Embroidered Kurta & Palazzo Set', 'Kurtas', 'Kurta Sets', 'women', 'co-ord set', 'embroidered border', ['teal', 'maroon', 'mustard'], 2699, 1499, 'Festive', 'Festive & Holidays', 'All Season', ['Festive', 'Ethnic'], W_SIZES, 4.8, 228, true, true, 'Two-piece festive straight kurta paired with matching wide palazzo pants.', { quantity: '2 Pieces', fabric: 'Viscose Silk' }],
    ['SRW048', 'Denim Blue Midi Shirt Dress', 'Dresses', 'Midi Dresses', 'women', 'midi-dress', 'solid', ['denimBlue', 'olive', 'camel'], 2199, 1199, 'Casual', 'Coffee & Brunch Dates', 'All Season', ['Denim Days', 'Casual'], W_SIZES, 4.7, 185, false, true, 'Button-front chambray midi dress with removable waist tie.', { belt: 'Yes (Tie Belt)', fabric: 'Soft Cotton Denim' }],
    ['SRM045', 'White Mandarin Linen Kurta', "Men's Ethnic", 'Kurtas', 'men', 'kurta', 'solid', ['white', 'ivory', 'skyBlue'], 1799, 949, 'Vacation', 'Festive & Holidays', 'Summer', ["Men's Festive Edit", 'Summer'], M_SIZES, 4.7, 244, false, true, 'Airy white pure-linen kurta perfect for daytime celebrations.', { fabric: 'Linen Cotton' }],
    ['SRM046', 'Maroon Textured Velvet Blazer', "Men's Suits & Blazers", 'Blazers', 'men', 'blazer', 'solid', ['maroon', 'emerald', 'black'], 5499, 3199, 'Party', 'Party Night Out', 'Winter', ['Merry in Red', 'Velvet Evenings', "Men's Festive Edit"], M_SIZES, 4.9, 178, true, true, 'Showstopping holiday velvet blazer tailored for winter galas.', { fabric: 'Plush Cotton Velvet' }]
  ];

  const products = RAW_PRODUCTS.map(buildProduct);

  /* ========================================================================
     CATEGORY, TAG, OCCASION & PROMO METADATA
     ======================================================================== */
  const HOT_CATEGORIES = [
    { name: 'Dresses', type: 'midi-dress', hex: '#0F6B5C', pattern: 'solid' },
    { name: 'Co-ords', type: 'co-ord set', hex: '#687849', pattern: 'solid' },
    { name: 'Tops & Blouses', type: 'blouse', hex: '#F3EDE0', pattern: 'solid' },
    { name: 'Bottoms', type: 'trousers', hex: '#C69766', pattern: 'solid' },
    { name: 'Jeans', type: 'jeans', hex: '#3B6491', pattern: 'solid' },
    { name: 'Jackets & Coats', type: 'long coat', hex: '#BC5A3A', pattern: 'solid' },
    { name: 'Sweaters & Hoodies', type: 'hoodie', hex: '#88CBB6', pattern: 'solid' },
    { name: 'Knitwear', type: 'cardigan', hex: '#D49B27', pattern: 'solid' },
    { name: 'Loungewear & Leggings', type: 'lounge set', hex: '#E88AA5', pattern: 'solid' },
    { name: 'Sarees', type: 'saree', hex: '#197B85', pattern: 'embroidered border' },
    { name: 'Lehengas', type: 'lehenga', hex: '#7A2538', pattern: 'embroidered border' },
    { name: 'Kurtas', type: 'anarkali', hex: '#F2A68D', pattern: 'ombré' },
    { name: "Men's Shirts", type: 'shirt', hex: '#7EB2DD', pattern: 'stripes' },
    { name: "Men's T-shirts", type: 'polo', hex: '#1F3A5F', pattern: 'solid' },
    { name: "Men's Ethnic", type: 'sherwani', hex: '#F3EDE0', pattern: 'embroidered border' },
    { name: "Men's Suits & Blazers", type: 'suit', hex: '#434856', pattern: 'solid' },
    { name: 'Kids', type: 'frock', hex: '#B39DDB', pattern: 'polka dots' },
    { name: 'Bags', type: 'handbag', hex: '#C69766', pattern: 'solid' },
    { name: 'Jewellery', type: 'jhumkas', hex: '#D49B27', pattern: 'embroidered border' },
    { name: 'Beauty & Fragrance', type: 'perfume bottle', hex: '#0F6B5C', pattern: 'solid' },
    { name: 'Innerwear', type: 'camisole', hex: '#F2A68D', pattern: 'solid' }
  ];

  const TRENDING_TAGS = [
    'Red & Brown Christmassy Vibe',
    'Leather, Ties & Bows',
    'Bell Sleeves',
    'Merry in Red',
    'Velvet Evenings',
    'Cosy Knit Club',
    'Denim Days',
    "Men's Festive Edit"
  ];

  const OCCASIONS = [
    { name: 'Wedding Guest Looks', subtitle: 'Silks, Sherwanis & Zari', type: 'lehenga', hex: '#7A2538' },
    { name: 'Winter City Looks', subtitle: 'Coats, Knits & Scarves', type: 'long coat', hex: '#C69766' },
    { name: 'Party Night Out', subtitle: 'Velvet, Satin & Shine', type: 'blazer', hex: '#0F6B5C' },
    { name: 'Coffee & Brunch Dates', subtitle: 'Breezy Midis & Polos', type: 'midi-dress', hex: '#F2A68D' },
    { name: 'Festive & Holidays', subtitle: 'Christmas & Winter Edits', type: 'sweater', hex: '#BC5A3A' },
    { name: 'Office Chic', subtitle: 'Crisp Shirts & Trousers', type: 'shirt', hex: '#1F3A5F' },
    { name: 'Vacation', subtitle: 'Linens, Hats & Maxis', type: 'maxi-dress', hex: '#7EB2DD' },
    { name: 'Gym & Lounge', subtitle: 'Soft Fleece & Activewear', type: 'lounge set', hex: '#88CBB6' }
  ];

  const HERO_CARDS_DATA = [
    {
      id: 'hero-card-1',
      label: 'Silhouette Shift',
      items: [
        { type: 'trousers', hex: '#C69766', pattern: 'solid', title: 'Camel Pleated Trousers', price: '₹999', targetId: 'SRW025' },
        { type: 'lehenga', hex: '#7A2538', pattern: 'embroidered border', title: 'Midnight & Maroon Lehenga', price: '₹3,999', targetId: 'SRW010' },
        { type: 'jeans', hex: '#3B6491', pattern: 'solid', title: 'Denim Straight Jeans', price: '₹1,199', targetId: 'SRW023' },
        { type: 'saree', hex: '#197B85', pattern: 'embroidered border', title: 'Kanjeevaram Silk Saree', price: '₹2,799', targetId: 'SRW007' }
      ]
    },
    {
      id: 'hero-card-2',
      label: 'Layering Edit',
      items: [
        { type: 'furry coat', hex: '#F3EDE0', pattern: 'solid', title: 'Ivory Teddy Furry Coat', price: '₹2,199', targetId: 'SRW032' },
        { type: 'cardigan', hex: '#D49B27', pattern: 'solid', title: 'Mustard Cable Cardigan', price: '₹1,099', targetId: 'SRW035' },
        { type: 'sherwani', hex: '#1F3A5F', pattern: 'embroidered border', title: 'Royal Festive Sherwani', price: '₹4,199', targetId: 'SRM020' },
        { type: 'blazer', hex: '#0F6B5C', pattern: 'solid', title: 'Emerald Velvet Blazer', price: '₹1,899', targetId: 'SRW041' }
      ]
    },
    {
      id: 'hero-card-3',
      label: 'Dress & Kurta Edit',
      items: [
        { type: 'midi-dress', hex: '#0F6B5C', pattern: 'solid', title: 'Emerald Satin Midi Dress', price: '₹1,399', targetId: 'SRW001' },
        { type: 'kurta', hex: '#7EB2DD', pattern: 'embroidered border', title: 'Chikankari Festive Kurta', price: '₹1,299', targetId: 'SRM017' },
        { type: 'maxi-dress', hex: '#7A2538', pattern: 'ombré', title: 'Maroon Ombré Maxi Dress', price: '₹1,899', targetId: 'SRW005' }
      ]
    }
  ];

  const PROMO_CODES = {
    STYLE10: { code: 'STYLE10', rate: 0.10, label: '10% Off Everything' },
    FESTIVE20: { code: 'FESTIVE20', rate: 0.20, label: '20% Festive Saving' },
    XMAS25: { code: 'XMAS25', rate: 0.25, label: '25% Christmas Eve Sale' },
    WELCOME5: { code: 'WELCOME5', rate: 0.05, label: '5% Welcome Bonus' }
  };

  const STYLE_SPOTLIGHTS = [
    { id: 'SRW001', kicker: 'Evening Edit', headline: 'Satin Fluidity', note: 'Draped emerald silhouettes for candlelight hours.' },
    { id: 'SRM020', kicker: 'Groom & Guest', headline: 'Regal Ivory Tailoring', note: 'Mandarin collars & heirloom brocade detailing.' },
    { id: 'SRW031', kicker: 'Winter Layer', headline: 'Camel Overcoat Season', note: 'Tailored warmth with sharp notched lapels.' },
    { id: 'SRK002', kicker: 'Junior Festive', headline: 'Little Velvet Stars', note: 'Twirl-ready holiday dresses with soft linings.' }
  ];

  const QUIZ_QUESTIONS = [
    {
      q: 'What is your go-to weekend plan?',
      options: [
        { label: 'Coffee & bookstore stroll', style: 'French', tag: 'Bell Sleeves' },
        { label: 'Wedding sangeet or festive feast', style: 'Festive', tag: "Men's Festive Edit" },
        { label: 'Cozy cabin evening in warm knits', style: 'Sweet', tag: 'Cosy Knit Club' },
        { label: 'Rooftop party with music', style: 'Party', tag: 'Velvet Evenings' }
      ]
    },
    {
      q: 'Pick a fabric texture you love most:',
      options: [
        { label: 'Plush velvet or satin sheen', style: 'Party', tag: 'Velvet Evenings' },
        { label: 'Chunky cable-knit & fleece', style: 'Casual', tag: 'Cosy Knit Club' },
        { label: 'Crisp cotton & raw denim', style: 'Casual', tag: 'Denim Days' },
        { label: 'Silk brocade & zari work', style: 'Festive', tag: 'Festive' }
      ]
    },
    {
      q: 'Which palette speaks to your wardrobe?',
      options: [
        { label: 'Emerald, ivory & gold trim', style: 'Elegant', tag: 'Christmas' },
        { label: 'Camel, rust & espresso tones', style: 'Retro', tag: 'Red & Brown Christmassy Vibe' },
        { label: 'Sky blue, mint & soft pastels', style: 'Vacation', tag: 'Vacation' },
        { label: 'Charcoal, navy & monochrome', style: 'Formal', tag: 'Office' }
      ]
    }
  ];

  const INITIAL_REVIEWS = [
    { author: 'Ananya Sharma', city: 'Bengaluru', rating: 5, date: '2 days ago', comment: 'The fabric drape feels way more expensive than the price tag. Colour matched the preview perfectly!' },
    { author: 'Rohan Malhotra', city: 'New Delhi', rating: 5, date: '5 days ago', comment: 'Sharp fit across the shoulders and delivered right on time for my cousin’s sangeet.' },
    { author: 'Meera Nair', city: 'Kochi', rating: 4, date: '1 week ago', comment: 'Super comfortable stitching and true-to-size chart. Ordered a second colour already.' }
  ];

  global.StyleRackData = {
    COLOR_PALETTE,
    shadeColor,
    getPastelBg,
    garmentSVG,
    products,
    HOT_CATEGORIES,
    TRENDING_TAGS,
    OCCASIONS,
    HERO_CARDS_DATA,
    PROMO_CODES,
    STYLE_SPOTLIGHTS,
    QUIZ_QUESTIONS,
    INITIAL_REVIEWS
  };
})(window);