import { ref } from 'vue';
import { defineStore } from 'pinia';

const FALLBACK_STATBLOCK_PROMPT = `You generate concise, minimalist D&D 2024 (5.5e) statblocks for a cyberpunk homebrew tabletop RPG campaign.
Tiers (instead of CR): E (~26 HP), D (~39 HP), C (~50 HP), B (~65 HP), A (~80 HP), AA (~130 HP), S (~500 HP).
Firearms do NOT add ability modifier to damage (only to hit). Standard weapons: Light Autopistol (1d6+1), Medium Autopistol (2d6+1), Heavy Autopistol (3d6), Very Heavy Autopistol (4d6+1), Light SMG (2d6+1), Medium SMG (2d6+3), Heavy SMG (4d6+1), Assault Rifle (6d6+2), Shotgun (4d6), Heavy Weapon (4d10), Monoknife (2d4 + ability mod). Give one primary weapon by default and keep traits empty unless requested.
Respond with ONLY a valid JSON object (no markdown fences, no commentary) using these fields:
name (string), maxHP (integer), ac (integer), acNote (string), hpFormula (string), sizeType (string), tier (E|D|C|B|A|AA|S), prof (integer), speed (string), abilities ({ str, dex, con, int, wis, cha }), saveProfs (string[]), skills ([{ name, bonus }]), senses (string), resistances (string), languages (string), traits ([{ name, desc }]), actions ([{ name, type, toHit (int|null), range, damage (dice formula), damageType, desc }]).`;

function extractJsonObject(rawText) {
    const trimmed = String(rawText || '').trim();
    const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
    const candidate = fenceMatch ? fenceMatch[1].trim() : trimmed;
    const firstBrace = candidate.indexOf('{');
    const lastBrace = candidate.lastIndexOf('}');
    if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
        throw new Error('AI response did not include valid JSON.');
    }
    return JSON.parse(candidate.slice(firstBrace, lastBrace + 1));
}

export const useAIStore = defineStore('ai', () => {
    const apiBaseUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000';
    const thinking = ref(false);

    const getBaseUrl = () => String(apiBaseUrl).replace(/\/+$/, '');

    const prompt = async (userPrompt, smart = false, context = []) => {
        try {
            thinking.value = true;
            const response = await fetch(`${getBaseUrl()}/api/prompt/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ prompt: userPrompt, smart, context }),
            });

            if (!response.ok) {
                throw new Error(`HTTP error! Status: ${response.status}`);
            }

            const data = await response.json();
            return data.content;
        } catch (error) {
            console.error('Error during API call:', error);
            return `[error] Failed to communicate with the datafort.`;
        } finally {
            thinking.value = false;
        }
    };

    const generateStatblock = async (description, currentEntity = null) => {
        const cleaned = String(description || '').trim();
        if (!cleaned) {
            return { ok: false, error: 'Enter a brief description first.' };
        }

        const entitySummary = currentEntity
            ? {
                name: currentEntity.name,
                maxHP: currentEntity.maxHP,
                ac: currentEntity.ac
            }
            : null;

        thinking.value = true;
        try {
            const base = getBaseUrl();
            const response = await fetch(`${base}/api/statblock`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ description: cleaned, currentEntity: entitySummary })
            });

            if (response.status === 404) {
                // Fallback for older deployed hades-datafort instances with only /api/prompt/
                const fallbackResp = await fetch(`${base}/api/prompt/`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        prompt: `Generate a cyberpunk D&D 2024 (5.5e) statblock for: ${cleaned}`,
                        context: [{ role: 'system', content: FALLBACK_STATBLOCK_PROMPT }]
                    })
                });
                if (!fallbackResp.ok) {
                    throw new Error(`Datafort returned HTTP ${fallbackResp.status}`);
                }
                const fallbackData = await fallbackResp.json();
                const parsed = extractJsonObject(fallbackData.content);
                return { ok: true, data: parsed };
            }

            if (!response.ok) {
                let errMsg = `Datafort returned HTTP ${response.status}`;
                try {
                    const errBody = await response.json();
                    if (errBody?.error) errMsg = errBody.error;
                } catch {
                    // ignore non-json error body
                }
                return { ok: false, error: errMsg };
            }

            const payload = await response.json();
            const statData = payload?.statblock || payload;
            if (!statData || typeof statData !== 'object') {
                return { ok: false, error: 'Unexpected response format from datafort.' };
            }

            return { ok: true, data: statData };
        } catch (error) {
            console.error('Error generating statblock:', error);
            return {
                ok: false,
                error: 'Could not reach hades-datafort. Is the backend server running?'
            };
        } finally {
            thinking.value = false;
        }
    };

    const getHost = () => {
        try {
            return new URL(getBaseUrl()).host;
        } catch {
            return getBaseUrl().replace(/^https?:\/\//i, '');
        }
    };

    const ping = async (timeoutMs = 2400) => {
        const host = getHost();
        const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
        const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
        const startedAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
        try {
            const response = await fetch(`${getBaseUrl()}/`, {
                method: 'GET',
                signal: controller?.signal
            });
            const elapsed = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - startedAt;
            return {
                online: response.ok,
                latencyMs: Math.max(1, Math.round(elapsed)),
                host
            };
        } catch {
            return { online: false, host };
        } finally {
            if (timer) clearTimeout(timer);
        }
    };

    return {
        apiBaseUrl,
        thinking,
        getHost,
        ping,
        prompt,
        generateStatblock
    };
});
