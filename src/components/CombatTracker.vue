<template>
    <div class="combat-tracker">
        <div class="d-flex justify-content-between align-items-baseline mb-2">
            <h2 class="header_text mb-0">敵HOSTILES</h2>
            <span v-if="entities.size > 0" class="tracker-count font-monospace text-muted">
                // {{ entities.size }} {{ entities.size === 1 ? 'UNIT' : 'UNITS' }} TRACKED
            </span>
        </div>

        <ul v-if="entities.size > 0" class="entity-list list-unstyled mb-0">
            <li
                v-for="[key, entity] in entities"
                :key="key"
                class="entity-row"
                @click="quickSelect(key)"
            >
                <Entity
                    :entity="entity"
                    :entityKey="key"
                    :isActiveTurn="commandParser.turnEntityId === key"
                />
            </li>
        </ul>

        <!-- Empty state -->
        <div v-else class="empty-tracker text-start p-3 mt-1">
            <p class="m-0">Initialize...</p>
            <p class="m-0">No entities detected.</p>
            <p class="m-0 text-muted">hi ฅ^•ﻌ•^ฅ</p>
            <p class="m-0 text-muted mt-1">psst! to begin, type:</p>
            <p class="m-0 text-secondary font-monospace small">entity add "name" "hp" "ac" "count"</p>
        </div>
    </div>
</template>

<script setup>
import { ref } from 'vue';
import Entity from './Entity.vue';
import { useCommandStore } from '@/stores/commandStore';

const commandParser = useCommandStore();

// Reactive state for hostiles
const entities = ref(commandParser.entities);

const quickSelect = (key) => {
    return commandParser.quickSelect(key);
};
</script>

<style lang="scss" scoped>
.tracker-count {
    font-size: 0.72rem;
    letter-spacing: 0.8px;
}

.entity-list {
    display: flex;
    flex-direction: column;
    gap: 0.45rem;
}

.entity-row {
    cursor: pointer;
}

.empty-tracker {
    background: rgba(255, 255, 255, 0.02);
    border: 1px solid rgba(255, 255, 255, 0.12);
    border-left: 3px solid var(--bs-primary);
}
</style>
