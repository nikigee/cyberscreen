import { ref } from 'vue';
import { defineStore } from 'pinia';

export const useStatblockUiStore = defineStore('statblockUi', () => {
    const activeEntityId = ref(null);
    const pinned = ref(false);
    const editing = ref(false);
    const anchorRect = ref(null);
    const lastRoll = ref(null);

    let anchorEl = null;
    let closeTimer = null;

    function captureRect(el) {
        if (!el || typeof el.getBoundingClientRect !== 'function') {
            anchorRect.value = null;
            return;
        }
        const r = el.getBoundingClientRect();
        const next = {
            top: r.top,
            left: r.left,
            right: r.right,
            bottom: r.bottom,
            width: r.width,
            height: r.height
        };
        const prev = anchorRect.value;
        if (
            prev &&
            Math.abs(prev.top - next.top) < 0.5 &&
            Math.abs(prev.left - next.left) < 0.5 &&
            Math.abs(prev.right - next.right) < 0.5 &&
            Math.abs(prev.bottom - next.bottom) < 0.5 &&
            Math.abs(prev.width - next.width) < 0.5 &&
            Math.abs(prev.height - next.height) < 0.5
        ) {
            return;
        }
        anchorRect.value = next;
    }

    function updateAnchorRect() {
        if (anchorEl && document.body.contains(anchorEl)) {
            captureRect(anchorEl);
            return;
        }
        if (activeEntityId.value) {
            const found = document.querySelector(`[data-statblock-trigger="${activeEntityId.value}"]`);
            if (found) {
                anchorEl = found;
                captureRect(found);
            }
        }
    }

    function cancelClose() {
        if (closeTimer) {
            clearTimeout(closeTimer);
            closeTimer = null;
        }
    }

    function scheduleClose(delay = 180) {
        if (pinned.value) return;
        cancelClose();
        closeTimer = setTimeout(() => {
            if (!pinned.value) {
                activeEntityId.value = null;
                editing.value = false;
                anchorEl = null;
                anchorRect.value = null;
            }
            closeTimer = null;
        }, delay);
    }

    function openPreview(entityId, el) {
        if (!entityId) return;
        // Do not hijack a pinned statblock when hovering over other rows
        if (pinned.value && activeEntityId.value !== entityId) return;

        cancelClose();
        const switching = activeEntityId.value !== entityId;
        activeEntityId.value = entityId;
        anchorEl = el || null;
        captureRect(el);

        if (switching) {
            lastRoll.value = null;
            editing.value = false;
        }
    }

    function togglePinEdit(entityId, el) {
        if (!entityId) return;
        cancelClose();

        if (pinned.value && activeEntityId.value === entityId && editing.value) {
            close();
            return;
        }

        const switching = activeEntityId.value !== entityId;
        activeEntityId.value = entityId;
        anchorEl = el || null;
        captureRect(el);
        pinned.value = true;
        editing.value = true;

        if (switching) {
            lastRoll.value = null;
        }
    }

    function openForCommand(entityId, { edit = true } = {}) {
        if (!entityId) return;
        cancelClose();

        const trigger = document.querySelector(`[data-statblock-trigger="${entityId}"]`);
        if (trigger && typeof trigger.scrollIntoView === 'function') {
            trigger.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }

        const switching = activeEntityId.value !== entityId;
        activeEntityId.value = entityId;
        anchorEl = trigger || null;
        captureRect(trigger);
        pinned.value = true;
        editing.value = edit;

        if (switching) {
            lastRoll.value = null;
        }
    }

    function setPinned(val) {
        cancelClose();
        pinned.value = !!val;
        if (!pinned.value) {
            editing.value = false;
        }
    }

    function setEditing(val) {
        cancelClose();
        editing.value = !!val;
        if (editing.value) {
            pinned.value = true;
        }
    }

    function recordRoll(payload) {
        lastRoll.value = {
            ...payload,
            timestamp: Date.now()
        };
    }

    function close() {
        cancelClose();
        activeEntityId.value = null;
        pinned.value = false;
        editing.value = false;
        anchorEl = null;
        anchorRect.value = null;
        lastRoll.value = null;
    }

    return {
        activeEntityId,
        pinned,
        editing,
        anchorRect,
        lastRoll,
        openPreview,
        scheduleClose,
        cancelClose,
        togglePinEdit,
        openForCommand,
        setPinned,
        setEditing,
        updateAnchorRect,
        recordRoll,
        close
    };
});
