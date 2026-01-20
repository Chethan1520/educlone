export const VOICE_MAPPING = {
  tts: {
    Indian: {
      // All 11 Indian languages with 7 voices each
      languages: ["en-IN", "hi-IN", "ta-IN", "te-IN", "kn-IN", "ml-IN", "bn-IN", "mr-IN", "gu-IN", "pa-IN", "or-IN"],
      voices: ["Anushka", "Manisha", "Vidya", "Arya", "Abhilash", "Karun", "Hitesh"]
    },
    International: {
      "en": [
        { name: "Rachel", id: "21m00Tcm4TlvDq8ikWAM", accent: "American" },
        { name: "Clyde", id: "2EiwWnXFnvU5JabPnv8n", accent: "American" },
        { name: "Roger", id: "CwhRBWXzGAHq8TQ4Fs17", accent: "American" },
        { name: "Sarah", id: "EXAVITQu4vr4xnSDxMaL", accent: "American" },
        { name: "Laura", id: "FGY2WhTYpPnrIDTdsKH5", accent: "American" },
        { name: "Thomas", id: "GBv7mTt0atIp3Br8iCZE", accent: "American" },
        { name: "Charlie", id: "IKne3meq5aSn9XLyUdCD", accent: "Australian" },
        { name: "George", id: "JBFqnCBsd6RMkjVDRZzb", accent: "British" },
        { name: "Callum", id: "N2lVS1w4EtoT3dr4eOWO", accent: "British" },
        { name: "River", id: "SAz9YHcvj6GT2YYXdXww", accent: "American" },
        { name: "Harry", id: "SOYHLrjzK2X1ezoPC6cr", accent: "American" },
        { name: "Liam", id: "TX3LPaxmHKxFdv7VOQHJ", accent: "American" },
        { name: "Alice", id: "Xb7hH8MSUJpSbSDYk0k2", accent: "British" },
        { name: "Matilda", id: "XrExE9yKIg1WjnnlVkGX", accent: "American" },
        { name: "Will", id: "bIHbv24MWmeRgasZH58o", accent: "American" },
        { name: "Jessica", id: "cgSgspJ2msm6clMCkdW9", accent: "American" },
        { name: "Eric", id: "cjVigY5qzO86Huf0OWal", accent: "American" },
        { name: "Chris", id: "iP95p4xoKVk53GoZ742B", accent: "American" },
        { name: "Brian", id: "nPczCjzI2devNBz1zQrb", accent: "American" },
        { name: "Daniel", id: "onwK4e9ZLuTAKqWW03F9", accent: "British" },
        { name: "Bill", id: "pqHfZKP75CvOlQylNhV4", accent: "American" }
        // Removed cloned voices (Arun, Darshan, Chethan) as they should only appear in the voice cloning section
      ],
      "en-US": [
        { name: "Lily", id: "pFZP5JQG7iQjIQuC4Bku", accent: "British" }
      ],
      "en-UK": [
        { name: "Domi", id: "AZnzlk1XvdvUeBnXmlld" },
        { name: "Thomas", id: "GBv7mTt0atIp3Br8iCZE" },
        { name: "Charlotte", id: "IKne3meq5aSn9XLyUdCD" }
      ],
      "en-AU": [
        { name: "Alice", id: "pNInz6obpgDQGcFmaJgB" }
      ],
      "es": [
        { name: "Gigi", id: "jBpfuIE2acCO8z3wKNLl" },
        { name: "Mateo", id: "VR6AewLTigWG4xSOukaG" }
      ],
      "fr": [
        { name: "Nicole", id: "piTKgLEGomI4fR2mqJmc" },
        { name: "Antoine", id: "ErXwobaYiN019PkySvjV" }
      ],
      "de": [
        { name: "Daniel", id: "VR6AewLTigWG4xSOukaG" },
        { name: "Clara", id: "piTKgLEGomI4fR2mqJmc" }
      ],
      "it": [
        { name: "Giovanni", id: "VR6AewLTigWG4xSOukaG" },
        { name: "Lucia", id: "piTKgLEGomI4fR2mqJmc" }
      ],
      "pt": [
        { name: "Beatriz", id: "VR6AewLTigWG4xSOukaG" },
        { name: "River", id: "VR6AewLTigWG4xSOukaG" }
      ],
      "nl": [
        { name: "Lars", id: "VR6AewLTigWG4xSOukaG" },
        { name: "Grace", id: "piTKgLEGomI4fR2mqJmc" }
      ],
      "pl": [
        { name: "Adam", id: "VR6AewLTigWG4xSOukaG" },
        { name: "Zofia", id: "piTKgLEGomI4fR2mqJmc" }
      ],
      "sv": [
        { name: "Freya", id: "VR6AewLTigWG4xSOukaG" },
        { name: "Erik", id: "VR6AewLTigWG4xSOukaG" }
      ],
      "no": [
        { name: "Ingrid", id: "VR6AewLTigWG4xSOukaG" },
        { name: "Magnus", id: "VR6AewLTigWG4xSOukaG" }
      ],
      "da": [
        { name: "Mads", id: "VR6AewLTigWG4xSOukaG" },
        { name: "Sofie", id: "piTKgLEGomI4fR2mqJmc" }
      ],
      "fi": [
        { name: "Aino", id: "VR6AewLTigWG4xSOukaG" },
        { name: "Jussi", id: "VR6AewLTigWG4xSOukaG" }
      ],
      "ro": [
        { name: "Andrei", id: "VR6AewLTigWG4xSOukaG" },
        { name: "Elena", id: "piTKgLEGomI4fR2mqJmc" }
      ],
      "cs": [
        { name: "Jan", id: "VR6AewLTigWG4xSOukaG" },
        { name: "Tereza", id: "piTKgLEGomI4fR2mqJmc" }
      ],
      "hu": [
        { name: "Bence", id: "VR6AewLTigWG4xSOukaG" },
        { name: "Eszter", id: "piTKgLEGomI4fR2mqJmc" }
      ],
      "el": [
        { name: "Nikos", id: "VR6AewLTigWG4xSOukaG" },
        { name: "Maria", id: "piTKgLEGomI4fR2mqJmc" }
      ],
      "he": [
        { name: "David", id: "VR6AewLTigWG4xSOukaG" },
        { name: "Yael", id: "piTKgLEGomI4fR2mqJmc" }
      ],
      "ru": [
        { name: "Ivan", id: "VR6AewLTigWG4xSOukaG" },
        { name: "Olga", id: "piTKgLEGomI4fR2mqJmc" }
      ],
      "uk": [
        { name: "Taras", id: "VR6AewLTigWG4xSOukaG" },
        { name: "Kateryna", id: "piTKgLEGomI4fR2mqJmc" }
      ],
      "tr": [
        { name: "Emre", id: "VR6AewLTigWG4xSOukaG" },
        { name: "Elif", id: "piTKgLEGomI4fR2mqJmc" }
      ],
      "ar": [
        { name: "Omar", id: "VR6AewLTigWG4xSOukaG" },
        { name: "Layla", id: "piTKgLEGomI4fR2mqJmc" }
      ],
      "hi-IN": [
        { name: "Priya", id: "VR6AewLTigWG4xSOukaG" },
        { name: "Rohan", id: "VR6AewLTigWG4xSOukaG" }
      ],
      "ta-IN": [
        { name: "Meena", id: "VR6AewLTigWG4xSOukaG" },
        { name: "Anbu", id: "VR6AewLTigWG4xSOukaG" }
      ],
      "te-IN": [
        { name: "Ravi", id: "VR6AewLTigWG4xSOukaG" },
        { name: "Sita", id: "piTKgLEGomI4fR2mqJmc" }
      ],
      "bn-IN": [
        { name: "Arjun", id: "VR6AewLTigWG4xSOukaG" },
        { name: "Riya", id: "piTKgLEGomI4fR2mqJmc" }
      ],
      "zh-CN": [
        { name: "Wei", id: "VR6AewLTigWG4xSOukaG" },
        { name: "Mimi", id: "piTKgLEGomI4fR2mqJmc" }
      ],
      "ja": [
        { name: "Hiroshi", id: "VR6AewLTigWG4xSOukaG" },
        { name: "Serena", id: "piTKgLEGomI4fR2mqJmc" }
      ],
      "ko": [
        { name: "Ethan", id: "VR6AewLTigWG4xSOukaG" },
        { name: "Jiwoo", id: "piTKgLEGomI4fR2mqJmc" }
      ],
      "th": [
        { name: "Niran", id: "VR6AewLTigWG4xSOukaG" },
        { name: "Mali", id: "piTKgLEGomI4fR2mqJmc" }
      ],
      "vi": [
        { name: "Minh", id: "VR6AewLTigWG4xSOukaG" },
        { name: "Linh", id: "piTKgLEGomI4fR2mqJmc" }
      ],
      "id": [
        { name: "Dewa", id: "VR6AewLTigWG4xSOukaG" },
        { name: "Sari", id: "piTKgLEGomI4fR2mqJmc" }
      ],
      "fil": [
        { name: "Jose", id: "VR6AewLTigWG4xSOukaG" },
        { name: "Angel", id: "piTKgLEGomI4fR2mqJmc" }
      ],
      "ms": [
        { name: "Amir", id: "VR6AewLTigWG4xSOukaG" },
        { name: "Aisyah", id: "piTKgLEGomI4fR2mqJmc" }
      ],
      "bg": [
        { name: "Georgi", id: "VR6AewLTigWG4xSOukaG" },
        { name: "Ivana", id: "piTKgLEGomI4fR2mqJmc" }
      ]
    }
  }
};

export const LANGUAGE_NAMES = {
  "en-IN": "English (India)",
  "hi-IN": "Hindi",
  "ta-IN": "Tamil",
  "te-IN": "Telugu",
  "kn-IN": "Kannada",
  "ml-IN": "Malayalam",
  "bn-IN": "Bengali",
  "mr-IN": "Marathi",
  "gu-IN": "Gujarati",
  "pa-IN": "Punjabi",
  "or-IN": "Odia",
  "en": "English",
  "en-US": "English (US)",
  "en-UK": "English (UK)",
  "en-AU": "English (Australia)",
  "es": "Spanish",
  "fr": "French",
  "de": "German",
  "it": "Italian",
  "pt": "Portuguese",
  "nl": "Dutch",
  "pl": "Polish",
  "sv": "Swedish",
  "no": "Norwegian",
  "da": "Danish",
  "fi": "Finnish",
  "ro": "Romanian",
  "cs": "Czech",
  "hu": "Hungarian",
  "el": "Greek",
  "he": "Hebrew",
  "ru": "Russian",
  "uk": "Ukrainian",
  "tr": "Turkish",
  "ar": "Arabic",
  "zh-CN": "Chinese (Simplified)",
  "ja": "Japanese",
  "ko": "Korean",
  "th": "Thai",
  "vi": "Vietnamese",
  "id": "Indonesian",
  "fil": "Filipino",
  "ms": "Malay",
  "bg": "Bulgarian",
  // Additional languages supported by ElevenLabs (without duplicates)
  "hi": "Hindi",
  "ta": "Tamil",
  "te": "Telugu",
  "kn": "Kannada",
  "ml": "Malayalam",
  "bn": "Bengali",
  "mr": "Marathi",
  "gu": "Gujarati",
  "pa": "Punjabi",
  "or": "Odia",
  "hr": "Croatian",
  "sk": "Slovak",
  "ca": "Catalan",
  "eu": "Basque",
  "gl": "Galician",
  "hy": "Armenian",
  "ka": "Georgian",
  "sq": "Albanian",
  "mk": "Macedonian",
  "sr": "Serbian",
  "sl": "Slovenian",
  "bs": "Bosnian",
  "mt": "Maltese",
  "af": "Afrikaans",
  "sw": "Swahili",
  "am": "Amharic",
  "az": "Azerbaijani",
  "be": "Belarusian",
  "ceb": "Cebuano",
  "co": "Corsican",
  "cy": "Welsh",
  "et": "Estonian",
  "fa": "Persian",
  "fy": "Frisian",
  "ga": "Irish",
  "gd": "Scots Gaelic",
  "ha": "Hausa",
  "haw": "Hawaiian",
  "ht": "Haitian Creole",
  "ig": "Igbo",
  "is": "Icelandic",
  "jw": "Javanese",
  "kk": "Kazakh",
  "km": "Khmer",
  "ku": "Kurdish",
  "ky": "Kyrgyz",
  "lb": "Luxembourgish",
  "lo": "Lao",
  "lt": "Lithuanian",
  "lv": "Latvian",
  "mg": "Malagasy",
  "mi": "Maori",
  "mn": "Mongolian",
  "my": "Myanmar (Burmese)",
  "ne": "Nepali",
  "ny": "Chichewa (Nyanja)",
  "ps": "Pashto",
  "sd": "Sindhi",
  "si": "Sinhala (Sinhalese)",
  "so": "Somali",
  "su": "Sundanese",
  "tg": "Tajik",
  "ur": "Urdu",
  "uz": "Uzbek",
  "xh": "Xhosa",
  "yi": "Yiddish",
  "yo": "Yoruba",
  "zu": "Zulu"
};

export const ELEVENLABS_DUBBING_SUPPORTED_LANGUAGES = [
  'en',  // English
  'hi',  // Hindi
  'pt',  // Portuguese
  'zh',  // Chinese
  'es',  // Spanish
  'fr',  // French
  'de',  // German
  'ja',  // Japanese
  'ar',  // Arabic
  'ru',  // Russian
  'ko',  // Korean
  'id',  // Indonesian
  'it',  // Italian
  'nl',  // Dutch
  'tr',  // Turkish
  'pl',  // Polish
  'sv',  // Swedish
  'fil', // Filipino
  'ms',  // Malay
  'ro',  // Romanian
  'uk',  // Ukrainian
  'el',  // Greek
  'cs',  // Czech
  'da',  // Danish
  'fi',  // Finnish
  'bg',  // Bulgarian
  'hr',  // Croatian
  'sk',  // Slovak
  'ta'   // Tamil
];
