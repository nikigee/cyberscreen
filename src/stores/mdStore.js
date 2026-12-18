import { defineStore } from 'pinia';
import { reactive } from 'vue';

import { magicDice } from '@/assets/md_magicdie';
import { buildRollBreakdown } from '@/utils/consoleFormat';

let entrySeq = 0;

function makeEntryId(ts) {
    entrySeq += 1;
    return `${ts}-${entrySeq}`;
}

// Helper classes
class Entry {
    constructor(props = {}) {
        const now = Date.now();
        const timestamp = props.timestamp ?? (typeof props.id === 'number' ? props.id : now);
        const {
            id = makeEntryId(timestamp),
            content = '...',
            isDateMarker = false,
            kind = null,
            meta = null
        } = props;
        this.id = id;
        this.content = content;
        this.isDateMarker = isDateMarker;
        this.timestamp = timestamp;
        if (kind) this.kind = kind;
        if (meta) this.meta = meta;
    }
}

class Activity {
    constructor() {
        const storedLog = localStorage.getItem('cyberlog');
        if (storedLog) {
            try {
                const parsed = JSON.parse(storedLog);
                this.log = Array.isArray(parsed) ? parsed : [];
            } catch {
                this.log = [];
            }
        } else {
            this.log = [];
        }
    }

    _checkDate(timestamp) {
        const date = new Date(timestamp);

        if (this.log.length === 0) {
            this._writeDateMarker(date);
            return;
        }

        const lastEntry = this.log[this.log.length - 1];
        const rawLast = lastEntry.timestamp || lastEntry.id;
        const lastDate = new Date(typeof rawLast === 'string' ? parseInt(rawLast, 10) : rawLast);

        if (Number.isNaN(lastDate.getTime()) || date.toDateString() !== lastDate.toDateString()) {
            this._writeDateMarker(date);
        }
    }

    _writeDateMarker(date) {
        const day = date.getDate();
        let suffix = 'th';
        if (day % 10 === 1 && day !== 11) suffix = 'st';
        else if (day % 10 === 2 && day !== 12) suffix = 'nd';
        else if (day % 10 === 3 && day !== 13) suffix = 'rd';

        const month = date.toLocaleDateString('en-US', { month: 'long' });
        const year = date.getFullYear();

        const dateStr = `---- ${month} ${day}${suffix}, ${year} ----`;
        const markerTime = date.getTime() - 1;
        this.log.push(new Entry({
            content: dateStr,
            isDateMarker: true,
            id: `marker-${markerTime}-${++entrySeq}`,
            timestamp: markerTime
        }));
    }

    _persist() {
        try {
            localStorage.setItem('cyberlog', JSON.stringify(this.log));
        } catch (err) {
            console.error('Failed to persist cyberlog:', err);
        }
    }

    write(content, options = {}) {
        const opts = (options && typeof options === 'object') ? options : {};
        const now = Date.now();
        this._checkDate(now);
        this.log.push(new Entry({
            content,
            timestamp: now,
            kind: opts.kind || null,
            meta: opts.meta || null
        }));
        this._persist();
    }

    clear() {
        this.log = [];
        localStorage.removeItem('cyberlog');
    }

    write_obj(props = {}) {
        const now = props.timestamp || (typeof props.id === 'number' ? props.id : Date.now());
        this._checkDate(now);
        this.log.push(new Entry({ ...props, timestamp: now }));
        this._persist();
    }
}

// The store itself
export const useMagicDice = defineStore('md', () => {
    const md = reactive(magicDice);
    const cyberlog = reactive(new Activity());

    // Convenience quick roll function combining magicDice and consolidated console logging
    const roll = (input, options = {}) => {
        const opts = (options && typeof options === 'object') ? options : {};
        // Mute internal unproxied push so each roll is recorded once through Vue's reactive proxy
        const r = md.Dice.x(input, true);
        if (!r) return null;

        md.diceHistory.push(r);
        try {
            localStorage.setItem('last_roll', JSON.stringify(r));
        } catch {
            // ignore storage quota errors
        }

        if (!opts.silent) {
            const firstDie = r.verboseList?.[0];
            const isD20 = /^1?d20(?:\b|[+-]|\s|$)/i.test(String(input || '').trim());
            const shouldDetectCrit = Boolean(opts.detectCrit && isD20);
            const isCrit = shouldDetectCrit && firstDie === 20;
            const isFumble = shouldDetectCrit && firstDie === 1;

            const entityId = opts.entity?.id || opts.entityId || null;
            const entityName = opts.entity?.name || opts.entityName || null;
            const label = typeof opts.label === 'string' ? opts.label.trim() : '';
            const kind = opts.kind || 'roll';
            const breakdown = buildRollBreakdown(r);

            const prefixParts = [];
            if (entityName) {
                prefixParts.push(entityId ? `${entityName} (${entityId})` : entityName);
            }
            if (label) {
                prefixParts.push(label);
            }
            const prefix = prefixParts.length > 0 ? `${prefixParts.join(' · ')}: ` : 'rolled ';
            const breakdownText = breakdown ? ` (${breakdown})` : '';
            const critText = isCrit ? ' CRIT!' : (isFumble ? ' FUMBLE!' : '');
            const plainContent = `${prefix}${r.dice} -> ${r.total}${breakdownText}${critText}`;

            cyberlog.write(plainContent, {
                kind,
                meta: {
                    entityId,
                    entityName,
                    label,
                    dice: r.dice,
                    breakdown,
                    total: r.total,
                    isCrit,
                    isFumble
                }
            });
        }

        return r;
    };

    return { md, cyberlog, roll };
});
