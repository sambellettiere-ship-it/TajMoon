// The hero illustration: the Taj Mahal at night from the gardens, with the
// reflecting channel in front. Marble colour and the moon are driven by
// /js/hero.js; everything here is static SVG.
function arch(x1, x2, top, bottom) {
    const cx = (x1 + x2) / 2, w = x2 - x1, spring = top + w * 0.55;
    return `M${x1} ${bottom}L${x1} ${spring}Q${x1} ${top + w * 0.12} ${cx} ${top}Q${x2} ${top + w * 0.12} ${x2} ${spring}L${x2} ${bottom}Z`;
}

function minaret(cx, base, top, wBase, wTop) {
    const h = base - top, bw = wBase / 2, tw = wTop / 2;
    const rings = [0.28, 0.58, 0.88].map(f => {
        const y = base - h * f, w = bw - (bw - tw) * f + 4;
        return `<rect x="${cx - w}" y="${y - 3}" width="${w * 2}" height="5" rx="1.5"/>`;
    }).join('');
    const ky = top - 14;
    return `<g class="minaret">
        <path d="M${cx - bw} ${base}L${cx + bw} ${base}L${cx + tw} ${top}L${cx - tw} ${top}Z"/>
        ${rings}
        <rect x="${cx - tw - 3}" y="${ky}" width="${(tw + 3) * 2}" height="14"/>
        <path d="M${cx - tw - 5} ${ky}C${cx - tw - 6} ${ky - 14} ${cx - 4} ${ky - 20} ${cx} ${ky - 23}C${cx + 4} ${ky - 20} ${cx + tw + 6} ${ky - 14} ${cx + tw + 5} ${ky}Z"/>
        <path class="finial" d="M${cx} ${ky - 23}V${ky - 32}"/>
    </g>`;
}

function chhatri(cx, base, s = 1) {
    const w = 24 * s, ph = 22 * s, top = base - ph;
    return `<g class="chhatri">
        <rect x="${cx - w}" y="${top}" width="${w * 2}" height="${ph}"/>
        <path class="recess" d="${arch(cx - w + 5 * s, cx - 3 * s, top + 5 * s, base)}"/>
        <path class="recess" d="${arch(cx + 3 * s, cx + w - 5 * s, top + 5 * s, base)}"/>
        <rect x="${cx - w - 3 * s}" y="${top - 4 * s}" width="${(w + 3 * s) * 2}" height="${5 * s}"/>
        <path d="M${cx - w} ${top - 4 * s}C${cx - w - 2 * s} ${top - 22 * s} ${cx - 9 * s} ${top - 33 * s} ${cx} ${top - 37 * s}C${cx + 9 * s} ${top - 33 * s} ${cx + w + 2 * s} ${top - 22 * s} ${cx + w} ${top - 4 * s}Z"/>
        <path class="finial" d="M${cx} ${top - 37 * s}V${top - 48 * s}"/>
    </g>`;
}

function tajSvg() {
    // Taj body (reused for the reflection)
    const taj = `
    <g id="taj">
        <g class="back">${minaret(326, 452, 282, 15, 11)}${minaret(874, 452, 282, 15, 11)}</g>
        ${minaret(262, 452, 254, 22, 16)}${minaret(938, 452, 254, 22, 16)}
        <rect x="222" y="448" width="756" height="22"/>
        <g class="main">
            <path class="shade" d="M396 314L430 300V452H396Z"/>
            <path class="shade" d="M804 314L770 300V452H804Z"/>
            <rect x="430" y="300" width="340" height="152"/>
            <rect x="428" y="294" width="344" height="7"/>
            <path class="recess" d="${arch(404, 424, 330, 380)}"/><path class="recess" d="${arch(404, 424, 396, 446)}"/>
            <path class="recess" d="${arch(776, 796, 330, 380)}"/><path class="recess" d="${arch(776, 796, 396, 446)}"/>
            <path class="recess" d="${arch(452, 492, 316, 374)}"/><path class="recess" d="${arch(452, 492, 390, 452)}"/>
            <path class="recess" d="${arch(498, 534, 316, 374)}"/><path class="recess" d="${arch(498, 534, 390, 452)}"/>
            <path class="recess" d="${arch(666, 702, 316, 374)}"/><path class="recess" d="${arch(666, 702, 390, 452)}"/>
            <path class="recess" d="${arch(708, 748, 316, 374)}"/><path class="recess" d="${arch(708, 748, 390, 452)}"/>
            <rect class="frame" x="544" y="304" width="112" height="148"/>
            <path class="recess deep" d="${arch(560, 640, 318, 452)}"/>
        </g>
        ${chhatri(474, 294, 1)}${chhatri(726, 294, 1)}
        <g class="dome">
            <rect x="522" y="258" width="156" height="38"/>
            <rect x="518" y="254" width="164" height="6"/>
            <path d="M524 254C498 230 506 186 560 162C584 151 597 143 600 128C603 143 616 151 640 162C694 186 702 230 676 254Z"/>
            <path class="finial" d="M600 128V92M594 112h12M596 102h8"/>
        </g>
    </g>`;

    const stars = Array.from({ length: 120 }, (_, i) => {
        const x = (i * 157.3) % 2400 - 600, y = (i * 61.7) % 420 - 80, r = (i % 3 === 0 ? 1.4 : 0.8);
        return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" style="--d:${(i % 9) * 0.6}s"/>`;
    }).join('');

    // Cypress rows along the channel
    const cypress = (side) => Array.from({ length: 36 }, (_, i) => {
        const x = side < 0 ? 210 - i * 26 : 990 + i * 26, h = 30 + (i % 3) * 6;
        return `<path d="M${x - 9} 470Q${x - 9} ${470 - h * 0.6} ${x} ${470 - h}Q${x + 9} ${470 - h * 0.6} ${x + 9} 470Z"/>`;
    }).join('');

    return `<svg class="scene" viewBox="0 0 1200 640" role="img" aria-labelledby="scene-title" preserveAspectRatio="xMidYMax meet" overflow="visible">
    <title id="scene-title">Illustration of the Taj Mahal at night with the moon. Use the controls to move the moon through the night viewing batches.</title>
    <defs>
        <linearGradient id="sky" gradientUnits="userSpaceOnUse" x1="0" y1="-120" x2="0" y2="470"><stop offset="0" stop-color="#070d22"/><stop offset=".55" stop-color="#0e1a3a"/><stop offset="1" stop-color="#1c2b5c"/></linearGradient>
        <linearGradient id="water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0f1a3e"/><stop offset="1" stop-color="#060b1f"/></linearGradient>
        <radialGradient id="halo"><stop offset="0" stop-color="#f2d59b" stop-opacity=".55"/><stop offset=".35" stop-color="#f2d59b" stop-opacity=".14"/><stop offset="1" stop-color="#f2d59b" stop-opacity="0"/></radialGradient>
        <linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".7"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
        <mask id="reflect-mask"><rect x="0" y="470" width="1200" height="170" fill="url(#fade)"/></mask>
        <clipPath id="channel"><path d="M540 470H660L760 640H440Z"/></clipPath>
        <filter id="ripple" x="0" y="0" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.004 0.09" numOctaves="2" seed="3" result="n">
                <animate attributeName="baseFrequency" dur="9s" values="0.004 0.09;0.006 0.12;0.004 0.09" repeatCount="indefinite"/>
            </feTurbulence>
            <feDisplacementMap in="SourceGraphic" in2="n" scale="9"/>
        </filter>
    </defs>
    <rect x="-1400" y="-900" width="4000" height="1370" fill="url(#sky)"/>
    <g class="stars">${stars}</g>
    <g id="moon" class="moon">
        <circle r="120" fill="url(#halo)" class="moon-halo"/>
        <circle r="20" class="moon-disc"/>
    </g>
    <g class="trees">${cypress(-1)}${cypress(1)}</g>
    ${taj}
    <rect x="-1400" y="470" width="4000" height="170" fill="url(#water)"/>
    <path class="walk" d="M-1400 470H540L440 640H-1400Z M2600 470H660L760 640H2600Z"/>
    <g clip-path="url(#channel)">
        <rect x="400" y="470" width="400" height="170" fill="#0b1638"/>
        <g mask="url(#reflect-mask)" filter="url(#ripple)" class="reflection">
            <use href="#taj" transform="translate(0 940) scale(1 -1)"/>
            <use href="#moon" class="moon-reflect" transform="translate(0 940) scale(1 -1)"/>
        </g>
    </g>
    <path class="channel-edge" d="M540 470L440 640M660 470L760 640"/>
</svg>`;
}

module.exports = { tajSvg };
