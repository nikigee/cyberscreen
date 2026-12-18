<template>
    <CcModal title="Edit entity" idd="entityEdit">
        <form @submit.prevent="save" v-if="editEntityID">
            <div class="modal-body">
                <div class="mb-3">
                    <label for="name" class="form-label">Name</label>
                    <input id="name" v-model="form.name" class="form-control" type="text" />
                </div>
                <div class="row">
                    <div class="mb-3 col">
                        <label for="currentHP" class="form-label">Current HP</label>
                        <input id="currentHP" v-model.number="form.currentHP" class="form-control" type="number"
                            min="0" />
                    </div>
                    <div class="mb-3 col">
                        <label for="maxHP" class="form-label">Max HP</label>
                        <input id="maxHP" v-model.number="form.maxHP" class="form-control" type="number" min="0" />
                    </div>
                </div>
                <div class="mb-3">
                    <label for="ac" class="form-label">Armor Class (AC)</label>
                    <input id="ac" v-model.number="form.ac" class="form-control" type="number" min="0" />
                </div>
                <div class="row">
                    <div class="mb-3 col">
                        <label for="initScore" class="form-label">Initiative Modifier</label>
                        <input id="initScore" v-model.number="form.init.score" class="form-control" type="number" />
                    </div>
                    <div class="mb-3 col">
                        <label for="entityXp" class="form-label">Total XP</label>
                        <input id="entityXp" v-model.number="form.xp" class="form-control" type="number" min="0" />
                        <div class="form-text text-muted small">{{ xpHint }}</div>
                    </div>
                </div>
                <div class="row">
                    <div class="col mb-3">
                        <label for="notes" class="form-label">Notes (comma separated)</label>
                        <input id="notes" v-model="notesString" class="form-control" type="text" />
                    </div>
                    <div class="col mb-3">
                        <label for="inv" class="form-label">Inventory (comma separated)</label>
                        <input id="inv" v-model="invString" class="form-control" type="text" />
                    </div>
                </div>
                <div class="mb-3">
                    <label for="friendly" class="form-label me-2">Friendly</label>
                    <input id="friendly" v-model="form.friendly" class="form-check-input" type="checkbox" />
                </div>
            </div>
            <div class="modal-footer d-flex justify-content-between">
                <button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal"
                    @click="openStatblock"><i class="bi bi-person-vcard me-1"></i> Statblock</button>
                <div class="d-flex gap-2">
                    <button type="button" class="btn btn-outline-primary" @click="cancel" data-bs-dismiss="modal"><i
                            class="bi bi-x me-1"></i> Cancel</button>
                    <button type="submit" class="btn btn-outline-primary" data-bs-dismiss="modal" @click="save"><i
                            class="bi bi-floppy me-1"></i> Save</button>
                </div>
            </div>
        </form>
        <div class="modal-body" v-else>
            <p class="text-muted">No entity selected.</p>
        </div>
    </CcModal>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue';
import { useCommandStore } from '@/stores/commandStore';
import { useStatblockUiStore } from '@/stores/statblockUiStore';
import { abilityMod } from '@/utils/statblock';
import { formatXp, getXpProgress, normalizeXp } from '@/utils/xp';
import CcModal from './ui/ccModal.vue';
import { storeToRefs } from 'pinia';

const store = useCommandStore();
const statblockUi = useStatblockUiStore();
const { editEntityID } = storeToRefs(store);

// Create a reactive copy of the entity for editing
const form = ref({});

function loadEntityIntoForm() {
    if (editEntityID.value) {
        const entity = store.entities.get(editEntityID.value);
        const copy = deepCopy(entity);
        copy.xp = normalizeXp(copy.xp);
        form.value = copy;
    }
}

const xpHint = computed(() => {
    const xp = normalizeXp(form.value?.xp);
    if (xp === 0) return '0 hides XP bar';
    const info = getXpProgress(xp);
    if (info.isMaxLevel) return `LVL ${info.level} · MAX`;
    return `LVL ${info.level} · ${formatXp(info.remaining)} XP to LVL ${info.level + 1}`;
});

watch(editEntityID, loadEntityIntoForm);

onMounted(() => {
    const modalEl = document.getElementById('entityEdit');
    if (modalEl) {
        modalEl.addEventListener('show.bs.modal', loadEntityIntoForm);
    }
});

onUnmounted(() => {
    const modalEl = document.getElementById('entityEdit');
    if (modalEl) {
        modalEl.removeEventListener('show.bs.modal', loadEntityIntoForm);
    }
});

// Deep copy utility
function deepCopy(obj) {
    if (obj)
        return JSON.parse(JSON.stringify(obj));
    else
        return {};
}

// Computed for notes and inventory as comma separated strings
const notesString = computed({
    get: () => form.value.notes?.join(', ') || '',
    set: val => form.value.notes = val.split(',').map(s => s.trim()).filter(Boolean)
});
const invString = computed({
    get: () => form.value.inv?.join(', ') || '',
    set: val => form.value.inv = val.split(',').map(s => s.trim()).filter(Boolean)
});

function save() {
    const payload = deepCopy(form.value);
    if (payload.init) {
        const dexMod = abilityMod(payload.statblock?.abilities?.dex ?? 10);
        payload.init.manual = Number(payload.init.score) !== dexMod;
    }
    payload.xp = normalizeXp(payload.xp);
    store.updateEntityFromForm(editEntityID.value, payload);
}

function openStatblock() {
    if (editEntityID.value) {
        statblockUi.openForCommand(editEntityID.value, { edit: true });
    }
}

function cancel() {
    loadEntityIntoForm();
}
</script>