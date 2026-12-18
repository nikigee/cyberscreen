<script setup>
import ActivityLog from '@/components/ActivityLog.vue';
import CombatTracker from '@/components/CombatTracker.vue';
import DiceRoller from '@/components/DiceRoller.vue';
import CommandBar from '@/components/CommandBar.vue';
import InitMenu from '@/components/InitMenu.vue';
import EditEntity from '@/components/EditEntity.vue';
import InitWheel from '@/components/InitWheel.vue';
import SaveList from '@/components/SaveList.vue';
import SaveMenu from '@/components/SaveMenu.vue';
import StatblockPopover from '@/components/StatblockPopover.vue';
import { useBootStore } from '@/stores/bootStore';

const bootStore = useBootStore();
</script>

<template>
    <div class="container text-center pt-2 main">
        <div class="row justify-content-center">
            <!-- For tracking enemies and party members in combat -->
            <div class="col-lg mb-3">
                <InitWheel />
                <CombatTracker />
            </div>
            <!-- Log for activity and the dice tray to display dice rolls -->
            <div class="col-lg-4">
                <div class="sticky-lg-top">
                    <ActivityLog />
                    <SaveList />
                    <div class="d-flex mt-2">
                        <button class="btn btn-outline-secondary" type="button" data-bs-toggle="dropdown"
                            aria-expanded="false"><i class="bi bi-three-dots-vertical"></i>
                            menu</button>
                        <ul class="dropdown-menu">
                            <li><a class="dropdown-item" href="#" data-bs-toggle="modal" data-bs-target="#initmenu"><i
                                        class="bi bi-filter me-2"></i> Initiative</a></li>
                            <li><a class="dropdown-item" href="#" data-bs-toggle="modal" data-bs-target="#savemenu"><i
                                        class="bi bi-floppy me-2"></i> Saved Encounters</a></li>
                            <li><hr class="dropdown-divider"></li>
                            <li><a class="dropdown-item" href="#" @click.prevent="bootStore.triggerBoot()"><i
                                        class="bi bi-arrow-clockwise me-2"></i> Reboot</a></li>
                        </ul>
                    </div>
                    <DiceRoller class="mt-3" />
                </div>
            </div>
        </div>

    </div>
    <div class="container sticky-bottom pb-4 pt-2 mt-3 parser">
        <div class="d-flex footer justify-content-between align-items-center">
            <div class="text-secondary microsystems text-start d-flex align-items-center"><i
                    class="bi bi-triangle me-2"></i>
                <div>
                    <div>biomon systems online</div>
                    <div>v2.3 - up to date</div>
                </div>
            </div>
            <div class="text-primary watermark text-end">
                <div>2084</div>
                <div>hades ฅ^•ﻌ•^ฅ</div>
            </div>
        </div>
        <CommandBar />
    </div>
    <InitMenu />
    <SaveMenu />
    <EditEntity />
    <StatblockPopover />

</template>

<style lang="scss" scoped>
.parser {
    z-index: 90;
    left: 0;
    right: 0;
    background: linear-gradient(#0000006b, var(--bs-body-bg));
}

.microsystems {
    font-size: 10px;
}

@keyframes spin {
    from {
        transform: rotate3d(0, 0, 0, 0deg);
    }

    to {
        transform: rotate3d(0, 1, 0, 360deg);
    }
}

.footer {
    perspective: 1000px;
}

.microsystems i {
    font-size: 16px;
    animation: spin 2s linear infinite;
    transform-style: preserve-3d;
}

.watermark {
    font-size: 12px;
}
</style>