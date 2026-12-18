import { ref } from 'vue';
import { defineStore } from 'pinia';
import { useCommandStore } from '@/stores/commandStore';
import { useMagicDice } from '@/stores/mdStore';
import { abilityMod, normalizeStatblock } from '@/utils/statblock';
import { normalizeXp } from '@/utils/xp';

const STORAGE_KEY = 'saved_encounters';

function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
}

function generateSaveId() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return crypto.randomUUID();
    }
    return `enc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function sanitizeName(rawName) {
    if (typeof rawName !== 'string') return '';
    return rawName.replace(/"/g, '').trim();
}

function normalizeEntities(rawEntities) {
    if (!Array.isArray(rawEntities)) return [];

    const normalized = [];
    rawEntities.forEach((entry, index) => {
        let id = '';
        let data = null;

        if (Array.isArray(entry) && entry.length >= 2 && entry[1] && typeof entry[1] === 'object') {
            id = typeof entry[0] === 'string' && entry[0].trim() ? entry[0].trim() : '';
            data = entry[1];
        } else if (entry && typeof entry === 'object' && !Array.isArray(entry)) {
            id = typeof entry.id === 'string' && entry.id.trim() ? entry.id.trim() : '';
            data = entry;
        }

        if (!data || data.friendly) return;

        const entityId = id || (typeof data.id === 'string' && data.id.trim()) || `imp${index}_${Date.now().toString(36).slice(-4)}`;
        const maxHP = Number.isFinite(Number(data.maxHP)) ? Number(data.maxHP) : 30;
        const currentHP = Number.isFinite(Number(data.currentHP)) ? Number(data.currentHP) : maxHP;
        const ac = Number.isFinite(Number(data.ac)) ? Number(data.ac) : 10;
        const statblock = normalizeStatblock(data.statblock);
        const dexMod = abilityMod(statblock.abilities.dex);
        const hasInit = data.init && typeof data.init === 'object';
        const initV = hasInit && Number.isFinite(Number(data.init.v)) ? Number(data.init.v) : 0;
        const initScore = hasInit && Number.isFinite(Number(data.init.score)) ? Number(data.init.score) : dexMod;
        const initManual = hasInit && typeof data.init.manual === 'boolean'
            ? data.init.manual
            : (hasInit && !data.statblock && initScore !== dexMod);

        normalized.push([
            entityId,
            {
                id: entityId,
                name: typeof data.name === 'string' && data.name.trim() ? data.name : 'Entity',
                maxHP,
                currentHP,
                ac,
                notes: Array.isArray(data.notes) ? data.notes.map(String) : [],
                inv: Array.isArray(data.inv) ? data.inv.map(String) : [],
                init: { v: initV, score: initScore, manual: initManual },
                xp: normalizeXp(data.xp),
                friendly: false,
                statblock
            }
        ]);
    });

    return normalized;
}

function loadSavesFromStorage() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) return [];

        return parsed
            .filter(item => item && typeof item === 'object' && sanitizeName(item.name))
            .map(item => ({
                id: typeof item.id === 'string' && item.id ? item.id : generateSaveId(),
                name: sanitizeName(item.name),
                savedAt: Number.isFinite(Number(item.savedAt)) ? Number(item.savedAt) : Date.now(),
                entities: normalizeEntities(item.entities)
            }));
    } catch (error) {
        console.error('Error loading saved encounters from localStorage:', error);
        return [];
    }
}

export const useSaveStore = defineStore('saves', () => {
    const saves = ref(loadSavesFromStorage());
    const activeSaveId = ref(null);

    function persist() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(saves.value));
            return true;
        } catch (error) {
            console.error('Error saving encounters to localStorage:', error);
            const { cyberlog } = useMagicDice();
            cyberlog.write('[error] Failed to persist encounters to localStorage.', { kind: 'error' });
            return false;
        }
    }

    function captureSnapshot() {
        const commandStore = useCommandStore();
        return {
            entities: deepClone(commandStore.getHostileEntries())
        };
    }

    function getSaveByName(name) {
        const cleaned = sanitizeName(name).toLowerCase();
        if (!cleaned) return null;
        return saves.value.find(s => s.name.toLowerCase() === cleaned) || null;
    }

    function getSaveSummary(save) {
        if (!save) return '';
        const count = Array.isArray(save.entities) ? save.entities.length : 0;
        return `${count} ${count === 1 ? 'hostile' : 'hostiles'}`;
    }

    function saveEncounter(rawName) {
        const { cyberlog } = useMagicDice();
        const name = sanitizeName(rawName);

        if (!name) {
            cyberlog.write('[warn] Usage: save "encounter name"', { kind: 'warn' });
            return { ok: false, error: 'Encounter name cannot be empty.' };
        }

        const snapshot = captureSnapshot();
        const existingIndex = saves.value.findIndex(s => s.name.toLowerCase() === name.toLowerCase());
        const now = Date.now();
        let savedEntry;
        let updated = false;

        if (existingIndex !== -1) {
            updated = true;
            savedEntry = {
                ...saves.value[existingIndex],
                name,
                savedAt: now,
                entities: snapshot.entities
            };
            saves.value.splice(existingIndex, 1, savedEntry);
        } else {
            savedEntry = {
                id: generateSaveId(),
                name,
                savedAt: now,
                entities: snapshot.entities
            };
            saves.value.push(savedEntry);
        }

        activeSaveId.value = savedEntry.id;
        persist();

        const verb = updated ? 'Updated' : 'Saved';
        cyberlog.write(`${verb} encounter "${savedEntry.name}" (${getSaveSummary(savedEntry)})`, { kind: 'save' });
        return { ok: true, updated, save: savedEntry };
    }

    function overwriteEncounter(id) {
        const { cyberlog } = useMagicDice();
        const index = saves.value.findIndex(s => s.id === id);
        if (index === -1) {
            return { ok: false, error: 'Encounter not found.' };
        }

        const snapshot = captureSnapshot();
        const updatedSave = {
            ...saves.value[index],
            savedAt: Date.now(),
            entities: snapshot.entities
        };

        saves.value.splice(index, 1, updatedSave);
        activeSaveId.value = updatedSave.id;
        persist();

        cyberlog.write(`Overwrote encounter "${updatedSave.name}" (${getSaveSummary(updatedSave)})`, { kind: 'save' });
        return { ok: true, save: updatedSave };
    }

    function loadEncounter(nameOrId, options = {}) {
        const { cyberlog } = useMagicDice();
        const commandStore = useCommandStore();

        const target = options.byId
            ? saves.value.find(s => s.id === nameOrId)
            : getSaveByName(nameOrId);

        if (!target) {
            cyberlog.write(`[warn] No saved encounter found matching "${nameOrId}".`, { kind: 'warn' });
            return { ok: false, error: 'Encounter not found.' };
        }

        const { loadedCount, preservedFriendlies } = commandStore.replaceHostiles(deepClone(target.entities));
        activeSaveId.value = target.id;

        const details = [`${loadedCount} ${loadedCount === 1 ? 'hostile' : 'hostiles'}`];
        if (preservedFriendlies > 0) {
            details.push(`${preservedFriendlies} ${preservedFriendlies === 1 ? 'friendly' : 'friendlies'} preserved`);
        }

        cyberlog.write(`Loaded encounter "${target.name}" (${details.join(', ')})`, { kind: 'save' });
        return { ok: true, save: target };
    }

    function renameEncounter(id, rawNewName) {
        const { cyberlog } = useMagicDice();
        const newName = sanitizeName(rawNewName);

        if (!newName) {
            return { ok: false, error: 'Name cannot be empty.' };
        }

        const index = saves.value.findIndex(s => s.id === id);
        if (index === -1) {
            return { ok: false, error: 'Encounter not found.' };
        }

        const duplicate = saves.value.some(
            s => s.id !== id && s.name.toLowerCase() === newName.toLowerCase()
        );
        if (duplicate) {
            return { ok: false, error: `An encounter named "${newName}" already exists.` };
        }

        const oldName = saves.value[index].name;
        saves.value[index].name = newName;
        persist();

        if (oldName !== newName) {
            cyberlog.write(`Renamed encounter "${oldName}" -> "${newName}"`, { kind: 'save' });
        }
        return { ok: true };
    }

    function deleteEncounter(id) {
        const { cyberlog } = useMagicDice();
        const index = saves.value.findIndex(s => s.id === id);
        if (index === -1) {
            return { ok: false, error: 'Encounter not found.' };
        }

        const [removed] = saves.value.splice(index, 1);
        if (activeSaveId.value === id) {
            activeSaveId.value = null;
        }
        persist();

        cyberlog.write(`Deleted encounter "${removed.name}"`, { kind: 'save' });
        return { ok: true };
    }

    function exportEncounters() {
        const { cyberlog } = useMagicDice();
        const payload = {
            version: 1,
            exportedAt: new Date().toISOString(),
            encounters: saves.value
        };

        const dateStamp = new Date().toISOString().slice(0, 10);
        const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `cyberscreen_encounters_${dateStamp}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        const count = saves.value.length;
        cyberlog.write(`Exported ${count} ${count === 1 ? 'encounter' : 'encounters'} to JSON.`, { kind: 'save' });
    }

    function importEncountersFromText(jsonText) {
        const { cyberlog } = useMagicDice();
        let parsed;
        try {
            parsed = JSON.parse(jsonText);
        } catch {
            return { ok: false, error: 'Invalid JSON file.' };
        }

        const rawList = Array.isArray(parsed)
            ? parsed
            : (parsed && Array.isArray(parsed.encounters) ? parsed.encounters : null);

        if (!rawList) {
            return { ok: false, error: 'JSON must contain an array of encounters or an "encounters" property.' };
        }

        let added = 0;
        let updated = 0;
        let skipped = 0;

        rawList.forEach(item => {
            if (!item || typeof item !== 'object') {
                skipped++;
                return;
            }

            const name = sanitizeName(item.name);
            if (!name) {
                skipped++;
                return;
            }

            const normalizedSave = {
                id: typeof item.id === 'string' && item.id ? item.id : generateSaveId(),
                name,
                savedAt: Number.isFinite(Number(item.savedAt)) ? Number(item.savedAt) : Date.now(),
                entities: normalizeEntities(item.entities)
            };

            const existingIndex = saves.value.findIndex(
                s => s.name.toLowerCase() === name.toLowerCase()
            );

            if (existingIndex !== -1) {
                normalizedSave.id = saves.value[existingIndex].id;
                saves.value.splice(existingIndex, 1, normalizedSave);
                updated++;
            } else {
                if (saves.value.some(s => s.id === normalizedSave.id)) {
                    normalizedSave.id = generateSaveId();
                }
                saves.value.push(normalizedSave);
                added++;
            }
        });

        if (added === 0 && updated === 0) {
            return { ok: false, error: 'No valid encounters found in the JSON file.' };
        }

        persist();

        const summaryParts = [];
        if (added > 0) summaryParts.push(`${added} added`);
        if (updated > 0) summaryParts.push(`${updated} updated`);
        if (skipped > 0) summaryParts.push(`${skipped} skipped`);

        cyberlog.write(`Imported encounters from JSON (${summaryParts.join(', ')}).`, { kind: 'save' });
        return { ok: true, added, updated, skipped };
    }

    return {
        saves,
        activeSaveId,
        getSaveByName,
        getSaveSummary,
        saveEncounter,
        overwriteEncounter,
        loadEncounter,
        renameEncounter,
        deleteEncounter,
        exportEncounters,
        importEncountersFromText
    };
});
