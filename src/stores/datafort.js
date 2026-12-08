import { ref } from 'vue';
import { defineStore } from 'pinia';

export const useAIStore = defineStore('ai', () => {
    // AI related state and methods
    const apiBaseUrl = import.meta.env.VITE_API_URL;
    const thinking = ref(false);

    const prompt = async (userPrompt, smart = false, context = []) => {
        try {
            thinking.value = true;
            const response = await fetch(`${apiBaseUrl}/api/prompt/`, {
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
            thinking.value = false;
            return data.content;
        } catch (error) {
            console.error('Error during API call:', error);
            thinking.value = false;
            return `[error] Failed to communicate with the datafort.`;
        }
    };


    return {
        // AI
        apiBaseUrl,
        thinking,
        prompt
    };
});
