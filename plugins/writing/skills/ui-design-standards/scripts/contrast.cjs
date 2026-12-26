// WCAG 2.2 relative luminance for two opaque sRGB colors.
// https://www.w3.org/TR/WCAG22/#dfn-relative-luminance
const colors = process.argv.slice(2);
if (colors.length !== 2 || !colors.every(c => /^#(?:[\da-f]{3}|[\da-f]{6})$/i.test(c))) {
    console.error("Provide two opaque hex colors, e.g. node contrast.cjs '#777' '#fff'");
    process.exit(1);
}

function luminance(hex) {
    const digits = hex.length === 4 ? hex.slice(1).replace(/./g, "$&$&") : hex.slice(1);
    const [r, g, b] = digits.match(/../g).map(pair => {
        const v = parseInt(pair, 16) / 255;
        return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

const [dark, light] = colors.map(luminance).sort((a, b) => a - b);
const ratio = (light + 0.05) / (dark + 0.05);
console.log(JSON.stringify({ colors, ratio, normalTextAA: ratio >= 4.5, largeTextAA: ratio >= 3 }));
