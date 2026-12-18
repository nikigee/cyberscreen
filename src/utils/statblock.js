export const ABILITIES = ['str', 'dex', 'con', 'int', 'wis', 'cha'];

export const ABILITY_LABELS = {
    str: 'STR',
    dex: 'DEX',
    con: 'CON',
    int: 'INT',
    wis: 'WIS',
    cha: 'CHA'
};

export const ACTION_TYPES = [
    'Ranged Weapon Attack',
    'Melee Weapon Attack',
    'Action',
    'Bonus Action',
    'Reaction'
];

export const SKILLS_5E = {
    Acrobatics: 'dex',
    'Animal Handling': 'wis',
    Arcana: 'int',
    Athletics: 'str',
    Deception: 'cha',
    History: 'int',
    Insight: 'wis',
    Intimidation: 'cha',
    Investigation: 'int',
    Medicine: 'wis',
    Nature: 'int',
    Perception: 'wis',
    Performance: 'cha',
    Persuasion: 'cha',
    Religion: 'int',
    'Sleight of Hand': 'dex',
    Stealth: 'dex',
    Survival: 'wis'
};

export const TIER_OPTIONS = ['E', 'D', 'C', 'B', 'A', 'AA', 'S'];

const TIER_PROF_MAP = {
    E: 2,
    D: 2,
    C: 2,
    B: 3,
    A: 3,
    AA: 4,
    S: 6
};

export const TIER_XP_MAP = {
    E: 50,
    D: 100,
    C: 200,
    B: 450,
    A: 1100,
    AA: 2300,
    S: 11500
};

let uidCounter = 0;

export function makeItemId(prefix = 'sb') {
    uidCounter += 1;
    return `${prefix}_${Date.now().toString(36)}_${uidCounter.toString(36)}`;
}

function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
}

export function abilityMod(score) {
    if (score === '' || score === null || score === undefined) return 0;
    const n = Number(score);
    if (!Number.isFinite(n)) return 0;
    return Math.floor((n - 10) / 2);
}

export function tierToProf(tier) {
    const key = String(tier || '').trim().toUpperCase();
    return TIER_PROF_MAP[key] ?? 2;
}

export function tierToXp(tier) {
    const key = String(tier || '').trim().toUpperCase();
    return TIER_XP_MAP[key] ?? 50;
}

export function formatSigned(num) {
    const n = Number(num);
    if (!Number.isFinite(n) || n === 0) return '+0';
    return n > 0 ? `+${n}` : `${n}`;
}

export function buildD20Formula(mod) {
    const n = Number(mod);
    if (!Number.isFinite(n) || n === 0) return '1d20';
    return n > 0 ? `1d20+${n}` : `1d20-${Math.abs(n)}`;
}

export function formatDamageFormula(baseDice, mod) {
    const clean = String(baseDice || '').trim();
    if (!clean) return '';
    const n = Number(mod);
    if (!Number.isFinite(n) || n === 0) return clean;
    return n > 0 ? `${clean}+${n}` : `${clean}-${Math.abs(n)}`;
}

export function getSaveBonus(statblock, abilityKey) {
    const mod = abilityMod(statblock?.abilities?.[abilityKey] ?? 10);
    const prof = Number.isFinite(Number(statblock?.prof)) ? Number(statblock.prof) : 2;
    const isProf = Array.isArray(statblock?.saveProfs) && statblock.saveProfs.includes(abilityKey);
    return mod + (isProf ? prof : 0);
}

export function getPassivePerception(statblock) {
    const skills = Array.isArray(statblock?.skills) ? statblock.skills : [];
    const perc = skills.find(s => typeof s?.name === 'string' && s.name.trim().toLowerCase() === 'perception');
    if (perc && Number.isFinite(Number(perc.bonus))) {
        return 10 + Number(perc.bonus);
    }
    return 10 + abilityMod(statblock?.abilities?.wis ?? 10);
}

export const WEAPON_PRESETS = [
    {
        key: 'light_autopistol',
        label: 'Lt Pistol',
        name: 'Light Autopistol',
        type: 'Ranged Weapon Attack',
        ability: 'dex',
        noDamageMod: true,
        baseDice: '1d6+1',
        damageType: 'piercing',
        range: '40/120 ft.',
        desc: ''
    },
    {
        key: 'medium_autopistol',
        label: 'Med Pistol',
        name: 'Medium Autopistol',
        type: 'Ranged Weapon Attack',
        ability: 'dex',
        noDamageMod: true,
        baseDice: '2d6+1',
        damageType: 'piercing',
        range: '40/120 ft.',
        desc: ''
    },
    {
        key: 'heavy_autopistol',
        label: 'Hvy Pistol',
        name: 'Heavy Autopistol',
        type: 'Ranged Weapon Attack',
        ability: 'dex',
        noDamageMod: true,
        baseDice: '3d6',
        damageType: 'piercing',
        range: '40/120 ft.',
        desc: ''
    },
    {
        key: 'very_heavy_autopistol',
        label: 'VH Pistol',
        name: 'Very Heavy Autopistol',
        type: 'Ranged Weapon Attack',
        ability: 'dex',
        noDamageMod: true,
        baseDice: '4d6+1',
        damageType: 'piercing',
        range: '30/90 ft.',
        desc: ''
    },
    {
        key: 'light_smg',
        label: 'Lt SMG',
        name: 'Light SMG',
        type: 'Ranged Weapon Attack',
        ability: 'dex',
        noDamageMod: true,
        baseDice: '2d6+1',
        damageType: 'piercing',
        range: '30/90 ft.',
        desc: ''
    },
    {
        key: 'medium_smg',
        label: 'Med SMG',
        name: 'Medium SMG',
        type: 'Ranged Weapon Attack',
        ability: 'dex',
        noDamageMod: true,
        baseDice: '2d6+3',
        damageType: 'piercing',
        range: '30/90 ft.',
        desc: ''
    },
    {
        key: 'heavy_smg',
        label: 'Hvy SMG',
        name: 'Heavy SMG',
        type: 'Ranged Weapon Attack',
        ability: 'dex',
        noDamageMod: true,
        baseDice: '4d6+1',
        damageType: 'piercing',
        range: '30/90 ft.',
        desc: ''
    },
    {
        key: 'assault_rifle',
        label: 'Assault Rifle',
        name: 'Assault Rifle',
        type: 'Ranged Weapon Attack',
        ability: 'dex',
        noDamageMod: true,
        baseDice: '6d6+2',
        damageType: 'piercing',
        range: '80/240 ft.',
        desc: ''
    },
    {
        key: 'shotgun',
        label: 'Shotgun',
        name: 'Shotgun',
        type: 'Ranged Weapon Attack',
        ability: 'dex',
        noDamageMod: true,
        baseDice: '4d6',
        damageType: 'piercing',
        range: '20/60 ft.',
        desc: ''
    },
    {
        key: 'heavy_weapon',
        label: 'Heavy Wpn',
        name: 'Heavy Weapon',
        type: 'Ranged Weapon Attack',
        ability: 'dex',
        noDamageMod: true,
        baseDice: '4d10',
        damageType: 'piercing',
        range: '80/240 ft.',
        desc: 'Heavy, Two-Handed.'
    },
    {
        key: 'monoknife',
        label: 'Monoknife',
        name: 'Monoknife',
        type: 'Melee Weapon Attack',
        ability: 'finesse',
        noDamageMod: false,
        baseDice: '2d4',
        damageType: 'slashing',
        range: '5 ft.',
        desc: 'Finesse, light.'
    }
];

export function createWeaponAction(presetKey, statblock = null) {
    const abilities = statblock?.abilities || { str: 11, dex: 12, con: 12, int: 10, wis: 10, cha: 10 };
    const prof = Number.isFinite(Number(statblock?.prof)) ? Number(statblock.prof) : 2;

    if (presetKey === 'custom') {
        return {
            id: makeItemId('act'),
            name: 'New Action',
            type: 'Action',
            toHit: null,
            range: '',
            damage: '',
            damageType: '',
            desc: ''
        };
    }

    const def = WEAPON_PRESETS.find(w => w.key === presetKey);
    if (!def) {
        return createWeaponAction('custom', statblock);
    }

    let mod = 0;
    if (def.ability === 'finesse') {
        mod = Math.max(abilityMod(abilities.str), abilityMod(abilities.dex));
    } else if (def.ability) {
        mod = abilityMod(abilities[def.ability]);
    }

    const dc = 8 + prof + mod;
    const desc = def.descTemplate
        ? def.descTemplate.replace('{dc}', String(dc))
        : (def.desc || '');

    return {
        id: makeItemId('act'),
        name: def.name,
        type: def.type,
        toHit: def.noAttack ? null : mod + prof,
        range: def.range || '',
        damage: def.noDamageMod ? def.baseDice : formatDamageFormula(def.baseDice, mod),
        damageType: def.damageType || '',
        desc
    };
}

export const STATBLOCK_PRESETS = [
    {
        id: 'e',
        tier: 'E',
        label: 'E Tier — Street Thug / Door Guard (26 HP)',
        shortLabel: 'E Tier',
        aliases: ['e', 'tier-e', 'thug', 'bandit', 'guard', 'grunt', 'default'],
        defaultHP: 26,
        defaultAC: 12,
        statblock: {
            presetId: 'e',
            sizeType: 'Medium humanoid',
            tier: 'E',
            prof: 2,
            xpReward: 50,
            speed: '30 ft.',
            acNote: '',
            hpFormula: '',
            abilities: { str: 11, dex: 12, con: 14, int: 10, wis: 10, cha: 10 },
            saveProfs: [],
            skills: [],
            senses: '',
            resistances: '',
            languages: '',
            traits: [],
            actions: [
                {
                    id: 'act_tier_e_gun',
                    name: 'Light Autopistol',
                    type: 'Ranged Weapon Attack',
                    toHit: 3,
                    range: '40/120 ft.',
                    damage: '1d6+1',
                    damageType: 'piercing',
                    desc: ''
                }
            ]
        }
    },
    {
        id: 'd',
        tier: 'D',
        label: 'D Tier — Booster / Novice Solo (39 HP)',
        shortLabel: 'D Tier',
        aliases: ['d', 'tier-d', 'booster', 'novice', 'ganger', 'scav'],
        defaultHP: 39,
        defaultAC: 13,
        statblock: {
            presetId: 'd',
            sizeType: 'Medium humanoid',
            tier: 'D',
            prof: 2,
            xpReward: 100,
            speed: '30 ft.',
            acNote: '',
            hpFormula: '',
            abilities: { str: 12, dex: 14, con: 14, int: 10, wis: 10, cha: 10 },
            saveProfs: [],
            skills: [],
            senses: '',
            resistances: '',
            languages: '',
            traits: [],
            actions: [
                {
                    id: 'act_tier_d_gun',
                    name: 'Medium Autopistol',
                    type: 'Ranged Weapon Attack',
                    toHit: 4,
                    range: '40/120 ft.',
                    damage: '2d6+1',
                    damageType: 'piercing',
                    desc: ''
                }
            ]
        }
    },
    {
        id: 'c',
        tier: 'C',
        label: 'C Tier — Corp Guard / City Police (50 HP)',
        shortLabel: 'C Tier',
        aliases: ['c', 'tier-c', 'corp', 'police', 'ncpd', 'cop', 'solo'],
        defaultHP: 50,
        defaultAC: 14,
        statblock: {
            presetId: 'c',
            sizeType: 'Medium humanoid',
            tier: 'C',
            prof: 2,
            xpReward: 200,
            speed: '30 ft.',
            acNote: '',
            hpFormula: '',
            abilities: { str: 12, dex: 14, con: 14, int: 10, wis: 11, cha: 10 },
            saveProfs: [],
            skills: [],
            senses: '',
            resistances: '',
            languages: '',
            traits: [],
            actions: [
                {
                    id: 'act_tier_c_gun',
                    name: 'Medium SMG',
                    type: 'Ranged Weapon Attack',
                    toHit: 4,
                    range: '30/90 ft.',
                    damage: '2d6+3',
                    damageType: 'piercing',
                    desc: ''
                }
            ]
        }
    },
    {
        id: 'b',
        tier: 'B',
        label: 'B Tier — Corp Security / Bodyguard (65 HP)',
        shortLabel: 'B Tier',
        aliases: ['b', 'tier-b', 'security', 'bodyguard', 'trooper'],
        defaultHP: 65,
        defaultAC: 15,
        statblock: {
            presetId: 'b',
            sizeType: 'Medium humanoid',
            tier: 'B',
            prof: 3,
            xpReward: 450,
            speed: '30 ft.',
            acNote: '',
            hpFormula: '',
            abilities: { str: 14, dex: 16, con: 14, int: 10, wis: 12, cha: 10 },
            saveProfs: [],
            skills: [],
            senses: '',
            resistances: '',
            languages: '',
            traits: [],
            actions: [
                {
                    id: 'act_tier_b_gun',
                    name: 'Heavy SMG',
                    type: 'Ranged Weapon Attack',
                    toHit: 6,
                    range: '30/90 ft.',
                    damage: '4d6+1',
                    damageType: 'piercing',
                    desc: ''
                }
            ]
        }
    },
    {
        id: 'a',
        tier: 'A',
        label: 'A Tier — Military / SWAT / High Sec (80 HP)',
        shortLabel: 'A Tier',
        aliases: ['a', 'tier-a', 'military', 'swat', 'highsec'],
        defaultHP: 80,
        defaultAC: 16,
        statblock: {
            presetId: 'a',
            sizeType: 'Medium humanoid',
            tier: 'A',
            prof: 3,
            xpReward: 1100,
            speed: '30 ft.',
            acNote: '',
            hpFormula: '',
            abilities: { str: 14, dex: 16, con: 16, int: 11, wis: 12, cha: 10 },
            saveProfs: [],
            skills: [],
            senses: '',
            resistances: '',
            languages: '',
            traits: [],
            actions: [
                {
                    id: 'act_tier_a_gun',
                    name: 'Assault Rifle',
                    type: 'Ranged Weapon Attack',
                    toHit: 6,
                    range: '80/240 ft.',
                    damage: '6d6+2',
                    damageType: 'piercing',
                    desc: ''
                }
            ]
        }
    },
    {
        id: 'aa',
        tier: 'AA',
        label: 'AA Tier — Spec Ops / Elite / MaxTac (130 HP)',
        shortLabel: 'AA Tier',
        aliases: ['aa', 'tier-aa', 'specops', 'elite', 'maxtac'],
        defaultHP: 130,
        defaultAC: 18,
        statblock: {
            presetId: 'aa',
            sizeType: 'Medium humanoid',
            tier: 'AA',
            prof: 4,
            xpReward: 2300,
            speed: '35 ft.',
            acNote: '',
            hpFormula: '',
            abilities: { str: 16, dex: 18, con: 16, int: 12, wis: 14, cha: 12 },
            saveProfs: [],
            skills: [],
            senses: '',
            resistances: '',
            languages: '',
            traits: [],
            actions: [
                {
                    id: 'act_tier_aa_gun',
                    name: 'Assault Rifle',
                    type: 'Ranged Weapon Attack',
                    toHit: 8,
                    range: '80/240 ft.',
                    damage: '6d6+2',
                    damageType: 'piercing',
                    desc: ''
                }
            ]
        }
    },
    {
        id: 's',
        tier: 'S',
        label: 'S Tier — C208 / Metal Gear (500 HP)',
        shortLabel: 'S Tier',
        aliases: ['s', 'tier-s', 'c208', 'metalgear', 'metal gear', 'mech', 'boss'],
        defaultHP: 500,
        defaultAC: 20,
        statblock: {
            presetId: 's',
            sizeType: 'Huge construct',
            tier: 'S',
            prof: 6,
            xpReward: 11500,
            speed: '40 ft.',
            acNote: '',
            hpFormula: '',
            abilities: { str: 24, dex: 16, con: 24, int: 12, wis: 14, cha: 10 },
            saveProfs: [],
            skills: [],
            senses: '',
            resistances: '',
            languages: '',
            traits: [],
            actions: [
                {
                    id: 'act_tier_s_gun',
                    name: 'Heavy Weapon',
                    type: 'Ranged Weapon Attack',
                    toHit: 9,
                    range: '80/240 ft.',
                    damage: '4d10',
                    damageType: 'piercing',
                    desc: 'Heavy, Two-Handed.'
                }
            ]
        }
    }
];

export function getPresetById(id) {
    const key = String(id || '').trim().toLowerCase();
    return STATBLOCK_PRESETS.find(p => p.id === key) || null;
}

export function findPresetByQuery(query) {
    const q = String(query || '').trim().toLowerCase();
    if (!q) return null;
    return (
        STATBLOCK_PRESETS.find(p => p.id === q) ||
        STATBLOCK_PRESETS.find(p => p.aliases.includes(q)) ||
        STATBLOCK_PRESETS.find(p =>
            p.shortLabel.toLowerCase().startsWith(q) ||
            p.label.toLowerCase().includes(q) ||
            p.aliases.some(a => a.startsWith(q))
        ) ||
        null
    );
}

export function createDefaultStatblock() {
    const tierE = STATBLOCK_PRESETS[0].statblock;
    const cloned = deepClone(tierE);
    cloned.actions = cloned.actions.map(a => ({ ...a, id: makeItemId('act') }));
    cloned.traits = cloned.traits.map(t => ({ ...t, id: makeItemId('tr') }));
    return cloned;
}

function parseNullableNumber(val) {
    if (val === null || val === undefined || val === '') return null;
    const cleaned = typeof val === 'string' ? val.trim().replace(/^\+/, '') : val;
    if (cleaned === '') return null;
    const num = Number(cleaned);
    return Number.isFinite(num) ? Math.trunc(num) : null;
}

function clampAbilityScore(val, fallback) {
    const num = Number(val);
    if (!Number.isFinite(num)) return fallback;
    return Math.min(30, Math.max(1, Math.round(num)));
}

function normalizeSkills(rawSkills) {
    if (!rawSkills) return [];

    if (Array.isArray(rawSkills)) {
        const result = [];
        rawSkills.forEach(item => {
            if (typeof item === 'string') {
                const match = item.trim().match(/^(.+?)\s*([+-]\d+)$/);
                if (match) {
                    result.push({ name: match[1].trim(), bonus: Number(match[2]) });
                } else if (item.trim()) {
                    result.push({ name: item.trim(), bonus: 0 });
                }
            } else if (item && typeof item === 'object' && typeof item.name === 'string' && item.name.trim()) {
                const bonus = parseNullableNumber(item.bonus);
                result.push({ name: item.name.trim(), bonus: bonus ?? 0 });
            }
        });
        return result;
    }

    if (typeof rawSkills === 'object') {
        return Object.entries(rawSkills)
            .filter(([k]) => typeof k === 'string' && k.trim())
            .map(([name, val]) => ({
                name: name.trim(),
                bonus: parseNullableNumber(val) ?? 0
            }));
    }

    return [];
}

function normalizeSaveProfs(rawSaveProfs, rawSaves) {
    const set = new Set();
    if (Array.isArray(rawSaveProfs)) {
        rawSaveProfs.forEach(k => {
            const key = String(k || '').trim().toLowerCase().slice(0, 3);
            if (ABILITIES.includes(key)) set.add(key);
        });
    } else if (rawSaves && typeof rawSaves === 'object' && !Array.isArray(rawSaves)) {
        Object.keys(rawSaves).forEach(k => {
            const key = String(k || '').trim().toLowerCase().slice(0, 3);
            if (ABILITIES.includes(key)) set.add(key);
        });
    }
    return Array.from(set);
}

function normalizeTraits(rawTraits) {
    if (!Array.isArray(rawTraits)) return [];
    return rawTraits
        .filter(t => t && typeof t === 'object' && (typeof t.name === 'string' || typeof t.desc === 'string'))
        .map(t => ({
            id: typeof t.id === 'string' && t.id.trim() ? t.id.trim() : makeItemId('tr'),
            name: typeof t.name === 'string' ? t.name : '',
            desc: typeof t.desc === 'string' ? t.desc : ''
        }));
}

function normalizeActions(rawActions, fallbackActions) {
    if (!Array.isArray(rawActions)) return fallbackActions;
    return rawActions
        .filter(a => a && typeof a === 'object')
        .map(a => ({
            id: typeof a.id === 'string' && a.id.trim() ? a.id.trim() : makeItemId('act'),
            name: typeof a.name === 'string' ? a.name : 'Action',
            type: typeof a.type === 'string' && a.type.trim() ? a.type.trim() : 'Action',
            toHit: parseNullableNumber(a.toHit),
            range: typeof a.range === 'string' ? a.range : '',
            damage: typeof a.damage === 'string' ? a.damage.trim() : '',
            damageType: typeof a.damageType === 'string' ? a.damageType.trim() : '',
            desc: typeof a.desc === 'string' ? a.desc : ''
        }));
}

export function normalizeStatblock(raw) {
    const defaults = createDefaultStatblock();
    if (!raw || typeof raw !== 'object') {
        return defaults;
    }

    const rawTier = typeof raw.tier === 'string' && raw.tier.trim()
        ? raw.tier.trim().toUpperCase()
        : defaults.tier;

    const profNum = Number(raw.prof);
    const prof = Number.isFinite(profNum) ? Math.min(9, Math.max(1, Math.round(profNum))) : tierToProf(rawTier);

    const hasXpReward = raw.xpReward !== undefined && raw.xpReward !== null && raw.xpReward !== '';
    const xpRewardNum = Number(raw.xpReward);
    const xpReward = hasXpReward && Number.isFinite(xpRewardNum)
        ? Math.max(0, Math.round(xpRewardNum))
        : tierToXp(rawTier);

    const rawAbs = raw.abilities && typeof raw.abilities === 'object' ? raw.abilities : {};
    const abilities = {};
    ABILITIES.forEach(k => {
        abilities[k] = clampAbilityScore(rawAbs[k], defaults.abilities[k]);
    });

    return {
        presetId: typeof raw.presetId === 'string' && getPresetById(raw.presetId) ? raw.presetId.toLowerCase() : '',
        sizeType: typeof raw.sizeType === 'string' && raw.sizeType.trim() ? raw.sizeType : defaults.sizeType,
        tier: rawTier,
        prof,
        xpReward,
        speed: typeof raw.speed === 'string' && raw.speed.trim() ? raw.speed : defaults.speed,
        acNote: typeof raw.acNote === 'string' ? raw.acNote : '',
        hpFormula: typeof raw.hpFormula === 'string' ? raw.hpFormula : '',
        abilities,
        saveProfs: normalizeSaveProfs(raw.saveProfs, raw.saves),
        skills: normalizeSkills(raw.skills),
        senses: typeof raw.senses === 'string' ? raw.senses : '',
        resistances: typeof raw.resistances === 'string' ? raw.resistances : '',
        languages: typeof raw.languages === 'string' ? raw.languages : '',
        traits: normalizeTraits(raw.traits),
        actions: normalizeActions(raw.actions, defaults.actions)
    };
}

export function syncDexToInit(entity) {
    if (!entity || !entity.init || !entity.statblock) return;
    if (!entity.init.manual) {
        entity.init.score = abilityMod(entity.statblock.abilities.dex);
    }
}

export function applyPresetToEntity(entity, presetId, { syncVitals = true } = {}) {
    const preset = getPresetById(presetId);
    if (!entity || !preset) return null;

    const cloned = deepClone(preset.statblock);
    cloned.actions = cloned.actions.map(a => ({ ...a, id: makeItemId('act') }));
    cloned.traits = cloned.traits.map(t => ({ ...t, id: makeItemId('tr') }));
    entity.statblock = cloned;

    if (syncVitals) {
        const oldMax = Number(entity.maxHP) || 0;
        const oldCur = Number(entity.currentHP) || 0;
        const damageTaken = oldMax > 0 ? Math.max(0, oldMax - oldCur) : 0;

        entity.maxHP = preset.defaultHP;
        entity.currentHP = Math.max(0, preset.defaultHP - damageTaken);
        entity.ac = preset.defaultAC;
    }

    syncDexToInit(entity);
    return preset;
}

export function applyGeneratedStatblockToEntity(entity, rawPayload) {
    if (!entity || !rawPayload || typeof rawPayload !== 'object') return false;

    const source = rawPayload.statblock && typeof rawPayload.statblock === 'object'
        ? { ...rawPayload, ...rawPayload.statblock }
        : rawPayload;

    const normalized = normalizeStatblock({
        ...source,
        presetId: 'custom_ai'
    });

    entity.statblock = normalized;

    if (typeof source.name === 'string' && source.name.trim()) {
        entity.name = source.name.trim();
    }

    const nextMaxHP = Number(source.maxHP ?? source.hp);
    if (Number.isFinite(nextMaxHP) && nextMaxHP > 0) {
        const oldMax = Number(entity.maxHP) || 0;
        const oldCur = Number(entity.currentHP) || 0;
        const damageTaken = oldMax > 0 ? Math.max(0, oldMax - oldCur) : 0;
        const roundedMax = Math.round(nextMaxHP);
        entity.maxHP = roundedMax;
        entity.currentHP = Math.max(0, roundedMax - damageTaken);
    }

    const nextAC = Number(source.ac);
    if (Number.isFinite(nextAC) && nextAC >= 0) {
        entity.ac = Math.round(nextAC);
    }

    syncDexToInit(entity);
    return true;
}
