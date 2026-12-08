<template>
    <div v-if="saveStore.saves.length > 0" class="save-list text-start">
        <span class="save-sep text-muted me-1">//</span>
        <template v-for="(save, index) in saveStore.saves" :key="save.id">
            <a href="#" class="save-link" :class="{ 'active-save': saveStore.activeSaveId === save.id }"
                :title="getTooltip(save)" @click.prevent="loadSave(save.name)">{{ save.name }}</a>
            <span v-if="index < saveStore.saves.length - 1" class="save-sep text-muted mx-1">//</span>
        </template>
    </div>
</template>

<script setup>
import { useSaveStore } from '@/stores/saveStore';

const saveStore = useSaveStore();

const loadSave = (name) => {
    saveStore.loadEncounter(name);
};

const getTooltip = (save) => {
    const summary = saveStore.getSaveSummary(save);
    return `Load "${save.name}" (${summary})`;
};
</script>

<style lang="scss" scoped>
.save-list {
    font-size: 0.85rem;
    line-height: 1.5;
    word-break: break-word;
}

.save-link {
    color: var(--bs-secondary);
    text-decoration: none;
    transition: color 0.15s ease, text-shadow 0.15s ease;

    &:hover,
    &:focus-visible {
        color: #ffffff;
        text-decoration: underline;
        text-underline-offset: 3px;
    }

    &.active-save {
        color: var(--bs-primary);
        text-decoration: underline;
        text-underline-offset: 3px;
    }
}

.save-sep {
    user-select: none;
}
</style>
