export const LOG_KINDS = {
    dmg: { tag: 'DMG', variant: 'tag-crimson-solid' },
    heal: { tag: 'HEAL', variant: 'tag-cyan-solid' },
    roll: { tag: 'ROLL', variant: 'tag-cyan-outline' },
    init: { tag: 'INIT', variant: 'tag-cyan-outline' },
    stat: { tag: 'STAT', variant: 'tag-muted' },
    xp: { tag: 'XP', variant: 'tag-muted' },
    note: { tag: 'NOTE', variant: 'tag-muted' },
    save: { tag: 'SAVE', variant: 'tag-cyan-outline' },
    ai: { tag: 'AI', variant: 'tag-cyan-solid' },
    log: { tag: 'LOG', variant: 'tag-white-solid' },
    warn: { tag: 'WARN', variant: 'tag-crimson-outline' },
    error: { tag: 'ERR', variant: 'tag-crimson-solid' },
    sys: { tag: 'SYS', variant: 'tag-muted' }
};

const NON_ENTITY_PARENS = new Set([
    's', 'all', 'hp', 'ac', 'cr', 'true', 'false', 'max', 'min',
    'fire', 'cold', 'acid', 'force', 'notes', 'note', 'info', 'warn', 'error'
]);

export function getKindMeta(kind) {
    return LOG_KINDS[kind] || LOG_KINDS.sys;
}

export function classifyEntry(entry) {
    if (entry?.kind && LOG_KINDS[entry.kind]) {
        return entry.kind;
    }

    const text = String(entry?.content || '').trim();
    if (!text) return 'sys';

    if (/^\[error\]/i.test(text)) return 'error';
    if (/^\[warn\]/i.test(text)) return 'warn';
    if (/^\[AI\]/i.test(text)) return 'ai';
    if (/^\[LOG\]/i.test(text)) return 'log';
    if (/\b(CRIT|FUMBLE)\b!?/.test(text)) return 'roll';
    if (/\brolled initiative\b|\binitiative\b.*->/i.test(text)) return 'init';
    if (/\bstatblock\b/i.test(text)) return 'stat';
    if (/\bLEVEL UP\b|(?:[+-]\d[\d,]*|\bSET\s+\d[\d,]*)\s+XP\b/i.test(text)) return 'xp';
    if (/\bnote\s*=>|\bnote\(s\)\s+cleared\b/i.test(text)) return 'note';
    if (/\bdealt\s+\d+\s+damage\b|\bhp:\s*-?\d+\s*->\s*-?\d+\s*\(-\d+\)/i.test(text)) return 'dmg';
    if (/\bfully healed\b|\bhealed\b.+\bby\b|\bhp:\s*-?\d+\s*->\s*-?\d+\s*\(\+?\d+\)/i.test(text)) return 'heal';
    if (/^rolled\s+|\brolls\s+/i.test(text)) return 'roll';
    if (/^(Saved|Updated|Overwrote|Loaded|Renamed|Deleted|Exported|Imported)\s+.*encounter/i.test(text)) return 'save';

    return 'sys';
}

export function stripLeadingPrefix(content, kind) {
    const raw = String(content ?? '');
    if (kind === 'error') return raw.replace(/^\[error\]\s*/i, '');
    if (kind === 'warn') return raw.replace(/^\[warn\]\s*/i, '');
    if (kind === 'ai') return raw.replace(/^\[AI\]\s*/i, '');
    if (kind === 'log') return raw.replace(/^\[LOG\]\s*/i, '');
    return raw;
}

function parseTimestamp(rawTs) {
    if (typeof rawTs === 'number' && Number.isFinite(rawTs)) return rawTs;
    if (typeof rawTs === 'string') {
        const leading = parseInt(rawTs, 10);
        if (Number.isFinite(leading) && leading > 1e11) return leading;
    }
    return null;
}

export function formatConsoleTime(ts) {
    const num = parseTimestamp(ts);
    if (!num) return '--:--';
    const d = new Date(num);
    if (Number.isNaN(d.getTime())) return '--:--';
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return `${hh}:${mm}`;
}

export function formatFullTimestamp(ts) {
    const num = parseTimestamp(ts);
    if (!num) return '';
    const d = new Date(num);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        second: '2-digit',
        hour12: true
    });
}

export function formatDateDivider(content) {
    const cleaned = String(content || '')
        .replace(/^-+\s*/, '')
        .replace(/\s*-+$/, '')
        .trim();
    return cleaned.toUpperCase();
}

export function buildRollBreakdown(rollObj) {
    if (!rollObj) return '';
    const comp = rollObj.compText !== undefined && rollObj.compText !== null
        ? String(rollObj.compText).trim()
        : '';
    const totalStr = rollObj.total !== undefined && rollObj.total !== null
        ? String(rollObj.total).trim()
        : '';

    if (comp && comp !== totalStr) {
        return comp;
    }
    if (Array.isArray(rollObj.verboseList) && rollObj.verboseList.length > 1) {
        return rollObj.verboseList.join('+');
    }
    return '';
}

function looksLikeEntityId(id, hasEntity) {
    if (!id) return false;
    if (typeof hasEntity === 'function' && hasEntity(id)) return true;
    if (NON_ENTITY_PARENS.has(id.toLowerCase())) return false;
    return /^[a-z0-9_]{2,6}$/.test(id) && !/^\d+$/.test(id);
}

/**
 * Safely splits plain/legacy console text into typed render segments (never uses HTML).
 * Supported segment types:
 * - { type: 'text', text }
 * - { type: 'entity', name, id }
 * - { type: 'dice', formula }
 * - { type: 'arrow', text: '→' }
 * - { type: 'delta-neg', text }
 * - { type: 'delta-pos', text }
 * - { type: 'badge-crit', text: 'CRIT' }
 * - { type: 'badge-fumble', text: 'FUMBLE' }
 * - { type: 'badge-down', text: 'NEUTRALIZED' }
 */
export function tokenizeLegacyContent(rawText, hasEntity = null) {
    const text = String(rawText ?? '');
    if (!text) return [];

    // Combined matcher in priority order
    const pattern = /([A-Za-z0-9][A-Za-z0-9 _.'-]{0,28}?)\s+\(([a-z0-9_]{2,8})\)|\b(CRIT|FUMBLE|NEUTRALIZED)\b!?|\b(\d*d\d+(?:[+-]\d+)?)\b|(->|=>)|(\([+-]\d+\))/g;

    const tokens = [];
    let lastIndex = 0;
    let match;

    while ((match = pattern.exec(text)) !== null) {
        const start = match.index;
        const full = match[0];

        if (match[1] !== undefined && match[2] !== undefined) {
            const name = match[1].trim();
            const id = match[2];
            if (!name || !looksLikeEntityId(id, hasEntity)) {
                // Not an entity reference — keep advancing past just the opening match safely
                if (start > lastIndex) {
                    tokens.push({ type: 'text', text: text.slice(lastIndex, start) });
                }
                tokens.push({ type: 'text', text: full });
                lastIndex = pattern.lastIndex;
                continue;
            }
            if (start > lastIndex) {
                tokens.push({ type: 'text', text: text.slice(lastIndex, start) });
            }
            tokens.push({ type: 'entity', name, id });
            lastIndex = pattern.lastIndex;
            continue;
        }

        if (start > lastIndex) {
            tokens.push({ type: 'text', text: text.slice(lastIndex, start) });
        }

        if (match[3] !== undefined) {
            const upper = match[3].replace(/!$/, '').toUpperCase();
            if (upper === 'CRIT') {
                tokens.push({ type: 'badge-crit', text: 'CRIT' });
            } else if (upper === 'FUMBLE') {
                tokens.push({ type: 'badge-fumble', text: 'FUMBLE' });
            } else {
                tokens.push({ type: 'badge-down', text: 'NEUTRALIZED' });
            }
        } else if (match[4] !== undefined) {
            tokens.push({ type: 'dice', formula: match[4] });
        } else if (match[5] !== undefined) {
            tokens.push({ type: 'arrow', text: '→' });
        } else if (match[6] !== undefined) {
            const inner = match[6].slice(1, -1);
            tokens.push({
                type: inner.startsWith('-') ? 'delta-neg' : 'delta-pos',
                text: inner
            });
        }

        lastIndex = pattern.lastIndex;
    }

    if (lastIndex < text.length) {
        tokens.push({ type: 'text', text: text.slice(lastIndex) });
    }

    return tokens;
}
