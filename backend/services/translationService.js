const axios = require('axios');

/**
 * Gemini-based translation with model fallback and retry logic.
 * @param {string} text
 * @param {string} targetLanguage - language code (e.g. 'kn-IN' or 'Kannada' friendly names supported)
 * @param {string|null} sourceLanguage
 * @param {string} mode - optional mode (ignored but kept for compatibility)
 */
const translateText = async (text, targetLanguage, sourceLanguage = null, mode = 'raw') => {
  const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
  if (!GEMINI_API_KEY) {
    console.error('translateText: GEMINI_API_KEY not set');
    return { error: 'Translation service is not configured. Please contact the administrator.', details: 'GEMINI_API_KEY is missing' };
  }

  const MODELS = [
    'gemini-2.5-flash',
    'gemini-2.0-flash',
    'gemini-2.0-flash-lite',
    'gemini-2.0-pro-exp',
    'gemini-1.5-pro-001'
  ];

  const MAX_RETRIES = 5;
  const RATE_LIMIT_DELAY_MS = 2500;

  const languageNames = {
    'kn-IN': 'Kannada',
    'hi-IN': 'Hindi',
    'ta-IN': 'Tamil',
    'te-IN': 'Telugu',
    'ml-IN': 'Malayalam',
    'bn-IN': 'Bengali',
    'mr-IN': 'Marathi',
    'gu-IN': 'Gujarati',
    'pa-IN': 'Punjabi',
    'or-IN': 'Odia',
    'en-IN': 'English'
  };

  const targetLanguageName = languageNames[targetLanguage] || targetLanguage;

  // Build the instruction per requirement 6 (simple, exact format)
  const buildRequestBody = (textToTranslate) => ({
    contents: [
      {
        parts: [
          { text: `Translate to ${targetLanguageName}: ${textToTranslate}` }
        ]
      }
    ]
  });

  // Iterate over models in exact order and attempt retries per model
  for (let m = 0; m < MODELS.length; m++) {
    const model = MODELS[m];

    for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI_API_KEY}`;
      const body = buildRequestBody(text);

      try {
        console.log({ level: 'info', msg: 'translation.request', model, attempt, url: url.replace(/(key=).+$/, '$1[REDACTED]') });

        const resp = await axios.post(url, body, {
          headers: { 'Content-Type': 'application/json' },
          timeout: 45000
        });

        // Structured success log
        console.log({ level: 'info', msg: 'translation.response', model, status: resp.status });

        // Extract translated text safely
        let resultText = null;
        if (resp.data && Array.isArray(resp.data.candidates) && resp.data.candidates.length > 0) {
          const cand = resp.data.candidates[0];
          if (cand && cand.content && Array.isArray(cand.content.parts) && cand.content.parts.length > 0 && cand.content.parts[0].text) {
            resultText = cand.content.parts[0].text;
          }
        }

        if (!resultText && resp.data && resp.data.output && Array.isArray(resp.data.output)) {
          // Additional defensive check for different Gemini response shapes
          const first = resp.data.output.find(o => o.type === 'text' || o.type === 'message');
          if (first && first.content && typeof first.content === 'string') resultText = first.content;
        }

        if (!resultText) {
          console.error({ level: 'error', msg: 'translation.parse_failed', model, resp: resp.data });
          return { error: 'No translation found in Gemini API response', details: 'Unexpected response format' };
        }

        // Post-process to enforce "only translated text" requirement
        const cleaned = (() => {
          try {
            const txt = String(resultText).trim();
            // Split into lines and trim
            const lines = txt.split(/\r?\n/).map(l => l.trim()).filter(Boolean);

            // Helper to choose by script for Indian languages
            const scriptFor = (lang) => {
              if (!lang) return null;
              lang = lang.toLowerCase();
              if (lang.startsWith('kn')) return /\p{Script=Kannada}/u;
              if (lang.startsWith('te')) return /\p{Script=Telugu}/u;
              if (lang.startsWith('ta')) return /\p{Script=Tamil}/u;
              if (lang.startsWith('hi')) return /\p{Script=Devanagari}/u;
              if (lang.startsWith('bn')) return /\p{Script=Bengali}/u;
              if (lang.startsWith('ml')) return /\p{Script=Malayalam}/u;
              if (lang.startsWith('mr')) return /\p{Script=Devanagari}/u;
              if (lang.startsWith('gu')) return /\p{Script=Gujarati}/u;
              if (lang.startsWith('pa')) return /\p{Script=Gurmukhi}/u;
              // fallback for Latin scripts (English)
              if (lang.startsWith('en')) return /[A-Za-z]/;
              return null;
            };

            const scriptRegex = scriptFor(targetLanguage);
            if (scriptRegex) {
              // Prefer first line that matches target script (likely pure translation)
              const matchLine = lines.find(l => scriptRegex.test(l));
              if (matchLine) {
                // If script is non-Latin, try to extract the contiguous run of that script (strip transliteration/markdown)
                try {
                  // Detect which script name to use in a character class
                  const scriptClass = (function (lang) {
                    lang = (lang || '').toLowerCase();
                    if (lang.startsWith('kn')) return '\\p{Script=Kannada}';
                    if (lang.startsWith('te')) return '\\p{Script=Telugu}';
                    if (lang.startsWith('ta')) return '\\p{Script=Tamil}';
                    if (lang.startsWith('hi')) return '\\p{Script=Devanagari}';
                    if (lang.startsWith('bn')) return '\\p{Script=Bengali}';
                    if (lang.startsWith('ml')) return '\\p{Script=Malayalam}';
                    if (lang.startsWith('mr')) return '\\p{Script=Devanagari}';
                    if (lang.startsWith('gu')) return '\\p{Script=Gujarati}';
                    if (lang.startsWith('pa')) return '\\p{Script=Gurmukhi}';
                    return null;
                  })(targetLanguage);

                  if (scriptClass) {
                    const re = new RegExp('(' + scriptClass + '[\\p{P}\\s]*)+', 'u');
                    const m = matchLine.match(re);
                    if (m && m[0]) return m[0].trim();
                  }
                } catch (e) {
                  // fallthrough
                }

                return matchLine;
              }
            }

            // If none matched by script, prefer the first short line (<300 chars) that doesn't look like explanation
            const nonExplanatory = lines.filter(l => !/^(the most common|informal|formal|\*\*|\(|\[)/i.test(l));
            if (nonExplanatory.length) {
              const short = nonExplanatory.find(l => l.length <= 300);
              if (short) return short;
              return nonExplanatory[0];
            }

            // Fallback: return the first line or the whole text
            return lines.length ? lines[0] : txt;
          } catch (e) {
            return String(resultText).trim();
          }
        })();

        // Final sanitize: remove markdown asterisks, leading numbering, and trim
        let finalText = String(cleaned).trim();
        finalText = finalText.replace(/\*/g, '');
        finalText = finalText.replace(/^\d+[\.)]\s*/, '');
        finalText = finalText.replace(/^[\s\-–:]+|[\s\-–:]+$/g, '');
        return { translation: finalText.trim() };

      } catch (err) {
        // Structured error logging
        const resp = err && err.response;

        if (resp) {
          const status = resp.status;
          console.error({ level: 'error', msg: 'translation.error.response', model, attempt, status, data: resp.data });

          if (status === 429) {
            // Rate limited: wait RATE_LIMIT_DELAY_MS then retry
            if (attempt < MAX_RETRIES) {
              await new Promise(r => setTimeout(r, RATE_LIMIT_DELAY_MS));
              continue; // retry same model
            }
            return { error: 'Rate limited by Gemini API', details: '429 Too Many Requests' };
          }

          if (status === 404) {
            // Model not found: switch to next model
            console.warn({ level: 'warn', msg: 'translation.model_not_found', model, status });
            break; // break retry loop and move to next model
          }

          // Any other HTTP error: stop and return error per requirement
          return { error: `Translation failed: ${status} ${resp.statusText || ''}`.trim(), details: resp.data || resp.statusText };
        }

        // Network or other errors
        const isNetworkError = err.code === 'ENOTFOUND' || err.code === 'ETIMEDOUT' || err.code === 'ECONNRESET';

        if (isNetworkError) {
          console.warn({ level: 'warn', msg: 'translation.error.network_retry', model, attempt, error: err.message, code: err.code });
          if (attempt < MAX_RETRIES) {
            // Linear backoff for network glitches: 1s, 2s, 3s...
            await new Promise(r => setTimeout(r, attempt * 1000));
            continue;
          }
        }

        // Non-recoverable error
        console.error({ level: 'error', msg: 'translation.error.fatal', model, attempt, error: err.message, stack: err.stack });
        break;
      }
    }
    // next model in list
  }

  // All models exhausted
  console.error({ level: 'error', msg: 'translation.all_models_failed' });
  return { error: 'Translation service is temporarily unavailable. Please try again later.', details: 'All Gemini models failed' };
};

module.exports = { translateText };