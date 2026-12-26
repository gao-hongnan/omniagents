// Run from the app package so this skill can use the project's Playwright.
const { mkdir, writeFile } = require("node:fs/promises");
const { createRequire } = require("node:module");
const path = require("node:path");
const { parseArgs } = require("node:util");

function loadChromium() {
    const fromApp = createRequire(path.resolve("package.json"));
    for (const name of ["playwright", "@playwright/test"]) {
        try {
            fromApp.resolve(name);
        } catch (error) {
            if (error.code === "MODULE_NOT_FOUND") continue;
            throw error;
        }
        return fromApp(name).chromium;
    }
    throw new Error("Run from a package with playwright or @playwright/test, or use your browser tools.");
}

function measure(selectors) {
    const root = document.documentElement;
    const elements = Object.fromEntries(selectors.map(selector => {
        const boxes = [];
        for (const node of document.querySelectorAll(selector)) {
            const { x, y, width, height } = node.getBoundingClientRect();
            const style = getComputedStyle(node);
            if (!width || !height || style.visibility !== "visible") continue;
            const { color, backgroundColor, fontSize, fontWeight, rowGap, columnGap } = style;
            boxes.push({ x, y, width, height, color, backgroundColor, fontSize, fontWeight, rowGap, columnGap });
        }
        return [selector, boxes];
    }));
    return { clientWidth: root.clientWidth, scrollWidth: root.scrollWidth, elements };
}

async function main() {
    const { positionals, values } = parseArgs({
        allowPositionals: true,
        options: {
            ready: { type: "string" },
            inspect: { type: "string", multiple: true, default: [] },
            size: { type: "string", multiple: true },
        },
    });
    if (positionals.length !== 2) {
        throw new Error("Usage: node capture.cjs URL NEW_DIRECTORY [--ready CSS] [--inspect CSS] [--size WIDTHxHEIGHT]");
    }
    const [url, out] = positionals;
    if (!["http:", "https:", "file:"].includes(new URL(url).protocol)) {
        throw new Error("Use an HTTP, HTTPS or file URL.");
    }
    const sizes = values.size ?? ["320x800", "390x844", "768x1024", "1440x900"];
    const viewports = [...new Set(sizes)].map(size => {
        if (!/^[1-9]\d{0,3}x[1-9]\d{0,3}$/.test(size)) throw new Error(`Invalid viewport: ${size}`);
        const [width, height] = size.split("x").map(Number);
        return { width, height };
    });

    const chromium = loadChromium();
    const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
    try {
        await mkdir(out, { mode: 0o700 });
        const rows = [];
        for (const viewport of viewports) {
            const page = await browser.newPage({ viewport });
            const response = await page.goto(url);
            if (response && !response.ok()) throw new Error(`Page returned HTTP ${response.status()}`);
            if (values.ready) await page.locator(values.ready).waitFor({ state: "visible" });
            await page.evaluate(() => document.fonts.ready.then(() => true));
            const screenshot = `${viewport.width}x${viewport.height}.png`;
            const measurements = await page.evaluate(measure, values.inspect);
            await page.screenshot({ path: path.join(out, screenshot), scale: "css" });
            rows.push({ viewport, screenshot, ...measurements });
            await page.close();
        }
        const report = path.join(out, "measurements.json");
        await writeFile(report, JSON.stringify(rows, null, 2) + "\n");
        console.log(report);
    } finally {
        await browser.close();
    }
}

main().catch(error => {
    console.error(error.message);
    process.exitCode = 1;
});
