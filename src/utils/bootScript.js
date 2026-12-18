export const HADES_ASCII_BANNER = [
    '██╗  ██╗ █████╗ ██████╗ ███████╗███████╗',
    '██║  ██║██╔══██╗██╔══██╗██╔════╝██╔════╝',
    '███████║███████║██║  ██║█████╗  ███████╗',
    '██╔══██║██╔══██║██║  ██║██╔══╝  ╚════██║',
    '██║  ██║██║  ██║██████╔╝███████╗███████║',
    '╚═╝  ╚═╝╚═╝  ╚═╝╚═════╝ ╚══════╝╚══════╝'
].join('\n');

function plural(count, singular, pluralWord) {
    return `${count} ${count === 1 ? singular : (pluralWord || `${singular}s`)}`;
}

/**
 * Builds the staggered Linux/systemd-style boot line script (~3.0s cumulative scroll)
 * using live Cyberscreen runtime telemetry.
 */
export function buildBootSteps(telemetry = {}) {
    const totalEntities = Number(telemetry.totalEntities) || 0;
    const hostiles = Number(telemetry.hostiles) || 0;
    const friendlies = Number(telemetry.friendlies) || 0;
    const savedEncounters = Number(telemetry.savedEncounters) || 0;
    const logEntries = Number(telemetry.logEntries) || 0;
    const tierCount = Number(telemetry.tierCount) || 7;
    const weaponCount = Number(telemetry.weaponCount) || 11;
    const datafortHost = telemetry.datafortHost || 'localhost:3000';

    const entitySummary = totalEntities > 0
        ? `${plural(totalEntities, 'unit')}: ${plural(hostiles, 'hostile')}, ${plural(friendlies, 'ally', 'allies')}`
        : '0 units — clean board';

    return [
        {
            id: 'cmdline',
            delayMs: 140,
            ktime: '0.0012',
            status: 'info',
            text: 'Booting /vmlinuz-6.84-hades root=localStorage rw quiet',
            detail: ''
        },
        {
            id: 'bus',
            delayMs: 120,
            ktime: '0.0840',
            status: 'ok',
            text: 'Initialized neural-bus.target & display compositor',
            detail: ''
        },
        {
            id: 'entities',
            delayMs: 210,
            ktime: '0.1924',
            status: 'ok',
            text: 'Mounted storage/saved_entities',
            detail: `(${entitySummary})`
        },
        {
            id: 'saves',
            delayMs: 150,
            ktime: '0.3105',
            status: 'ok',
            text: 'Indexed storage/saved_encounters',
            detail: `(${plural(savedEncounters, 'dossier')} cached)`
        },
        {
            id: 'cyberlog',
            delayMs: 160,
            ktime: '0.4288',
            status: 'ok',
            text: 'Restored cyberlog ring buffer',
            detail: `(${plural(logEntries, 'entry', 'entries')})`
        },
        {
            id: 'ruleset',
            delayMs: 240,
            ktime: '0.6120',
            status: 'ok',
            text: 'Loaded D&D 2024 (5.5e) ruleset kernel & XP table',
            detail: '(LVL 1–20)'
        },
        {
            id: 'tiers',
            delayMs: 130,
            ktime: '0.7942',
            status: 'ok',
            text: `Loaded ${tierCount} tier-goon presets`,
            detail: '(E / D / C / B / A / AA / S)'
        },
        {
            id: 'armory',
            delayMs: 140,
            ktime: '0.9411',
            status: 'ok',
            text: `Calibrated ballistic armory`,
            detail: `(${plural(weaponCount, 'weapon')} · flat-damage mode)`
        },
        {
            id: 'biomon',
            delayMs: 220,
            ktime: '1.1204',
            status: 'ok',
            text: 'Started biomon-tracker.service',
            detail: '(v2.3)'
        },
        {
            id: 'initwheel',
            delayMs: 95,
            ktime: '1.2890',
            status: 'ok',
            text: 'Started initiative-wheel.service',
            detail: '(turn sync ready)'
        },
        {
            id: 'statblock',
            delayMs: 110,
            ktime: '1.4518',
            status: 'ok',
            text: 'Started statblock-overlay.service',
            detail: '(inline editor active)'
        },
        {
            id: 'dice',
            delayMs: 90,
            ktime: '1.6203',
            status: 'ok',
            text: 'Started magic-dice.service',
            detail: '(polyhedral PRNG verified)'
        },
        {
            id: 'parser',
            delayMs: 120,
            ktime: '1.8050',
            status: 'ok',
            text: 'Started command-parser.service',
            detail: '(autocomplete armed)'
        },
        {
            id: 'datafort',
            delayMs: 260,
            ktime: '2.0400',
            status: 'wait',
            text: 'Probing hades-datafort uplink...',
            detail: `(${datafortHost})`
        },
        {
            id: 'target',
            delayMs: 360,
            ktime: '2.4900',
            status: 'ok',
            text: 'Reached target tactical-hud.target',
            detail: ''
        },
        {
            id: 'handoff',
            delayMs: 260,
            ktime: '2.7800',
            status: 'info',
            text: 'Handing off tty0 → HADES CYBERSCREEN',
            detail: '[サイバーパンク関連ツールセット]'
        }
    ];
}
