<template>
    <div class="text-start">
        <div class="bg-secondary text-dark px-2">CONSOLE</div>
        <div ref="consoleRef" style="height: 17vh; min-height: 160px;" class="border border-secondary py-1 console">
            <div v-if="cyberlog.log.length === 0" class="log-empty font-monospace">
                &gt; cyber log start
            </div>

            <template v-for="(item, index) in cyberlog.log" :key="item.id || index">
                <!-- Date Divider -->
                <div v-if="item.isDateMarker" class="log-date-divider font-monospace">
                    <span>{{ formatDateDivider(item.content) }}</span>
                </div>

                <!-- Standard Log Row -->
                <div v-else class="log-row" :class="`kind-${entryKind(item)}`">
                    <span
                        class="log-time font-monospace"
                        :title="formatFullTimestamp(item.timestamp || item.id)"
                    >{{ formatConsoleTime(item.timestamp || item.id) }}</span>

                    <span class="log-tag font-monospace" :class="kindMeta(item).variant">
                        {{ kindMeta(item).tag }}
                    </span>

                    <div class="log-body" :class="{ 'is-prewrap': entryKind(item) === 'ai' }">
                        <!-- Structured DMG / HEAL -->
                        <template v-if="item.meta && (entryKind(item) === 'dmg' || entryKind(item) === 'heal')">
                            <template v-if="item.meta.actor">
                                <span class="log-actor">{{ item.meta.actor }}</span>
                                <span class="log-arrow">→</span>
                            </template>

                            <button
                                v-if="item.meta.entityName"
                                type="button"
                                class="log-entity"
                                :class="entityClasses(item.meta.entityId)"
                                :disabled="!hasEntity(item.meta.entityId)"
                                :title="entityTooltip(item.meta.entityId, item.meta.entityName)"
                                @click="selectEntity(item.meta.entityId)"
                            >
                                <span>{{ item.meta.entityName }}</span>
                                <span v-if="item.meta.entityId" class="log-eid font-monospace">{{ item.meta.entityId }}</span>
                            </button>

                            <span v-if="item.meta.isMax" class="log-delta-pos font-monospace">MAX</span>
                            <span v-else-if="entryKind(item) === 'dmg'" class="log-delta-neg font-monospace">
                                {{ item.meta.delta }}
                            </span>
                            <span v-else class="log-delta-pos font-monospace">
                                +{{ Math.abs(item.meta.delta) }}
                            </span>

                            <button
                                v-if="item.meta.dice"
                                type="button"
                                class="log-dice font-monospace"
                                :title="`Re-roll ${item.meta.dice}`"
                                @click="rerollFormula(item.meta.dice)"
                            >{{ item.meta.dice }}</button>

                            <span class="log-sep">·</span>
                            <span class="log-hp font-monospace">
                                <span class="text-muted">{{ item.meta.oldHP }}</span>
                                <span class="log-arrow">→</span>
                                <span :class="item.meta.neutralized ? 'text-primary fw-bold' : 'text-white'">{{ item.meta.newHP }}</span>
                            </span>

                            <span v-if="item.meta.neutralized" class="log-badge badge-crimson font-monospace">
                                NEUTRALIZED
                            </span>
                        </template>

                        <!-- Structured XP -->
                        <template v-else-if="item.meta && entryKind(item) === 'xp'">
                            <button
                                v-if="item.meta.entityName"
                                type="button"
                                class="log-entity"
                                :class="entityClasses(item.meta.entityId)"
                                :disabled="!hasEntity(item.meta.entityId)"
                                :title="entityTooltip(item.meta.entityId, item.meta.entityName)"
                                @click="selectEntity(item.meta.entityId)"
                            >
                                <span>{{ item.meta.entityName }}</span>
                                <span v-if="item.meta.entityId" class="log-eid font-monospace">{{ item.meta.entityId }}</span>
                            </button>

                            <span v-if="item.meta.mode === 'set'" class="log-xp-delta font-monospace">SET</span>
                            <span v-else-if="item.meta.delta < 0" class="log-delta-neg font-monospace">
                                {{ item.meta.delta.toLocaleString('en-US') }}
                            </span>
                            <span v-else class="log-xp-delta font-monospace">
                                +{{ Math.abs(item.meta.delta).toLocaleString('en-US') }}
                            </span>

                            <span class="log-sep">·</span>
                            <span class="log-hp font-monospace">
                                <span class="text-muted">{{ formatXp(item.meta.oldXp) }}</span>
                                <span class="log-arrow">→</span>
                                <span class="text-white">{{ formatXp(item.meta.newXp) }} XP</span>
                            </span>

                            <span v-if="item.meta.leveledUp" class="log-badge badge-white font-monospace">
                                LEVEL UP · LVL {{ item.meta.newLevel }}
                            </span>
                        </template>

                        <!-- Structured ROLL / INIT -->
                        <template v-else-if="item.meta && (entryKind(item) === 'roll' || entryKind(item) === 'init')">
                            <button
                                v-if="item.meta.entityName"
                                type="button"
                                class="log-entity"
                                :class="entityClasses(item.meta.entityId)"
                                :disabled="!hasEntity(item.meta.entityId)"
                                :title="entityTooltip(item.meta.entityId, item.meta.entityName)"
                                @click="selectEntity(item.meta.entityId)"
                            >
                                <span>{{ item.meta.entityName }}</span>
                                <span v-if="item.meta.entityId" class="log-eid font-monospace">{{ item.meta.entityId }}</span>
                            </button>

                            <span v-if="item.meta.label" class="log-label">{{ item.meta.label }}</span>

                            <button
                                v-if="item.meta.dice"
                                type="button"
                                class="log-dice font-monospace"
                                :title="`Re-roll ${item.meta.dice}`"
                                @click="rerollFromMeta(item.meta, entryKind(item))"
                            >{{ item.meta.dice }}</button>

                            <span class="log-arrow">→</span>
                            <span
                                class="log-total font-monospace"
                                :class="{ 'is-crit': item.meta.isCrit, 'is-fumble': item.meta.isFumble }"
                            >{{ item.meta.total }}</span>

                            <span v-if="item.meta.breakdown" class="log-breakdown font-monospace">
                                ({{ item.meta.breakdown }})
                            </span>

                            <span v-if="item.meta.isCrit" class="log-badge badge-cyan font-monospace">CRIT</span>
                            <span v-else-if="item.meta.isFumble" class="log-badge badge-crimson font-monospace">FUMBLE</span>
                        </template>

                        <!-- Structured STAT / NOTE -->
                        <template v-else-if="item.meta && item.meta.entityName && item.meta.text">
                            <button
                                type="button"
                                class="log-entity"
                                :class="entityClasses(item.meta.entityId)"
                                :disabled="!hasEntity(item.meta.entityId)"
                                :title="entityTooltip(item.meta.entityId, item.meta.entityName)"
                                @click="selectEntity(item.meta.entityId)"
                            >
                                <span>{{ item.meta.entityName }}</span>
                                <span v-if="item.meta.entityId" class="log-eid font-monospace">{{ item.meta.entityId }}</span>
                            </button>
                            <span class="log-sep">·</span>
                            <span class="log-inline-text">
                                <template v-for="(tok, tIdx) in tokenizeText(item.meta.text)" :key="tIdx">
                                    <button
                                        v-if="tok.type === 'dice'"
                                        type="button"
                                        class="log-dice font-monospace"
                                        :title="`Re-roll ${tok.formula}`"
                                        @click="rerollFormula(tok.formula)"
                                    >{{ tok.formula }}</button>
                                    <span v-else-if="tok.type === 'arrow'" class="log-arrow">→</span>
                                    <span v-else>{{ tok.text }}</span>
                                </template>
                            </span>
                        </template>

                        <!-- Legacy & General Tokenized Content -->
                        <template v-else>
                            <span class="log-inline-text">
                                <template v-for="(tok, tIdx) in tokenizeEntry(item)" :key="tIdx">
                                    <button
                                        v-if="tok.type === 'entity'"
                                        type="button"
                                        class="log-entity"
                                        :class="entityClasses(tok.id)"
                                        :disabled="!hasEntity(tok.id)"
                                        :title="entityTooltip(tok.id, tok.name)"
                                        @click="selectEntity(tok.id)"
                                    >
                                        <span>{{ tok.name }}</span>
                                        <span class="log-eid font-monospace">{{ tok.id }}</span>
                                    </button>
                                    <button
                                        v-else-if="tok.type === 'dice'"
                                        type="button"
                                        class="log-dice font-monospace"
                                        :title="`Re-roll ${tok.formula}`"
                                        @click="rerollFormula(tok.formula)"
                                    >{{ tok.formula }}</button>
                                    <span v-else-if="tok.type === 'arrow'" class="log-arrow">→</span>
                                    <span v-else-if="tok.type === 'delta-neg'" class="log-delta-neg font-monospace">{{ tok.text }}</span>
                                    <span v-else-if="tok.type === 'delta-pos'" class="log-delta-pos font-monospace">{{ tok.text }}</span>
                                    <span v-else-if="tok.type === 'badge-crit'" class="log-badge badge-cyan font-monospace">CRIT</span>
                                    <span v-else-if="tok.type === 'badge-fumble'" class="log-badge badge-crimson font-monospace">FUMBLE</span>
                                    <span v-else-if="tok.type === 'badge-down'" class="log-badge badge-crimson font-monospace">NEUTRALIZED</span>
                                    <span v-else>{{ tok.text }}</span>
                                </template>
                            </span>
                        </template>
                    </div>
                </div>
            </template>
        </div>
        <div class="text-end text-secondary pt-1 processing" v-if="ai.thinking"><span class="load">|</span>
            Processing...</div>
    </div>
</template>

<script setup>
import { ref, nextTick, watch, onMounted } from 'vue';
import { useAIStore } from '@/stores/datafort';
import { useMagicDice } from '@/stores/mdStore';
import { useCommandStore } from '@/stores/commandStore';
import {
    classifyEntry,
    getKindMeta,
    stripLeadingPrefix,
    formatConsoleTime,
    formatFullTimestamp,
    formatDateDivider,
    tokenizeLegacyContent
} from '@/utils/consoleFormat';
import { formatXp } from '@/utils/xp';

const ai = useAIStore();
const { cyberlog, roll } = useMagicDice();
const commandStore = useCommandStore();

const consoleRef = ref(null);

const entryKind = (item) => classifyEntry(item);
const kindMeta = (item) => getKindMeta(entryKind(item));

const hasEntity = (id) => Boolean(id && commandStore.entities.has(id));

const entityClasses = (id) => {
    if (!hasEntity(id)) return {};
    const ent = commandStore.entities.get(id);
    return {
        'is-clickable': true,
        'is-friendly': Boolean(ent?.friendly)
    };
};

const entityTooltip = (id, name) => {
    if (hasEntity(id)) return `Click to select ${name} (${id})`;
    return id ? `${name} (${id}) — no longer on board` : name;
};

const selectEntity = (id) => {
    if (hasEntity(id)) {
        commandStore.quickSelect(id);
    }
};

const rerollFormula = (formula) => {
    if (!formula) return;
    roll(formula, {
        detectCrit: /^1?d20(?:\b|[+-]|\s|$)/i.test(String(formula).trim())
    });
};

const rerollFromMeta = (meta, kind) => {
    if (!meta?.dice) return;
    const liveEntity = meta.entityId ? commandStore.entities.get(meta.entityId) : null;
    const result = roll(meta.dice, {
        entity: liveEntity || (meta.entityName ? { id: meta.entityId, name: meta.entityName } : null),
        label: meta.label || '',
        kind: kind === 'init' ? 'init' : 'roll',
        detectCrit: kind !== 'init' && /^1?d20(?:\b|[+-]|\s|$)/i.test(String(meta.dice).trim())
    });
    if (kind === 'init' && liveEntity && result && Number.isFinite(result.total)) {
        liveEntity.init.v = result.total;
        commandStore.saveEntities();
    }
};

const tokenizeText = (text) => tokenizeLegacyContent(text, hasEntity);

const tokenizeEntry = (item) => {
    const kind = entryKind(item);
    const cleaned = stripLeadingPrefix(item.content, kind);
    return tokenizeLegacyContent(cleaned, hasEntity);
};

const scrollToBottom = () => {
    nextTick(() => {
        if (consoleRef.value) {
            consoleRef.value.scrollTo(0, consoleRef.value.scrollHeight);
        }
    });
};

onMounted(scrollToBottom);

watch(() => cyberlog.log.length, scrollToBottom);
</script>

<style lang="scss" scoped>
.console {
    overflow: auto;
    background: var(--bs-body-bg);
}

.log-empty {
    padding: 0.2rem 0.55rem;
    font-size: 0.78rem;
    color: rgba(255, 255, 255, 0.42);
}

.log-date-divider {
    display: flex;
    align-items: center;
    gap: 0.45rem;
    padding: 0.28rem 0.5rem 0.2rem;
    font-size: 0.62rem;
    letter-spacing: 0.9px;
    color: rgba(255, 255, 255, 0.4);
    user-select: none;

    &::before,
    &::after {
        content: '';
        flex: 1 1 auto;
        height: 1px;
        background: rgba(255, 255, 255, 0.14);
    }
}

.log-row {
    display: flex;
    align-items: baseline;
    gap: 0.42rem;
    padding: 0.14rem 0.5rem;
    font-size: 0.78rem;
    line-height: 1.4;
    color: rgba(255, 255, 255, 0.84);

    &:hover {
        background: rgba(255, 255, 255, 0.03);
    }

    &.kind-error .log-body {
        color: var(--bs-primary);
    }

    &.kind-warn .log-body {
        color: rgba(255, 255, 255, 0.92);
    }

    &.kind-log .log-body {
        color: #ffffff;
    }

    &.kind-sys .log-body {
        color: rgba(255, 255, 255, 0.66);
    }

    &.kind-ai .log-body {
        color: rgba(255, 255, 255, 0.92);
    }
}

.log-time {
    flex: 0 0 auto;
    font-size: 0.66rem;
    color: rgba(255, 255, 255, 0.36);
    user-select: none;
    letter-spacing: 0.2px;
}

.log-tag {
    flex: 0 0 38px;
    text-align: center;
    font-size: 0.58rem;
    font-weight: 700;
    letter-spacing: 0.5px;
    line-height: 1.45;
    padding: 0 0.2rem;
    user-select: none;

    &.tag-crimson-solid {
        background: var(--bs-primary);
        color: #000;
    }

    &.tag-crimson-outline {
        border: 1px solid rgba(var(--bs-primary-rgb), 0.78);
        color: var(--bs-primary);
    }

    &.tag-cyan-solid {
        background: var(--bs-secondary);
        color: #000;
    }

    &.tag-cyan-outline {
        border: 1px solid rgba(var(--bs-secondary-rgb), 0.6);
        color: var(--bs-secondary);
    }

    &.tag-white-solid {
        background: #ffffff;
        color: #000;
    }

    &.tag-muted {
        border: 1px solid rgba(255, 255, 255, 0.24);
        color: rgba(255, 255, 255, 0.68);
    }
}

.log-body {
    flex: 1 1 auto;
    min-width: 0;
    word-break: break-word;
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    column-gap: 0.32rem;
    row-gap: 0.1rem;

    &.is-prewrap {
        display: block;
        white-space: pre-wrap;
    }
}

.log-inline-text {
    white-space: inherit;
}

.log-entity {
    display: inline-flex;
    align-items: baseline;
    gap: 0.22rem;
    padding: 0;
    border: none;
    background: transparent;
    color: #ffffff;
    font-weight: 700;
    font-size: inherit;
    line-height: inherit;
    cursor: default;

    .log-eid {
        font-size: 0.68rem;
        font-weight: 400;
        color: rgba(255, 255, 255, 0.45);
    }

    &.is-clickable {
        cursor: pointer;

        &:hover {
            color: var(--bs-primary);
            text-decoration: underline;
            text-underline-offset: 2px;

            .log-eid {
                color: var(--bs-primary);
            }
        }

        &.is-friendly:hover {
            color: var(--bs-secondary);

            .log-eid {
                color: var(--bs-secondary);
            }
        }
    }
}

.log-actor {
    color: #ffffff;
    font-weight: 700;
}

.log-label {
    color: rgba(255, 255, 255, 0.72);
}

.log-dice {
    display: inline;
    padding: 0 0.24rem;
    border: 1px solid rgba(var(--bs-secondary-rgb), 0.35);
    background: rgba(var(--bs-secondary-rgb), 0.06);
    color: var(--bs-secondary);
    font-size: 0.73rem;
    line-height: 1.3;
    cursor: pointer;
    transition: background-color 0.12s ease, border-color 0.12s ease, color 0.12s ease;

    &:hover {
        background: var(--bs-secondary);
        border-color: var(--bs-secondary);
        color: #000;
    }
}

.log-arrow {
    color: rgba(255, 255, 255, 0.42);
    margin: 0 0.1rem;
}

.log-sep {
    color: rgba(255, 255, 255, 0.32);
}

.log-total {
    color: #ffffff;
    font-weight: 700;
    font-size: 0.84rem;

    &.is-crit {
        color: var(--bs-secondary);
    }

    &.is-fumble {
        color: var(--bs-primary);
    }
}

.log-breakdown {
    font-size: 0.7rem;
    color: rgba(255, 255, 255, 0.46);
}

.log-delta-neg {
    color: var(--bs-primary);
    font-weight: 700;
}

.log-delta-pos {
    color: var(--bs-secondary);
    font-weight: 700;
}

.log-xp-delta {
    color: rgba(255, 255, 255, 0.9);
    font-weight: 700;
}

.log-hp {
    font-size: 0.74rem;
}

.log-badge {
    display: inline-block;
    padding: 0 0.28rem;
    font-size: 0.6rem;
    font-weight: 700;
    letter-spacing: 0.5px;
    line-height: 1.45;

    &.badge-cyan {
        background: var(--bs-secondary);
        color: #000;
    }

    &.badge-crimson {
        background: var(--bs-primary);
        color: #000;
    }

    &.badge-white {
        background: #ffffff;
        color: #000;
    }
}

@keyframes loading {
    0% {
        text-shadow: 0px 0px 0px inherit;
    }

    100% {
        text-shadow: 0px 0px 15px cyan;
    }
}

@keyframes spin {
    0% {
        transform: rotate(0deg);
    }

    100% {
        transform: rotate(360deg);
    }
}

.processing {
    font-size: small;
    text-transform: uppercase;
    animation: loading 2s ease infinite;
    animation-fill-mode: both;
    animation-direction: alternate;
}

.load {
    animation: spin 0.5s steps(5) infinite;
    display: inline-block;
    transform-origin: center;
    font-size: large;
    vertical-align: middle;
}
</style>
