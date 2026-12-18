import { ref } from 'vue';
import { defineStore } from 'pinia';

const SESSION_KEY = 'hades_booted';

function shouldAutoBoot() {
    if (typeof window === 'undefined') return false;
    try {
        if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
            return false;
        }
        return !sessionStorage.getItem(SESSION_KEY);
    } catch {
        return false;
    }
}

export const useBootStore = defineStore('boot', () => {
    const active = ref(shouldAutoBoot());
    const runId = ref(1);

    function triggerBoot() {
        runId.value += 1;
        active.value = true;
    }

    function finishBoot() {
        active.value = false;
        try {
            sessionStorage.setItem(SESSION_KEY, '1');
        } catch {
            // ignore storage restrictions
        }
    }

    return {
        active,
        runId,
        triggerBoot,
        finishBoot
    };
});
