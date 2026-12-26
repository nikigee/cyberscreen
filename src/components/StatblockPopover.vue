<template>
    <Teleport to="body">
        <div
            v-if="entity && sb"
            ref="popoverRef"
            class="statblock-popover text-start"
            :class="{
                'is-friendly': entity.friendly,
                'is-pinned': statblockUi.pinned,
                'is-editing': statblockUi.editing,
                'can-scroll-up': canScrollUp,
                'can-scroll-down': canScrollDown
            }"
            :style="popoverStyle"
            @mouseenter="statblockUi.cancelClose()"
            @mouseleave="statblockUi.scheduleClose()"
            @click.stop
        >
            <!-- ==================== HEADER ==================== -->
            <div class="sb-header d-flex justify-content-between align-items-start gap-2">
                <div class="min-w-0 flex-grow-1">
                    <div class="d-flex align-items-center gap-2">
                        <span class="sb-title text-uppercase fw-bold text-truncate">{{ entity.name }}</span>
                        <span class="sb-id font-monospace text-muted">{{ entity.id }}</span>
                        <span v-if="entity.friendly" class="sb-tag sb-tag-friendly">ALLY</span>
                    </div>
                    <div class="sb-subtitle text-muted">
                        {{ sb.sizeType }}
                        <span class="mx-1">·</span>
                        TIER {{ sb.tier }}
                        <span class="mx-1">·</span>
                        PROF {{ formatSigned(sb.prof) }}
                    </div>
                </div>

                <div class="d-flex align-items-center gap-1 flex-shrink-0">
                    <button
                        type="button"
                        class="sb-icon-btn"
                        :class="{ active: statblockUi.editing }"
                        :title="statblockUi.editing ? 'Switch to preview' : 'Edit statblock'"
                        @click="toggleEditMode"
                    >
                        <i class="bi" :class="statblockUi.editing ? 'bi-check-lg' : 'bi-pencil'"></i>
                    </button>
                    <button
                        type="button"
                        class="sb-icon-btn"
                        :class="{ active: statblockUi.pinned }"
                        :title="statblockUi.pinned ? 'Unpin' : 'Pin statblock'"
                        @click="statblockUi.setPinned(!statblockUi.pinned)"
                    >
                        <i class="bi" :class="statblockUi.pinned ? 'bi-pin-angle-fill' : 'bi-pin-angle'"></i>
                    </button>
                    <button
                        v-if="statblockUi.pinned"
                        type="button"
                        class="sb-icon-btn"
                        title="Close (Esc)"
                        @click="statblockUi.close()"
                    >
                        <i class="bi bi-x-lg"></i>
                    </button>
                </div>
            </div>

            <!-- ==================== BODY ==================== -->
            <div ref="bodyRef" class="sb-body" @scroll.passive="updateScrollIndicators" @focusin="onBodyFocusIn">
                <div ref="bodyContentRef" class="sb-body-content">
                <!-- ========== PREVIEW MODE ========== -->
                <template v-if="!statblockUi.editing">
                    <!-- Core Vitals -->
                    <div class="sb-vitals">
                        <div class="sb-vital">
                            <span class="sb-vital-label">AC</span>
                            <span class="sb-vital-val">
                                {{ entity.ac }}
                                <span v-if="sb.acNote" class="text-muted sb-vital-sub">({{ sb.acNote }})</span>
                            </span>
                        </div>
                        <div class="sb-vital">
                            <span class="sb-vital-label">HP</span>
                            <span class="sb-vital-val">
                                {{ entity.currentHP }}/{{ entity.maxHP }}
                                <button
                                    v-if="sb.hpFormula"
                                    type="button"
                                    class="sb-inline-roll ms-1"
                                    :title="`Roll ${sb.hpFormula} for new Max HP`"
                                    @click="rollHitPoints"
                                >
                                    ({{ sb.hpFormula }})
                                </button>
                            </span>
                        </div>
                        <div class="sb-vital">
                            <span class="sb-vital-label">SPD</span>
                            <span class="sb-vital-val">{{ sb.speed }}</span>
                        </div>
                        <div class="sb-vital">
                            <span class="sb-vital-label">INIT</span>
                            <button
                                type="button"
                                class="sb-roll-pill sb-roll-pill-sm"
                                title="Roll initiative and set value"
                                @click="rollInitiative"
                            >
                                {{ formatSigned(entity.init?.score ?? 0) }}
                            </button>
                        </div>
                    </div>

                    <!-- 6-Column Ability Grid -->
                    <div class="sb-abilities">
                        <div v-for="key in ABILITIES" :key="key" class="sb-ab-cell">
                            <div class="sb-ab-label">{{ ABILITY_LABELS[key] }}</div>
                            <button
                                type="button"
                                class="sb-ab-check"
                                :title="`Roll ${ABILITY_LABELS[key]} check (${buildD20Formula(abilityMod(sb.abilities[key]))})`"
                                @click="rollAbilityCheck(key)"
                            >
                                <span class="sb-ab-score">{{ sb.abilities[key] }}</span>
                                <span class="sb-ab-mod">{{ formatSigned(abilityMod(sb.abilities[key])) }}</span>
                            </button>
                            <button
                                type="button"
                                class="sb-save-pill"
                                :class="{ 'is-prof': isSaveProf(key) }"
                                :title="`Roll ${ABILITY_LABELS[key]} saving throw (${buildD20Formula(getSaveBonus(sb, key))})`"
                                @click="rollSavingThrow(key)"
                            >
                                SV {{ formatSigned(getSaveBonus(sb, key)) }}
                            </button>
                        </div>
                    </div>

                    <!-- Compact Metadata Lines -->
                    <div class="sb-meta-lines">
                        <div v-if="sb.skills.length > 0" class="sb-meta-row">
                            <span class="sb-meta-key">SKILLS</span>
                            <div class="d-flex flex-wrap gap-1">
                                <button
                                    v-for="(skill, idx) in sb.skills"
                                    :key="`${skill.name}_${idx}`"
                                    type="button"
                                    class="sb-roll-pill sb-roll-pill-sm"
                                    :title="`Roll ${skill.name} (${buildD20Formula(skill.bonus)})`"
                                    @click="rollSkill(skill)"
                                >
                                    {{ skill.name }} {{ formatSigned(skill.bonus) }}
                                </button>
                            </div>
                        </div>

                        <div class="sb-meta-row">
                            <span class="sb-meta-key">SENSES</span>
                            <span>{{ sensesDisplay }}</span>
                        </div>

                        <div v-if="sb.resistances" class="sb-meta-row">
                            <span class="sb-meta-key">DEFENSES</span>
                            <span>{{ sb.resistances }}</span>
                        </div>

                        <div v-if="sb.languages" class="sb-meta-row">
                            <span class="sb-meta-key">LANG</span>
                            <span>{{ sb.languages }}</span>
                        </div>
                    </div>

                    <!-- Traits / Cyberware -->
                    <div v-if="sb.traits.length > 0" class="sb-section">
                        <div class="sb-section-title">// TRAITS &amp; CYBERWARE</div>
                        <div v-for="trait in sb.traits" :key="trait.id" class="sb-trait">
                            <span class="fw-bold sb-trait-name">{{ trait.name }}.</span>
                            <span class="ms-1 text-light-emphasis">{{ trait.desc }}</span>
                        </div>
                    </div>

                    <!-- Actions -->
                    <div class="sb-section">
                        <div class="sb-section-title">// ACTIONS</div>
                        <div v-if="sb.actions.length === 0" class="text-muted small">
                            No actions configured. Click the edit icon to add weapons.
                        </div>
                        <div v-for="action in sb.actions" :key="action.id" class="sb-action">
                            <div class="d-flex justify-content-between align-items-baseline gap-2 flex-wrap">
                                <div>
                                    <span class="fw-bold sb-action-name">{{ action.name }}</span>
                                    <span v-if="action.range" class="text-muted ms-1 sb-action-meta">({{ action.range }})</span>
                                </div>
                                <span class="text-muted sb-action-type">{{ shortActionType(action.type) }}</span>
                            </div>

                            <div v-if="action.toHit !== null || action.damage" class="d-flex flex-wrap gap-1 mt-1">
                                <button
                                    v-if="action.toHit !== null"
                                    type="button"
                                    class="sb-roll-pill sb-roll-hit"
                                    :title="`Roll attack (${buildD20Formula(action.toHit)})`"
                                    @click="rollAttack(action)"
                                >
                                    <i class="bi bi-crosshair me-1"></i>{{ formatSigned(action.toHit) }} HIT
                                </button>
                                <button
                                    v-if="action.damage"
                                    type="button"
                                    class="sb-roll-pill sb-roll-dmg"
                                    :title="`Roll damage (${action.damage})`"
                                    @click="rollDamage(action)"
                                >
                                    <i class="bi bi-dice-5 me-1"></i>{{ action.damage }}
                                    <span v-if="action.damageType" class="ms-1 opacity-75">{{ action.damageType }}</span>
                                </button>
                            </div>

                            <div v-if="action.desc" class="sb-action-desc text-muted mt-1">
                                {{ action.desc }}
                            </div>
                        </div>
                    </div>
                </template>

                <!-- ========== INLINE EDIT MODE ========== -->
                <template v-else>
                    <!-- Quick-Prep Bar: Tier Presets + AI Generate -->
                    <div class="sb-prep-bar">
                        <div class="d-flex align-items-center gap-1">
                            <span class="sb-micro-label flex-shrink-0">TIER</span>
                            <select
                                class="form-select form-select-sm sb-input flex-grow-1 min-w-0"
                                :value="sb.presetId || ''"
                                @change="onPresetSelect($event.target.value)"
                            >
                                <option value="" disabled>Quick-swap tier goon template...</option>
                                <option v-for="p in STATBLOCK_PRESETS" :key="p.id" :value="p.id">
                                    {{ p.label }}
                                </option>
                            </select>
                        </div>

                        <div class="d-flex align-items-center gap-1 mt-1">
                            <span class="sb-micro-label flex-shrink-0">AI GEN</span>
                            <input
                                v-model="aiPrompt"
                                type="text"
                                class="form-control form-control-sm sb-input flex-grow-1 min-w-0"
                                placeholder="e.g. AA-Tier MaxTac sniper, or C-Tier Militech guard"
                                :disabled="ai.thinking"
                                @keydown.enter.prevent="handleAiGenerate"
                            />
                            <button
                                type="button"
                                class="btn btn-sm btn-outline-secondary sb-gen-btn flex-shrink-0"
                                :disabled="ai.thinking || !aiPrompt.trim()"
                                title="Generate statblock via hades-datafort"
                                @click="handleAiGenerate"
                            >
                                <i v-if="!ai.thinking" class="bi bi-stars me-1"></i>
                                <span v-else class="spinner-border spinner-border-sm me-1" role="status"></span>
                                {{ ai.thinking ? 'Gen...' : 'Gen' }}
                            </button>
                        </div>

                        <div
                            v-if="prepNotice"
                            class="sb-notice mt-1"
                            :class="prepNotice.type === 'error' ? 'text-primary' : 'text-secondary'"
                        >
                            &gt; {{ prepNotice.text }}
                        </div>
                    </div>

                    <!-- Identity Row -->
                    <div class="sb-edit-grid sb-edit-identity mt-2">
                        <div class="sb-field sb-span-2">
                            <label class="sb-micro-label">NAME</label>
                            <input
                                v-model="entity.name"
                                type="text"
                                class="form-control form-control-sm sb-input"
                                @input="persist"
                            />
                        </div>
                        <div class="sb-field sb-span-2">
                            <label class="sb-micro-label">SIZE &amp; TYPE</label>
                            <input
                                v-model="sb.sizeType"
                                type="text"
                                class="form-control form-control-sm sb-input"
                                placeholder="Medium humanoid"
                                @input="persist"
                            />
                        </div>
                        <div class="sb-field">
                            <label class="sb-micro-label">TIER</label>
                            <input
                                v-model="sb.tier"
                                list="sb-tier-options"
                                type="text"
                                class="form-control form-control-sm sb-input text-center text-uppercase"
                                @input="onTierInput"
                            />
                            <datalist id="sb-tier-options">
                                <option v-for="opt in TIER_OPTIONS" :key="opt" :value="opt" />
                            </datalist>
                        </div>
                        <div class="sb-field">
                            <label class="sb-micro-label">PROF</label>
                            <input
                                v-model.number="sb.prof"
                                type="number"
                                min="1"
                                max="9"
                                class="form-control form-control-sm sb-input text-center"
                                @input="persist"
                            />
                        </div>
                    </div>

                    <!-- Vitals Edit Row -->
                    <div class="sb-edit-vitals mt-2">
                        <div class="sb-field">
                            <label class="sb-micro-label">AC</label>
                            <div class="d-flex gap-1">
                                <input
                                    v-model.number="entity.ac"
                                    type="number"
                                    min="0"
                                    class="form-control form-control-sm sb-input sb-num-sm text-center"
                                    @input="persist"
                                    @blur="onVitalsBlur"
                                />
                                <input
                                    v-model="sb.acNote"
                                    type="text"
                                    class="form-control form-control-sm sb-input flex-grow-1 min-w-0"
                                    placeholder="armor note"
                                    @input="persist"
                                />
                            </div>
                        </div>

                        <div class="sb-field">
                            <label class="sb-micro-label">HP (CUR / MAX / DICE)</label>
                            <div class="d-flex gap-1 align-items-center">
                                <input
                                    v-model.number="entity.currentHP"
                                    type="number"
                                    class="form-control form-control-sm sb-input sb-num-sm text-center"
                                    title="Current HP"
                                    @input="persist"
                                    @blur="onVitalsBlur"
                                />
                                <span class="text-muted small">/</span>
                                <input
                                    v-model.number="entity.maxHP"
                                    type="number"
                                    min="1"
                                    class="form-control form-control-sm sb-input sb-num-sm text-center"
                                    title="Max HP"
                                    @input="persist"
                                    @blur="onVitalsBlur"
                                />
                                <input
                                    v-model="sb.hpFormula"
                                    type="text"
                                    class="form-control form-control-sm sb-input flex-grow-1 min-w-0"
                                    placeholder="2d8+2"
                                    title="Hit dice formula"
                                    @input="persist"
                                />
                                <button
                                    v-if="sb.hpFormula"
                                    type="button"
                                    class="sb-icon-btn"
                                    title="Roll formula for HP"
                                    @click="rollHitPoints"
                                >
                                    <i class="bi bi-dice-5"></i>
                                </button>
                            </div>
                        </div>

                        <div class="sb-field">
                            <label class="sb-micro-label">SPEED</label>
                            <input
                                v-model="sb.speed"
                                type="text"
                                class="form-control form-control-sm sb-input"
                                placeholder="30 ft."
                                @input="persist"
                            />
                        </div>

                        <div class="sb-field">
                            <div class="d-flex justify-content-between align-items-center">
                                <label class="sb-micro-label mb-0">INIT MOD</label>
                                <button
                                    type="button"
                                    class="sb-sync-badge"
                                    :class="entity.init?.manual ? 'is-manual' : 'is-auto'"
                                    :title="entity.init?.manual ? 'Manual override — click to re-sync with DEX mod' : 'Auto-synced to DEX modifier'"
                                    @click="resetInitAuto"
                                >
                                    {{ entity.init?.manual ? 'MAN ↺' : 'DEX' }}
                                </button>
                            </div>
                            <input
                                :value="entity.init?.score ?? 0"
                                type="number"
                                class="form-control form-control-sm sb-input text-center"
                                @input="onInitInput($event.target.value)"
                            />
                        </div>
                    </div>

                    <!-- Editable 6-Column Ability Grid -->
                    <div class="sb-abilities sb-abilities-edit mt-2">
                        <div v-for="key in ABILITIES" :key="key" class="sb-ab-cell">
                            <div class="sb-ab-label">{{ ABILITY_LABELS[key] }}</div>
                            <input
                                v-model.number="sb.abilities[key]"
                                type="number"
                                min="1"
                                max="30"
                                class="form-control form-control-sm sb-input sb-ab-input text-center"
                                @input="onAbilityInput(key)"
                                @blur="onAbilityBlur(key)"
                            />
                            <div class="sb-ab-mod-static">
                                {{ formatSigned(abilityMod(sb.abilities[key])) }}
                            </div>
                            <button
                                type="button"
                                class="sb-save-pill"
                                :class="{ 'is-prof': isSaveProf(key) }"
                                :title="`Toggle ${ABILITY_LABELS[key]} save proficiency`"
                                @click="toggleSaveProf(key)"
                            >
                                SV {{ formatSigned(getSaveBonus(sb, key)) }}
                            </button>
                        </div>
                    </div>

                    <!-- Skills + Compact Details -->
                    <div class="sb-section mt-2">
                        <div class="sb-section-title">// SKILLS &amp; DETAILS</div>

                        <div v-if="sb.skills.length > 0" class="d-flex flex-wrap gap-1 mb-1">
                            <span
                                v-for="(skill, idx) in sb.skills"
                                :key="`${skill.name}_${idx}`"
                                class="sb-skill-chip"
                            >
                                <span>{{ skill.name }}</span>
                                <input
                                    v-model.number="skill.bonus"
                                    type="number"
                                    class="sb-chip-num"
                                    @input="persist"
                                />
                                <button
                                    type="button"
                                    class="sb-chip-del"
                                    title="Remove skill"
                                    @click="removeSkill(idx)"
                                >
                                    ×
                                </button>
                            </span>
                        </div>

                        <div class="d-flex gap-1 mb-2">
                            <input
                                v-model="newSkillName"
                                list="sb-skills-datalist"
                                type="text"
                                class="form-control form-control-sm sb-input flex-grow-1 min-w-0"
                                placeholder="Add skill (e.g. Stealth, Perception)..."
                                @input="onNewSkillNameInput"
                                @keydown.enter.prevent="addSkill"
                            />
                            <datalist id="sb-skills-datalist">
                                <option v-for="skillName in Object.keys(SKILLS_5E)" :key="skillName" :value="skillName" />
                            </datalist>
                            <input
                                v-model.number="newSkillBonus"
                                type="number"
                                class="form-control form-control-sm sb-input sb-num-sm text-center"
                                placeholder="+0"
                                @keydown.enter.prevent="addSkill"
                            />
                            <button
                                type="button"
                                class="btn btn-sm btn-outline-secondary sb-mini-btn"
                                title="Add skill"
                                @click="addSkill"
                            >
                                <i class="bi bi-plus-lg"></i>
                            </button>
                        </div>

                        <div class="sb-details-edit">
                            <div class="sb-field">
                                <label class="sb-micro-label">SENSES</label>
                                <input
                                    v-model="sb.senses"
                                    type="text"
                                    class="form-control form-control-sm sb-input"
                                    :placeholder="`Auto: Passive Perception ${getPassivePerception(sb)}`"
                                    @input="persist"
                                />
                            </div>
                            <div class="sb-field">
                                <label class="sb-micro-label">DEFENSES / RESISTANCES</label>
                                <input
                                    v-model="sb.resistances"
                                    type="text"
                                    class="form-control form-control-sm sb-input"
                                    placeholder="e.g. poison, psychic"
                                    @input="persist"
                                />
                            </div>
                            <div class="sb-field">
                                <label class="sb-micro-label">LANGUAGES</label>
                                <input
                                    v-model="sb.languages"
                                    type="text"
                                    class="form-control form-control-sm sb-input"
                                    placeholder="Common, Street Slang"
                                    @input="persist"
                                />
                            </div>
                        </div>
                    </div>

                    <!-- Actions & Quick-Add Firearms -->
                    <div class="sb-section mt-2">
                        <div class="sb-section-title">// ACTIONS &amp; WEAPONS</div>

                        <div class="d-flex flex-wrap gap-1 mb-2">
                            <button
                                v-for="w in WEAPON_PRESETS"
                                :key="w.key"
                                type="button"
                                class="sb-quick-add"
                                :title="`Add ${w.name} (${w.baseDice}${w.noDamageMod ? '' : '+mod'} ${w.damageType})`"
                                @click="addWeapon(w.key)"
                            >
                                + {{ w.label }}
                            </button>
                            <button
                                type="button"
                                class="sb-quick-add sb-quick-add-custom"
                                title="Add blank custom action"
                                @click="addWeapon('custom')"
                            >
                                + Custom
                            </button>
                        </div>

                        <div v-for="(action, idx) in sb.actions" :key="action.id" class="sb-edit-card sb-action-edit-card mb-2">
                            <div class="d-flex gap-1 align-items-center mb-1">
                                <input
                                    v-model="action.name"
                                    type="text"
                                    class="form-control form-control-sm sb-input flex-grow-1 min-w-0 fw-bold"
                                    placeholder="Action / Weapon name"
                                    @input="persist"
                                />
                                <select
                                    v-model="action.type"
                                    class="form-select form-select-sm sb-input sb-type-select"
                                    @change="persist"
                                >
                                    <option v-for="t in ACTION_TYPES" :key="t" :value="t">
                                        {{ shortActionType(t) }}
                                    </option>
                                </select>
                                <button
                                    type="button"
                                    class="sb-icon-btn sb-icon-danger"
                                    title="Remove action"
                                    @click="removeAction(idx)"
                                >
                                    <i class="bi bi-trash"></i>
                                </button>
                            </div>

                            <div class="sb-action-fields mb-1">
                                <div>
                                    <label class="sb-micro-label">TO HIT</label>
                                    <input
                                        :value="action.toHit === null ? '' : action.toHit"
                                        type="number"
                                        class="form-control form-control-sm sb-input text-center"
                                        placeholder="—"
                                        @input="onActionToHitInput(action, $event.target.value)"
                                    />
                                </div>
                                <div>
                                    <label class="sb-micro-label">DAMAGE</label>
                                    <input
                                        v-model="action.damage"
                                        type="text"
                                        class="form-control form-control-sm sb-input"
                                        placeholder="1d10+1"
                                        @input="persist"
                                    />
                                </div>
                                <div>
                                    <label class="sb-micro-label">DMG TYPE</label>
                                    <input
                                        v-model="action.damageType"
                                        type="text"
                                        class="form-control form-control-sm sb-input"
                                        placeholder="piercing"
                                        @input="persist"
                                    />
                                </div>
                                <div>
                                    <label class="sb-micro-label">RANGE</label>
                                    <input
                                        v-model="action.range"
                                        type="text"
                                        class="form-control form-control-sm sb-input"
                                        placeholder="40/120 ft."
                                        @input="persist"
                                    />
                                </div>
                            </div>

                            <input
                                v-model="action.desc"
                                type="text"
                                class="form-control form-control-sm sb-input"
                                placeholder="Notes / reload / save DC..."
                                @input="persist"
                            />
                        </div>
                    </div>

                    <!-- Traits / Cyberware Editor -->
                    <div class="sb-section mt-2">
                        <div class="d-flex justify-content-between align-items-center mb-1">
                            <span class="sb-section-title mb-0">// TRAITS &amp; CYBERWARE</span>
                            <button type="button" class="sb-quick-add" @click="addTrait">
                                + Trait
                            </button>
                        </div>

                        <div v-for="(trait, idx) in sb.traits" :key="trait.id" class="sb-edit-card sb-trait-edit-card mb-1">
                            <div class="d-flex gap-1 align-items-center mb-1">
                                <input
                                    v-model="trait.name"
                                    type="text"
                                    class="form-control form-control-sm sb-input flex-grow-1 min-w-0 fw-bold"
                                    placeholder="Trait / Cyberware name"
                                    @input="persist"
                                />
                                <button
                                    type="button"
                                    class="sb-icon-btn sb-icon-danger"
                                    title="Remove trait"
                                    @click="removeTrait(idx)"
                                >
                                    <i class="bi bi-trash"></i>
                                </button>
                            </div>
                            <textarea
                                v-model="trait.desc"
                                rows="2"
                                class="form-control form-control-sm sb-input"
                                placeholder="Effect description..."
                                @input="persist"
                            ></textarea>
                        </div>
                    </div>
                </template>
                </div>
            </div>

            <!-- ==================== FOOTER ==================== -->
            <div class="sb-footer d-flex justify-content-between align-items-center gap-2">
                <div
                    v-if="visibleRoll"
                    class="sb-roll-banner font-monospace text-truncate min-w-0"
                    :class="{
                        'is-crit': visibleRoll.isCrit,
                        'is-fumble': visibleRoll.isFumble
                    }"
                    :title="`${visibleRoll.label}: ${visibleRoll.total} (${visibleRoll.compText})`"
                >
                    &gt; {{ visibleRoll.label }}:
                    <strong class="ms-1">{{ visibleRoll.total }}</strong>
                    <span v-if="visibleRoll.compText" class="ms-1 opacity-75">({{ visibleRoll.compText }})</span>
                    <span v-if="visibleRoll.isCrit" class="ms-1 fw-bold">CRIT!</span>
                    <span v-else-if="visibleRoll.isFumble" class="ms-1 fw-bold">FUMBLE!</span>
                </div>
                <div v-else class="text-muted sb-footer-hint text-truncate min-w-0">
                    <template v-if="statblockUi.editing">
                        // auto-saved to local storage
                    </template>
                    <template v-else>
                        // click stats/weapons to roll · click icon to edit
                    </template>
                </div>

                <div v-if="statblockUi.editing" class="d-flex align-items-center gap-2 flex-shrink-0">
                    <label v-if="!entity.friendly" class="sb-xp-edit d-flex align-items-center gap-1 mb-0 font-monospace">
                        <span>gives</span>
                        <input
                            v-model.number="sb.xpReward"
                            type="number"
                            min="0"
                            class="form-control form-control-sm sb-input sb-xp-input text-center"
                            title="XP awarded for defeating this enemy"
                            @input="persist"
                            @blur="onXpRewardBlur"
                        />
                        <span>XP</span>
                    </label>
                    <button
                        type="button"
                        class="btn btn-sm btn-outline-secondary sb-done-btn flex-shrink-0"
                        @click="statblockUi.setEditing(false)"
                    >
                        Done
                    </button>
                </div>
                <span
                    v-else-if="!entity.friendly && sb.xpReward > 0"
                    class="sb-xp-reward font-monospace flex-shrink-0"
                >
                    gives {{ formatXp(sb.xpReward) }} XP
                </span>
            </div>
        </div>
    </Teleport>
</template>

<script setup>
import { ref, computed, watch, nextTick, onMounted, onUnmounted } from 'vue';
import { useCommandStore } from '@/stores/commandStore';
import { useStatblockUiStore } from '@/stores/statblockUiStore';
import { useMagicDice } from '@/stores/mdStore';
import { useAIStore } from '@/stores/datafort';
import {
    ABILITIES,
    ABILITY_LABELS,
    ACTION_TYPES,
    SKILLS_5E,
    TIER_OPTIONS,
    WEAPON_PRESETS,
    STATBLOCK_PRESETS,
    abilityMod,
    tierToProf,
    tierToXp,
    formatSigned,
    buildD20Formula,
    getSaveBonus,
    getPassivePerception,
    createWeaponAction,
    makeItemId
} from '@/utils/statblock';
import { formatXp } from '@/utils/xp';

const commandStore = useCommandStore();
const statblockUi = useStatblockUiStore();
const { roll } = useMagicDice();
const ai = useAIStore();

const popoverRef = ref(null);
const bodyRef = ref(null);
const bodyContentRef = ref(null);
const posStyle = ref({ top: '80px', left: '20px', width: '430px' });
const canScrollUp = ref(false);
const canScrollDown = ref(false);

const newSkillName = ref('');
const newSkillBonus = ref(0);
const aiPrompt = ref('');
const prepNotice = ref(null);
let noticeTimer = null;
let focusTimer = null;
let resizeObserver = null;
let positionRaf = null;

const entity = computed(() => {
    if (!statblockUi.activeEntityId) return null;
    return commandStore.entities.get(statblockUi.activeEntityId) || null;
});

const sb = computed(() => entity.value?.statblock || null);

const visibleRoll = computed(() => {
    if (!statblockUi.lastRoll || !entity.value) return null;
    return statblockUi.lastRoll.entityId === entity.value.id ? statblockUi.lastRoll : null;
});

const sensesDisplay = computed(() => {
    if (!sb.value) return '';
    const pp = `Passive Perception ${getPassivePerception(sb.value)}`;
    const custom = (sb.value.senses || '').trim();
    if (!custom) return pp;
    if (/passive\s+perception/i.test(custom)) return custom;
    return `${custom}, ${pp}`;
});

const popoverStyle = computed(() => posStyle.value);

function showNotice(text, type = 'info') {
    prepNotice.value = { text, type };
    if (noticeTimer) clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => {
        prepNotice.value = null;
    }, 4500);
}

function shortActionType(type) {
    if (type === 'Ranged Weapon Attack') return 'Ranged';
    if (type === 'Melee Weapon Attack') return 'Melee';
    return type || 'Action';
}

function isSaveProf(key) {
    return Array.isArray(sb.value?.saveProfs) && sb.value.saveProfs.includes(key);
}

function persist() {
    commandStore.saveEntities();
}

function toggleEditMode() {
    if (statblockUi.editing) {
        statblockUi.setEditing(false);
    } else {
        statblockUi.setEditing(true);
    }
}

// ==================== POSITIONING ====================
function getViewportMetrics() {
    const vv = window.visualViewport;
    if (vv) {
        return {
            left: vv.offsetLeft,
            top: vv.offsetTop,
            width: vv.width,
            height: vv.height
        };
    }
    return {
        left: 0,
        top: 0,
        width: document.documentElement.clientWidth || window.innerWidth,
        height: document.documentElement.clientHeight || window.innerHeight
    };
}

function measureNaturalHeight() {
    const el = popoverRef.value;
    if (!el) return statblockUi.editing ? 520 : 340;

    const header = el.querySelector('.sb-header');
    const body = bodyRef.value;
    const content = bodyContentRef.value;
    const footer = el.querySelector('.sb-footer');

    if (body && content) {
        const popCss = window.getComputedStyle(el);
        const bodyCss = window.getComputedStyle(body);
        const borderY = (parseFloat(popCss.borderTopWidth) || 0) + (parseFloat(popCss.borderBottomWidth) || 0);
        const bodyPadY = (parseFloat(bodyCss.paddingTop) || 0) + (parseFloat(bodyCss.paddingBottom) || 0);
        const headerH = header ? header.getBoundingClientRect().height : 0;
        const contentH = content.getBoundingClientRect().height;
        const footerH = footer ? footer.getBoundingClientRect().height : 0;
        const total = headerH + bodyPadY + contentH + footerH + borderY;
        if (total > 0) return Math.ceil(total) + 2;
    }

    return el.offsetHeight || (statblockUi.editing ? 520 : 340);
}

function updateScrollIndicators() {
    const body = bodyRef.value;
    if (!body) {
        canScrollUp.value = false;
        canScrollDown.value = false;
        return;
    }
    const maxScroll = body.scrollHeight - body.clientHeight;
    canScrollUp.value = body.scrollTop > 2;
    canScrollDown.value = maxScroll > 2 && body.scrollTop < maxScroll - 2;
}

function computePosition() {
    if (!entity.value) return;

    const vp = getViewportMetrics();
    const compact = vp.width < 576 || vp.height < 560;
    const margin = compact ? 8 : 12;
    const desiredWidth = statblockUi.editing ? 500 : 430;
    const maxWidth = Math.max(240, Math.floor(vp.width - margin * 2));
    const width = Math.min(desiredWidth, maxWidth);

    const maxAvailableHeight = Math.max(80, Math.floor(vp.height - margin * 2));
    const naturalHeight = measureNaturalHeight();
    const effectiveHeight = Math.min(naturalHeight, maxAvailableHeight);
    const rect = statblockUi.anchorRect;

    const minLeft = Math.ceil(vp.left + margin);
    const maxLeft = Math.max(minLeft, Math.floor(vp.left + vp.width - width - margin));
    const minTop = Math.ceil(vp.top + margin);
    const maxTop = Math.max(minTop, Math.floor(vp.top + vp.height - effectiveHeight - margin));

    let left;
    let top;

    if (!rect || vp.width < 576) {
        left = Math.round(vp.left + (vp.width - width) / 2);
        top = rect && !statblockUi.editing
            ? Math.round(rect.bottom + 8)
            : Math.round(vp.top + (vp.height - effectiveHeight) / 2);
    } else {
        // Prefer opening to the left of the right-edge statblock spine so Console/Dice remain visible
        const preferredLeft = Math.round(rect.left - width - 10);
        if (preferredLeft >= minLeft) {
            left = preferredLeft;
        } else {
            left = Math.round(rect.right + 10);
        }
        top = Math.round(rect.top - 10);
    }

    left = Math.min(Math.max(left, minLeft), maxLeft);
    top = Math.min(Math.max(top, minTop), maxTop);

    const maxHeight = Math.max(80, Math.floor(vp.top + vp.height - top - margin));
    const needsScroll = naturalHeight > maxHeight;

    const nextStyle = {
        top: `${top}px`,
        left: `${left}px`,
        width: `${width}px`,
        maxHeight: `${maxHeight}px`
    };
    if (needsScroll) {
        nextStyle.height = `${maxHeight}px`;
    }

    const prev = posStyle.value;
    if (
        prev.top !== nextStyle.top ||
        prev.left !== nextStyle.left ||
        prev.width !== nextStyle.width ||
        prev.maxHeight !== nextStyle.maxHeight ||
        prev.height !== nextStyle.height
    ) {
        posStyle.value = nextStyle;
    }

    nextTick(updateScrollIndicators);
}

function scheduleComputePosition() {
    if (positionRaf !== null) return;
    positionRaf = window.requestAnimationFrame(() => {
        positionRaf = null;
        computePosition();
    });
}

function attachResizeObserver() {
    if (resizeObserver) {
        resizeObserver.disconnect();
        resizeObserver = null;
    }
    if (typeof ResizeObserver !== 'undefined') {
        resizeObserver = new ResizeObserver(() => {
            scheduleComputePosition();
        });
        if (popoverRef.value) resizeObserver.observe(popoverRef.value);
        if (bodyContentRef.value) resizeObserver.observe(bodyContentRef.value);
    }
}

function onBodyFocusIn(event) {
    const target = event.target;
    if (!target || typeof target.scrollIntoView !== 'function') return;
    if (focusTimer) clearTimeout(focusTimer);
    // Allow virtual keyboard / viewport resize to settle before scrolling focused input into view
    focusTimer = setTimeout(() => {
        focusTimer = null;
        if (bodyRef.value?.contains(target) && document.activeElement === target) {
            target.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        }
    }, 120);
}

watch(
    () => [statblockUi.activeEntityId, statblockUi.editing, statblockUi.anchorRect],
    async () => {
        if (!entity.value) {
            if (resizeObserver) {
                resizeObserver.disconnect();
                resizeObserver = null;
            }
            if (positionRaf !== null) {
                window.cancelAnimationFrame(positionRaf);
                positionRaf = null;
            }
            canScrollUp.value = false;
            canScrollDown.value = false;
            return;
        }
        await nextTick();
        attachResizeObserver();
        computePosition();
    },
    { immediate: true }
);

watch(
    () => [statblockUi.activeEntityId, statblockUi.editing],
    async ([newId], [oldId] = []) => {
        if (newId !== oldId) {
            prepNotice.value = null;
            aiPrompt.value = '';
            newSkillName.value = '';
            newSkillBonus.value = 0;
        }
        await nextTick();
        if (bodyRef.value) {
            bodyRef.value.scrollTop = 0;
            updateScrollIndicators();
        }
    }
);

watch(entity, (val) => {
    if (!val && statblockUi.activeEntityId) {
        statblockUi.close();
    }
});

// ==================== DICE ROLLING ====================
function sanitizeDiceFormula(raw) {
    return String(raw || '').replace(/[^0-9dD+\-*/().\s]/g, '').trim();
}

function rollD20(label, mod, { updateInit = false } = {}) {
    if (!entity.value) return;
    const formula = buildD20Formula(mod);
    const result = roll(formula, {
        entity: entity.value,
        label,
        kind: updateInit ? 'init' : 'roll',
        detectCrit: !updateInit
    });
    if (!result) return;

    const firstDie = result.verboseList?.[0];
    const isCrit = !updateInit && firstDie === 20;
    const isFumble = !updateInit && firstDie === 1;

    if (updateInit && Number.isFinite(result.total)) {
        entity.value.init.v = result.total;
        persist();
    }

    statblockUi.recordRoll({
        entityId: entity.value.id,
        label,
        dice: formula,
        compText: result.compText || '',
        total: result.total,
        isCrit,
        isFumble
    });
}

function rollFormula(label, rawFormula) {
    if (!entity.value) return null;
    const formula = sanitizeDiceFormula(rawFormula);
    if (!formula) return null;

    const result = roll(formula, {
        entity: entity.value,
        label,
        kind: 'roll',
        detectCrit: false
    });
    if (!result) return null;

    statblockUi.recordRoll({
        entityId: entity.value.id,
        label,
        dice: formula,
        compText: result.compText || '',
        total: result.total,
        isCrit: false,
        isFumble: false
    });

    return result;
}

function rollAbilityCheck(key) {
    rollD20(`${ABILITY_LABELS[key]} check`, abilityMod(sb.value.abilities[key]));
}

function rollSavingThrow(key) {
    rollD20(`${ABILITY_LABELS[key]} save`, getSaveBonus(sb.value, key));
}

function rollSkill(skill) {
    rollD20(`${skill.name} check`, skill.bonus);
}

function rollInitiative() {
    rollD20('initiative', entity.value.init?.score ?? 0, { updateInit: true });
}

function rollAttack(action) {
    rollD20(`${action.name} attack`, action.toHit ?? 0);
}

function rollDamage(action) {
    const suffix = action.damageType ? ` (${action.damageType})` : '';
    rollFormula(`${action.name} damage${suffix}`, action.damage);
}

function rollHitPoints() {
    if (!sb.value?.hpFormula || !entity.value) return;
    const result = rollFormula('rolled HP', sb.value.hpFormula);
    if (result && Number.isFinite(result.total)) {
        const nextMax = Math.max(1, Math.round(result.total));
        entity.value.maxHP = nextMax;
        entity.value.currentHP = nextMax;
        persist();
    }
}

// ==================== EDITING ACTIONS ====================
function onPresetSelect(presetId) {
    if (!entity.value || !presetId) return;
    const preset = commandStore.applyEntityPreset(entity.value.id, presetId);
    if (preset) {
        showNotice(`Applied preset: ${preset.label}`);
    }
}

async function handleAiGenerate() {
    if (!entity.value || !aiPrompt.value.trim() || ai.thinking) return;
    prepNotice.value = null;
    const res = await ai.generateStatblock(aiPrompt.value, entity.value);
    if (!res.ok) {
        showNotice(res.error || 'Failed to generate statblock.', 'error');
        return;
    }
    const ok = commandStore.applyGeneratedStatblock(entity.value.id, res.data);
    if (ok) {
        aiPrompt.value = '';
        showNotice(`Generated "${entity.value.name}" (Tier ${entity.value.statblock.tier})`);
    } else {
        showNotice('Could not apply generated statblock.', 'error');
    }
}

function onTierInput() {
    if (!sb.value) return;
    sb.value.tier = String(sb.value.tier || '').toUpperCase();
    sb.value.prof = tierToProf(sb.value.tier);
    sb.value.xpReward = tierToXp(sb.value.tier);
    persist();
}

function onXpRewardBlur() {
    if (!sb.value) return;
    const raw = sb.value.xpReward;
    const num = Number(raw);
    sb.value.xpReward = (raw === '' || raw === null || raw === undefined || !Number.isFinite(num))
        ? tierToXp(sb.value.tier)
        : Math.max(0, Math.round(num));
    persist();
}

function onAbilityInput(key) {
    if (!entity.value || !sb.value) return;
    const val = sb.value.abilities[key];
    if (val === '' || val === null || val === undefined || !Number.isFinite(Number(val))) {
        return;
    }
    if (key === 'dex') {
        commandStore.syncEntityDexInit(entity.value);
    } else {
        persist();
    }
}

function onAbilityBlur(key) {
    if (!entity.value || !sb.value) return;
    const raw = sb.value.abilities[key];
    const num = Number(raw);
    sb.value.abilities[key] = (raw === '' || !Number.isFinite(num))
        ? 10
        : Math.min(30, Math.max(1, Math.round(num)));
    if (key === 'dex') {
        commandStore.syncEntityDexInit(entity.value);
    } else {
        persist();
    }
}

function onVitalsBlur() {
    if (!entity.value) return;
    if (entity.value.ac === '' || !Number.isFinite(Number(entity.value.ac))) {
        entity.value.ac = 10;
    }
    if (entity.value.maxHP === '' || !Number.isFinite(Number(entity.value.maxHP)) || Number(entity.value.maxHP) < 1) {
        entity.value.maxHP = 1;
    }
    if (entity.value.currentHP === '' || !Number.isFinite(Number(entity.value.currentHP))) {
        entity.value.currentHP = 0;
    }
    persist();
}

function onInitInput(rawVal) {
    if (!entity.value || !sb.value) return;
    const num = Number(rawVal);
    if (!Number.isFinite(num)) return;
    entity.value.init.score = num;
    entity.value.init.manual = num !== abilityMod(sb.value.abilities.dex);
    persist();
}

function resetInitAuto() {
    if (!entity.value || !sb.value) return;
    entity.value.init.manual = false;
    entity.value.init.score = abilityMod(sb.value.abilities.dex);
    persist();
}

function toggleSaveProf(key) {
    if (!sb.value) return;
    const idx = sb.value.saveProfs.indexOf(key);
    if (idx === -1) {
        sb.value.saveProfs.push(key);
    } else {
        sb.value.saveProfs.splice(idx, 1);
    }
    persist();
}

function onNewSkillNameInput() {
    if (!sb.value) return;
    const matchedKey = Object.keys(SKILLS_5E).find(
        k => k.toLowerCase() === newSkillName.value.trim().toLowerCase()
    );
    if (matchedKey) {
        const ab = SKILLS_5E[matchedKey];
        newSkillBonus.value = abilityMod(sb.value.abilities[ab]) + (Number(sb.value.prof) || 2);
    }
}

function addSkill() {
    if (!sb.value) return;
    const name = newSkillName.value.trim();
    if (!name) return;
    const bonus = Number.isFinite(Number(newSkillBonus.value)) ? Number(newSkillBonus.value) : 0;
    const existing = sb.value.skills.find(s => s.name.toLowerCase() === name.toLowerCase());
    if (existing) {
        existing.bonus = bonus;
    } else {
        sb.value.skills.push({ name, bonus });
    }
    newSkillName.value = '';
    newSkillBonus.value = 0;
    persist();
}

function removeSkill(idx) {
    if (!sb.value) return;
    sb.value.skills.splice(idx, 1);
    persist();
}

async function addWeapon(presetKey) {
    if (!sb.value) return;
    sb.value.actions.push(createWeaponAction(presetKey, sb.value));
    persist();
    await nextTick();
    computePosition();
    const cards = bodyRef.value?.querySelectorAll('.sb-action-edit-card');
    const lastCard = cards?.[cards.length - 1];
    lastCard?.scrollIntoView({ block: 'nearest' });
    updateScrollIndicators();
}

function removeAction(idx) {
    if (!sb.value) return;
    sb.value.actions.splice(idx, 1);
    persist();
}

function onActionToHitInput(action, rawVal) {
    const trimmed = String(rawVal ?? '').trim();
    if (trimmed === '') {
        action.toHit = null;
    } else {
        const num = Number(trimmed);
        action.toHit = Number.isFinite(num) ? Math.trunc(num) : null;
    }
    persist();
}

async function addTrait() {
    if (!sb.value) return;
    sb.value.traits.push({
        id: makeItemId('tr'),
        name: 'New Trait',
        desc: ''
    });
    persist();
    await nextTick();
    computePosition();
    const cards = bodyRef.value?.querySelectorAll('.sb-trait-edit-card');
    const lastCard = cards?.[cards.length - 1];
    lastCard?.scrollIntoView({ block: 'nearest' });
    updateScrollIndicators();
}

function removeTrait(idx) {
    if (!sb.value) return;
    sb.value.traits.splice(idx, 1);
    persist();
}

// ==================== GLOBAL LISTENERS ====================
function handlePointerDown(event) {
    if (!statblockUi.pinned) return;
    if (popoverRef.value && popoverRef.value.contains(event.target)) return;
    if (event.target?.closest?.('[data-statblock-trigger]')) return;
    statblockUi.close();
}

function handleKeyDown(event) {
    if (event.key === 'Escape' && statblockUi.activeEntityId) {
        statblockUi.close();
    }
}

function handleViewportChange(event) {
    if (!statblockUi.activeEntityId) return;
    // Ignore scroll events originating inside the popover itself so inner scrolling doesn't thrash positioning
    if (event?.type === 'scroll' && popoverRef.value && event.target instanceof Node && popoverRef.value.contains(event.target)) {
        return;
    }
    statblockUi.updateAnchorRect();
    scheduleComputePosition();
}

function handleVisualViewportChange() {
    if (!statblockUi.activeEntityId) return;
    statblockUi.updateAnchorRect();
    computePosition();
    const activeEl = document.activeElement;
    if (activeEl && bodyRef.value?.contains(activeEl) && typeof activeEl.scrollIntoView === 'function') {
        activeEl.scrollIntoView({ block: 'nearest' });
    }
}

onMounted(() => {
    document.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleViewportChange, { passive: true });
    window.addEventListener('scroll', handleViewportChange, { passive: true, capture: true });
    window.visualViewport?.addEventListener('resize', handleVisualViewportChange, { passive: true });
    window.visualViewport?.addEventListener('scroll', handleVisualViewportChange, { passive: true });
});

onUnmounted(() => {
    document.removeEventListener('pointerdown', handlePointerDown);
    window.removeEventListener('keydown', handleKeyDown);
    window.removeEventListener('resize', handleViewportChange);
    window.removeEventListener('scroll', handleViewportChange, true);
    window.visualViewport?.removeEventListener('resize', handleVisualViewportChange);
    window.visualViewport?.removeEventListener('scroll', handleVisualViewportChange);
    if (resizeObserver) resizeObserver.disconnect();
    if (positionRaf !== null) window.cancelAnimationFrame(positionRaf);
    if (noticeTimer) clearTimeout(noticeTimer);
    if (focusTimer) clearTimeout(focusTimer);
});
</script>

<style lang="scss" scoped>
.statblock-popover {
    --sb-accent: var(--bs-primary);
    --sb-accent-rgb: var(--bs-primary-rgb);
    position: fixed;
    z-index: 1045;
    max-height: calc(100vh - 24px);
    max-height: calc(100dvh - 24px);
    display: flex;
    flex-direction: column;
    overflow: hidden;
    background: #07080a;
    border: 1px solid var(--sb-accent);
    box-shadow: 0 12px 32px rgba(0, 0, 0, 0.92), 0 0 14px rgba(var(--sb-accent-rgb), 0.22);
    color: var(--bs-body-color);
    font-size: 0.82rem;

    &.is-friendly {
        --sb-accent: var(--bs-secondary);
        --sb-accent-rgb: var(--bs-secondary-rgb);
    }

    &.is-editing {
        z-index: 1052;
    }

    &.can-scroll-up .sb-header {
        box-shadow: 0 6px 12px -4px rgba(0, 0, 0, 0.85);
    }

    &.can-scroll-down .sb-footer {
        box-shadow: 0 -8px 14px -4px rgba(0, 0, 0, 0.92);
        border-top-color: rgba(var(--sb-accent-rgb), 0.45);
    }
}

.sb-header {
    flex-shrink: 0;
    position: relative;
    z-index: 1;
    padding: 0.55rem 0.7rem;
    background: rgba(var(--sb-accent-rgb), 0.12);
    border-bottom: 1px solid rgba(var(--sb-accent-rgb), 0.5);
}

.sb-title {
    font-family: "Roboto", sans-serif;
    font-size: 0.95rem;
    letter-spacing: 0.8px;
    color: var(--sb-accent);
}

.sb-id {
    font-size: 0.72rem;
}

.sb-tag {
    font-size: 0.62rem;
    padding: 0.05rem 0.3rem;
    letter-spacing: 0.6px;
    font-weight: 700;
}

.sb-tag-friendly {
    background: var(--bs-secondary);
    color: #000;
}

.sb-subtitle {
    font-size: 0.74rem;
    margin-top: 1px;
}

.sb-icon-btn {
    background: transparent;
    border: 1px solid rgba(255, 255, 255, 0.18);
    color: var(--bs-body-color);
    width: 26px;
    height: 26px;
    padding: 0;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 0.78rem;
    cursor: pointer;
    transition: all 0.12s ease;

    &:hover {
        border-color: var(--sb-accent);
        color: var(--sb-accent);
    }

    &.active {
        background: var(--sb-accent);
        border-color: var(--sb-accent);
        color: #000;
    }

    &.sb-icon-danger:hover {
        border-color: var(--bs-primary);
        color: var(--bs-primary);
    }
}

.sb-body {
    padding: 0.6rem 0.7rem 0.9rem;
    overflow-y: auto;
    overflow-x: hidden;
    flex: 1 1 auto;
    min-height: 0;
    overscroll-behavior: contain;
    -webkit-overflow-scrolling: touch;
    scrollbar-width: thin;
    scrollbar-color: rgba(var(--sb-accent-rgb), 0.55) rgba(255, 255, 255, 0.04);

    &::-webkit-scrollbar {
        width: 7px;
    }

    &::-webkit-scrollbar-track {
        background: rgba(255, 255, 255, 0.04);
    }

    &::-webkit-scrollbar-thumb {
        background: rgba(var(--sb-accent-rgb), 0.45);

        &:hover {
            background: rgba(var(--sb-accent-rgb), 0.75);
        }
    }
}

.sb-body-content {
    min-width: 0;
}

.sb-vitals {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.35rem 0.6rem;
    padding-bottom: 0.5rem;
    border-bottom: 1px solid rgba(255, 255, 255, 0.12);
}

.sb-vital {
    display: flex;
    align-items: center;
    gap: 0.35rem;
    flex-wrap: wrap;
}

.sb-vital-label {
    font-size: 0.68rem;
    font-weight: 700;
    letter-spacing: 0.8px;
    color: var(--sb-accent);
}

.sb-vital-val {
    font-family: var(--bs-font-monospace);
    font-size: 0.8rem;
}

.sb-vital-sub {
    font-family: inherit;
    font-size: 0.72rem;
}

.sb-inline-roll {
    background: transparent;
    border: none;
    padding: 0;
    color: var(--bs-secondary);
    font-family: var(--bs-font-monospace);
    font-size: 0.74rem;
    cursor: pointer;

    &:hover {
        color: #fff;
        text-decoration: underline;
    }
}

.sb-abilities {
    display: grid;
    grid-template-columns: repeat(6, minmax(0, 1fr));
    gap: 0.3rem;
    padding: 0.5rem 0;
    border-bottom: 1px solid rgba(255, 255, 255, 0.12);
}

.sb-ab-cell {
    display: flex;
    flex-direction: column;
    align-items: center;
    background: rgba(255, 255, 255, 0.03);
    border: 1px solid rgba(255, 255, 255, 0.08);
    padding: 0.25rem 0.15rem;
}

.sb-ab-label {
    font-size: 0.65rem;
    font-weight: 700;
    letter-spacing: 0.8px;
    color: var(--sb-accent);
}

.sb-ab-check {
    width: 100%;
    background: transparent;
    border: none;
    padding: 0.15rem 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    color: inherit;
    cursor: pointer;
    transition: background 0.12s ease;

    &:hover {
        background: rgba(var(--sb-accent-rgb), 0.18);
    }
}

.sb-ab-score {
    font-family: var(--bs-font-monospace);
    font-size: 0.84rem;
    font-weight: 700;
    line-height: 1.1;
}

.sb-ab-mod,
.sb-ab-mod-static {
    font-family: var(--bs-font-monospace);
    font-size: 0.72rem;
    color: var(--bs-secondary);
}

.sb-save-pill {
    width: 100%;
    margin-top: 0.15rem;
    padding: 0.08rem 0;
    border: 1px solid rgba(255, 255, 255, 0.12);
    background: transparent;
    color: rgba(255, 255, 255, 0.62);
    font-family: var(--bs-font-monospace);
    font-size: 0.65rem;
    cursor: pointer;
    transition: all 0.12s ease;

    &:hover {
        border-color: var(--bs-secondary);
        color: #fff;
    }

    &.is-prof {
        border-color: var(--sb-accent);
        background: rgba(var(--sb-accent-rgb), 0.22);
        color: #fff;
        font-weight: 700;
    }
}

.sb-meta-lines {
    padding: 0.45rem 0;
    border-bottom: 1px solid rgba(255, 255, 255, 0.12);
    display: flex;
    flex-direction: column;
    gap: 0.28rem;
}

.sb-meta-row {
    display: flex;
    align-items: baseline;
    gap: 0.45rem;
    font-size: 0.76rem;
}

.sb-meta-key {
    font-size: 0.66rem;
    font-weight: 700;
    letter-spacing: 0.7px;
    color: var(--sb-accent);
    min-width: 58px;
    flex-shrink: 0;
}

.sb-section {
    padding-top: 0.45rem;
}

.sb-section-title {
    font-size: 0.68rem;
    font-weight: 700;
    letter-spacing: 1px;
    color: var(--sb-accent);
    margin-bottom: 0.35rem;
}

.sb-trait {
    font-size: 0.77rem;
    line-height: 1.35;
    margin-bottom: 0.3rem;
}

.sb-trait-name {
    font-style: italic;
    color: #fff;
}

.sb-action {
    padding: 0.38rem 0.45rem;
    margin-bottom: 0.35rem;
    background: rgba(255, 255, 255, 0.025);
    border-left: 2px solid rgba(var(--sb-accent-rgb), 0.7);
}

.sb-action-name {
    color: #fff;
    font-size: 0.82rem;
}

.sb-action-meta,
.sb-action-type {
    font-size: 0.7rem;
}

.sb-action-desc {
    font-size: 0.73rem;
    line-height: 1.3;
}

.sb-roll-pill {
    display: inline-flex;
    align-items: center;
    padding: 0.12rem 0.42rem;
    border: 1px solid rgba(255, 255, 255, 0.25);
    background: rgba(255, 255, 255, 0.04);
    color: #fff;
    font-family: var(--bs-font-monospace);
    font-size: 0.74rem;
    cursor: pointer;
    transition: all 0.12s ease;

    &:hover {
        border-color: #fff;
        background: rgba(255, 255, 255, 0.14);
    }

    &.sb-roll-pill-sm {
        padding: 0.05rem 0.35rem;
        font-size: 0.72rem;
        border-color: rgba(var(--bs-secondary-rgb), 0.5);
        color: var(--bs-secondary);

        &:hover {
            border-color: #fff;
            color: #fff;
        }
    }

    &.sb-roll-hit {
        border-color: var(--bs-secondary);
        color: var(--bs-secondary);

        &:hover {
            background: var(--bs-secondary);
            color: #000;
        }
    }

    &.sb-roll-dmg {
        border-color: var(--bs-primary);
        color: var(--bs-primary);

        &:hover {
            background: var(--bs-primary);
            color: #000;
        }
    }
}

/* ==================== EDIT MODE STYLES ==================== */
.sb-prep-bar {
    padding: 0.45rem;
    background: rgba(var(--bs-secondary-rgb), 0.05);
    border: 1px solid rgba(var(--bs-secondary-rgb), 0.28);
}

.sb-micro-label {
    display: block;
    font-size: 0.62rem;
    font-weight: 700;
    letter-spacing: 0.7px;
    color: rgba(255, 255, 255, 0.62);
    margin-bottom: 2px;
}

.sb-input {
    border-radius: 0;
    background-color: #0e1014;
    border-color: rgba(255, 255, 255, 0.18);
    color: #fff;
    font-size: 0.76rem;
    padding: 0.2rem 0.38rem;

    &:focus {
        background-color: #13161c;
        border-color: var(--sb-accent);
        box-shadow: none;
        color: #fff;
    }
}

.sb-gen-btn {
    padding: 0.2rem 0.55rem;
    font-size: 0.73rem;
}

.sb-notice {
    font-size: 0.72rem;
    font-family: var(--bs-font-monospace);
}

.sb-edit-identity {
    display: grid;
    grid-template-columns: repeat(6, minmax(0, 1fr));
    gap: 0.35rem;
}

.sb-span-2 {
    grid-column: span 2;
}

.sb-edit-vitals {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.4rem;
}

.sb-num-sm {
    width: 52px;
    flex: 0 0 52px;
}

.sb-sync-badge {
    border: 1px solid rgba(255, 255, 255, 0.2);
    background: transparent;
    font-size: 0.58rem;
    padding: 0 0.28rem;
    letter-spacing: 0.5px;
    cursor: pointer;

    &.is-auto {
        border-color: rgba(var(--bs-secondary-rgb), 0.5);
        color: var(--bs-secondary);
    }

    &.is-manual {
        border-color: rgba(var(--bs-primary-rgb), 0.7);
        color: var(--bs-primary);
    }
}

.sb-ab-input {
    width: 100%;
    padding: 0.14rem 0.1rem;
    margin: 0.12rem 0;
    font-family: var(--bs-font-monospace);
    font-weight: 700;
}

.sb-skill-chip {
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
    padding: 0.1rem 0.32rem;
    border: 1px solid rgba(var(--bs-secondary-rgb), 0.45);
    background: rgba(var(--bs-secondary-rgb), 0.08);
    font-size: 0.73rem;
}

.sb-chip-num {
    width: 38px;
    background: #000;
    border: 1px solid rgba(255, 255, 255, 0.18);
    color: var(--bs-secondary);
    font-family: var(--bs-font-monospace);
    font-size: 0.72rem;
    text-align: center;
    padding: 0;
}

.sb-chip-del {
    background: transparent;
    border: none;
    color: var(--bs-primary);
    padding: 0 2px;
    line-height: 1;
    cursor: pointer;
}

.sb-mini-btn {
    padding: 0.15rem 0.45rem;
}

.sb-details-edit {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 0.35rem;
}

.sb-quick-add {
    border: 1px solid rgba(var(--bs-secondary-rgb), 0.45);
    background: rgba(var(--bs-secondary-rgb), 0.06);
    color: var(--bs-secondary);
    font-size: 0.7rem;
    padding: 0.12rem 0.4rem;
    cursor: pointer;
    transition: all 0.12s ease;

    &:hover {
        background: var(--bs-secondary);
        color: #000;
    }

    &.sb-quick-add-custom {
        border-color: rgba(255, 255, 255, 0.25);
        color: rgba(255, 255, 255, 0.85);

        &:hover {
            background: #fff;
            color: #000;
        }
    }
}

.sb-edit-card {
    padding: 0.4rem;
    background: rgba(255, 255, 255, 0.03);
    border: 1px solid rgba(255, 255, 255, 0.1);
}

.sb-type-select {
    width: 96px;
    flex: 0 0 96px;
}

.sb-action-fields {
    display: grid;
    grid-template-columns: 58px 1fr 1fr 1fr;
    gap: 0.3rem;
}

/* ==================== FOOTER ==================== */
.sb-footer {
    flex-shrink: 0;
    position: relative;
    z-index: 1;
    padding: 0.4rem 0.7rem;
    border-top: 1px solid rgba(255, 255, 255, 0.12);
    background: #0a0c10;
    min-height: 34px;
}

.sb-footer-hint {
    font-size: 0.7rem;
}

.sb-roll-banner {
    font-size: 0.76rem;
    color: var(--bs-secondary);

    &.is-crit {
        color: #3dff8b;
    }

    &.is-fumble {
        color: var(--bs-primary);
    }
}

.sb-done-btn {
    padding: 0.15rem 0.65rem;
    font-size: 0.74rem;
}

.sb-xp-reward {
    font-size: 0.68rem;
    color: rgba(255, 255, 255, 0.52);
    letter-spacing: 0.3px;
    white-space: nowrap;
}

.sb-xp-edit {
    font-size: 0.66rem;
    color: rgba(255, 255, 255, 0.56);
    white-space: nowrap;
}

.sb-xp-input {
    width: 64px;
    padding: 0.1rem 0.25rem;
    font-size: 0.7rem;
}

.min-w-0 {
    min-width: 0;
}

@media (max-width: 575.98px) {
    .sb-edit-identity {
        grid-template-columns: repeat(2, minmax(0, 1fr));
    }
    .sb-edit-vitals,
    .sb-details-edit {
        grid-template-columns: 1fr;
    }
    .sb-action-fields {
        grid-template-columns: repeat(2, minmax(0, 1fr));
    }
}

@media (max-width: 420px) {
    .sb-abilities {
        grid-template-columns: repeat(3, minmax(0, 1fr));
    }
    .sb-footer {
        flex-wrap: wrap;
        row-gap: 0.3rem;
    }
}
</style>
