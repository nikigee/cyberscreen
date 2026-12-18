<template>
    <div
        class="boot-overlay"
        :class="{
            'is-exiting': exiting,
            'is-fast-exit': fastExit,
            'is-ready': ready
        }"
        role="dialog"
        aria-modal="true"
        aria-label="HADES Cyberscreen boot sequence"
        @pointerdown="skipBoot"
    >
        <!-- Boot-only CRT atmosphere (unmounted when boot completes) -->
        <div class="boot-scanlines" aria-hidden="true"></div>
        <div class="boot-vignette" aria-hidden="true"></div>

        <div class="boot-shell font-monospace">
            <!-- Phase 1: BIOS / POST Header + ASCII Banner -->
            <header class="boot-header" :class="{ 'is-visible': headerVisible }">
                <div class="bios-meta">
                    <div>HADES BOOTLOADER v2.3.84 // CUSTOM SOFTWARE BY hades (2084) // ฅ^•ﻌ•^ฅ</div>
                    <div class="bios-sub">
                        CPU: KENDACHI-IX NEURAL BUS @ 14.2 GHz
                        <span class="mx-2">|</span>
                        MEM: 65536 MB OK
                        <span class="mx-2">|</span>
                        TTY: tty0
                    </div>
                </div>

                <div class="banner-wrap">
                    <pre class="ascii-banner" aria-hidden="true">{{ HADES_ASCII_BANNER }}</pre>
                    <div class="banner-caption">
                        <span class="text-white fw-bold">CYBERSCREEN</span>
                        <span class="text-muted mx-2">//</span>
                        <span class="text-secondary">CUSTOM KERNEL 6.84-hades</span>
                        <span class="text-muted mx-2">//</span>
                        <span class="text-muted">[サイバーパンク関連ツールセット]</span>
                    </div>
                </div>
            </header>

            <!-- Phase 2: Linux dmesg / systemd service stream -->
            <main ref="feedRef" class="boot-feed">
                <div
                    v-for="line in visibleLines"
                    :key="line.id"
                    class="boot-line"
                >
                    <span class="ktime">[{{ line.ktime.padStart(10, ' ') }}]</span>
                    <span class="kstatus" :class="`st-${line.status}`">{{ statusLabel(line.status) }}</span>
                    <span class="kmsg">
                        <span class="ktext">{{ line.text }}</span>
                        <span v-if="line.detail" class="kdetail"> {{ line.detail }}</span>
                    </span>
                </div>

                <div v-if="headerVisible && !ready" class="boot-cursor-line">
                    <span class="boot-cursor" aria-hidden="true">█</span>
                </div>
            </main>

            <!-- Phase 3: Bottom Progress & Status Bar -->
            <footer class="boot-footer">
                <div class="progress-track">
                    <div class="progress-fill" :style="{ width: `${progressPercent}%` }"></div>
                </div>
                <div class="footer-meta d-flex justify-content-between align-items-center gap-2">
                    <div v-if="ready" class="status-online text-secondary fw-bold">
                        // SYSTEM ONLINE — WELCOME, OPERATOR
                    </div>
                    <div v-else class="status-loading text-muted">
                        // INITIALIZING SUBSYSTEMS...
                        <span class="text-white ms-1">{{ progressPercent }}%</span>
                    </div>
                    <div class="skip-hint text-muted">
                        [CLICK OR PRESS ANY KEY TO SKIP]
                    </div>
                </div>
            </footer>
        </div>
    </div>
</template>

<script setup>
import { ref, computed, nextTick, onMounted, onBeforeUnmount } from 'vue';
import { useBootStore } from '@/stores/bootStore';
import { useCommandStore } from '@/stores/commandStore';
import { useSaveStore } from '@/stores/saveStore';
import { useMagicDice } from '@/stores/mdStore';
import { useAIStore } from '@/stores/datafort';
import { STATBLOCK_PRESETS, WEAPON_PRESETS } from '@/utils/statblock';
import { HADES_ASCII_BANNER, buildBootSteps } from '@/utils/bootScript';

const bootStore = useBootStore();
const commandStore = useCommandStore();
const saveStore = useSaveStore();
const { cyberlog } = useMagicDice();
const ai = useAIStore();

const feedRef = ref(null);
const headerVisible = ref(false);
const visibleLines = ref([]);
const totalSteps = ref(16);
const ready = ref(false);
const exiting = ref(false);
const fastExit = ref(false);

let timers = [];
let disposed = false;
let mountedAt = 0;
let prevBodyOverflow = '';
let pingResult = null;

const progressPercent = computed(() => {
    if (ready.value) return 100;
    if (totalSteps.value <= 0) return 0;
    return Math.min(99, Math.round((visibleLines.value.length / totalSteps.value) * 100));
});

function statusLabel(status) {
    if (status === 'ok') return '[  OK  ]';
    if (status === 'warn') return '[ WARN ]';
    if (status === 'wait') return '[ WAIT ]';
    return '[ INFO ]';
}

function schedule(fn, delay) {
    const id = window.setTimeout(() => {
        if (!disposed) fn();
    }, delay);
    timers.push(id);
    return id;
}

function clearAllTimers() {
    timers.forEach((id) => window.clearTimeout(id));
    timers = [];
}

function scrollFeedToBottom() {
    nextTick(() => {
        if (feedRef.value) {
            feedRef.value.scrollTop = feedRef.value.scrollHeight;
        }
    });
}

function applyDatafortLineResult(result) {
    const line = visibleLines.value.find((l) => l.id === 'datafort');
    if (!line) return;
    if (result?.online) {
        line.status = 'ok';
        line.text = 'hades-datafort uplink ONLINE';
        line.detail = `(gpt-6-luna · ${result.latencyMs}ms)`;
    } else {
        line.status = 'warn';
        line.text = 'hades-datafort uplink OFFLINE';
        line.detail = '(AI commands standby)';
    }
}

function gatherTelemetry() {
    const all = Array.from(commandStore.entities.values());
    const friendlies = all.filter((e) => e.friendly).length;
    const hostiles = all.length - friendlies;
    const logEntries = cyberlog.log.filter((entry) => !entry.isDateMarker).length;

    return {
        totalEntities: all.length,
        hostiles,
        friendlies,
        savedEncounters: saveStore.saves.length,
        logEntries,
        tierCount: STATBLOCK_PRESETS.length,
        weaponCount: WEAPON_PRESETS.length,
        datafortHost: ai.getHost()
    };
}

function finishExit(isFast = false) {
    if (exiting.value || disposed) return;
    clearAllTimers();
    fastExit.value = isFast;
    exiting.value = true;
    const exitDuration = isFast ? 160 : 380;
    const id = window.setTimeout(() => {
        if (!disposed) {
            bootStore.finishBoot();
        }
    }, exitDuration);
    timers.push(id);
}

function skipBoot() {
    if (Date.now() - mountedAt < 120) return;
    finishExit(true);
}

function handleKeyDown(event) {
    // Allow browser reload/devtools shortcuts (Ctrl+R, Cmd+R, F5, etc.) and bare modifier keys
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (['Shift', 'Control', 'Alt', 'Meta', 'F5', 'F12'].includes(event.key)) return;
    if (event.repeat) return;

    event.preventDefault();
    event.stopPropagation();
    skipBoot();
}

onMounted(() => {
    mountedAt = Date.now();
    prevBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // Blur any previously focused element (e.g. command bar when typing `reboot`)
    if (document.activeElement && typeof document.activeElement.blur === 'function') {
        document.activeElement.blur();
    }

    window.addEventListener('keydown', handleKeyDown, { capture: true });

    const steps = buildBootSteps(gatherTelemetry());
    totalSteps.value = steps.length;

    // Kick off non-blocking uplink probe immediately so it never delays the boot timeline
    ai.ping(2500).then((res) => {
        if (disposed) return;
        pingResult = res;
        applyDatafortLineResult(res);
    });

    // Phase 1: BIOS header + ASCII banner
    schedule(() => {
        headerVisible.value = true;
    }, 60);

    // Phase 2: Staggered systemd stream (~420ms -> ~3.18s)
    let elapsed = 400;
    steps.forEach((step) => {
        elapsed += step.delayMs;
        schedule(() => {
            const entry = { ...step };
            visibleLines.value.push(entry);
            scrollFeedToBottom();

            if (step.id === 'datafort' && pingResult) {
                // Brief [ WAIT ] beat before flipping to resolved status for authentic feel
                schedule(() => applyDatafortLineResult(pingResult), 160);
            }
        }, elapsed);
    });

    // Phase 3: Lock-in at 100% (~3.4s)
    schedule(() => {
        const dfLine = visibleLines.value.find((l) => l.id === 'datafort');
        if (dfLine && dfLine.status === 'wait') {
            applyDatafortLineResult(pingResult || { online: false });
        }
        ready.value = true;
        scrollFeedToBottom();
    }, elapsed + 220);

    // Phase 4: Sleek CRT exit (~3.95s -> ~4.3s)
    schedule(() => {
        finishExit(false);
    }, elapsed + 740);
});

onBeforeUnmount(() => {
    disposed = true;
    clearAllTimers();
    window.removeEventListener('keydown', handleKeyDown, { capture: true });
    document.body.style.overflow = prevBodyOverflow;
});
</script>

<style lang="scss" scoped>
.boot-overlay {
    position: fixed;
    inset: 0;
    z-index: 9999;
    background: #000000;
    color: rgba(255, 255, 255, 0.88);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 1.5rem 1.25rem;
    cursor: pointer;
    user-select: none;
    overflow: hidden;
    transition: opacity 0.36s ease, transform 0.36s cubic-bezier(0.22, 1, 0.36, 1);

    &.is-exiting {
        opacity: 0;
        transform: scaleY(0.985);
        pointer-events: none;
    }

    &.is-fast-exit {
        transition: opacity 0.16s ease;
        transform: none;
    }
}

.boot-scanlines {
    position: fixed;
    inset: 0;
    pointer-events: none;
    z-index: 2;
    background: repeating-linear-gradient(
        0deg,
        rgba(255, 255, 255, 0.028) 0px,
        rgba(255, 255, 255, 0.028) 1px,
        transparent 1px,
        transparent 3px
    );
}

.boot-vignette {
    position: fixed;
    inset: 0;
    pointer-events: none;
    z-index: 3;
    background: radial-gradient(
        ellipse at center,
        transparent 52%,
        rgba(0, 0, 0, 0.82) 100%
    );
}

.boot-shell {
    position: relative;
    z-index: 1;
    width: 100%;
    max-width: 820px;
    height: min(620px, calc(100vh - 3rem));
    display: flex;
    flex-direction: column;
    text-align: left;
}

.boot-header {
    flex: 0 0 auto;
    opacity: 0;
    transform: translateY(-4px);
    transition: opacity 0.22s ease, transform 0.22s ease;
    padding-bottom: 0.75rem;
    border-bottom: 1px solid rgba(var(--bs-primary-rgb), 0.55);

    &.is-visible {
        opacity: 1;
        transform: translateY(0);
    }
}

.bios-meta {
    font-size: 0.7rem;
    line-height: 1.4;
    color: rgba(255, 255, 255, 0.68);
    letter-spacing: 0.4px;
}

.bios-sub {
    color: rgba(255, 255, 255, 0.42);
    font-size: 0.66rem;
    word-break: break-word;
}

.banner-wrap {
    margin-top: 0.85rem;
}

.ascii-banner {
    margin: 0;
    color: var(--bs-primary);
    font-family: inherit;
    font-size: clamp(0.42rem, 1.35vw, 0.82rem);
    line-height: 1.1;
    letter-spacing: 0.5px;
    text-shadow: 0 0 14px rgba(var(--bs-primary-rgb), 0.42);
    overflow: hidden;
}

.banner-caption {
    margin-top: 0.5rem;
    font-size: 0.7rem;
    letter-spacing: 0.8px;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
}

.boot-feed {
    flex: 1 1 auto;
    min-height: 0;
    overflow-y: auto;
    padding: 0.75rem 0;
    scrollbar-width: none;

    &::-webkit-scrollbar {
        display: none;
    }
}

.boot-line {
    display: flex;
    align-items: baseline;
    gap: 0.5rem;
    font-size: 0.76rem;
    line-height: 1.5;
}

.ktime {
    flex: 0 0 auto;
    color: rgba(255, 255, 255, 0.34);
    font-size: 0.7rem;
    white-space: pre;
}

.kstatus {
    flex: 0 0 auto;
    font-weight: 700;
    font-size: 0.72rem;
    white-space: pre;

    &.st-ok {
        color: var(--bs-secondary);
    }

    &.st-warn {
        color: var(--bs-primary);
    }

    &.st-info {
        color: rgba(255, 255, 255, 0.65);
    }

    &.st-wait {
        color: #ffffff;
        animation: pulse-wait 0.7s ease-in-out infinite alternate;
    }
}

.kmsg {
    flex: 1 1 auto;
    min-width: 0;
    word-break: break-word;
}

.ktext {
    color: rgba(255, 255, 255, 0.9);
}

.kdetail {
    color: rgba(255, 255, 255, 0.48);
    font-size: 0.72rem;
}

.boot-cursor-line {
    margin-top: 0.25rem;
    padding-left: 0.1rem;
}

.boot-cursor {
    color: var(--bs-secondary);
    font-size: 0.78rem;
    animation: blink 0.65s steps(2, start) infinite;
}

.boot-footer {
    flex: 0 0 auto;
    padding-top: 0.65rem;
    border-top: 1px solid rgba(255, 255, 255, 0.12);
}

.progress-track {
    width: 100%;
    height: 2px;
    background: rgba(255, 255, 255, 0.12);
    overflow: hidden;
    margin-bottom: 0.45rem;
}

.progress-fill {
    height: 100%;
    background: var(--bs-secondary);
    box-shadow: 0 0 8px rgba(var(--bs-secondary-rgb), 0.7);
    transition: width 0.18s ease-out;
}

.footer-meta {
    font-size: 0.68rem;
    letter-spacing: 0.6px;
}

.status-online {
    letter-spacing: 1px;
    text-shadow: 0 0 10px rgba(var(--bs-secondary-rgb), 0.55);
}

.skip-hint {
    font-size: 0.62rem;
    letter-spacing: 0.6px;
    opacity: 0.72;
    white-space: nowrap;
}

@keyframes blink {
    to {
        visibility: hidden;
    }
}

@keyframes pulse-wait {
    from {
        opacity: 0.45;
    }
    to {
        opacity: 1;
    }
}

@media (max-width: 575.98px) {
    .ktime {
        display: none;
    }

    .boot-line {
        font-size: 0.72rem;
    }

    .footer-meta {
        flex-direction: column;
        align-items: flex-start !important;
        gap: 0.25rem !important;
    }
}
</style>
