import { ref, computed, watch, getCurrentInstance } from 'vue';
import { defineStore } from 'pinia';
import { useAIStore } from '@/stores/datafort';
import { useMagicDice } from './mdStore';
import { useSaveStore } from '@/stores/saveStore';
import { useStatblockUiStore } from '@/stores/statblockUiStore';
import { useBootStore } from '@/stores/bootStore';
import {
    abilityMod,
    createDefaultStatblock,
    normalizeStatblock,
    applyPresetToEntity,
    applyGeneratedStatblockToEntity,
    findPresetByQuery,
    syncDexToInit,
    STATBLOCK_PRESETS
} from '@/utils/statblock';
import { normalizeXp, getXpProgress, formatXp } from '@/utils/xp';
import * as bootstrap from 'bootstrap'; // Import Bootstrap JS

const COMMAND_DEFS = {
    help: { desc: 'Show available commands' },
    entity: {
        desc: 'Manage entities',
        sub: {
            add: { desc: 'Add entity: entity add "name" hp ac count' },
            remove: { desc: 'Remove entity: entity remove [id|all]' }
        }
    },
    enemy: { alias: 'entity' },
    en: { alias: 'entity' },
    roll: { desc: 'Roll dice: roll 1d20+5' },
    log: {
        desc: 'Manage log',
        sub: {
            clear: { desc: 'Clear log' },
            export: { desc: 'Export log to .log file' }
        }
    },
    ai: {
        desc: 'AI commands',
        sub: {
            prompt: { desc: 'Send AI prompt: ai prompt "text" [smart=true/false]' }
        }
    },
    save: { desc: 'Save encounter: save "name"' },
    load: { desc: 'Load encounter: load "name"' },
    xp: {
        desc: 'Award/set XP for all friendlies: xp [+300|-100|set 2700|all +300]',
        sub: {
            all: { desc: 'Apply XP to all friendlies: xp all +300' },
            set: { desc: 'Set exact XP for all friendlies: xp set 2700' }
        }
    },
    exp: { alias: 'xp' },
    clear: {
        desc: 'Clear hostiles from board (or "clear all" to include friendlies)',
        sub: {
            all: { desc: 'Clear all entities including friendlies' }
        }
    },
    reboot: { desc: 'Replay HADES boot sequence' },
    boot: { alias: 'reboot' }
};

const ENTITY_CMDS = {
    max: { desc: 'Heal fully' },
    heal: { alias: 'max' },
    friendly: { desc: 'Toggle friendly' },
    notes: { desc: 'Add/clear notes: notes [text|clear]' },
    note: { alias: 'notes' },
    inv: { desc: 'Add/clear inventory: inv [text|clear]' },
    weapon: { alias: 'inv' },
    copy: { desc: 'Copy entity: copy [times]' },
    cp: { alias: 'copy' },
    remove: { desc: 'Remove entity' },
    delete: { alias: 'remove' },
    rm: { alias: 'remove' },
    roll: { desc: 'Roll dice: roll "dice"' },
    init: { desc: 'Set initiative: init [score]' },
    initiative: { alias: 'init' },
    edit: { desc: 'Open edit modal' },
    stats: { desc: 'Open statblock or apply preset: stats [preset]' },
    statblock: { alias: 'stats' },
    sb: { alias: 'stats' },
    xp: { desc: 'Add/subtract/set XP: xp [+300|-100|set 2700]' },
    exp: { alias: 'xp' }
};

export const useCommandStore = defineStore('command', () => {
    const ai = useAIStore();
    const { md, cyberlog, roll } = useMagicDice();
    const saveStore = useSaveStore();
    const statblockUi = useStatblockUiStore();
    const bootStore = useBootStore();

    class Entity {
        constructor(props = {}) {
            this.id = props.id || '';
            this.name = props.name || 'Entity';
            this.maxHP = Number(props.maxHP ?? 30);
            this.currentHP = Number(props.currentHP ?? this.maxHP);
            this.ac = Number(props.ac ?? 10);
            this.notes = Array.isArray(props.notes) ? props.notes : [];
            this.inv = Array.isArray(props.inv) ? props.inv : [];
            this.statblock = normalizeStatblock(props.statblock);

            const dexMod = abilityMod(this.statblock.abilities.dex);
            const hasInit = props.init && typeof props.init === 'object';
            const initV = hasInit && Number.isFinite(Number(props.init.v)) ? Number(props.init.v) : 0;
            const initScore = hasInit && Number.isFinite(Number(props.init.score)) ? Number(props.init.score) : dexMod;
            const initManual = hasInit && typeof props.init.manual === 'boolean'
                ? props.init.manual
                : (hasInit && !props.statblock && initScore !== dexMod);

            this.init = { v: initV, score: initScore, manual: initManual };
            this.xp = normalizeXp(props.xp);
            this.friendly = !!props.friendly;
        }
    }

    function loadEntities() {
        let en;
        const storedEntities = localStorage.getItem('saved_entities');
        if (storedEntities) {
            const arr = JSON.parse(storedEntities);
            en = new Map(arr.map(([k, v]) => [k, new Entity(v)]));
        } else {
            en = new Map();
        }
        return en;
    }

    // Reactive state for hostiles
    const entities = ref(loadEntities());
    const editEntityID = ref('');

    const sortedEntities = computed(() => {
        return Array.from(entities.value.values()).sort((a, b) => {
            if (b.init.v !== a.init.v) return b.init.v - a.init.v;
            return b.init.score - a.init.score;
        });
    });

    const turnIndex = ref(0);

    watch(sortedEntities, (newVal) => {
        if (newVal.length === 0) {
            turnIndex.value = 0;
        } else if (turnIndex.value >= newVal.length) {
            turnIndex.value = Math.max(0, newVal.length - 1);
        }
    }, { deep: true });

    const nextTurn = () => {
        if (sortedEntities.value.length > 0) {
            turnIndex.value = (turnIndex.value + 1) % sortedEntities.value.length;
        }
    };

    const prevTurn = () => {
        if (sortedEntities.value.length > 0) {
            turnIndex.value = (turnIndex.value - 1 + sortedEntities.value.length) % sortedEntities.value.length;
        }
    };

    const resetTurn = () => {
        turnIndex.value = 0;
    };

    const turnEntityId = computed(() => {
        if (sortedEntities.value.length > 0 && turnIndex.value >= 0 && turnIndex.value < sortedEntities.value.length) {
            return sortedEntities.value[turnIndex.value].id;
        }
        return null;
    });

    // Reactive state for new hostile input
    const command = ref('');
    const commandHistory = ref([]);
    const historyIndex = ref(-1);

    const getTokens = (str) => {
        const regex = /(?:[^\s"]+|"[^"]*")+/g;
        const matches = str.match(regex);
        if (!matches) return [];

        const endsWithSpace = str.endsWith(' ');
        const tokens = matches.map(arg => arg.replace(/"/g, ''));
        if (endsWithSpace) tokens.push('');
        return tokens;
    };

    const currentSuggestions = computed(() => {
        if (!command.value.trim() && !command.value.endsWith(' ')) return [];

        // Special handling for `load` and `save` encounter name autofill (supports spaces & quotes)
        const saveLoadMatch = command.value.match(/^(load|save)\s+(.*)$/i);
        if (saveLoadMatch) {
            const cmd = saveLoadMatch[1].toLowerCase();
            const rawArg = saveLoadMatch[2];
            const query = rawArg.replace(/^"+|"+$/g, '').trim().toLowerCase();

            // Hide dropdown once the user has completed a quoted exact match
            if (/^"[^"]+"\s*$/.test(rawArg) && saveStore.saves.some(s => s.name.toLowerCase() === query)) {
                return [];
            }

            const matching = saveStore.saves
                .filter(s => !query || s.name.toLowerCase().includes(query))
                .sort((a, b) => {
                    if (!query) return 0;
                    const aStarts = a.name.toLowerCase().startsWith(query) ? 0 : 1;
                    const bStarts = b.name.toLowerCase().startsWith(query) ? 0 : 1;
                    return aStarts - bStarts;
                });

            return matching.map(save => ({
                text: `"${save.name}"`,
                description: cmd === 'save'
                    ? `Overwrite · ${saveStore.getSaveSummary(save)}`
                    : saveStore.getSaveSummary(save),
                fullCommand: `${cmd} "${save.name}"`
            }));
        }

        const tokens = getTokens(command.value);
        if (tokens.length === 0) return [];

        const lastToken = tokens[tokens.length - 1].toLowerCase();
        const isFirstToken = tokens.length === 1;
        let suggestions = [];

        if (isFirstToken) {
            Object.entries(COMMAND_DEFS).forEach(([key, val]) => {
                if (!val.alias && key.startsWith(lastToken)) {
                    suggestions.push({ text: key, description: val.desc });
                }
            });

            const prefixParts = lastToken.split(',');
            const currentPart = prefixParts.pop();
            const prefix = prefixParts.length > 0 ? prefixParts.join(',') + ',' : '';

            entities.value.forEach((entity, id) => {
                if (id.toLowerCase().startsWith(currentPart)) {
                    suggestions.push({ text: prefix + id, description: `Entity: ${entity.name}` });
                }
            });
        } else {
            const firstToken = tokens[0].toLowerCase();
            const baseCmd = COMMAND_DEFS[firstToken]?.alias ? COMMAND_DEFS[COMMAND_DEFS[firstToken].alias] : COMMAND_DEFS[firstToken];

            if (baseCmd && baseCmd.sub && tokens.length === 2) {
                Object.entries(baseCmd.sub).forEach(([key, val]) => {
                    if (!val.alias && key.startsWith(lastToken)) {
                        suggestions.push({ text: key, description: val.desc });
                    }
                });
            }

            const isEntitySelection = firstToken.split(',').every(id => entities.value.has(id.trim()));
            if (isEntitySelection && tokens.length === 2) {
                Object.entries(ENTITY_CMDS).forEach(([key, val]) => {
                    if (!val.alias && key.startsWith(lastToken)) {
                        suggestions.push({ text: key, description: val.desc });
                    }
                });
            }

            if (isEntitySelection && tokens.length === 3 && ['stats', 'statblock', 'sb'].includes(tokens[1].toLowerCase())) {
                STATBLOCK_PRESETS.forEach((preset) => {
                    if (
                        !lastToken ||
                        preset.id.startsWith(lastToken) ||
                        preset.shortLabel.toLowerCase().startsWith(lastToken) ||
                        preset.aliases.some(a => a.startsWith(lastToken))
                    ) {
                        suggestions.push({ text: preset.id, description: preset.label });
                    }
                });
            }
        }
        return suggestions;
    });

    const applySuggestion = (suggestion) => {
        if (suggestion && typeof suggestion === 'object' && suggestion.fullCommand) {
            command.value = suggestion.fullCommand;
            return;
        }
        const suggestionText = typeof suggestion === 'string' ? suggestion : suggestion.text;
        const lastSpace = command.value.lastIndexOf(' ');
        if (lastSpace === -1) {
            command.value = suggestionText + ' ';
        } else {
            command.value = command.value.substring(0, lastSpace + 1) + suggestionText + ' ';
        }
    };

    const resetHistoryIndex = () => {
        historyIndex.value = -1;
    };

    const navigateHistory = (dir) => {
        if (commandHistory.value.length === 0) return;

        if (dir === -1) { // Up
            if (historyIndex.value < commandHistory.value.length - 1) {
                historyIndex.value++;
                command.value = commandHistory.value[commandHistory.value.length - 1 - historyIndex.value];
            }
        } else if (dir === 1) { // Down
            if (historyIndex.value > 0) {
                historyIndex.value--;
                command.value = commandHistory.value[commandHistory.value.length - 1 - historyIndex.value];
            } else if (historyIndex.value === 0) {
                historyIndex.value = -1;
                command.value = '';
            }
        }
    };

    const quickSelect = (key) => {
        if (key) {
            const parsed = parseSelected(command.value);

            // Check if the key is already present
            const hasKey = parsed.some((e) => e.id == key);

            if (!hasKey) {
                command.value = parsed.length > 0
                    ? `${command.value.trim()},${key} `
                    : `${key} `;
            }

            document.querySelector(".command-input").focus();
        }
    };

    const quickrolls = ref([]);

    const updateRolls = () => {
        const diceRegex = /\b(?:\d+)?d\d+(?:[+-]\d+)?\b/gi;
        quickrolls.value = [];

        entities.value.forEach(v => {
            v.inv.forEach(x => {
                const matches = [...x.matchAll(diceRegex)];
                matches.forEach(match => {
                    const rolledDice = match[0];
                    if (!quickrolls.value.includes(rolledDice)) {
                        quickrolls.value.push(rolledDice);
                    }
                });
            });
        });
    };
    updateRolls();



    const genID = () => {
        return ((new Date()).getTime() + entities.value.size).toString(36).slice(5);
    }

    const addEntity = (name = "Entity", hp = 30, ac = 10) => {
        const id = genID();
        const statblock = createDefaultStatblock();
        const parsedHP = (hp !== undefined && hp !== '' && Number.isFinite(Number(hp))) ? Number(hp) : 30;
        const parsedAC = (ac !== undefined && ac !== '' && Number.isFinite(Number(ac))) ? Number(ac) : 10;

        const data = {
            id: id,
            name: name || 'Entity',
            maxHP: parsedHP,
            currentHP: parsedHP,
            ac: parsedAC,
            notes: [],
            inv: [],
            init: {
                v: 0,
                score: abilityMod(statblock.abilities.dex),
                manual: false
            },
            xp: 0,
            friendly: false,
            statblock
        };

        entities.value.set(id, new Entity(data));
    };

    const syncEntityDexInit = (entity) => {
        if (!entity) return;
        syncDexToInit(entity);
        saveEntities();
    };

    const applyEntityPreset = (entityId, presetId) => {
        const entity = entities.value.get(entityId);
        if (!entity) return null;
        const preset = applyPresetToEntity(entity, presetId);
        if (preset) {
            cyberlog.write(`${entity.name} (${entity.id}) statblock -> ${preset.label}`, {
                kind: 'stat',
                meta: {
                    entityId: entity.id,
                    entityName: entity.name,
                    text: `preset → ${preset.label}`
                }
            });
            saveEntities();
        }
        return preset;
    };

    const applyGeneratedStatblock = (entityId, aiData) => {
        const entity = entities.value.get(entityId);
        if (!entity) return false;
        const ok = applyGeneratedStatblockToEntity(entity, aiData);
        if (ok) {
            cyberlog.write(`${entity.name} (${entity.id}) statblock generated via AI (Tier ${entity.statblock.tier})`, {
                kind: 'stat',
                meta: {
                    entityId: entity.id,
                    entityName: entity.name,
                    text: `AI generated · Tier ${entity.statblock.tier}`
                }
            });
            saveEntities();
        }
        return ok;
    };

    const updateEntityFromForm = (entityId, formObj) => {
        if (!entityId || !formObj) return;
        entities.value.set(entityId, new Entity({ ...formObj, id: entityId }));
        saveEntities();
    };

    const parseXpArgs = (args) => {
        if (!Array.isArray(args) || args.length === 0) return null;
        const first = String(args[0] || '').trim().toLowerCase();
        if (first === 'set') {
            const raw = args[1];
            if (raw === undefined || raw === '') return null;
            const amount = Number(raw);
            if (!Number.isFinite(amount)) return null;
            return { mode: 'set', amount: normalizeXp(amount) };
        }
        const amount = Number(first);
        if (!Number.isFinite(amount)) return null;
        return { mode: 'delta', amount: Math.round(amount) };
    };

    const applyXpChange = (entity, { mode, amount }) => {
        if (!entity) return;
        const oldXp = normalizeXp(entity.xp);
        const newXp = mode === 'set' ? normalizeXp(amount) : normalizeXp(oldXp + amount);
        if (mode === 'delta' && amount === 0) return;

        const before = getXpProgress(oldXp);
        const after = getXpProgress(newXp);
        entity.xp = newXp;

        const delta = newXp - oldXp;
        const leveledUp = after.level > before.level;
        const actionText = mode === 'set'
            ? `SET ${formatXp(newXp)} XP`
            : `${delta >= 0 ? '+' : ''}${delta.toLocaleString('en-US')} XP`;
        const lvlSuffix = leveledUp ? ` [LEVEL UP · LVL ${after.level}]` : '';

        cyberlog.write(
            `${entity.name} (${entity.id}) ${actionText} · ${formatXp(oldXp)} -> ${formatXp(newXp)} XP${lvlSuffix}`,
            {
                kind: 'xp',
                meta: {
                    entityId: entity.id,
                    entityName: entity.name,
                    mode,
                    delta,
                    oldXp,
                    newXp,
                    oldLevel: before.level,
                    newLevel: after.level,
                    leveledUp
                }
            }
        );
    };

    const saveEntities = () => {
        localStorage.setItem("saved_entities", JSON.stringify(Array.from(entities.value.entries())));
        console.log("saved entity list");
    };

    const getHostileEntries = () => {
        return Array.from(entities.value.entries()).filter(([, entity]) => !entity.friendly);
    };

    const replaceHostiles = (savedEntries = []) => {
        let preservedFriendlies = 0;

        for (const [k, entity] of Array.from(entities.value.entries())) {
            if (entity.friendly) {
                preservedFriendlies++;
            } else {
                entities.value.delete(k);
            }
        }

        let loadedCount = 0;
        if (Array.isArray(savedEntries)) {
            savedEntries.forEach(([savedId, savedData]) => {
                if (!savedData || savedData.friendly) return;

                let id = (typeof savedId === 'string' && savedId.trim()) ? savedId.trim() : genID();
                let bump = 0;
                while (entities.value.has(id)) {
                    bump++;
                    id = ((new Date()).getTime() + entities.value.size + bump).toString(36).slice(5);
                }

                entities.value.set(id, new Entity({ ...savedData, id, friendly: false }));
                loadedCount++;
            });
        }

        if (editEntityID.value && !entities.value.has(editEntityID.value)) {
            editEntityID.value = '';
        }
        if (statblockUi.activeEntityId && !entities.value.has(statblockUi.activeEntityId)) {
            statblockUi.close();
        }

        updateRolls();
        saveEntities();
        resetTurn();

        return { loadedCount, preservedFriendlies };
    };

    // for processing commands on a selected entity
    const processSelectCommand = (commandArgs, selected) => {
        switch (commandArgs[1]) {
            case "max": case "heal": {
                // heal fully
                const oldHP = selected.currentHP;
                selected.currentHP = selected.maxHP;

                cyberlog.write(`${selected.name} (${selected.id}) fully healed: ${oldHP} -> ${selected.maxHP} (MAX)`, {
                    kind: 'heal',
                    meta: {
                        entityId: selected.id,
                        entityName: selected.name,
                        oldHP,
                        newHP: selected.maxHP,
                        delta: selected.maxHP - oldHP,
                        isMax: true
                    }
                });
                break;
            }

            case "friendly":
                selected.friendly = !selected.friendly;
                break;

            case "notes": case "note":
                if (commandArgs[2]) {
                    if (commandArgs[2] == "clear") {
                        const count = selected.notes.length;

                        selected.notes = []; // clear notes

                        cyberlog.write(`${selected.name} (${selected.id}) ${count} note(s) cleared`, {
                            kind: 'note',
                            meta: {
                                entityId: selected.id,
                                entityName: selected.name,
                                text: `cleared ${count} note(s)`
                            }
                        });
                    } else {
                        let text = commandArgs.slice(2).join(" ");
                        selected.notes.push(text);

                        cyberlog.write(`${selected.name} (${selected.id}) note => ${text}`, {
                            kind: 'note',
                            meta: {
                                entityId: selected.id,
                                entityName: selected.name,
                                text
                            }
                        });
                    }
                }

                break;
            case "weapon": case "inv":
                if (commandArgs[2]) {
                    if (commandArgs[2] == "clear") {
                        selected.inv = []; // clear notes
                    } else {
                        let text = commandArgs.slice(2).join(" ");
                        selected.inv.push(text);
                    }
                }

                break;

            case "copy": case "cp":
                let times = 1;
                if (commandArgs[2]) {
                    if (!isNaN(Number(commandArgs[2])))
                        times = Number(commandArgs[2]);
                }

                for (let i = 0; i < times; i++) {
                    let copy = JSON.parse(JSON.stringify(selected));
                    copy.id = genID(); // set new id

                    entities.value.set(copy.id, new Entity(copy));
                }

                break;
            case "remove": case "delete": case "rm":
                if (statblockUi.activeEntityId === selected.id) {
                    statblockUi.close();
                }
                entities.value.delete(selected.id);

                break;

            case "roll": {
                const text = commandArgs.slice(2).join(" ").trim();
                if (text) {
                    roll(text, {
                        entity: selected,
                        label: '',
                        kind: 'roll',
                        detectCrit: /^1?d20(?:\b|[+-]|\s|$)/i.test(text)
                    });
                }
                break;
            }
            case "init": case "initiative":
                if (commandArgs[2]) {
                    const initScore = Number(commandArgs[2]);
                    if (!isNaN(initScore)) {
                        selected.init.score = initScore;
                        selected.init.manual = initScore !== abilityMod(selected.statblock?.abilities?.dex ?? 10);
                    }
                }
                break;
            case "edit":
                editEntityID.value = selected.id;

                // open bootstrap modal
                const modal = new bootstrap.Modal("#entityEdit");
                modal.show();

                break;
            case "xp": case "exp": {
                const parsed = parseXpArgs(commandArgs.slice(2));
                if (!parsed) {
                    cyberlog.write('[warn] Usage: [id] xp [+300|-100|set 2700]', { kind: 'warn' });
                } else {
                    applyXpChange(selected, parsed);
                }
                break;
            }
            case "stats": case "statblock": case "sb":
                if (commandArgs[2]) {
                    const query = commandArgs.slice(2).join(" ");
                    const preset = findPresetByQuery(query);
                    if (!preset) {
                        const available = STATBLOCK_PRESETS.map(p => p.id).join(', ');
                        cyberlog.write(`[warn] Unknown preset "${query}". Available: ${available}`, { kind: 'warn' });
                    } else {
                        applyPresetToEntity(selected, preset.id);
                        cyberlog.write(`${selected.name} (${selected.id}) statblock -> ${preset.label}`, {
                            kind: 'stat',
                            meta: {
                                entityId: selected.id,
                                entityName: selected.name,
                                text: `preset → ${preset.label}`
                            }
                        });
                    }
                } else {
                    statblockUi.openForCommand(selected.id, { edit: true });
                }
                break;
            default: {
                // add / remove hp
                let value = Number(commandArgs[1]);
                let diceFormula = '';

                // dice roll support (handles -1d6+1 cleanly as negative of full expression)
                if (/^-?(\d+)?d\d+([+-]\d+)?$/i.test(commandArgs[1])) {
                    const isNegRoll = commandArgs[1].startsWith('-');
                    const cleanExpr = isNegRoll ? commandArgs[1].slice(1) : commandArgs[1];
                    const rolledDice = roll(cleanExpr, { silent: true });
                    if (rolledDice) {
                        value = isNegRoll ? -Math.abs(rolledDice.total) : rolledDice.total;
                        diceFormula = rolledDice.dice;
                    }
                }

                if (isNaN(value) || value === 0) {
                    break;
                }

                const oldHP = selected.currentHP;
                const newHP = oldHP + value;
                selected.currentHP = newHP;

                const isDamage = value < 0;
                const actor = commandArgs[2] || '';
                const neutralized = isDamage && oldHP > 0 && newHP <= 0;
                const deltaStr = isDamage ? `${value}` : `+${value}`;
                const dicePart = diceFormula ? ` (${diceFormula})` : '';
                const actorPrefix = actor ? `${actor} -> ` : '';
                const downSuffix = neutralized ? ' [NEUTRALIZED]' : '';

                cyberlog.write(
                    `${actorPrefix}${selected.name} (${selected.id}) ${deltaStr}${dicePart} · HP ${oldHP} -> ${newHP}${downSuffix}`,
                    {
                        kind: isDamage ? 'dmg' : 'heal',
                        meta: {
                            entityId: selected.id,
                            entityName: selected.name,
                            actor,
                            delta: value,
                            dice: diceFormula || null,
                            oldHP,
                            newHP,
                            neutralized
                        }
                    }
                );
                break;
            }
        }
    }

    const parseSelected = (input) => {
        const selectedEntities = new Set();  // Use a Set to avoid duplicates

        input.trim().split(",").forEach(v => {
            const trimmedValue = v.trim();
            const entity = entities.value.get(trimmedValue);
            if (entity) {
                selectedEntities.add(entity);
            }
        });

        return Array.from(selectedEntities);  // Convert Set back to an array
    }


    // Function to add new entity to the list
    const processCommand = () => {
        if (command.value.trim() !== '') {

            // History
            commandHistory.value.push(command.value);
            historyIndex.value = -1;

            // Split command by spaces, but keep quoted strings together
            const rawMatches = command.value.match(/(?:[^\s"]+|"[^"]*")+/g);
            if (!rawMatches || rawMatches.length === 0) {
                command.value = '';
                return;
            }
            const commandArgs = rawMatches.map(arg => arg.replace(/"/g, ''));

            switch (commandArgs[0].toLowerCase()) {
                case "help":
                    cyberlog.write("=== Available Commands ===", { kind: 'sys' });
                    Object.entries(COMMAND_DEFS).forEach(([key, val]) => {
                        if (!val.alias) {
                            let msg = `- ${key}: ${val.desc}`;
                            if (val.sub) {
                                msg += ` (Subcommands: ${Object.keys(val.sub).join(', ')})`;
                            }
                            cyberlog.write(msg, { kind: 'sys' });
                        }
                    });
                    cyberlog.write("=== Entity Commands (usage: [id] [command]) ===", { kind: 'sys' });
                    cyberlog.write(Object.entries(ENTITY_CMDS).filter(([k, v]) => !v.alias).map(([k, v]) => k).join(", "), { kind: 'sys' });
                    break;
                case "entity": case "enemy": case "en":
                    switch (commandArgs[1]) {
                        case "add":
                            if (commandArgs[5] !== "" && !isNaN(Number(commandArgs[5]))) {
                                for (let i = 0; i < Number(commandArgs[5]); i++) {
                                    addEntity(commandArgs[2], commandArgs[3], commandArgs[4]);
                                }
                            } else {
                                addEntity(commandArgs[2], commandArgs[3], commandArgs[4]);
                            }
                            break;
                        case "remove":
                            if (commandArgs[2] !== "") {
                                if (commandArgs[2] === "all") {
                                    entities.value.forEach((v, k) => {
                                        // remove every non-friendly entity
                                        if (v.friendly == false) {
                                            if (statblockUi.activeEntityId === k) {
                                                statblockUi.close();
                                            }
                                            entities.value.delete(k);
                                        }
                                    });
                                } else {
                                    if (statblockUi.activeEntityId === commandArgs[2]) {
                                        statblockUi.close();
                                    }
                                    entities.value.delete(commandArgs[2]);
                                }
                            }
                            break;
                        default:
                            break;
                    }
                    break;
                case "roll": {
                    commandArgs[0] = ""; // remove the roll part
                    const expr = commandArgs.join(" ").trim();
                    if (expr) {
                        roll(expr, { detectCrit: /^1?d20(?:\b|[+-]|\s|$)/i.test(expr) });
                    }
                    break;
                }
                case "log":
                    switch (commandArgs[1]) {
                        case "clear":
                            cyberlog.clear(); // clear log

                            break;
                        case "export": {
                            const logLines = cyberlog.log.map(item => {
                                if (item.isDateMarker) {
                                    return item.content;
                                } else {
                                    const date = new Date(item.timestamp || item.id);
                                    const timeStr = date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
                                    return `[${timeStr}] ${item.content}`;
                                }
                            });
                            const blob = new Blob([logLines.join("\n")], { type: 'text/plain' });
                            const url = URL.createObjectURL(blob);
                            const a = document.createElement('a');
                            a.href = url;
                            a.download = `cyberlog_export_${Date.now()}.log`;
                            document.body.appendChild(a);
                            a.click();
                            document.body.removeChild(a);
                            URL.revokeObjectURL(url);
                            cyberlog.write("Exported log to .log file", { kind: 'sys' });
                            break;
                        }
                        default:
                            commandArgs[0] = "";

                            cyberlog.write("[LOG] " + commandArgs.join(" ").trim(), { kind: 'log' });

                            break;
                    }
                    break;
                case "ai":
                    // commands relating to ai stuff
                    // any function call with proxy.$ai requires backend to be online

                    switch (commandArgs[1]) {
                        case "prompt":
                            commandArgs[0] = "";
                            commandArgs[1] = "";

                            let smart = false;

                            if (commandArgs[3] == "true") {
                                smart = true;
                            }

                            ai.prompt(commandArgs[2], smart)
                                .then((r) => {
                                    const isErr = typeof r === 'string' && /^\[error\]/i.test(r);
                                    cyberlog.write(isErr ? r : `[AI] ${r}`, { kind: isErr ? 'error' : 'ai' });
                                });

                            break;

                        default:
                            break;
                    }

                    break;

                case "save": {
                    const saveName = commandArgs.slice(1).join(" ").trim();
                    if (!saveName) {
                        cyberlog.write('[warn] Usage: save "encounter name"', { kind: 'warn' });
                    } else {
                        saveStore.saveEncounter(saveName);
                    }
                    break;
                }

                case "load": {
                    const loadName = commandArgs.slice(1).join(" ").trim();
                    if (!loadName) {
                        cyberlog.write('[warn] Usage: load "encounter name"', { kind: 'warn' });
                    } else {
                        saveStore.loadEncounter(loadName);
                    }
                    break;
                }

                case "xp": case "exp": {
                    const rawArgs = commandArgs.slice(1);
                    const xpArgs = rawArgs[0]?.toLowerCase() === 'all' ? rawArgs.slice(1) : rawArgs;
                    const parsed = parseXpArgs(xpArgs);
                    if (!parsed) {
                        cyberlog.write('[warn] Usage: xp [+300|-100|set 2700|all +300]', { kind: 'warn' });
                        break;
                    }
                    const friendlies = Array.from(entities.value.values()).filter(e => e.friendly);
                    if (friendlies.length === 0) {
                        cyberlog.write('[warn] No friendly entities on the board to receive XP.', { kind: 'warn' });
                        break;
                    }
                    friendlies.forEach(friendly => applyXpChange(friendly, parsed));
                    break;
                }

                case "clear": {
                    const clearAll = commandArgs[1]?.toLowerCase() === "all";
                    let removed = 0;

                    if (clearAll) {
                        removed = entities.value.size;
                        entities.value.clear();
                    } else {
                        for (const [k, entity] of Array.from(entities.value.entries())) {
                            if (!entity.friendly) {
                                entities.value.delete(k);
                                removed++;
                            }
                        }
                    }

                    if (editEntityID.value && !entities.value.has(editEntityID.value)) {
                        editEntityID.value = '';
                    }
                    if (statblockUi.activeEntityId && !entities.value.has(statblockUi.activeEntityId)) {
                        statblockUi.close();
                    }
                    saveStore.activeSaveId = null;
                    resetTurn();

                    if (clearAll) {
                        cyberlog.write(removed > 0
                            ? `Cleared all entities (${removed} removed)`
                            : 'Board is already empty', { kind: 'sys' });
                    } else {
                        cyberlog.write(removed > 0
                            ? `Cleared ${removed} ${removed === 1 ? 'hostile' : 'hostiles'} from the board`
                            : 'No hostiles to clear', { kind: 'sys' });
                    }
                    break;
                }

                case "reboot": case "boot":
                    statblockUi.close();
                    bootStore.triggerBoot();
                    break;

                default:
                    // by default, we assume they've selected an entity

                    const selected = parseSelected(commandArgs[0]);

                    selected.forEach((v) => {
                        processSelectCommand(commandArgs, v);
                    });

                    break;
            }

            command.value = '';  // Clear the input field
            updateRolls();
            saveEntities();  // Save entities to localStorage
        }
    };

    return {
        entities,
        command,
        historyIndex,
        currentSuggestions,
        applySuggestion,
        navigateHistory,
        resetHistoryIndex,
        quickrolls,
        updateRolls,
        processCommand,
        quickSelect,
        editEntityID,
        saveEntities,
        syncEntityDexInit,
        applyEntityPreset,
        applyGeneratedStatblock,
        updateEntityFromForm,
        getHostileEntries,
        replaceHostiles,
        sortedEntities,
        turnIndex,
        turnEntityId,
        nextTurn,
        prevTurn,
        resetTurn
    };

})