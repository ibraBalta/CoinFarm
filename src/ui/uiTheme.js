export const UI_FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
export const MONO_FONT = 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace';

export const TEXT_PAD = { x: 3, y: 2 };
export const CRISP_SHADOW = { offsetX: 0, offsetY: 1, color: '#000000', blur: 0, fill: true };

export function isTouchDeviceType(deviceType) {
    return deviceType === 'mobile' || deviceType === 'tablet';
}

export function getSafeAreaInsets(scene = null) {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
        return { top: 0, right: 0, bottom: 0, left: 0 };
    }

    const probe = document.getElementById('safe-area-probe');
    const probeStyle = probe ? window.getComputedStyle(probe) : null;
    const rootStyle = window.getComputedStyle(document.documentElement);

    const readSide = (paddingProp, customProp) => {
        if (probeStyle) {
            const pVal = parseFloat(probeStyle[paddingProp]);
            if (Number.isFinite(pVal) && pVal > 0) return pVal;
        }
        const cVal = parseFloat(rootStyle.getPropertyValue(customProp));
        return Number.isFinite(cVal) && cVal > 0 ? cVal : 0;
    };

    let scale = 1;
    if (scene?.scale?.displaySize?.width && scene?.scale?.gameSize?.width) {
        scale = scene.scale.displaySize.width / scene.scale.gameSize.width;
    }
    const inv = scale > 0.25 ? 1 / scale : 1;

    return {
        top: Math.round(readSide('paddingTop', '--safe-top') * inv),
        right: Math.round(readSide('paddingRight', '--safe-right') * inv),
        bottom: Math.round(readSide('paddingBottom', '--safe-bottom') * inv),
        left: Math.round(readSide('paddingLeft', '--safe-left') * inv)
    };
}

export function getTextResolution(scene = null) {
    const dpr = typeof window !== 'undefined' ? (window.devicePixelRatio || 1) : 1;
    let displayScale = 1;

    if (scene?.scale?.displaySize && scene?.scale?.gameSize?.width) {
        displayScale = scene.scale.displaySize.width / scene.scale.gameSize.width;
    } else if (typeof window !== 'undefined') {
        displayScale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
    }

    const effectiveRatio = Math.max(dpr, dpr * displayScale);
    if (dpr <= 1 && effectiveRatio < 1.75) return 2;
    return effectiveRatio >= 1.75 ? 3 : 2;
}

export function applyTextResolution(textObj, resolution) {
    if (!textObj?.active || !textObj.style) return;
    if (textObj.style.resolution !== resolution) {
        textObj.setResolution(resolution);
    }
}

export function fitTextToWidth(textObj, maxWidth, baseFontSize, minFontSize = 10) {
    if (!textObj?.active) return 1;
    const base = Math.round(baseFontSize);
    const minSize = Math.max(8, Math.round(minFontSize));

    textObj.setScale(1);
    const currentSize = parseInt(textObj.style?.fontSize, 10);
    if (currentSize !== base) {
        textObj.setFontSize(`${base}px`);
    }

    if (textObj.width <= maxWidth) return 1;

    let size = Math.max(minSize, Math.floor(base * (maxWidth / Math.max(1, textObj.width))));
    textObj.setFontSize(`${size}px`);

    while (textObj.width > maxWidth && size > minSize) {
        size -= 1;
        textObj.setFontSize(`${size}px`);
    }

    if (textObj.width > maxWidth && textObj.width > 0) {
        const scale = maxWidth / textObj.width;
        textObj.setScale(scale);
        return scale;
    }
    return 1;
}

export function formatRunTime(ms) {
    if (ms === null || ms === undefined || !Number.isFinite(ms)) {
        return '--.-- s';
    }
    return `${(ms / 1000).toFixed(2)} s`;
}

export function formatGold(value) {
    if (!Number.isFinite(value)) return '0';
    const rounded = Math.round(value * 10) / 10;
    const raw = Number.isInteger(rounded) ? `${rounded}` : rounded.toFixed(1);
    const [intPart, decPart] = raw.split('.');
    const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    return decPart !== undefined ? `${formattedInt}.${decPart}` : formattedInt;
}

export function formatRate(value) {
    if (!Number.isFinite(value) || value <= 0) return '0';
    if (value < 10) return (Math.round(value * 10) / 10).toString();
    return formatGold(Math.round(value));
}