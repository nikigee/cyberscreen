<template>
    <div class="dice-tray text-start">
        <!-- Header Row -->
        <div class="d-flex justify-content-between align-items-baseline mb-2">
            <h2 class="header_text mb-0">運DICE</h2>
            <div class="d-flex align-items-center gap-2">
                <span class="tray-meta font-monospace text-muted">
                    // {{ md.diceHistory.length > 0 ? `${md.diceHistory.length} ${md.diceHistory.length === 1 ? 'ROLL' : 'ROLLS'}` : 'STANDBY' }}
                </span>
                <button
                    v-if="md.diceHistory.length > 0"
                    type="button"
                    class="tray-clear-btn font-monospace"
                    title="Clear dice tray history"
                    @click="clearHistory"
                >
                    CLEAR
                </button>
            </div>
        </div>

        <!-- Primary Roll Result Card -->
        <div
            v-if="latestRoll"
            class="roll-card"
            :class="rollCardStateClass"
            role="button"
            tabindex="0"
            :title="`Click to re-roll ${latestRoll.dice}`"
            @click="rollExpr(latestRoll.dice)"
            @keydown.enter.prevent="rollExpr(latestRoll.dice)"
        >
            <!-- Top telemetry line -->
            <div class="roll-header d-flex justify-content-between align-items-center gap-2">
                <div class="d-flex align-items-center gap-1 min-w-0 flex-wrap">
                    <span class="formula-chip font-monospace text-uppercase">{{ latestRoll.dice }}</span>
                    <span v-if="latestStatus === 'crit'" class="status-badge badge-cyan font-monospace">CRIT</span>
                    <span v-else-if="latestStatus === 'max'" class="status-badge badge-cyan font-monospace">MAX</span>
                    <span v-else-if="latestStatus === 'fumble'" class="status-badge badge-crimson font-monospace">FUMBLE</span>
                </div>
                <div class="d-flex align-items-center gap-1 flex-shrink-0">
                    <button
                        type="button"
                        class="roll-action-btn"
                        :title="`Re-roll ${latestRoll.dice}`"
                        aria-label="Re-roll"
                        @click.stop="rollExpr(latestRoll.dice)"
                    >
                        <i class="bi bi-arrow-clockwise"></i>
                    </button>
                    <button
                        type="button"
                        class="roll-action-btn"
                        title="Dismiss roll"
                        aria-label="Dismiss roll"
                        @click.stop="dismissLatest"
                    >
                        <i class="bi bi-x-lg"></i>
                    </button>
                </div>
            </div>

            <!-- Total + Individual Die Tiles -->
            <div class="roll-main d-flex align-items-center gap-3 mt-1">
                <div class="total-col text-center flex-shrink-0">
                    <div class="total-value font-monospace fw-bold" :class="totalClass">
                        {{ latestRoll.total }}
                    </div>
                    <div class="total-label font-monospace">TOTAL</div>
                </div>

                <div class="dice-col flex-grow-1 min-w-0">
                    <div v-if="latestRoll.list && latestRoll.list.length > 0" class="dice-groups">
                        <div
                            v-for="(single, gIdx) in latestRoll.list"
                            :key="gIdx"
                            class="die-group"
                        >
                            <span v-if="latestRoll.list.length > 1" class="group-tag font-monospace">
                                {{ single.string }}
                            </span>
                            <span
                                v-for="(val, dIdx) in single.list"
                                :key="dIdx"
                                class="die-tile font-monospace"
                                :class="dieTileClass(val, single.stats?.face)"
                                :title="`d${single.stats?.face ?? '?'}: ${val}`"
                            >
                                {{ val }}
                            </span>
                        </div>
                    </div>
                    <div v-if="latestBreakdown" class="breakdown-text font-monospace">
                        = {{ latestBreakdown }}
                    </div>
                </div>
            </div>
        </div>

        <!-- Empty State -->
        <div v-else class="roll-card roll-empty">
            <div class="empty-prompt font-monospace">&gt; ...feeling lucky?</div>
            <div class="empty-hint font-monospace text-muted">pick a die below or roll from any statblock</div>
        </div>

        <!-- Recent Rolls Strip (last 3 prior rolls) -->
        <div v-if="recentRolls.length > 0" class="recent-strip mt-1">
            <span class="strip-label font-monospace">PREV</span>
            <div class="d-flex flex-wrap gap-1 min-w-0">
                <button
                    v-for="(entry, idx) in recentRolls"
                    :key="idx"
                    type="button"
                    class="recent-pill font-monospace"
                    :title="`Re-roll ${entry.dice}`"
                    @click="rollExpr(entry.dice)"
                >
                    <span class="text-muted">{{ entry.dice }}</span>
                    <span class="recent-arrow">→</span>
                    <span class="text-white fw-bold">{{ entry.total }}</span>
                </button>
            </div>
        </div>

        <!-- Signature Hairline Divider -->
        <div class="eol-divider font-monospace">
            <span>終了行</span>
        </div>

        <!-- Compact 1-Click Polyhedral Bar -->
        <div class="poly-grid">
            <button
                v-for="die in POLY_DICE"
                :key="die"
                type="button"
                class="poly-btn font-monospace"
                :class="{ 'is-d20': die === 'd20' }"
                :title="`Roll 1${die}`"
                @click="rollExpr(die)"
            >
                {{ die }}
            </button>
        </div>

        <!-- Equipment / Inventory Quickrolls -->
        <div v-if="commandParser.quickrolls.length > 0" class="quickroll-strip mt-2">
            <span class="strip-label font-monospace">GEAR</span>
            <div class="d-flex flex-wrap gap-1 min-w-0">
                <button
                    v-for="quickroll in commandParser.quickrolls"
                    :key="quickroll"
                    type="button"
                    class="quickroll-pill font-monospace"
                    :title="`Roll ${quickroll}`"
                    @click="rollExpr(quickroll)"
                >
                    {{ quickroll }}
                </button>
            </div>
        </div>
    </div>
</template>

<script setup>
import { computed } from 'vue';
import { useCommandStore } from '@/stores/commandStore';
import { useMagicDice } from '@/stores/mdStore';
import { buildRollBreakdown } from '@/utils/consoleFormat';

const POLY_DICE = ['d4', 'd6', 'd8', 'd10', 'd12', 'd20', 'd100'];

const { md, roll } = useMagicDice();
const commandParser = useCommandStore();

const latestRoll = computed(() => {
    const len = md.diceHistory.length;
    return len > 0 ? md.diceHistory[len - 1] : null;
});

const recentRolls = computed(() => {
    const len = md.diceHistory.length;
    if (len <= 1) return [];
    return md.diceHistory.slice(Math.max(0, len - 4), len - 1).reverse();
});

const isSingleD20Roll = (d) => {
    if (!d?.list || d.list.length !== 1) return false;
    const s = d.list[0];
    return s?.stats?.face === 20 && s?.stats?.iterator === 1;
};

const latestStatus = computed(() => {
    const d = latestRoll.value;
    if (!d) return 'normal';
    if (isSingleD20Roll(d)) {
        const v = d.list[0].list?.[0];
        if (v === 20) return 'crit';
        if (v === 1) return 'fumble';
    }
    if (d.max !== undefined && d.total === d.max && (d.verboseList?.length ?? 0) > 0) {
        return 'max';
    }
    return 'normal';
});

const rollCardStateClass = computed(() => {
    if (latestStatus.value === 'crit' || latestStatus.value === 'max') return 'is-high';
    if (latestStatus.value === 'fumble') return 'is-low';
    return '';
});

const totalClass = computed(() => {
    if (latestStatus.value === 'crit' || latestStatus.value === 'max') return 'text-secondary';
    if (latestStatus.value === 'fumble') return 'text-primary';
    return 'text-white';
});

const latestBreakdown = computed(() => {
    if (!latestRoll.value) return '';
    return buildRollBreakdown(latestRoll.value);
});

const dieTileClass = (val, face) => {
    if (!face || face <= 1) return '';
    if (val === face) return 'is-max';
    if (val === 1) return 'is-min';
    return '';
};

const rollExpr = (expr) => {
    if (!expr) return;
    roll(expr, {
        detectCrit: /^1?d20(?:\b|[+-]|\s|$)/i.test(String(expr).trim())
    });
};

const dismissLatest = () => {
    if (md.diceHistory.length > 0) {
        md.diceHistory.pop();
    }
};

const clearHistory = () => {
    md.diceHistory.splice(0, md.diceHistory.length);
};
</script>

<style lang="scss" scoped>
.tray-meta {
    font-size: 0.68rem;
    letter-spacing: 0.7px;
}

.tray-clear-btn {
    border: 1px solid rgba(255, 255, 255, 0.16);
    background: transparent;
    color: rgba(255, 255, 255, 0.55);
    font-size: 0.58rem;
    letter-spacing: 0.6px;
    padding: 0.06rem 0.34rem;
    cursor: pointer;
    transition: border-color 0.14s ease, color 0.14s ease;

    &:hover {
        border-color: var(--bs-primary);
        color: var(--bs-primary);
    }
}

.roll-card {
    background: rgba(255, 255, 255, 0.022);
    border: 1px solid rgba(255, 255, 255, 0.12);
    border-left: 3px solid rgba(var(--bs-primary-rgb), 0.7);
    padding: 0.5rem 0.65rem 0.55rem;
    cursor: pointer;
    transition: border-color 0.15s ease, background-color 0.15s ease;

    &:hover {
        background: rgba(255, 255, 255, 0.04);
        border-color: rgba(255, 255, 255, 0.22);
        border-left-color: var(--bs-primary);
    }

    &.is-high {
        border-left-color: var(--bs-secondary);
        background: rgba(var(--bs-secondary-rgb), 0.05);

        &:hover {
            border-left-color: var(--bs-secondary);
        }
    }

    &.is-low {
        border-left-color: var(--bs-primary);
        background: rgba(var(--bs-primary-rgb), 0.08);
    }

    &.roll-empty {
        cursor: default;
        border-left-color: rgba(255, 255, 255, 0.22);
        padding: 0.7rem 0.7rem;

        &:hover {
            background: rgba(255, 255, 255, 0.022);
            border-color: rgba(255, 255, 255, 0.12);
            border-left-color: rgba(255, 255, 255, 0.22);
        }
    }
}

.empty-prompt {
    font-size: 0.82rem;
    color: rgba(255, 255, 255, 0.62);
}

.empty-hint {
    font-size: 0.66rem;
    margin-top: 2px;
}

.formula-chip {
    font-size: 0.68rem;
    color: rgba(255, 255, 255, 0.78);
    background: rgba(255, 255, 255, 0.05);
    border: 1px solid rgba(255, 255, 255, 0.12);
    padding: 0.04rem 0.34rem;
    letter-spacing: 0.4px;
}

.status-badge {
    font-size: 0.58rem;
    font-weight: 700;
    letter-spacing: 0.6px;
    padding: 0.06rem 0.3rem;
    line-height: 1.3;

    &.badge-cyan {
        background: var(--bs-secondary);
        color: #000;
    }

    &.badge-crimson {
        background: var(--bs-primary);
        color: #000;
    }
}

.roll-action-btn {
    width: 22px;
    height: 22px;
    padding: 0;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border: 1px solid transparent;
    background: transparent;
    color: rgba(255, 255, 255, 0.45);
    font-size: 0.72rem;
    cursor: pointer;
    transition: color 0.12s ease, border-color 0.12s ease;

    &:hover {
        color: #fff;
        border-color: rgba(255, 255, 255, 0.2);
    }
}

.total-col {
    min-width: 52px;
    padding-right: 0.65rem;
    border-right: 1px solid rgba(255, 255, 255, 0.12);
}

.total-value {
    font-size: 1.85rem;
    line-height: 1.05;
    letter-spacing: -0.5px;
}

.total-label {
    font-size: 0.58rem;
    letter-spacing: 0.9px;
    color: rgba(255, 255, 255, 0.42);
    margin-top: 2px;
}

.dice-groups {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.35rem;
}

.die-group {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.22rem;
}

.group-tag {
    font-size: 0.6rem;
    color: rgba(255, 255, 255, 0.42);
    margin-right: 2px;
}

.die-tile {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 26px;
    height: 26px;
    padding: 0 0.25rem;
    border: 1px solid rgba(var(--bs-primary-rgb), 0.7);
    background: rgba(var(--bs-primary-rgb), 0.08);
    color: #fff;
    font-size: 0.82rem;
    font-weight: 700;
    line-height: 1;

    &.is-max {
        border-color: var(--bs-secondary);
        background: rgba(var(--bs-secondary-rgb), 0.18);
        color: var(--bs-secondary);
    }

    &.is-min {
        border-color: var(--bs-primary);
        background: var(--bs-primary);
        color: #000;
    }
}

.breakdown-text {
    font-size: 0.7rem;
    color: rgba(255, 255, 255, 0.48);
    margin-top: 0.28rem;
    word-break: break-word;
}

.recent-strip,
.quickroll-strip {
    display: flex;
    align-items: baseline;
    gap: 0.4rem;
}

.strip-label {
    font-size: 0.58rem;
    letter-spacing: 0.7px;
    color: rgba(255, 255, 255, 0.38);
    flex-shrink: 0;
    min-width: 30px;
}

.recent-pill {
    display: inline-flex;
    align-items: center;
    gap: 0.2rem;
    padding: 0.05rem 0.34rem;
    border: 1px solid rgba(255, 255, 255, 0.1);
    background: rgba(255, 255, 255, 0.02);
    font-size: 0.68rem;
    cursor: pointer;
    transition: border-color 0.12s ease, background-color 0.12s ease;

    &:hover {
        border-color: rgba(var(--bs-secondary-rgb), 0.6);
        background: rgba(var(--bs-secondary-rgb), 0.08);
    }
}

.recent-arrow {
    color: rgba(255, 255, 255, 0.32);
}

.eol-divider {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    margin: 0.5rem 0 0.45rem;
    font-size: 0.64rem;
    letter-spacing: 2px;
    color: rgba(255, 255, 255, 0.35);
    user-select: none;

    &::before,
    &::after {
        content: '';
        flex: 1 1 auto;
        height: 1px;
        background: rgba(255, 255, 255, 0.12);
    }
}

.poly-grid {
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));
    gap: 0.25rem;
}

.poly-btn {
    border: 1px solid rgba(255, 255, 255, 0.14);
    background: rgba(255, 255, 255, 0.025);
    color: rgba(255, 255, 255, 0.78);
    font-size: 0.68rem;
    padding: 0.24rem 0;
    text-align: center;
    cursor: pointer;
    transition: border-color 0.12s ease, background-color 0.12s ease, color 0.12s ease;

    &:hover {
        border-color: var(--bs-secondary);
        background: rgba(var(--bs-secondary-rgb), 0.12);
        color: var(--bs-secondary);
    }

    &.is-d20 {
        border-color: rgba(var(--bs-secondary-rgb), 0.42);
        color: var(--bs-secondary);

        &:hover {
            background: var(--bs-secondary);
            color: #000;
        }
    }
}

.quickroll-pill {
    border: 1px solid rgba(var(--bs-primary-rgb), 0.65);
    background: rgba(var(--bs-primary-rgb), 0.06);
    color: var(--bs-primary);
    font-size: 0.7rem;
    padding: 0.1rem 0.42rem;
    cursor: pointer;
    user-select: none;
    transition: all 0.12s ease;

    &:hover {
        background: var(--bs-primary);
        border-color: var(--bs-primary);
        color: #000;
    }
}

.min-w-0 {
    min-width: 0;
}
</style>
