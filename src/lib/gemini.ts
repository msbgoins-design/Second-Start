/**
 * Helper for reading the Gemini API key safely across environments.
 * - Uses VITE_GEMINI_API_KEY in local Vite dev and deployed builds (Vercel/Netlify).
 * - Falls back to process.env.GEMINI_API_KEY when running inside AI Studio.
 */
export function getGeminiApiKey(): string {
  const viteKey = import.meta.env.VITE_GEMINI_API_KEY;
  if (viteKey) return viteKey;

  if (typeof process !== 'undefined' && process.env?.GEMINI_API_KEY) {
    return process.env.GEMINI_API_KEY;
  }

  return '';
}