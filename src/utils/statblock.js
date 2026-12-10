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

export const CR_OPTIONS = [
    '0', '1/8', '1/4', '1/2',
    '1', '2', '3', '4', '5', '6', '7', '8', '9', '10',
    '11', '12', '13', '14', '15', '16', '17', '18', '19', '20',
    '21', '22', '23', '24', '25', '26', '27', '28', '29', '30'
];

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

export function crToProf(cr) {
    if (cr === null || cr === undefined || cr === '') return 2;
    const str = String(cr).trim();
    if (str === '1/8' || str === '1/4' || str === '1/2') return 2;
    const num = Number(str);
    if (!Number.isFinite(num) || num <= 4) return 2;
    if (num <= 8) return 3;
    if (num <= 12) return 4;
    if (num <= 16) return 5;
    if (num <= 20) return 6;
    if (num <= 24) return 7;
    if (num <= 28) return 8;
    return 9;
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
        key: 'pistol',
        label: 'Pistol',
        name: 'Semi-Auto Pistol',
        type: 'Ranged Weapon Attack',
        ability: 'dex',
        baseDice: '1d10',
        damageType: 'piercing',
        range: '40/120 ft.',
        desc: 'Reload (15 shots).'
    },
    {
        key: 'smg',
        label: 'SMG',
        name: 'Submachine Gun',
        type: 'Ranged Weapon Attack',
        ability: 'dex',
        baseDice: '2d4',
        damageType: 'piercing',
        range: '30/90 ft.',
        descTemplate: 'Burst Fire (10-ft cube, DC {dc} DEX save or take weapon damage).'
    },
    {
        key: 'shotgun',
        label: 'Shotgun',
        name: 'Pump Shotgun',
        type: 'Ranged Weapon Attack',
        ability: 'dex',
        baseDice: '2d8',
        damageType: 'piercing',
        range: '20/60 ft.',
        desc: 'Reload (6 shots).'
    },
    {
        key: 'rifle',
        label: 'Rifle',
        name: 'Assault Rifle',
        type: 'Ranged Weapon Attack',
        ability: 'dex',
        baseDice: '2d6',
        damageType: 'piercing',
        range: '80/240 ft.',
        descTemplate: 'Burst Fire (DC {dc} DEX); Reload (30 shots).'
    },
    {
        key: 'sniper',
        label: 'Sniper',
        name: 'Sniper Rifle',
        type: 'Ranged Weapon Attack',
        ability: 'dex',
        baseDice: '2d10',
        damageType: 'piercing',
        range: '150/600 ft.',
        desc: 'Heavy, Two-Handed, Reload (5 shots).'
    },
    {
        key: 'monoblade',
        label: 'Monoblade',
        name: 'Monoblade',
        type: 'Melee Weapon Attack',
        ability: 'finesse',
        baseDice: '1d8',
        damageType: 'slashing',
        range: '5 ft.',
        desc: 'Finesse.'
    },
    {
        key: 'knife',
        label: 'Knife',
        name: 'Combat Knife',
        type: 'Melee Weapon Attack',
        ability: 'finesse',
        baseDice: '1d4',
        damageType: 'piercing',
        range: '5 ft.',
        desc: 'Finesse, light.'
    },
    {
        key: 'grenade',
        label: 'Grenade',
        name: 'Frag Grenade',
        type: 'Action',
        ability: 'dex',
        noAttack: true,
        noDamageMod: true,
        baseDice: '3d6',
        damageType: 'piercing',
        range: '60 ft.',
        descTemplate: '15-ft radius; DC {dc} DEX save, half damage on success.'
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
        id: 'bandit',
        label: 'Bandit / Street Thug (CR 1/8)',
        shortLabel: 'Bandit',
        aliases: ['bandit', 'thug', 'scav', 'ganger', 'grunt', 'default'],
        defaultHP: 11,
        defaultAC: 12,
        statblock: {
            presetId: 'bandit',
            sizeType: 'Medium humanoid',
            cr: '1/8',
            prof: 2,
            speed: '30 ft.',
            acNote: 'kevlar jacket',
            hpFormula: '2d8+2',
            abilities: { str: 11, dex: 12, con: 12, int: 10, wis: 10, cha: 10 },
            saveProfs: [],
            skills: [],
            senses: '',
            resistances: '',
            languages: 'Common',
            traits: [],
            actions: [
                {
                    id: 'act_bandit_pistol',
                    name: 'Semi-Auto Pistol',
                    type: 'Ranged Weapon Attack',
                    toHit: 3,
                    range: '40/120 ft.',
                    damage: '1d10+1',
                    damageType: 'piercing',
                    desc: 'Reload (15 shots).'
                },
                {
                    id: 'act_bandit_knife',
                    name: 'Combat Knife',
                    type: 'Melee Weapon Attack',
                    toHit: 3,
                    range: '5 ft.',
                    damage: '1d4+1',
                    damageType: 'piercing',
                    desc: 'Finesse, light.'
                }
            ]
        }
    },
    {
        id: 'corp_guard',
        label: 'Corp Security (CR 1/2)',
        shortLabel: 'Corp Guard',
        aliases: ['corp', 'guard', 'security', 'trooper', 'militech', 'arasaka'],
        defaultHP: 22,
        defaultAC: 15,
        statblock: {
            presetId: 'corp_guard',
            sizeType: 'Medium humanoid',
            cr: '1/2',
            prof: 2,
            speed: '30 ft.',
            acNote: 'tactical vest',
            hpFormula: '4d8+4',
            abilities: { str: 13, dex: 14, con: 13, int: 10, wis: 12, cha: 10 },
            saveProfs: ['con'],
            skills: [{ name: 'Perception', bonus: 3 }],
            senses: '',
            resistances: '',
            languages: 'Common',
            traits: [
                {
                    id: 'tr_corp_comms',
                    name: 'Tactical Comms',
                    desc: 'Advantage on initiative and cannot be surprised while linked to squad tac-net.'
                }
            ],
            actions: [
                {
                    id: 'act_corp_smg',
                    name: 'Submachine Gun',
                    type: 'Ranged Weapon Attack',
                    toHit: 4,
                    range: '30/90 ft.',
                    damage: '2d4+2',
                    damageType: 'piercing',
                    desc: 'Burst Fire (10-ft cube, DC 12 DEX save).'
                },
                {
                    id: 'act_corp_baton',
                    name: 'Stun Baton',
                    type: 'Melee Weapon Attack',
                    toHit: 3,
                    range: '5 ft.',
                    damage: '1d6+1',
                    damageType: 'bludgeoning',
                    desc: 'Target makes DC 11 CON save or loses reactions until start of its next turn.'
                }
            ]
        }
    },
    {
        id: 'netrunner',
        label: 'Netrunner (CR 1)',
        shortLabel: 'Netrunner',
        aliases: ['netrunner', 'net', 'hacker', 'decker'],
        defaultHP: 27,
        defaultAC: 13,
        statblock: {
            presetId: 'netrunner',
            sizeType: 'Medium humanoid',
            cr: '1',
            prof: 2,
            speed: '30 ft.',
            acNote: 'weave coat',
            hpFormula: '6d8',
            abilities: { str: 9, dex: 14, con: 11, int: 16, wis: 12, cha: 12 },
            saveProfs: ['int', 'wis'],
            skills: [
                { name: 'Investigation', bonus: 5 },
                { name: 'Stealth', bonus: 4 }
            ],
            senses: '',
            resistances: '',
            languages: 'Common, Code',
            traits: [
                {
                    id: 'tr_net_deck',
                    name: 'Neural Cyberdeck',
                    desc: 'Quickhack Save DC 13, +5 to hit. Can target cyberware-equipped creatures within 60 ft.'
                }
            ],
            actions: [
                {
                    id: 'act_net_pistol',
                    name: 'Smart Pistol',
                    type: 'Ranged Weapon Attack',
                    toHit: 4,
                    range: '40/120 ft.',
                    damage: '1d10+2',
                    damageType: 'piercing',
                    desc: 'Smart-link ignores half cover.'
                },
                {
                    id: 'act_net_hack',
                    name: 'Short Circuit (Quickhack)',
                    type: 'Action',
                    toHit: null,
                    range: '60 ft.',
                    damage: '2d8',
                    damageType: 'lightning',
                    desc: 'DC 13 INT save, half damage on success. On fail, target has disadvantage on its next attack.'
                }
            ]
        }
    },
    {
        id: 'heavy',
        label: 'Heavy / Bruiser (CR 2)',
        shortLabel: 'Heavy',
        aliases: ['heavy', 'bruiser', 'enforcer', 'tank', 'brute'],
        defaultHP: 52,
        defaultAC: 16,
        statblock: {
            presetId: 'heavy',
            sizeType: 'Medium humanoid',
            cr: '2',
            prof: 2,
            speed: '30 ft.',
            acNote: 'subdermal plating',
            hpFormula: '7d8+21',
            abilities: { str: 17, dex: 10, con: 16, int: 8, wis: 10, cha: 9 },
            saveProfs: ['str', 'con'],
            skills: [
                { name: 'Athletics', bonus: 5 },
                { name: 'Intimidation', bonus: 1 }
            ],
            senses: '',
            resistances: '',
            languages: 'Common',
            traits: [
                {
                    id: 'tr_heavy_tough',
                    name: 'Chrome Toughness',
                    desc: 'Advantage on saving throws against being knocked prone or pushed.'
                }
            ],
            actions: [
                {
                    id: 'act_heavy_multi',
                    name: 'Multiattack',
                    type: 'Action',
                    toHit: null,
                    range: '',
                    damage: '',
                    damageType: '',
                    desc: 'Makes two melee attacks or one shotgun attack and one Gorilla Arms slam.'
                },
                {
                    id: 'act_heavy_shotgun',
                    name: 'Pump Shotgun',
                    type: 'Ranged Weapon Attack',
                    toHit: 2,
                    range: '20/60 ft.',
                    damage: '2d8',
                    damageType: 'piercing',
                    desc: 'Reload (6 shots).'
                },
                {
                    id: 'act_heavy_fists',
                    name: 'Gorilla Arms',
                    type: 'Melee Weapon Attack',
                    toHit: 5,
                    range: '5 ft.',
                    damage: '1d10+3',
                    damageType: 'bludgeoning',
                    desc: 'DC 13 STR save or pushed 10 ft.'
                }
            ]
        }
    },
    {
        id: 'sniper',
        label: 'Sniper / Recon (CR 2)',
        shortLabel: 'Sniper',
        aliases: ['sniper', 'recon', 'marksman', 'assassin', 'scout'],
        defaultHP: 33,
        defaultAC: 14,
        statblock: {
            presetId: 'sniper',
            sizeType: 'Medium humanoid',
            cr: '2',
            prof: 2,
            speed: '35 ft.',
            acNote: 'stealth rig',
            hpFormula: '6d8+6',
            abilities: { str: 10, dex: 16, con: 12, int: 12, wis: 15, cha: 10 },
            saveProfs: ['dex'],
            skills: [
                { name: 'Stealth', bonus: 5 },
                { name: 'Perception', bonus: 4 }
            ],
            senses: 'Darkvision 120 ft. (Cyberoptics)',
            resistances: '',
            languages: 'Common',
            traits: [
                {
                    id: 'tr_sniper_aim',
                    name: 'Steady Aim',
                    desc: 'If the sniper does not move on its turn, it gains advantage on its next ranged weapon attack.'
                }
            ],
            actions: [
                {
                    id: 'act_sniper_rifle',
                    name: 'Sniper Rifle',
                    type: 'Ranged Weapon Attack',
                    toHit: 5,
                    range: '150/600 ft.',
                    damage: '2d10+3',
                    damageType: 'piercing',
                    desc: 'Heavy, Two-Handed, Reload (5 shots).'
                },
                {
                    id: 'act_sniper_pistol',
                    name: 'Semi-Auto Pistol',
                    type: 'Ranged Weapon Attack',
                    toHit: 5,
                    range: '40/120 ft.',
                    damage: '1d10+3',
                    damageType: 'piercing',
                    desc: 'Reload (15 shots).'
                }
            ]
        }
    },
    {
        id: 'cyberpsycho',
        label: 'Cyberpsycho (CR 5)',
        shortLabel: 'Cyberpsycho',
        aliases: ['cyberpsycho', 'psycho', 'boss', 'solo'],
        defaultHP: 95,
        defaultAC: 17,
        statblock: {
            presetId: 'cyberpsycho',
            sizeType: 'Medium humanoid',
            cr: '5',
            prof: 3,
            speed: '40 ft.',
            acNote: 'armored frame',
            hpFormula: '10d10+40',
            abilities: { str: 18, dex: 16, con: 18, int: 10, wis: 8, cha: 12 },
            saveProfs: ['str', 'dex', 'con'],
            skills: [{ name: 'Athletics', bonus: 7 }],
            senses: 'Darkvision 60 ft.',
            resistances: 'bludgeoning, piercing, slashing from non-tech melee',
            languages: 'Common',
            traits: [
                {
                    id: 'tr_psycho_sandy',
                    name: 'Sandevistan Surge (1/Combat)',
                    desc: 'Takes one additional action and doubles movement speed until end of turn.'
                },
                {
                    id: 'tr_psycho_pain',
                    name: 'Pain Editor',
                    desc: 'Immune to frightened; advantage on saves against stunned.'
                }
            ],
            actions: [
                {
                    id: 'act_psycho_multi',
                    name: 'Multiattack',
                    type: 'Action',
                    toHit: null,
                    range: '',
                    damage: '',
                    damageType: '',
                    desc: 'Makes three Mantis Blade attacks, or two Heavy Pistol shots.'
                },
                {
                    id: 'act_psycho_blades',
                    name: 'Mantis Blades',
                    type: 'Melee Weapon Attack',
                    toHit: 7,
                    range: '5 ft.',
                    damage: '1d8+4',
                    damageType: 'slashing',
                    desc: 'Crit on 19-20.'
                },
                {
                    id: 'act_psycho_pistol',
                    name: 'Heavy Pistol',
                    type: 'Ranged Weapon Attack',
                    toHit: 6,
                    range: '40/120 ft.',
                    damage: '2d6+3',
                    damageType: 'piercing',
                    desc: 'Reload (8 shots).'
                }
            ]
        }
    },
    {
        id: 'drone',
        label: 'Combat Drone (CR 1/2)',
        shortLabel: 'Drone',
        aliases: ['drone', 'bot', 'turret', 'mech', 'construct'],
        defaultHP: 18,
        defaultAC: 14,
        statblock: {
            presetId: 'drone',
            sizeType: 'Small construct',
            cr: '1/2',
            prof: 2,
            speed: '0 ft., fly 40 ft. (hover)',
            acNote: 'carbon chassis',
            hpFormula: '4d6+4',
            abilities: { str: 8, dex: 16, con: 12, int: 6, wis: 12, cha: 3 },
            saveProfs: ['dex'],
            skills: [{ name: 'Perception', bonus: 3 }],
            senses: 'Darkvision 60 ft.',
            resistances: 'poison, psychic',
            languages: 'Understands operator commands',
            traits: [
                {
                    id: 'tr_drone_hover',
                    name: 'Hover & Optical Camo',
                    desc: 'Remains airborne if speed is reduced to 0. Advantage on Stealth while stationary.'
                }
            ],
            actions: [
                {
                    id: 'act_drone_smg',
                    name: 'Mounted SMG',
                    type: 'Ranged Weapon Attack',
                    toHit: 5,
                    range: '30/90 ft.',
                    damage: '2d4+3',
                    damageType: 'piercing',
                    desc: 'Burst Fire (10-ft cube, DC 13 DEX save).'
                }
            ]
        }
    }
];

export function getPresetById(id) {
    return STATBLOCK_PRESETS.find(p => p.id === id) || null;
}

export function findPresetByQuery(query) {
    const q = String(query || '').trim().toLowerCase();
    if (!q) return null;
    return (
        STATBLOCK_PRESETS.find(p => p.id === q) ||
        STATBLOCK_PRESETS.find(p => p.aliases.includes(q)) ||
        STATBLOCK_PRESETS.find(p =>
            p.id.startsWith(q) ||
            p.shortLabel.toLowerCase().startsWith(q) ||
            p.label.toLowerCase().includes(q) ||
            p.aliases.some(a => a.startsWith(q))
        ) ||
        null
    );
}

export function createDefaultStatblock() {
    const bandit = STATBLOCK_PRESETS[0].statblock;
    const cloned = deepClone(bandit);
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

    const cr = typeof raw.cr === 'string' && raw.cr.trim()
        ? raw.cr.trim()
        : (Number.isFinite(Number(raw.cr)) ? String(raw.cr) : defaults.cr);

    const profNum = Number(raw.prof);
    const prof = Number.isFinite(profNum) ? Math.min(9, Math.max(1, Math.round(profNum))) : crToProf(cr);

    const rawAbs = raw.abilities && typeof raw.abilities === 'object' ? raw.abilities : {};
    const abilities = {};
    ABILITIES.forEach(k => {
        abilities[k] = clampAbilityScore(rawAbs[k], defaults.abilities[k]);
    });

    return {
        presetId: typeof raw.presetId === 'string' ? raw.presetId : '',
        sizeType: typeof raw.sizeType === 'string' && raw.sizeType.trim() ? raw.sizeType : defaults.sizeType,
        cr,
        prof,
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
