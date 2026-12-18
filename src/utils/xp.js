/**
 * 2024 D&D (5.5e) Character Advancement XP thresholds (Levels 1–20).
 * Index `level - 1` holds the cumulative total XP required to reach `level`.
 */
export const XP_THRESHOLDS = [
    0,      // Level 1
    300,    // Level 2
    900,    // Level 3
    2700,   // Level 4
    6500,   // Level 5
    14000,  // Level 6
    23000,  // Level 7
    34000,  // Level 8
    48000,  // Level 9
    64000,  // Level 10
    85000,  // Level 11
    100000, // Level 12
    120000, // Level 13
    140000, // Level 14
    165000, // Level 15
    195000, // Level 16
    225000, // Level 17
    265000, // Level 18
    305000, // Level 19
    355000  // Level 20
];

export const MAX_LEVEL = XP_THRESHOLDS.length;

export function normalizeXp(raw) {
    if (raw === '' || raw === null || raw === undefined) return 0;
    const num = Number(raw);
    if (!Number.isFinite(num)) return 0;
    return Math.max(0, Math.round(num));
}

export function getXpProgress(rawXp) {
    const xp = normalizeXp(rawXp);

    let level = 1;
    for (let i = XP_THRESHOLDS.length - 1; i >= 0; i--) {
        if (xp >= XP_THRESHOLDS[i]) {
            level = i + 1;
            break;
        }
    }

    const isMaxLevel = level >= MAX_LEVEL;
    const currentFloor = XP_THRESHOLDS[level - 1];
    const nextThreshold = isMaxLevel ? null : XP_THRESHOLDS[level];

    if (isMaxLevel) {
        return {
            xp,
            level,
            isMaxLevel: true,
            currentFloor,
            nextThreshold: null,
            intoLevel: xp - currentFloor,
            levelSpan: 0,
            remaining: 0,
            percent: 100
        };
    }

    const levelSpan = nextThreshold - currentFloor;
    const intoLevel = Math.max(0, xp - currentFloor);
    const remaining = Math.max(0, nextThreshold - xp);
    const percent = levelSpan > 0
        ? Math.min(100, Math.max(0, (intoLevel / levelSpan) * 100))
        : 0;

    return {
        xp,
        level,
        isMaxLevel: false,
        currentFloor,
        nextThreshold,
        intoLevel,
        levelSpan,
        remaining,
        percent
    };
}

export function formatXp(value) {
    return normalizeXp(value).toLocaleString('en-US');
}
