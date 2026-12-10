<template>
    <CcModal title="Saved Encounters" idd="savemenu" size="modal-lg">
        <div class="modal-body text-start">
            <div class="d-flex justify-content-between align-items-center mb-2 small text-muted">
                <span>
                    {{ saveStore.saves.length }}
                    {{ saveStore.saves.length === 1 ? 'encounter' : 'encounters' }} stored
                </span>
                <span>// friendlies are preserved on load</span>
            </div>

            <div v-if="feedback" class="alert py-2 px-3 small d-flex justify-content-between align-items-center mb-3"
                :class="feedback.type === 'error' ? 'alert-danger' : 'alert-info'" role="alert">
                <span>{{ feedback.text }}</span>
                <button type="button" class="btn-close btn-sm" aria-label="Close" @click="feedback = null"></button>
            </div>

            <div v-if="saveStore.saves.length === 0" class="empty-state border border-secondary-subtle p-3 text-muted">
                <div class="mb-1">&gt; No saved encounters detected.</div>
                <div class="small">
                    Type <span class="text-secondary">save "encounter name"</span> in the command bar to save the
                    current hostiles, or import a JSON backup below.
                </div>
            </div>

            <div v-else class="save-entries">
                <div v-for="save in saveStore.saves" :key="save.id"
                    class="save-row border border-secondary-subtle p-2 mb-2"
                    :class="{ 'active-row border-secondary': saveStore.activeSaveId === save.id }">

                    <div class="d-flex flex-wrap justify-content-between align-items-start gap-2">
                        <!-- Left: Expand button, title / rename input, compact metadata -->
                        <div class="flex-grow-1 min-w-0">
                            <div v-if="renamingId === save.id" class="rename-box">
                                <div class="input-group input-group-sm">
                                    <input ref="renameInputRef" type="text" class="form-control"
                                        v-model="renameValue" placeholder="Encounter name..."
                                        @keydown.enter.prevent="confirmRename(save.id)"
                                        @keydown.esc.prevent="cancelRename" />
                                    <button type="button" class="btn btn-outline-secondary"
                                        @click="confirmRename(save.id)" title="Save name">
                                        <i class="bi bi-check-lg"></i>
                                    </button>
                                    <button type="button" class="btn btn-outline-primary" @click="cancelRename"
                                        title="Cancel rename">
                                        <i class="bi bi-x-lg"></i>
                                    </button>
                                </div>
                                <div v-if="renameError" class="text-primary small mt-1">{{ renameError }}</div>
                            </div>

                            <div v-else class="d-flex align-items-center gap-1">
                                <button type="button" class="btn btn-sm text-muted p-0 me-1 expand-btn"
                                    @click="toggleExpand(save.id)"
                                    :title="isExpanded(save.id) ? 'Hide preview' : 'Preview encounter'">
                                    <i class="bi"
                                        :class="isExpanded(save.id) ? 'bi-chevron-down' : 'bi-chevron-right'"></i>
                                </button>
                                <span class="fw-bold save-title text-truncate" role="button"
                                    @click="toggleExpand(save.id)" :title="save.name">
                                    {{ save.name }}
                                </span>
                                <span v-if="saveStore.activeSaveId === save.id"
                                    class="badge bg-secondary text-dark ms-1 active-badge">LOADED</span>
                            </div>

                            <div class="meta-line text-muted small mt-1 ps-4">
                                <span class="me-3">
                                    <i class="bi bi-people me-1"></i>{{ save.entities.length }}
                                    {{ save.entities.length === 1 ? 'hostile' : 'hostiles' }}
                                </span>
                                <span :title="formatFullDate(save.savedAt)">
                                    <i class="bi bi-clock me-1"></i>{{ formatShortDate(save.savedAt) }}
                                </span>
                            </div>
                        </div>

                        <!-- Right: Actions or inline confirmation -->
                        <div class="d-flex align-items-center gap-1 flex-shrink-0">
                            <template v-if="confirmAction && confirmAction.id === save.id">
                                <span class="small me-1"
                                    :class="confirmAction.type === 'delete' ? 'text-primary' : 'text-secondary'">
                                    {{ confirmAction.type === 'delete' ? 'Delete?' : 'Overwrite?' }}
                                </span>
                                <button type="button" class="btn btn-sm"
                                    :class="confirmAction.type === 'delete' ? 'btn-outline-primary' : 'btn-outline-secondary'"
                                    @click="executeConfirm">
                                    Confirm
                                </button>
                                <button type="button" class="btn btn-sm btn-outline-light" @click="clearConfirm">
                                    Cancel
                                </button>
                            </template>

                            <template v-else>
                                <button type="button" class="btn btn-sm btn-outline-secondary"
                                    data-bs-dismiss="modal" @click="loadSave(save.id)" title="Load encounter">
                                    <i class="bi bi-box-arrow-in-down me-1"></i>Load
                                </button>
                                <button type="button" class="btn btn-sm btn-outline-secondary"
                                    @click="promptOverwrite(save.id)"
                                    title="Overwrite with current hostiles">
                                    <i class="bi bi-floppy"></i>
                                </button>
                                <button type="button" class="btn btn-sm btn-outline-secondary"
                                    @click="startRename(save)" title="Rename encounter">
                                    <i class="bi bi-pencil"></i>
                                </button>
                                <button type="button" class="btn btn-sm btn-outline-primary"
                                    @click="promptDelete(save.id)" title="Delete encounter">
                                    <i class="bi bi-trash"></i>
                                </button>
                            </template>
                        </div>
                    </div>

                    <!-- Expandable encounter dossier preview -->
                    <div v-if="isExpanded(save.id)" class="preview-panel border-top border-secondary-subtle mt-2 pt-2 ps-4 small">
                        <div class="mb-2">
                            <div class="text-muted text-uppercase section-label">Hostiles ({{ save.entities.length }})</div>
                            <ul v-if="save.entities.length > 0" class="list-unstyled mb-0 mt-1">
                                <li v-for="[entityId, entity] in save.entities" :key="entityId" class="entity-preview py-1">
                                    <div class="d-flex flex-wrap justify-content-between gap-2">
                                        <div>
                                            <span class="text-secondary me-1">&gt;</span>
                                            <span class="fw-bold text-uppercase">{{ entity.name }}</span>
                                            <span class="text-muted ms-1 font-monospace">({{ entityId }})</span>
                                        </div>
                                        <div class="text-muted font-monospace">
                                            HP {{ entity.currentHP }}/{{ entity.maxHP }} · AC {{ entity.ac }} · Init
                                            {{ formatInitScore(entity.init?.score) }}<span
                                                v-if="entity.statblock?.tier"> · Tier {{ entity.statblock.tier }}</span>
                                        </div>
                                    </div>
                                    <div v-if="entity.inv && entity.inv.length > 0" class="text-muted ps-3">
                                        equipment: {{ entity.inv.join(', ') }}
                                    </div>
                                    <div v-if="entity.notes && entity.notes.length > 0" class="text-muted ps-3">
                                        notes: {{ entity.notes.join(', ') }}
                                    </div>
                                </li>
                            </ul>
                            <div v-else class="text-muted">No hostiles saved.</div>
                        </div>

                        <div class="text-muted timestamp-full">
                            Saved: {{ formatFullDate(save.savedAt) }}
                        </div>
                    </div>
                </div>
            </div>
        </div>

        <div class="modal-footer d-flex justify-content-between align-items-center flex-wrap gap-2">
            <div class="d-flex gap-2">
                <button type="button" class="btn btn-outline-secondary"
                    :disabled="saveStore.saves.length === 0" @click="handleExport">
                    <i class="bi bi-download me-1"></i>Export JSON
                </button>
                <button type="button" class="btn btn-outline-secondary" @click="triggerImport">
                    <i class="bi bi-upload me-1"></i>Import JSON
                </button>
                <input ref="fileInputRef" type="file" accept=".json,application/json" class="d-none"
                    @change="handleImportFile" />
            </div>
            <button type="button" class="btn btn-outline-primary" data-bs-dismiss="modal">
                <i class="bi bi-x me-1"></i>Close
            </button>
        </div>
    </CcModal>
</template>

<script setup>
import { ref, nextTick, onMounted, onUnmounted } from 'vue';
import CcModal from './ui/ccModal.vue';
import { useSaveStore } from '@/stores/saveStore';

const saveStore = useSaveStore();

const expandedIds = ref(new Set());
const renamingId = ref(null);
const renameValue = ref('');
const renameError = ref('');
const renameInputRef = ref(null);
const confirmAction = ref(null); // { id, type: 'delete' | 'overwrite' }
const feedback = ref(null); // { type: 'info' | 'error', text: string }
const fileInputRef = ref(null);

const isExpanded = (id) => expandedIds.value.has(id);

const toggleExpand = (id) => {
    const next = new Set(expandedIds.value);
    if (next.has(id)) {
        next.delete(id);
    } else {
        next.add(id);
    }
    expandedIds.value = next;
};

const clearConfirm = () => {
    confirmAction.value = null;
};

const loadSave = (id) => {
    clearConfirm();
    cancelRename();
    saveStore.loadEncounter(id, { byId: true });
};

const promptOverwrite = (id) => {
    cancelRename();
    confirmAction.value = { id, type: 'overwrite' };
};

const promptDelete = (id) => {
    cancelRename();
    confirmAction.value = { id, type: 'delete' };
};

const executeConfirm = () => {
    if (!confirmAction.value) return;
    const { id, type } = confirmAction.value;

    if (type === 'overwrite') {
        const res = saveStore.overwriteEncounter(id);
        if (res.ok) {
            feedback.value = {
                type: 'info',
                text: `Overwrote "${res.save.name}" with current hostiles.`
            };
        }
    } else if (type === 'delete') {
        const target = saveStore.saves.find(s => s.id === id);
        const name = target?.name || '';
        const res = saveStore.deleteEncounter(id);
        if (res.ok) {
            const next = new Set(expandedIds.value);
            next.delete(id);
            expandedIds.value = next;
            feedback.value = { type: 'info', text: `Deleted "${name}".` };
        }
    }

    confirmAction.value = null;
};

const startRename = async (save) => {
    clearConfirm();
    renamingId.value = save.id;
    renameValue.value = save.name;
    renameError.value = '';
    await nextTick();
    const input = Array.isArray(renameInputRef.value) ? renameInputRef.value[0] : renameInputRef.value;
    if (input) {
        input.focus();
        input.select();
    }
};

const cancelRename = () => {
    renamingId.value = null;
    renameValue.value = '';
    renameError.value = '';
};

const confirmRename = (id) => {
    const res = saveStore.renameEncounter(id, renameValue.value);
    if (!res.ok) {
        renameError.value = res.error;
        return;
    }
    cancelRename();
};

const handleExport = () => {
    saveStore.exportEncounters();
    feedback.value = {
        type: 'info',
        text: `Exported ${saveStore.saves.length} ${saveStore.saves.length === 1 ? 'encounter' : 'encounters'} to JSON.`
    };
};

const triggerImport = () => {
    if (fileInputRef.value) {
        fileInputRef.value.click();
    }
};

const handleImportFile = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
        const text = typeof reader.result === 'string' ? reader.result : '';
        const res = saveStore.importEncountersFromText(text);
        if (!res.ok) {
            feedback.value = { type: 'error', text: res.error };
        } else {
            const parts = [];
            if (res.added > 0) parts.push(`${res.added} added`);
            if (res.updated > 0) parts.push(`${res.updated} updated`);
            if (res.skipped > 0) parts.push(`${res.skipped} skipped`);
            feedback.value = {
                type: 'info',
                text: `Imported encounters (${parts.join(', ')}).`
            };
        }
    };
    reader.onerror = () => {
        feedback.value = { type: 'error', text: 'Failed to read the selected file.' };
    };
    reader.readAsText(file);
    event.target.value = '';
};

const formatInitScore = (score = 0) => {
    const num = Number(score) || 0;
    return num >= 0 ? `+${num}` : `${num}`;
};

const formatShortDate = (timestamp) => {
    if (!timestamp) return 'Unknown';
    const d = new Date(timestamp);
    if (Number.isNaN(d.getTime())) return 'Unknown';
    return d.toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
    });
};

const formatFullDate = (timestamp) => {
    if (!timestamp) return 'Unknown';
    const d = new Date(timestamp);
    if (Number.isNaN(d.getTime())) return 'Unknown';
    return d.toLocaleString();
};

const resetTransientState = () => {
    clearConfirm();
    cancelRename();
    feedback.value = null;
};

onMounted(() => {
    const modalEl = document.getElementById('savemenu');
    if (modalEl) {
        modalEl.addEventListener('hidden.bs.modal', resetTransientState);
    }
});

onUnmounted(() => {
    const modalEl = document.getElementById('savemenu');
    if (modalEl) {
        modalEl.removeEventListener('hidden.bs.modal', resetTransientState);
    }
});
</script>

<style lang="scss" scoped>
.save-entries {
    max-height: 55vh;
    overflow-y: auto;
}

.save-row {
    background: rgba(255, 255, 255, 0.02);
    transition: border-color 0.15s ease;
}

.active-row {
    background: rgba(var(--bs-secondary-rgb), 0.05);
}

.save-title {
    cursor: pointer;
    color: var(--bs-body-color);

    &:hover {
        color: var(--bs-secondary);
    }
}

.active-badge {
    border-radius: 0;
    font-size: 0.65rem;
    letter-spacing: 0.5px;
}

.expand-btn {
    line-height: 1;
}

.meta-line {
    font-size: 0.78rem;
}

.section-label {
    font-size: 0.7rem;
    letter-spacing: 1px;
}

.entity-preview {
    border-bottom: 1px dashed rgba(255, 255, 255, 0.08);

    &:last-child {
        border-bottom: none;
    }
}

.timestamp-full {
    font-size: 0.72rem;
}

.min-w-0 {
    min-width: 0;
}
</style>
