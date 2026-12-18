<template>
	<div
		class="entity-card-shell text-start"
		:class="{
			'is-friendly': entity.friendly,
			'is-active-turn': isActiveTurn,
			'is-neutralized': isNeutralized,
			'is-stat-open': isStatblockActive,
			'is-stat-pinned': isStatblockPinned
		}"
	>
		<!-- Main Card Body (clicking triggers quickSelect on parent row) -->
		<div class="entity-body">
			<!-- Top telemetry line -->
			<div class="entity-meta d-flex justify-content-between align-items-center gap-2">
				<div class="d-flex align-items-center gap-2 min-w-0 flex-wrap">
					<span class="status-pill font-monospace" :class="isNeutralized ? 'is-down' : 'is-up'">
						<span class="status-dot"></span>{{ isNeutralized ? 'NEUTRALIZED' : 'ALIVE' }}
					</span>
					<span class="id-chip font-monospace">
						<span class="text-muted">ID:</span>{{ entityKey }}
					</span>
					<span v-if="entity.friendly" class="align-tag align-friendly font-monospace">// ALLY</span>
					<span v-if="isActiveTurn" class="turn-tag font-monospace">
						<i class="bi bi-caret-right-fill"></i>TURN
					</span>
				</div>

				<div class="d-flex align-items-center gap-1 flex-shrink-0">
					<span class="vital-chip ac-chip font-monospace" title="Armor Class">
						<i class="bi bi-shield me-1"></i>AC {{ entity.ac }}
					</span>
				</div>
			</div>

			<!-- Primary identity + HP row -->
			<div class="entity-main d-flex justify-content-between align-items-baseline gap-2 mt-1">
				<div class="entity-name-wrap min-w-0">
					<div class="entity-name text-uppercase fw-bold text-truncate" :title="entity.name">
						{{ entity.name }}
					</div>
				</div>

				<div class="vitals-readout flex-shrink-0 text-end">
					<div class="hp-readout font-monospace">
						<span class="hp-label text-muted me-1">HP</span>
						<span class="hp-current fw-bold" :class="hpStateClass">{{ entity.currentHP }}</span>
						<span class="text-muted">/{{ entity.maxHP }}</span>
						<span class="hp-pct text-muted ms-1">({{ hpPercent }}%)</span>
					</div>
					<div v-if="hasXp" class="xp-readout font-monospace" :title="xpTooltip">
						<span class="xp-lvl">LVL {{ xpInfo.level }}</span>
						<span class="xp-sep mx-1">·</span>
						<template v-if="xpInfo.isMaxLevel">
							<span>{{ formatXp(xpInfo.xp) }} XP</span>
							<span class="xp-sep mx-1">·</span>
							<span class="xp-lvl">MAX</span>
						</template>
						<template v-else>
							<span>{{ formatXp(xpInfo.xp) }}/{{ formatXp(xpInfo.nextThreshold) }} XP</span>
						</template>
					</div>
				</div>
			</div>

			<!-- Notes & Equipment tags (only when populated) -->
			<div v-if="entity.notes.length > 0 || entity.inv.length > 0" class="entity-extras mt-1">
				<div v-if="entity.notes.length > 0" class="extra-line">
					<span class="extra-key font-monospace">NOTES</span>
					<div class="d-flex flex-wrap gap-1">
						<span v-for="(note, idx) in entity.notes" :key="`n_${idx}`" class="note-tag">
							{{ note }}
						</span>
					</div>
				</div>
				<div v-if="entity.inv.length > 0" class="extra-line">
					<span class="extra-key font-monospace">GEAR</span>
					<span class="gear-text font-monospace">{{ entity.inv.join(' · ') }}</span>
				</div>
			</div>

			<!-- Integrated Biomon HP bar -->
			<div class="hp-track mt-2">
				<div class="hp-fill" :class="hpBarClass" :style="{ width: clampedPercent + '%' }"></div>
			</div>
			<!-- Subtle XP progress line (only rendered when xp > 0) -->
			<div v-if="hasXp" class="xp-track" :title="xpTooltip">
				<div class="xp-fill" :style="{ width: xpInfo.percent + '%' }"></div>
			</div>
		</div>

		<!-- Integrated Right Statblock Spine -->
		<button
			type="button"
			class="statblock-spine"
			:class="{
				'is-active': isStatblockActive,
				'is-pinned': isStatblockPinned
			}"
			:data-statblock-trigger="entityKey"
			:aria-label="`Statblock for ${entity.name}`"
			title="Hover: statblock & quick rolls · Click: pin & edit"
			@mouseenter="onStatblockEnter"
			@mouseleave="onStatblockLeave"
			@click.stop="onStatblockClick"
		>
			<i class="bi bi-person-vcard spine-icon"></i>
			<span class="spine-tier font-monospace">{{ tierBadge }}</span>
		</button>
	</div>
</template>

<script setup>
import { computed } from 'vue';
import { useStatblockUiStore } from '@/stores/statblockUiStore';
import { formatXp, getXpProgress, normalizeXp } from '@/utils/xp';

const props = defineProps({
	entity: Object,
	entityKey: String,
	isActiveTurn: {
		type: Boolean,
		default: false
	}
});

const statblockUi = useStatblockUiStore();

const isStatblockActive = computed(() => statblockUi.activeEntityId === props.entityKey);
const isStatblockPinned = computed(() => isStatblockActive.value && statblockUi.pinned);
const isNeutralized = computed(() => Number(props.entity?.currentHP) <= 0);

const tierBadge = computed(() => {
	const tier = props.entity?.statblock?.tier;
	return tier ? `TIER ${tier}` : 'STAT';
});

const hpPercent = computed(() => {
	const max = Number(props.entity?.maxHP);
	const cur = Number(props.entity?.currentHP);
	if (!Number.isFinite(max) || max <= 0) return 0;
	return Math.round((cur / max) * 100);
});

const clampedPercent = computed(() => {
	return Math.min(100, Math.max(0, hpPercent.value));
});

const hpStateClass = computed(() => {
	if (isNeutralized.value) return 'text-primary';
	if (hpPercent.value <= 25) return 'text-primary';
	if (hpPercent.value <= 50) return 'text-warning';
	return props.entity?.friendly ? 'text-secondary' : 'text-light';
});

const hpBarClass = computed(() => {
	if (!props.entity?.friendly) return 'is-hostile';
	if (isNeutralized.value || hpPercent.value <= 25) return 'is-critical';
	if (hpPercent.value <= 50) return 'is-bloodied';
	return 'is-friendly';
});

const hasXp = computed(() => normalizeXp(props.entity?.xp) > 0);
const xpInfo = computed(() => getXpProgress(props.entity?.xp));
const xpTooltip = computed(() => {
	const info = xpInfo.value;
	if (info.isMaxLevel) {
		return `Level ${info.level} (Max) · ${formatXp(info.xp)} total XP`;
	}
	const pct = Math.floor(info.percent);
	return `Level ${info.level} · ${formatXp(info.intoLevel)} / ${formatXp(info.levelSpan)} XP (${pct}%) · ${formatXp(info.remaining)} XP to Level ${info.level + 1}`;
});

const onStatblockEnter = (event) => {
	statblockUi.openPreview(props.entityKey, event.currentTarget);
};

const onStatblockLeave = () => {
	statblockUi.scheduleClose();
};

const onStatblockClick = (event) => {
	statblockUi.togglePinEdit(props.entityKey, event.currentTarget);
};
</script>

<style lang="scss" scoped>
.entity-card-shell {
	--card-accent: var(--bs-primary);
	--card-accent-rgb: var(--bs-primary-rgb);

	display: flex;
	align-items: stretch;
	background: rgba(255, 255, 255, 0.022);
	border: 1px solid rgba(255, 255, 255, 0.11);
	border-left: 3px solid rgba(var(--card-accent-rgb), 0.45);
	transition: border-color 0.16s ease, background-color 0.16s ease, box-shadow 0.16s ease;

	&:hover {
		background: rgba(255, 255, 255, 0.045);
		border-color: rgba(255, 255, 255, 0.22);
		border-left-color: var(--card-accent);
	}

	&.is-friendly {
		--card-accent: var(--bs-secondary);
		--card-accent-rgb: var(--bs-secondary-rgb);
	}

	&.is-active-turn {
		background: rgba(var(--card-accent-rgb), 0.08);
		border-color: rgba(var(--card-accent-rgb), 0.45);
		border-left: 3px solid var(--card-accent);
		box-shadow: inset 3px 0 12px -4px rgba(var(--card-accent-rgb), 0.45);
	}

	&.is-stat-open {
		border-color: rgba(var(--card-accent-rgb), 0.55);
	}

	&.is-neutralized {
		background: rgba(var(--bs-primary-rgb), 0.09);
		border-color: rgba(var(--bs-primary-rgb), 0.32);
		border-left-color: rgba(var(--bs-primary-rgb), 0.6);

		.entity-name {
			text-decoration: line-through;
			opacity: 0.62;
		}
	}
}

/* Integrated Right Statblock Spine */
.statblock-spine {
	flex: 0 0 52px;
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	gap: 0.18rem;
	padding: 0.45rem 0.25rem;
	border: none;
	border-left: 1px solid rgba(255, 255, 255, 0.1);
	background: rgba(var(--card-accent-rgb), 0.04);
	color: rgba(255, 255, 255, 0.58);
	cursor: pointer;
	transition: background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease;

	.spine-icon {
		font-size: 1.05rem;
		line-height: 1;
	}

	.spine-tier {
		font-size: 0.56rem;
		letter-spacing: 0.3px;
		line-height: 1;
		white-space: nowrap;
		opacity: 0.85;
	}

	&:hover,
	&.is-active {
		background: rgba(var(--card-accent-rgb), 0.18);
		border-left-color: rgba(var(--card-accent-rgb), 0.6);
		color: var(--card-accent);

		.spine-tier {
			opacity: 1;
		}
	}

	&.is-pinned {
		background: var(--card-accent);
		border-left-color: var(--card-accent);
		color: #000;

		.spine-tier {
			opacity: 1;
			font-weight: 700;
		}
	}
}

.entity-body {
	flex: 1 1 auto;
	min-width: 0;
	padding: 0.48rem 0.72rem 0.5rem;
}

.entity-meta {
	font-size: 0.68rem;
	line-height: 1.2;
}

.status-pill {
	display: inline-flex;
	align-items: center;
	gap: 0.3rem;
	letter-spacing: 0.6px;
	font-weight: 700;

	.status-dot {
		width: 6px;
		height: 6px;
		display: inline-block;
	}

	&.is-up {
		color: rgba(255, 255, 255, 0.72);

		.status-dot {
			background: var(--bs-secondary);
			box-shadow: 0 0 5px rgba(var(--bs-secondary-rgb), 0.8);
		}
	}

	&.is-down {
		color: var(--bs-primary);

		.status-dot {
			background: var(--bs-primary);
		}
	}
}

.id-chip {
	color: rgba(255, 255, 255, 0.82);
	padding: 0.04rem 0.32rem;
	background: rgba(255, 255, 255, 0.05);
	border: 1px solid rgba(255, 255, 255, 0.1);
	letter-spacing: 0.4px;
}

.align-tag {
	font-weight: 700;
	letter-spacing: 0.5px;

	&.align-friendly {
		color: var(--bs-secondary);
	}
}

.turn-tag {
	padding: 0.05rem 0.32rem;
	background: var(--card-accent);
	color: #000;
	font-weight: 700;
	letter-spacing: 0.6px;
	font-size: 0.62rem;
}

.vital-chip {
	display: inline-flex;
	align-items: center;
	padding: 0.06rem 0.38rem;
	border: 1px solid rgba(255, 255, 255, 0.16);
	background: rgba(255, 255, 255, 0.03);
	color: rgba(255, 255, 255, 0.88);
	font-size: 0.7rem;
	letter-spacing: 0.4px;
}

.entity-name {
	font-family: "Roboto", sans-serif;
	font-size: 1.02rem;
	letter-spacing: 0.6px;
	color: #fff;
	line-height: 1.25;
}

.hp-readout {
	font-size: 0.86rem;
	white-space: nowrap;
}

.hp-label,
.hp-pct {
	font-size: 0.72rem;
}

.xp-readout {
	font-size: 0.64rem;
	line-height: 1.25;
	color: rgba(255, 255, 255, 0.54);
	white-space: nowrap;
	letter-spacing: 0.25px;
}

.xp-lvl {
	color: rgba(255, 255, 255, 0.8);
	font-weight: 700;
}

.xp-sep {
	color: rgba(255, 255, 255, 0.3);
}

.entity-extras {
	display: flex;
	flex-direction: column;
	gap: 0.22rem;
	padding-top: 0.25rem;
	border-top: 1px dashed rgba(255, 255, 255, 0.08);
}

.extra-line {
	display: flex;
	align-items: baseline;
	gap: 0.45rem;
	font-size: 0.74rem;
}

.extra-key {
	font-size: 0.62rem;
	letter-spacing: 0.7px;
	color: var(--card-accent);
	flex-shrink: 0;
}

.note-tag {
	padding: 0.02rem 0.35rem;
	background: rgba(255, 255, 255, 0.05);
	border: 1px solid rgba(255, 255, 255, 0.12);
	color: rgba(255, 255, 255, 0.82);
	font-size: 0.71rem;
}

.gear-text {
	color: rgba(255, 255, 255, 0.72);
	font-size: 0.72rem;
	word-break: break-word;
}

.hp-track {
	height: 2px;
	width: 100%;
	background: rgba(255, 255, 255, 0.09);
	overflow: hidden;
}

.hp-fill {
	height: 100%;
	transition: width 0.55s ease-out, background-color 0.25s ease;

	&.is-hostile,
	&.is-critical {
		background: var(--bs-primary);
	}

	&.is-friendly {
		background: var(--bs-secondary);
	}

	&.is-bloodied {
		background: #f5b942;
	}
}

.xp-track {
	height: 1px;
	width: 100%;
	margin-top: 2px;
	background: rgba(255, 255, 255, 0.08);
	overflow: hidden;
}

.xp-fill {
	height: 100%;
	background: rgba(255, 255, 255, 0.62);
	transition: width 0.45s ease-out;
}

.min-w-0 {
	min-width: 0;
}

@media (max-width: 575.98px) {
	.statblock-spine {
		flex: 0 0 44px;
	}

	.entity-body {
		padding: 0.42rem 0.55rem;
	}

	.entity-main {
		flex-wrap: wrap;
	}
}
</style>
