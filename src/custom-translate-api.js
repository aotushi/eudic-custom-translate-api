/**
 * Eudic Custom Translation API Switcher & Universal Provider Engine
 * Supports Main Translation Tab, Mouse Pop-up Sentence Translation, and Reader Panel.
 */
(function () {
  'use strict';

  if (window.__EUDIC_CUSTOM_TRANSLATE_API_LOADED__) return;
  window.__EUDIC_CUSTOM_TRANSLATE_API_LOADED__ = true;

  const STORAGE_KEY = 'eudic_custom_translate_api_v1';
  const NATIVE_CACHE_KEY = 'eudic_custom_translate_native_engines_v1';
  const CUSTOM_KEY_PREFIX = 'ecta_api_';

  // Eudic Bridge Status Enum (matches module 6411)
  const EUDIC_STATUS = {
    Waiting: 0,
    Success: 1,
    Failure: 2,
  };

  // Built-in AI tone presets (optional style selector on LLM result cards)
  const TONE_STYLES = [
    {
      id: 'direct',
      name: '标准直译',
      rule: 'Translate accurately and naturally, preserving original meaning, tone, and formatting.',
    },
    {
      id: 'casual',
      name: '自然口语',
      rule: 'Use natural, idiomatic everyday conversational expressions that sound native and fluent.',
    },
    {
      id: 'formal',
      name: '正式书面',
      rule: 'Use polished, professional, formal written language suitable for business or official documents.',
    },
    {
      id: 'academic',
      name: '学术专业',
      rule: 'Use rigorous academic and technical terminology with precise, scholarly phrasing.',
    },
    {
      id: 'literary',
      name: '文学润色',
      rule: 'Use expressive, graceful literary phrasing while staying faithful to the original meaning.',
    },
  ];

  // Provider Catalog & Presets
  const PROVIDERS = {
    openai: {
      label: 'OpenAI-Compatible AI (OpenAI / DeepSeek / Ollama / OpenRouter / SiliconFlow)',
      shortBadge: 'AI',
      isLLM: true,
      isFree: false,
      defaultUrl: 'https://api.openai.com/v1/chat/completions',
      defaultModel: 'gpt-4o-mini',
      modelChips: [
        'gpt-4o-mini',
        'gpt-4.1-mini',
        'deepseek-chat',
        'deepseek-reasoner',
        'qwen-plus',
        'glm-4-flash',
        'qwen2.5:7b',
      ],
      urlChips: [
        { label: 'OpenAI', url: 'https://api.openai.com/v1/chat/completions' },
        { label: 'DeepSeek', url: 'https://api.deepseek.com/v1/chat/completions' },
        { label: 'OpenRouter', url: 'https://openrouter.ai/api/v1/chat/completions' },
        { label: 'SiliconFlow', url: 'https://api.siliconflow.cn/v1/chat/completions' },
        { label: 'Local Ollama', url: 'http://127.0.0.1:11434/v1/chat/completions' },
      ],
    },
    gemini: {
      label: 'Google Gemini Official API',
      shortBadge: 'Gemini',
      isLLM: true,
      isFree: false,
      defaultUrl: 'https://generativelanguage.googleapis.com',
      defaultModel: 'gemini-2.5-flash',
      modelChips: ['gemini-2.5-flash', 'gemini-2.5-pro', 'gemini-2.0-flash'],
    },
    claude: {
      label: 'Anthropic Claude API',
      shortBadge: 'Claude',
      isLLM: true,
      isFree: false,
      defaultUrl: 'https://api.anthropic.com/v1/messages',
      defaultModel: 'claude-3-5-haiku-latest',
      modelChips: ['claude-sonnet-4-5', 'claude-3-7-sonnet-latest', 'claude-3-5-haiku-latest'],
    },
    google_free: {
      label: 'Google Translate (Free Web Endpoint - No Key)',
      shortBadge: 'Free',
      isLLM: false,
      isFree: true,
      defaultUrl: 'https://translate.googleapis.com/translate_a/single',
    },
    mymemory_free: {
      label: 'MyMemory Translate (Free API - No Key)',
      shortBadge: 'Free',
      isLLM: false,
      isFree: true,
      defaultUrl: 'https://api.mymemory.translated.net/get',
    },
    deepl: {
      label: 'DeepL Official API (Free :fx or Pro)',
      shortBadge: 'DeepL',
      isLLM: false,
      isFree: false,
      defaultUrl: 'https://api-free.deepl.com/v2/translate',
    },
    deeplx: {
      label: 'DeepLX (Self-Hosted / Community DeepL Endpoint)',
      shortBadge: 'DeepLX',
      isLLM: false,
      isFree: false,
      defaultUrl: 'http://127.0.0.1:1188/translate',
    },
    baidu: {
      label: 'Baidu Translate Official API (百度翻译)',
      shortBadge: 'Baidu',
      isLLM: false,
      isFree: false,
      defaultUrl: 'https://fanyi-api.baidu.com/api/trans/vip/translate',
    },
    niutrans: {
      label: 'NiuTrans Official API (小牛翻译)',
      shortBadge: 'NiuTrans',
      isLLM: false,
      isFree: false,
      defaultUrl: 'https://api.niutrans.com/NiuTransServer/translation',
    },
    youdao: {
      label: 'Youdao Zhiyun Official API (有道智云)',
      shortBadge: 'Youdao',
      isLLM: false,
      isFree: false,
      defaultUrl: 'https://openapi.youdao.com/api',
    },
    custom_http: {
      label: 'Universal Custom HTTP / Webhook API (Any Format)',
      shortBadge: 'HTTP',
      isLLM: false,
      isFree: false,
      defaultUrl: 'https://example.com/api/translate',
    },
  };

  function defaultState() {
    return {
      version: 1,
      // 'eudic_default' | 'single' | 'multi'
      selectionMode: 'eudic_default',
      selectedSingleId: 'ecta_api_google_free',
      selectedMultiIds: ['ecta_api_google_free'],
      apis: [
        {
          id: 'ecta_api_google_free',
          name: 'Google Translate (Free)',
          provider: 'google_free',
          apiUrl: 'https://translate.googleapis.com/translate_a/single',
          apiKey: '',
          appId: '',
          model: '',
          temperature: 0.3,
          stream: false,
          showReasoning: false,
          toneStyle: 'direct',
          systemPrompt: '',
          httpMethod: 'POST',
          headersJson: '{"Content-Type": "application/json"}',
          bodyTemplate: '{"text": "{{text_json}}", "source": "{{from}}", "target": "{{to}}"}',
          responsePath: 'translation',
        },
        {
          id: 'ecta_api_mymemory_free',
          name: 'MyMemory Translate (Free)',
          provider: 'mymemory_free',
          apiUrl: 'https://api.mymemory.translated.net/get',
          apiKey: '',
          appId: '',
          model: '',
          temperature: 0.3,
          stream: false,
          showReasoning: false,
          toneStyle: 'direct',
          systemPrompt: '',
          httpMethod: 'GET',
          headersJson: '{}',
          bodyTemplate: '',
          responsePath: '',
        },
      ],
    };
  }

  function loadState() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.apis)) return defaultState();
      return Object.assign(defaultState(), parsed);
    } catch (_) {
      return defaultState();
    }
  }

  function saveState(st) {
    state = st;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(st));
    } catch (e) {
      console.error('[EudicCustomAPI] Failed to save state:', e);
    }
    updateAllSwitcherPills();
  }

  function loadCachedNativeEngines() {
    try {
      const raw = window.localStorage.getItem(NATIVE_CACHE_KEY);
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr) && arr.length > 0) return arr;
      }
    } catch (_) {}
    return [
      { dictId: -1, enabled: true, engineKey: '', engineName: '欧路默认引擎', type: 0 },
      { dictId: -101, enabled: true, engineKey: 'llm_default', engineName: '欧路 AI', type: 2 },
    ];
  }

  function saveCachedNativeEngines(engines) {
    if (!Array.isArray(engines) || engines.length === 0) return;
    cachedNativeEngines = engines.map((e) => ({
      dictId: e.dictId,
      enabled: e.enabled,
      engineKey: e.engineKey || '',
      engineName: e.engineName || (e.dictId === -1 ? '默认引擎' : e.engineKey || '内置引擎'),
      type: e.type,
    }));
    try {
      window.localStorage.setItem(NATIVE_CACHE_KEY, JSON.stringify(cachedNativeEngines));
    } catch (_) {}
  }

  let state = loadState();
  let cachedNativeEngines = loadCachedNativeEngines();
  const activeAbortControllers = new Map();

  function isCustomEngineKey(key) {
    return typeof key === 'string' && key.startsWith(CUSTOM_KEY_PREFIX);
  }

  function nativeItemId(eng) {
    return `native:${eng.type}:${eng.dictId}:${eng.engineKey || ''}`;
  }

  function apiToEudicEngineModel(api, idx) {
    const isLLM = Boolean(PROVIDERS[api.provider] && PROVIDERS[api.provider].isLLM);
    return {
      dictId: -9001 - idx,
      enabled: true,
      engineKey: api.id,
      engineName: api.name || 'Custom API',
      // Use type 2 (LLM) only for AI chat models so non-LLM APIs don't show an empty AI style dropdown
      type: isLLM ? 2 : 0,
    };
  }

  function isOptionsRoute() {
    return (window.location.hash || '').includes('/options');
  }

  function buildEffectiveEngineList(nativeEngines) {
    state = loadState();
    const customEngineMap = new Map();
    state.apis.forEach((api, idx) => {
      customEngineMap.set(api.id, apiToEudicEngineModel(api, idx));
    });

    const nativeMap = new Map();
    (nativeEngines || []).forEach((eng) => {
      nativeMap.set(nativeItemId(eng), Object.assign({}, eng, { enabled: true }));
    });

    if (state.selectionMode === 'eudic_default') {
      return nativeEngines;
    }

    if (state.selectionMode === 'single') {
      const id = state.selectedSingleId;
      if (customEngineMap.has(id)) {
        return [customEngineMap.get(id)];
      }
      if (nativeMap.has(id)) {
        return [nativeMap.get(id)];
      }
      if (state.apis.length > 0) {
        return [apiToEudicEngineModel(state.apis[0], 0)];
      }
      return nativeEngines;
    }

    if (state.selectionMode === 'multi') {
      const list = [];
      for (const id of state.selectedMultiIds || []) {
        if (customEngineMap.has(id)) list.push(customEngineMap.get(id));
        else if (nativeMap.has(id)) list.push(nativeMap.get(id));
      }
      if (list.length > 0) return list;
      if (state.apis.length > 0) return [apiToEudicEngineModel(state.apis[0], 0)];
      return nativeEngines;
    }

    return nativeEngines;
  }

  // ============================================================================
  // Pure-JS Crypto (MD5 & SHA-256) - works on file:// without secure context
  // ============================================================================
  function utf8Bytes(str) {
    return Array.from(new TextEncoder().encode(str));
  }

  function md5Hex(str) {
    const bytes = utf8Bytes(str);
    const origBitLen = bytes.length * 8;
    bytes.push(0x80);
    while (bytes.length % 64 !== 56) bytes.push(0);
    for (let i = 0; i < 8; i++) {
      bytes.push((origBitLen / Math.pow(2, i * 8)) & 0xff);
    }
    const K = new Uint32Array(64);
    for (let i = 0; i < 64; i++) K[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296) >>> 0;
    const S = [
      7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
      5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
      4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
      6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21,
    ];
    let a0 = 0x67452301 >>> 0;
    let b0 = 0xefcdab89 >>> 0;
    let c0 = 0x98badcfe >>> 0;
    let d0 = 0x10325476 >>> 0;

    for (let offset = 0; offset < bytes.length; offset += 64) {
      const M = new Uint32Array(16);
      for (let j = 0; j < 16; j++) {
        const idx = offset + j * 4;
        M[j] = (bytes[idx] | (bytes[idx + 1] << 8) | (bytes[idx + 2] << 16) | (bytes[idx + 3] << 24)) >>> 0;
      }
      let A = a0, B = b0, C = c0, D = d0;
      for (let i = 0; i < 64; i++) {
        let F, g;
        if (i < 16) { F = (B & C) | (~B & D); g = i; }
        else if (i < 32) { F = (D & B) | (~D & C); g = (5 * i + 1) % 16; }
        else if (i < 48) { F = B ^ C ^ D; g = (3 * i + 5) % 16; }
        else { F = C ^ (B | ~D); g = (7 * i) % 16; }
        F = (F + A + K[i] + M[g]) >>> 0;
        A = D;
        D = C;
        C = B;
        B = (B + (((F << S[i]) | (F >>> (32 - S[i]))) >>> 0)) >>> 0;
      }
      a0 = (a0 + A) >>> 0;
      b0 = (b0 + B) >>> 0;
      c0 = (c0 + C) >>> 0;
      d0 = (d0 + D) >>> 0;
    }
    function toLEHex(n) {
      let s = '';
      for (let i = 0; i < 4; i++) s += ((n >>> (i * 8)) & 0xff).toString(16).padStart(2, '0');
      return s;
    }
    return toLEHex(a0) + toLEHex(b0) + toLEHex(c0) + toLEHex(d0);
  }

  function sha256Hex(str) {
    const K = [
      0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
      0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
      0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
      0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
      0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
      0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
      0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
      0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
    ];
    const H = [
      0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
      0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
    ];
    const bytes = utf8Bytes(str);
    const bitLen = bytes.length * 8;
    bytes.push(0x80);
    while (bytes.length % 64 !== 56) bytes.push(0);
    const hi = Math.floor(bitLen / 4294967296);
    const lo = bitLen >>> 0;
    bytes.push((hi >>> 24) & 0xff, (hi >>> 16) & 0xff, (hi >>> 8) & 0xff, hi & 0xff);
    bytes.push((lo >>> 24) & 0xff, (lo >>> 16) & 0xff, (lo >>> 8) & 0xff, lo & 0xff);

    const rotr = (n, x) => (x >>> n) | (x << (32 - n));
    for (let offset = 0; offset < bytes.length; offset += 64) {
      const W = new Uint32Array(64);
      for (let t = 0; t < 16; t++) {
        const i = offset + t * 4;
        W[t] = ((bytes[i] << 24) | (bytes[i + 1] << 16) | (bytes[i + 2] << 8) | bytes[i + 3]) >>> 0;
      }
      for (let t = 16; t < 64; t++) {
        const s0 = rotr(7, W[t - 15]) ^ rotr(18, W[t - 15]) ^ (W[t - 15] >>> 3);
        const s1 = rotr(17, W[t - 2]) ^ rotr(19, W[t - 2]) ^ (W[t - 2] >>> 10);
        W[t] = (W[t - 16] + s0 + W[t - 7] + s1) >>> 0;
      }
      let [a, b, c, d, e, f, g, h] = H;
      for (let t = 0; t < 64; t++) {
        const S1 = rotr(6, e) ^ rotr(11, e) ^ rotr(25, e);
        const ch = (e & f) ^ (~e & g);
        const temp1 = (h + S1 + ch + K[t] + W[t]) >>> 0;
        const S0 = rotr(2, a) ^ rotr(13, a) ^ rotr(22, a);
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const temp2 = (S0 + maj) >>> 0;
        h = g; g = f; f = e; e = (d + temp1) >>> 0;
        d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
      }
      H[0] = (H[0] + a) >>> 0; H[1] = (H[1] + b) >>> 0; H[2] = (H[2] + c) >>> 0; H[3] = (H[3] + d) >>> 0;
      H[4] = (H[4] + e) >>> 0; H[5] = (H[5] + f) >>> 0; H[6] = (H[6] + g) >>> 0; H[7] = (H[7] + h) >>> 0;
    }
    return H.map((x) => x.toString(16).padStart(8, '0')).join('');
  }

  // ============================================================================
  // Language Code Normalization & Script Guess
  // ============================================================================
  const LANG_NAMES = {
    auto: 'the source language',
    'zh-CN': 'Simplified Chinese',
    zhHans: 'Simplified Chinese',
    'zh-TW': 'Traditional Chinese',
    zhHant: 'Traditional Chinese',
    en: 'English',
    fr: 'French',
    de: 'German',
    es: 'Spanish',
    it: 'Italian',
    ru: 'Russian',
    ja: 'Japanese',
    ko: 'Korean',
  };

  function normalizeClientLang(code) {
    if (!code) return 'auto';
    if (code === 'zhHans') return 'zh-CN';
    if (code === 'zhHant') return 'zh-TW';
    return code;
  }

  function guessConcreteLang(text, destLang) {
    const sample = (text || '').slice(0, 400);
    if (/[\u3040-\u30ff]/.test(sample)) return 'ja';
    if (/[\uac00-\ud7af]/.test(sample)) return 'ko';
    if (/[\u4e00-\u9fff]/.test(sample)) return 'zh-CN';
    if (/[\u0400-\u04ff]/.test(sample)) return 'ru';
    return destLang === 'en' ? 'zh-CN' : 'en';
  }

  function mapLangForProvider(provider, code, isTarget, text, destCode) {
    const norm = normalizeClientLang(code);
    switch (provider) {
      case 'google_free':
        return norm;
      case 'mymemory_free': {
        const concrete = norm === 'auto' ? guessConcreteLang(text, normalizeClientLang(destCode)) : norm;
        return concrete;
      }
      case 'deepl':
      case 'deeplx': {
        if (!isTarget && norm === 'auto') return 'auto';
        if (norm === 'zh-CN') return provider === 'deepl' ? 'ZH-HANS' : 'ZH';
        if (norm === 'zh-TW') return provider === 'deepl' ? 'ZH-HANT' : 'ZH';
        return norm.toUpperCase();
      }
      case 'baidu': {
        if (!isTarget && norm === 'auto') return 'auto';
        const map = { 'zh-CN': 'zh', 'zh-TW': 'cht', ja: 'jp', ko: 'kor', fr: 'fra', es: 'spa' };
        return map[norm] || norm;
      }
      case 'niutrans': {
        if (!isTarget && norm === 'auto') return 'auto';
        const map = { 'zh-CN': 'zh', 'zh-TW': 'cht' };
        return map[norm] || norm;
      }
      case 'youdao': {
        if (!isTarget && norm === 'auto') return 'auto';
        const map = { 'zh-CN': 'zh-CHS', 'zh-TW': 'zh-CHT' };
        return map[norm] || norm;
      }
      default:
        return norm;
    }
  }

  // ============================================================================
  // Universal Translation Execution Engine (Streaming + REST)
  // ============================================================================
  function buildLLMPrompts(api, text, srcLang, destLang) {
    const srcName = LANG_NAMES[srcLang] || srcLang;
    const destName = LANG_NAMES[destLang] || destLang;
    const toneObj = TONE_STYLES.find((s) => s.id === api.toneStyle) || TONE_STYLES[0];

    let sys = (api.systemPrompt || '').trim();
    if (!sys) {
      sys =
        `You are an expert ${destName} translator.\n` +
        `Style requirement: ${toneObj.rule}\n` +
        `Rules:\n` +
        `1. Output ONLY the translated text without introductory remarks, quotes, or explanations.\n` +
        `2. Preserve original paragraph breaks, code snippets, numbers, and proper formatting.`;
    } else {
      sys = sys
        .replace(/\{\{?src_lang\}?\}/g, srcName)
        .replace(/\{\{?target_lang\}?\}/g, destName)
        .replace(/\{\{?to\}?\}/g, destName)
        .replace(/\{\{?from\}?\}/g, srcName);
    }

    const userMsg =
      srcLang && srcLang !== 'auto'
        ? `Translate the following ${srcName} text into ${destName} (output translation only):\n${text}`
        : `Translate the following text into ${destName} (output translation only):\n${text}`;

    return { systemPrompt: sys, userPrompt: userMsg };
  }

  function splitThinkTags(rawText) {
    if (!rawText) return { reason: '', content: '' };
    const openMatch = rawText.match(/^\s*<think>([\s\S]*)/i);
    if (!openMatch) return { reason: '', content: rawText };
    const inner = openMatch[1];
    const closeIdx = inner.search(/<\/think>/i);
    if (closeIdx === -1) {
      return { reason: inner, content: '' };
    }
    return {
      reason: inner.slice(0, closeIdx).trim(),
      content: inner.slice(closeIdx + 8).replace(/^\s+/, ''),
    };
  }

  function normalizeOpenAiUrl(rawUrl) {
    let u = (rawUrl || '').trim();
    if (!u) return 'https://api.openai.com/v1/chat/completions';
    if (u.endsWith('#')) return u.slice(0, -1);
    if (/\/chat\/completions(\?|$)/i.test(u)) return u;
    u = u.replace(/\/+$/, '');
    if (/\/v\d+$/i.test(u)) return u + '/chat/completions';
    return u + '/v1/chat/completions';
  }

  async function readSSEStream(response, onEventJson) {
    const reader = response.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let buffer = '';
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() || '';
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith(':')) continue;
        if (trimmed.startsWith('data:')) {
          const payload = trimmed.slice(5).trim();
          if (!payload || payload === '[DONE]') continue;
          try {
            onEventJson(JSON.parse(payload));
          } catch (_) {}
        }
      }
    }
    if (buffer.trim().startsWith('data:')) {
      const payload = buffer.trim().slice(5).trim();
      if (payload && payload !== '[DONE]') {
        try {
          onEventJson(JSON.parse(payload));
        } catch (_) {}
      }
    }
  }

  function extractByPath(obj, pathStr) {
    if (obj == null) return undefined;
    if (!pathStr || !pathStr.trim()) {
      if (typeof obj === 'string') return obj;
      return (
        obj.translation ??
        obj.translatedText ??
        obj.data?.translation ??
        obj.data?.translations?.[0]?.text ??
        obj.data ??
        obj.result ??
        obj.tgt_text ??
        obj.translations?.[0]?.text ??
        obj.choices?.[0]?.message?.content ??
        obj.text
      );
    }
    const parts = pathStr
      .trim()
      .replace(/\[(\d+)\]/g, '.$1')
      .split('.')
      .filter(Boolean);
    let cur = obj;
    for (const key of parts) {
      if (cur == null) return undefined;
      cur = cur[key];
    }
    return cur;
  }

  async function executeProviderTranslate(api, text, srcLangRaw, destLangRaw, allowStream, signal, onProgress) {
    const srcLang = normalizeClientLang(srcLangRaw);
    const destLang = normalizeClientLang(destLangRaw || 'zh-CN');
    const provider = api.provider;

    // 1. Google Free Web Endpoint
    if (provider === 'google_free') {
      const base = (api.apiUrl || PROVIDERS.google_free.defaultUrl).trim();
      const sl = mapLangForProvider('google_free', srcLang, false, text, destLang);
      const tl = mapLangForProvider('google_free', destLang, true, text, destLang);
      const sep = base.includes('?') ? '&' : '?';
      const url = `${base}${sep}client=gtx&sl=${encodeURIComponent(sl)}&tl=${encodeURIComponent(tl)}&dt=t&q=${encodeURIComponent(text)}`;
      const res = await fetch(url, { method: 'GET', signal });
      if (!res.ok) throw new Error(`Google Translate HTTP ${res.status}`);
      const data = await res.json();
      if (!Array.isArray(data) || !Array.isArray(data[0])) {
        throw new Error('Unexpected Google Translate response structure');
      }
      const out = data[0].map((seg) => (Array.isArray(seg) ? seg[0] || '' : '')).join('');
      return { translation: out, reason: '' };
    }

    // 2. MyMemory Free API
    if (provider === 'mymemory_free') {
      const base = (api.apiUrl || PROVIDERS.mymemory_free.defaultUrl).trim();
      const sl = mapLangForProvider('mymemory_free', srcLang, false, text, destLang);
      const tl = mapLangForProvider('mymemory_free', destLang, true, text, destLang);
      if (sl.toLowerCase() === tl.toLowerCase()) {
        return { translation: text, reason: '' };
      }
      let url = `${base}?q=${encodeURIComponent(text)}&langpair=${encodeURIComponent(sl + '|' + tl)}`;
      if (api.apiKey && api.apiKey.trim()) {
        url += `&de=${encodeURIComponent(api.apiKey.trim())}`;
      }
      const res = await fetch(url, { method: 'GET', signal });
      if (!res.ok) throw new Error(`MyMemory HTTP ${res.status}`);
      const data = await res.json();
      if (data.responseStatus && Number(data.responseStatus) !== 200) {
        throw new Error(data.responseDetails || `MyMemory status ${data.responseStatus}`);
      }
      const out = data?.responseData?.translatedText;
      if (!out) throw new Error('Empty response from MyMemory');
      return { translation: out, reason: '' };
    }

    // 3. OpenAI-Compatible Chat Completions
    if (provider === 'openai') {
      const url = normalizeOpenAiUrl(api.apiUrl);
      const model = (api.model || '').trim() || PROVIDERS.openai.defaultModel;
      const { systemPrompt, userPrompt } = buildLLMPrompts(api, text, srcLang, destLang);
      const useStream = Boolean(allowStream && api.stream !== false);

      const headers = { 'Content-Type': 'application/json' };
      if (api.apiKey && api.apiKey.trim()) {
        headers.Authorization = api.apiKey.trim().startsWith('Bearer ')
          ? api.apiKey.trim()
          : `Bearer ${api.apiKey.trim()}`;
      }

      const bodyObj = {
        model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        temperature: typeof api.temperature === 'number' ? api.temperature : 0.3,
        stream: useStream,
      };

      const res = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify(bodyObj),
        signal,
      });

      if (!res.ok) {
        const errTxt = await res.text().catch(() => '');
        throw new Error(`HTTP ${res.status}: ${errTxt.slice(0, 260) || res.statusText}`);
      }

      const ct = (res.headers.get('content-type') || '').toLowerCase();
      if (useStream && res.body && ct.includes('text/event-stream')) {
        let rawContent = '';
        let rawReason = '';
        await readSSEStream(res, (chunk) => {
          const delta = chunk?.choices?.[0]?.delta;
          if (!delta) return;
          if (delta.reasoning_content) rawReason += delta.reasoning_content;
          if (delta.content) rawContent += delta.content;

          const parsed = splitThinkTags(rawContent);
          const mergedReason = [rawReason, parsed.reason].filter(Boolean).join('\n');
          if (onProgress) {
            onProgress({
              translation: parsed.content,
              reason: api.showReasoning ? mergedReason : '',
              isStreaming: true,
            });
          }
        });
        const parsed = splitThinkTags(rawContent);
        const mergedReason = [rawReason, parsed.reason].filter(Boolean).join('\n');
        return {
          translation: parsed.content || rawContent,
          reason: api.showReasoning ? mergedReason : '',
        };
      } else {
        const data = await res.json();
        const msg = data?.choices?.[0]?.message || {};
        const rawContent = msg.content ?? data?.choices?.[0]?.text ?? '';
        const parsed = splitThinkTags(rawContent);
        const mergedReason = [msg.reasoning_content || '', parsed.reason].filter(Boolean).join('\n');
        return {
          translation: parsed.content || rawContent,
          reason: api.showReasoning ? mergedReason : '',
        };
      }
    }

    // 4. Google Gemini Official API
    if (provider === 'gemini') {
      if (!api.apiKey || !api.apiKey.trim()) throw new Error('Please configure your Gemini API Key');
      const base = (api.apiUrl || PROVIDERS.gemini.defaultUrl).trim().replace(/\/+$/, '');
      const model = (api.model || PROVIDERS.gemini.defaultModel).trim();
      const { systemPrompt, userPrompt } = buildLLMPrompts(api, text, srcLang, destLang);
      const useStream = Boolean(allowStream && api.stream !== false);
      const action = useStream ? 'streamGenerateContent?alt=sse&' : 'generateContent?';
      const url = `${base}/v1beta/models/${encodeURIComponent(model)}:${action}key=${encodeURIComponent(api.apiKey.trim())}`;

      const payload = {
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig: {
          temperature: typeof api.temperature === 'number' ? api.temperature : 0.3,
        },
      };

      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal,
      });
      if (!res.ok) {
        const errTxt = await res.text().catch(() => '');
        throw new Error(`Gemini HTTP ${res.status}: ${errTxt.slice(0, 260)}`);
      }

      const ct = (res.headers.get('content-type') || '').toLowerCase();
      if (useStream && res.body && ct.includes('text/event-stream')) {
        let acc = '';
        await readSSEStream(res, (chunk) => {
          const parts = chunk?.candidates?.[0]?.content?.parts || [];
          for (const p of parts) {
            if (p.text && !p.thought) acc += p.text;
          }
          if (onProgress) onProgress({ translation: acc, reason: '', isStreaming: true });
        });
        return { translation: acc, reason: '' };
      } else {
        const data = await res.json();
        const parts = data?.candidates?.[0]?.content?.parts || [];
        const out = parts.map((p) => p.text || '').join('');
        return { translation: out, reason: '' };
      }
    }

    // 5. Anthropic Claude API
    if (provider === 'claude') {
      if (!api.apiKey || !api.apiKey.trim()) throw new Error('Please configure your Claude API Key');
      let url = (api.apiUrl || PROVIDERS.claude.defaultUrl).trim();
      if (!url.includes('/messages')) url = url.replace(/\/+$/, '') + '/v1/messages';
      const model = (api.model || PROVIDERS.claude.defaultModel).trim();
      const { systemPrompt, userPrompt } = buildLLMPrompts(api, text, srcLang, destLang);
      const useStream = Boolean(allowStream && api.stream !== false);

      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': api.apiKey.trim(),
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true',
        },
        body: JSON.stringify({
          model,
          max_tokens: 4096,
          system: systemPrompt,
          messages: [{ role: 'user', content: userPrompt }],
          temperature: typeof api.temperature === 'number' ? api.temperature : 0.3,
          stream: useStream,
        }),
        signal,
      });

      if (!res.ok) {
        const errTxt = await res.text().catch(() => '');
        throw new Error(`Claude HTTP ${res.status}: ${errTxt.slice(0, 260)}`);
      }
      const ct = (res.headers.get('content-type') || '').toLowerCase();
      if (useStream && res.body && ct.includes('text/event-stream')) {
        let acc = '';
        let reason = '';
        await readSSEStream(res, (ev) => {
          if (ev.type === 'content_block_delta') {
            if (ev.delta?.type === 'text_delta' && ev.delta.text) acc += ev.delta.text;
            if (ev.delta?.type === 'thinking_delta' && ev.delta.thinking) reason += ev.delta.thinking;
            if (onProgress) {
              onProgress({
                translation: acc,
                reason: api.showReasoning ? reason : '',
                isStreaming: true,
              });
            }
          }
        });
        return { translation: acc, reason: api.showReasoning ? reason : '' };
      } else {
        const data = await res.json();
        const out = (data.content || [])
          .filter((b) => b.type === 'text')
          .map((b) => b.text)
          .join('');
        return { translation: out, reason: '' };
      }
    }

    // 6. DeepL Official API
    if (provider === 'deepl') {
      const key = (api.apiKey || '').trim();
      if (!key) throw new Error('Please configure your DeepL Auth Key');
      let url = (api.apiUrl || '').trim();
      if (!url) {
        url = key.endsWith(':fx')
          ? 'https://api-free.deepl.com/v2/translate'
          : 'https://api.deepl.com/v2/translate';
      }
      const sl = mapLangForProvider('deepl', srcLang, false, text, destLang);
      const tl = mapLangForProvider('deepl', destLang, true, text, destLang);
      const body = { text: [text], target_lang: tl };
      if (sl !== 'auto') body.source_lang = sl;

      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `DeepL-Auth-Key ${key}`,
        },
        body: JSON.stringify(body),
        signal,
      });
      if (!res.ok) {
        const errTxt = await res.text().catch(() => '');
        throw new Error(`DeepL HTTP ${res.status}: ${errTxt.slice(0, 220)}`);
      }
      const data = await res.json();
      const out = (data.translations || []).map((t) => t.text).join('\n');
      return { translation: out, reason: '' };
    }

    // 7. DeepLX Endpoint
    if (provider === 'deeplx') {
      const url = (api.apiUrl || PROVIDERS.deeplx.defaultUrl).trim();
      const sl = mapLangForProvider('deeplx', srcLang, false, text, destLang);
      const tl = mapLangForProvider('deeplx', destLang, true, text, destLang);
      const headers = { 'Content-Type': 'application/json' };
      if (api.apiKey && api.apiKey.trim()) {
        headers.Authorization = `Bearer ${api.apiKey.trim()}`;
      }
      const res = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          text,
          source_lang: sl === 'auto' ? 'auto' : sl,
          target_lang: tl,
        }),
        signal,
      });
      if (!res.ok) {
        const errTxt = await res.text().catch(() => '');
        throw new Error(`DeepLX HTTP ${res.status}: ${errTxt.slice(0, 220)}`);
      }
      const data = await res.json();
      const out = data.data ?? data.translations?.[0]?.text ?? '';
      if (!out) throw new Error(data.message || 'Empty DeepLX translation response');
      return { translation: out, reason: '' };
    }

    // 8. Baidu Translate Official API
    if (provider === 'baidu') {
      const appid = (api.appId || '').trim();
      const secret = (api.apiKey || '').trim();
      if (!appid || !secret) throw new Error('Please configure Baidu APP ID and Secret Key');
      const salt = String(Date.now());
      const sign = md5Hex(appid + text + salt + secret);
      const from = mapLangForProvider('baidu', srcLang, false, text, destLang);
      const to = mapLangForProvider('baidu', destLang, true, text, destLang);
      const form = new URLSearchParams({ q: text, from, to, appid, salt, sign });
      const url = (api.apiUrl || PROVIDERS.baidu.defaultUrl).trim();

      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: form.toString(),
        signal,
      });
      if (!res.ok) throw new Error(`Baidu HTTP ${res.status}`);
      const data = await res.json();
      if (data.error_code) {
        throw new Error(`Baidu API Error ${data.error_code}: ${data.error_msg || ''}`);
      }
      const out = (data.trans_result || []).map((r) => r.dst).join('\n');
      return { translation: out, reason: '' };
    }

    // 9. NiuTrans Official API
    if (provider === 'niutrans') {
      const apikey = (api.apiKey || '').trim();
      if (!apikey) throw new Error('Please configure your NiuTrans API Key');
      const url = (api.apiUrl || PROVIDERS.niutrans.defaultUrl).trim();
      const from = mapLangForProvider('niutrans', srcLang, false, text, destLang);
      const to = mapLangForProvider('niutrans', destLang, true, text, destLang);

      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ from, to, apikey, src_text: text }),
        signal,
      });
      if (!res.ok) throw new Error(`NiuTrans HTTP ${res.status}`);
      const data = await res.json();
      if (data.error_code) throw new Error(`NiuTrans Error ${data.error_code}: ${data.error_msg || ''}`);
      return { translation: data.tgt_text || '', reason: '' };
    }

    // 10. Youdao Zhiyun v3 API
    if (provider === 'youdao') {
      const appKey = (api.appId || '').trim();
      const appSecret = (api.apiKey || '').trim();
      if (!appKey || !appSecret) throw new Error('Please configure Youdao App Key and App Secret');
      const salt = String(Date.now());
      const curtime = String(Math.round(Date.now() / 1000));
      const chars = Array.from(text);
      const input =
        chars.length <= 20
          ? text
          : chars.slice(0, 10).join('') + chars.length + chars.slice(chars.length - 10).join('');
      const sign = sha256Hex(appKey + input + salt + curtime + appSecret);
      const from = mapLangForProvider('youdao', srcLang, false, text, destLang);
      const to = mapLangForProvider('youdao', destLang, true, text, destLang);
      const form = new URLSearchParams({
        q: text,
        from,
        to,
        appKey,
        salt,
        sign,
        signType: 'v3',
        curtime,
      });
      const url = (api.apiUrl || PROVIDERS.youdao.defaultUrl).trim();
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: form.toString(),
        signal,
      });
      if (!res.ok) throw new Error(`Youdao HTTP ${res.status}`);
      const data = await res.json();
      if (data.errorCode && data.errorCode !== '0') {
        throw new Error(`Youdao API Error ${data.errorCode}`);
      }
      return { translation: (data.translation || []).join('\n'), reason: '' };
    }

    // 11. Universal Custom HTTP / Webhook API
    if (provider === 'custom_http') {
      const method = (api.httpMethod || 'POST').toUpperCase();
      const fromName = LANG_NAMES[srcLang] || srcLang;
      const toName = LANG_NAMES[destLang] || destLang;
      const jsonEscapedText = JSON.stringify(text).slice(1, -1);

      const applyVars = (tpl) =>
        String(tpl || '')
          .replace(/\{\{text_json\}\}/g, () => jsonEscapedText)
          .replace(/\{\{text_urlencode\}\}/g, () => encodeURIComponent(text))
          .replace(/\{\{text\}\}/g, () => text)
          .replace(/\{\{from\}\}/g, () => srcLang)
          .replace(/\{\{to\}\}/g, () => destLang)
          .replace(/\{\{from_name\}\}/g, () => fromName)
          .replace(/\{\{to_name\}\}/g, () => toName)
          .replace(/\{\{api_key\}\}/g, () => (api.apiKey || '').trim());

      const url = applyVars((api.apiUrl || '').trim());
      if (!url) throw new Error('Please configure Custom HTTP URL');

      let headers = {};
      if (api.headersJson && api.headersJson.trim()) {
        try {
          headers = JSON.parse(applyVars(api.headersJson));
        } catch (e) {
          throw new Error('Invalid Headers JSON: ' + e.message);
        }
      }

      const fetchOpts = { method, headers, signal };
      if (method !== 'GET' && method !== 'HEAD') {
        fetchOpts.body = applyVars(api.bodyTemplate || '');
      }

      const res = await fetch(url, fetchOpts);
      if (!res.ok) {
        const errTxt = await res.text().catch(() => '');
        throw new Error(`Custom HTTP ${res.status}: ${errTxt.slice(0, 240)}`);
      }
      const rawText = await res.text();
      let extracted;
      try {
        const json = JSON.parse(rawText);
        extracted = extractByPath(json, api.responsePath);
        if (extracted !== undefined && typeof extracted !== 'string') {
          extracted = JSON.stringify(extracted);
        }
      } catch (_) {
        extracted = rawText;
      }
      if (extracted == null || extracted === '') {
        throw new Error('Could not extract translation from response (check Response JSON Path)');
      }
      return { translation: String(extracted), reason: '' };
    }

    throw new Error(`Unsupported provider: ${provider}`);
  }

  async function handleCustomBridgeTranslate(payload) {
    const uuid = payload.uniqueId;
    const engineKey = payload.engineModel?.engineKey;
    const text = payload.text || '';
    const srcLang = payload.srcLang || 'auto';
    const destLang = payload.destLang || 'zh-CN';
    const canStream = Boolean(payload.stream);

    state = loadState();
    const api = state.apis.find((a) => a.id === engineKey);
    if (!api) {
      if (typeof window.eudic_callbackTranslateResult === 'function') {
        window.eudic_callbackTranslateResult({
          uuid,
          status: EUDIC_STATUS.Failure,
          response: {
            word: text,
            translation: '',
            reason: '',
            errorValue: `Custom API "${engineKey}" not found`,
            isStreaming: false,
          },
        });
      }
      return;
    }

    // Cancel any previous in-flight request for this same engine slot
    if (activeAbortControllers.has(engineKey)) {
      try {
        activeAbortControllers.get(engineKey).abort();
      } catch (_) {}
    }
    const controller = new AbortController();
    activeAbortControllers.set(engineKey, controller);

    try {
      const result = await executeProviderTranslate(
        api,
        text,
        srcLang,
        destLang,
        canStream,
        controller.signal,
        (partial) => {
          if (controller.signal.aborted) return;
          if (typeof window.eudic_callbackTranslateResult === 'function') {
            window.eudic_callbackTranslateResult({
              uuid,
              status: EUDIC_STATUS.Success,
              response: {
                word: text,
                translation: partial.translation || '',
                reason: partial.reason || '',
                errorValue: undefined,
                isStreaming: true,
              },
            });
          }
        }
      );

      if (controller.signal.aborted) return;
      if (typeof window.eudic_callbackTranslateResult === 'function') {
        window.eudic_callbackTranslateResult({
          uuid,
          status: EUDIC_STATUS.Success,
          response: {
            word: text,
            translation: result.translation || '',
            reason: result.reason || '',
            errorValue: undefined,
            isStreaming: false,
          },
        });
      }
    } catch (err) {
      if (controller.signal.aborted) return;
      const msg = err && err.message ? err.message : String(err);
      if (typeof window.eudic_callbackTranslateResult === 'function') {
        window.eudic_callbackTranslateResult({
          uuid,
          status: EUDIC_STATUS.Failure,
          response: {
            word: text,
            translation: '',
            reason: '',
            errorValue: `[${api.name}] ${msg}`,
            isStreaming: false,
          },
        });
      }
    } finally {
      if (activeAbortControllers.get(engineKey) === controller) {
        activeAbortControllers.delete(engineKey);
      }
    }
  }

  function handleCustomFetchEngineConfig(payload) {
    const uuid = payload.uuid;
    const engineKey = payload.engineKey;
    state = loadState();
    const api = state.apis.find((a) => a.id === engineKey);
    const providerMeta = api ? PROVIDERS[api.provider] : null;
    const isLLM = Boolean(providerMeta && providerMeta.isLLM);

    setTimeout(() => {
      if (typeof window.eudic_clientFetchEngineConfigDataModel === 'function') {
        window.eudic_clientFetchEngineConfigDataModel({
          uuid,
          currentOpenaiStyleConfig: {
            id: engineKey,
            name: api ? api.name : 'Custom API',
            show_reasoner_detail: Boolean(api && api.showReasoning),
            trans_style: (api && api.toneStyle) || 'direct',
            temperature: (api && api.temperature) ?? 0.3,
          },
          officialStyleList1: isLLM ? TONE_STYLES.map((s) => ({ id: s.id, name: s.name })) : [],
          officialStyleList2: [],
          userStyleList: [],
          selectedStyleIdList: isLLM ? TONE_STYLES.map((s) => s.id) : [],
        });
      }
    }, 0);
  }

  function handleCustomStyleChange(payload) {
    const engineKey = payload.engineKey;
    const newTone = payload.value;
    if (!newTone) return;
    const st = loadState();
    const api = st.apis.find((a) => a.id === engineKey);
    if (api) {
      api.toneStyle = newTone;
      saveState(st);
    }
  }

  // ============================================================================
  // QtWebChannel Transport & Native Callback Hooks
  // ============================================================================
  function installBrowserDevMockIfNeeded() {
    if (window.qt && window.qt.webChannelTransport) return;
    if (!window.location.search.includes('eudic_dev_mock=1')) return;

    const origUA = navigator.userAgent;
    if (!origUA.includes('QtWebEngine')) {
      try {
        Object.defineProperty(navigator, 'userAgent', {
          get: () => origUA + ' QtWebEngine/5.15.2',
          configurable: true,
        });
      } catch (_) {}
    }

    const isCaptureMock = window.location.search.includes('capture=1');
    const mockMethods = [
      'getAvailableTranslateEngineList',
      'processPrintAction',
      'sendTranslateRequest',
      'sendCompactLevelWordRequest',
      'translateConfigChange',
      'commonConfigChange',
      'levelWordConfigChange',
      'initLevelWordConfig',
      'initCommonConfig',
      'showActionController',
      'copyLine',
      'clearAllTranslate',
      'showLoginWindow',
      'showBuyWindow',
      'translateStyleSelectStateDidChange',
      'speakLine',
      'stopPlaying',
      'checkIsPlaying',
      'fetchUserId',
      'fetchRecentFileList',
      'fetchAiTransSection',
      'fetchEngineConfigDataModel',
      'fetchUserPromptList',
      'saveUserPrompt',
      'saveOpenaiStyleConfig',
      'saveTranslateStyleIdList',
      'saveTranslateEngineList',
      'removeTranslateEngine',
      'verifyOpenaiStyleConfig',
      'downloadDictFromDictId',
      'openExternalUrl',
      'fetchAuthorizationHead',
    ];

    const mockTransport = {
      onmessage: null,
      send(rawStr) {
        const msg = typeof rawStr === 'string' ? JSON.parse(rawStr) : rawStr;
        const reply = (data) => {
          if (typeof mockTransport.onmessage === 'function') {
            setTimeout(() => {
              mockTransport.onmessage({ data: JSON.stringify(data) });
            }, 0);
          }
        };

        if (msg.type === 3) {
          reply({
            type: 10,
            id: msg.id,
            data: {
              eudic_qtexplain: {
                methods: mockMethods.map((m, i) => [m, i + 1]),
                properties: [],
                signals: [],
                enums: {},
              },
            },
          });
          return;
        }

        if (msg.type === 6) {
          if (msg.id !== undefined) reply({ type: 10, id: msg.id, data: null });
          const arg = msg.args && msg.args[0] ? msg.args[0] : {};
          const fn = arg.function;
          setTimeout(() => {
            if (fn === 'initCommonConfig:' && window.eudic_callbackCommonConfig) {
              window.eudic_callbackCommonConfig({
                uuid: arg.uniqueId,
                setting: {
                  platform: 'client-win',
                  version: '25.7.3',
                  srcLangId: 'auto',
                  destLangId: 'zh-CN',
                  isCaptureWindow: isCaptureMock,
                  showAiTranscribe: !isCaptureMock,
                  showOrgTextArea: true,
                  horizontalStyle: !isCaptureMock,
                  isLegacyBrowser: false,
                },
              });
            } else if (fn === 'getAvailableTranslateEngineList:' && window.eudic_callbackTranslateEngineList) {
              window.eudic_callbackTranslateEngineList({
                uuid: arg.uniqueId,
                engines: [
                  { dictId: -1, enabled: true, engineKey: '', engineName: '欧路默认引擎', type: 0 },
                  { dictId: -101, enabled: true, engineKey: 'llm_default', engineName: '欧路 AI', type: 2 },
                ],
              });
            } else if (fn === 'sendTranslateRequest:' && window.eudic_callbackTranslateResult) {
              window.eudic_callbackTranslateResult({
                uuid: arg.uniqueId,
                status: 1,
                response: {
                  word: arg.text,
                  translation: `[内置引擎模拟结果] ${arg.text}`,
                  reason: '',
                  isStreaming: false,
                },
              });
            } else if (fn === 'fetchEngineConfigDataModel:' && window.eudic_clientFetchEngineConfigDataModel) {
              window.eudic_clientFetchEngineConfigDataModel({
                uuid: arg.uuid,
                currentOpenaiStyleConfig: { show_reasoner_detail: true, trans_style: '1', temperature: 0.3 },
                officialStyleList1: [{ id: '1', name: '直译' }],
                officialStyleList2: [],
                userStyleList: [],
                selectedStyleIdList: ['1'],
              });
            } else if (fn === 'fetchUserId:' && window.eudic_clientFetchUserId) {
              window.eudic_clientFetchUserId('');
            } else if (fn === 'checkIsPlaying:' && window.eudic_callbackCheckIsPlaying) {
              window.eudic_callbackCheckIsPlaying(false);
            }
          }, 5);
        }
      },
    };

    window.qt = { webChannelTransport: mockTransport };
  }

  function wrapTransport(transport) {
    if (!transport || transport.__ectaWrapped) return;
    transport.__ectaWrapped = true;
    const origSend = transport.send.bind(transport);

    transport.send = function (raw) {
      try {
        const msg = typeof raw === 'string' ? JSON.parse(raw) : raw;
        if (msg && msg.type === 6 && msg.object === 'eudic_qtexplain' && Array.isArray(msg.args) && msg.args[0]) {
          const payload = msg.args[0];
          const fn = payload.function;

          const ackRpc = () => {
            if (msg.id !== undefined && typeof transport.onmessage === 'function') {
              setTimeout(() => {
                try {
                  transport.onmessage({ data: JSON.stringify({ type: 10, id: msg.id, data: null }) });
                } catch (_) {}
              }, 0);
            }
          };

          if (fn === 'sendTranslateRequest:' && isCustomEngineKey(payload.engineModel?.engineKey)) {
            ackRpc();
            handleCustomBridgeTranslate(payload);
            return;
          }

          if (fn === 'fetchEngineConfigDataModel:' && isCustomEngineKey(payload.engineKey)) {
            ackRpc();
            handleCustomFetchEngineConfig(payload);
            return;
          }

          if (fn === 'translateConfigChange:' && isCustomEngineKey(payload.engineKey)) {
            ackRpc();
            handleCustomStyleChange(payload);
            return;
          }
        }
      } catch (err) {
        console.error('[EudicCustomAPI] Transport hook error:', err);
      }
      return origSend(raw);
    };
  }

  function installTransportHooks() {
    installBrowserDevMockIfNeeded();
    if (window.qt && window.qt.webChannelTransport) {
      wrapTransport(window.qt.webChannelTransport);
    } else {
      let _qt = window.qt;
      try {
        Object.defineProperty(window, 'qt', {
          configurable: true,
          get() {
            return _qt;
          },
          set(val) {
            _qt = val;
            if (val && val.webChannelTransport) wrapTransport(val.webChannelTransport);
          },
        });
      } catch (_) {}
    }

    // Wrap eudic_callbackTranslateEngineList before Angular binds it
    let _origEngineListCb = window.eudic_callbackTranslateEngineList;
    const wrapEngineListCb = (fn) => {
      if (typeof fn !== 'function') return fn;
      return function (data) {
        try {
          if (data && Array.isArray(data.engines)) {
            saveCachedNativeEngines(data.engines);
            updateAllSwitcherPills();
            if (!isOptionsRoute()) {
              const filtered = buildEffectiveEngineList(data.engines);
              return fn.call(this, Object.assign({}, data, { engines: filtered }));
            }
          }
        } catch (err) {
          console.error('[EudicCustomAPI] callbackTranslateEngineList hook error:', err);
        }
        return fn.call(this, data);
      };
    };

    if (typeof _origEngineListCb === 'function') {
      _origEngineListCb = wrapEngineListCb(_origEngineListCb);
    }
    try {
      Object.defineProperty(window, 'eudic_callbackTranslateEngineList', {
        configurable: true,
        get() {
          return _origEngineListCb;
        },
        set(fn) {
          _origEngineListCb = wrapEngineListCb(fn);
        },
      });
    } catch (_) {}

    // Wrap eudic_updateOrgText so Mouse Pop-up Capture always syncs state immediately
    let _origUpdateOrgText = window.eudic_updateOrgText;
    const wrapUpdateOrgText = (fn) => {
      if (typeof fn !== 'function') return fn;
      return function (arg) {
        state = loadState();
        updateAllSwitcherPills();
        return fn.call(this, arg);
      };
    };
    if (typeof _origUpdateOrgText === 'function') {
      _origUpdateOrgText = wrapUpdateOrgText(_origUpdateOrgText);
    }
    try {
      Object.defineProperty(window, 'eudic_updateOrgText', {
        configurable: true,
        get() {
          return _origUpdateOrgText;
        },
        set(fn) {
          _origUpdateOrgText = wrapUpdateOrgText(fn);
        },
      });
    } catch (_) {}
  }

  installTransportHooks();

  // ============================================================================
  // UI Layer: Toolbar Quick API Switcher & Manager Modal
  // ============================================================================
  let activeDropdownEl = null;
  let activeModalEl = null;

  function triggerRetranslateIfHasInput() {
    try {
      if (typeof window.eudic_startTranslate === 'function') {
        window.eudic_startTranslate();
      }
    } catch (_) {}
  }

  function getCurrentSelectionSummary() {
    state = loadState();
    if (state.selectionMode === 'eudic_default') {
      return { label: '欧路默认设置', dotClass: 'is-default' };
    }
    if (state.selectionMode === 'single') {
      const api = state.apis.find((a) => a.id === state.selectedSingleId);
      if (api) {
        const meta = PROVIDERS[api.provider];
        return {
          label: api.name,
          dotClass: meta && meta.isFree ? 'is-free' : '',
        };
      }
      const nat = cachedNativeEngines.find((e) => nativeItemId(e) === state.selectedSingleId);
      if (nat) {
        return {
          label: nat.engineName || '内置引擎',
          dotClass: 'is-default',
        };
      }
      if (state.apis[0]) {
        return { label: state.apis[0].name, dotClass: '' };
      }
      return { label: '选择翻译 API', dotClass: '' };
    }
    if (state.selectionMode === 'multi') {
      const count = (state.selectedMultiIds || []).length;
      if (count === 1) {
        const onlyId = state.selectedMultiIds[0];
        const api = state.apis.find((a) => a.id === onlyId);
        if (api) return { label: api.name, dotClass: PROVIDERS[api.provider]?.isFree ? 'is-free' : '' };
        const nat = cachedNativeEngines.find((e) => nativeItemId(e) === onlyId);
        if (nat) return { label: nat.engineName || '内置引擎', dotClass: 'is-default' };
      }
      return { label: `多引擎对比 (${count})`, dotClass: 'is-multi' };
    }
    return { label: '自定义 API', dotClass: '' };
  }

  function updateAllSwitcherPills() {
    const summary = getCurrentSelectionSummary();
    document.querySelectorAll('.ecta-switcher-wrap').forEach((wrap) => {
      const dot = wrap.querySelector('.ecta-pill-dot');
      const lbl = wrap.querySelector('.ecta-pill-label');
      if (dot) dot.className = 'ecta-pill-dot ' + summary.dotClass;
      if (lbl) {
        lbl.textContent = summary.label;
        lbl.title = `当前翻译源: ${summary.label}（点击自由切换 API）`;
      }
    });
  }

  function closeDropdown() {
    if (activeDropdownEl) {
      activeDropdownEl.remove();
      activeDropdownEl = null;
    }
  }

  function selectSingleItem(itemId) {
    const st = loadState();
    st.selectionMode = 'single';
    st.selectedSingleId = itemId;
    if (!st.selectedMultiIds.includes(itemId)) {
      st.selectedMultiIds = [itemId];
    }
    saveState(st);
    closeDropdown();
    triggerRetranslateIfHasInput();
  }

  function toggleMultiItem(itemId, checked) {
    const st = loadState();
    let set = new Set(st.selectionMode === 'multi' ? st.selectedMultiIds : [st.selectedSingleId].filter(Boolean));
    if (checked) {
      set.add(itemId);
    } else {
      set.delete(itemId);
    }
    const arr = Array.from(set);
    if (arr.length === 0) {
      return; // Keep at least 1 active
    }
    if (arr.length === 1) {
      st.selectionMode = 'single';
      st.selectedSingleId = arr[0];
      st.selectedMultiIds = arr;
    } else {
      st.selectionMode = 'multi';
      st.selectedMultiIds = arr;
    }
    saveState(st);
    triggerRetranslateIfHasInput();
  }

  function selectEudicDefault() {
    const st = loadState();
    st.selectionMode = 'eudic_default';
    saveState(st);
    closeDropdown();
    triggerRetranslateIfHasInput();
  }

  function isItemChecked(st, itemId) {
    if (st.selectionMode === 'single') return st.selectedSingleId === itemId;
    if (st.selectionMode === 'multi') return (st.selectedMultiIds || []).includes(itemId);
    return false;
  }

  function openDropdownForButton(anchorEl) {
    if (activeDropdownEl) {
      const prevAnchor = activeDropdownEl.__anchor;
      closeDropdown();
      if (prevAnchor === anchorEl) return;
    }

    state = loadState();
    const dd = document.createElement('div');
    dd.className = 'ecta-dropdown';
    dd.__anchor = anchorEl;

    const renderDropdownContents = () => {
      state = loadState();
      dd.innerHTML = '';

      const header = document.createElement('div');
      header.className = 'ecta-dd-header';
      header.innerHTML = '<span>点击名称单选切换 · 勾选右侧多引擎对比</span>';
      dd.appendChild(header);

      const body = document.createElement('div');
      body.className = 'ecta-dd-body';

      // Section 1: Custom & Free APIs
      const secCustom = document.createElement('div');
      secCustom.className = 'ecta-dd-section-title';
      secCustom.textContent = '自定义 & 免费翻译 API';
      body.appendChild(secCustom);

      state.apis.forEach((api) => {
        const meta = PROVIDERS[api.provider] || { shortBadge: 'API' };
        const active = isItemChecked(state, api.id);

        const row = document.createElement('div');
        row.className = 'ecta-dd-item' + (active ? ' is-active' : '');
        row.dataset.apiId = api.id;

        const main = document.createElement('div');
        main.className = 'ecta-dd-item-main';

        const radio = document.createElement('span');
        radio.className = 'ecta-dd-radio';
        main.appendChild(radio);

        const nameWrap = document.createElement('div');
        nameWrap.className = 'ecta-dd-name-wrap';

        const nameEl = document.createElement('div');
        nameEl.className = 'ecta-dd-name';
        nameEl.textContent = api.name;
        nameWrap.appendChild(nameEl);

        if ((meta.isLLM && api.model) || api.apiUrl) {
          const subEl = document.createElement('div');
          subEl.className = 'ecta-dd-sub';
          try {
            const host = api.apiUrl ? new URL(api.apiUrl.replace(/#$/, '')).host : '';
            subEl.textContent = [meta.isLLM ? api.model : '', host].filter(Boolean).join(' · ');
          } catch (_) {
            subEl.textContent = (meta.isLLM && api.model) || api.apiUrl;
          }
          nameWrap.appendChild(subEl);
        }

        main.appendChild(nameWrap);
        main.addEventListener('click', (e) => {
          e.stopPropagation();
          selectSingleItem(api.id);
        });
        row.appendChild(main);

        const badge = document.createElement('span');
        badge.className = 'ecta-dd-badge';
        badge.textContent = meta.shortBadge;
        row.appendChild(badge);

        const chk = document.createElement('input');
        chk.type = 'checkbox';
        chk.className = 'ecta-dd-check';
        chk.title = '勾选进行多引擎对比翻译';
        chk.checked = active;
        chk.addEventListener('click', (e) => e.stopPropagation());
        chk.addEventListener('change', () => {
          if (!chk.checked && state.selectionMode === 'single' && state.selectedSingleId === api.id) {
            chk.checked = true;
            return;
          }
          toggleMultiItem(api.id, chk.checked);
          renderDropdownContents();
        });
        row.appendChild(chk);

        body.appendChild(row);
      });

      // Section 2: Eudic Built-in Engines
      if (cachedNativeEngines.length > 0) {
        const div1 = document.createElement('div');
        div1.className = 'ecta-dd-divider';
        body.appendChild(div1);

        const secNative = document.createElement('div');
        secNative.className = 'ecta-dd-section-title';
        secNative.textContent = '欧路内置引擎';
        body.appendChild(secNative);

        cachedNativeEngines.forEach((eng) => {
          const nid = nativeItemId(eng);
          const active = isItemChecked(state, nid);

          const row = document.createElement('div');
          row.className = 'ecta-dd-item' + (active ? ' is-active' : '');
          row.dataset.apiId = nid;

          const main = document.createElement('div');
          main.className = 'ecta-dd-item-main';
          const radio = document.createElement('span');
          radio.className = 'ecta-dd-radio';
          main.appendChild(radio);

          const nameWrap = document.createElement('div');
          nameWrap.className = 'ecta-dd-name-wrap';
          const nameEl = document.createElement('div');
          nameEl.className = 'ecta-dd-name';
          nameEl.textContent = eng.engineName || '内置引擎';
          nameWrap.appendChild(nameEl);
          main.appendChild(nameWrap);

          main.addEventListener('click', (e) => {
            e.stopPropagation();
            selectSingleItem(nid);
          });
          row.appendChild(main);

          const chk = document.createElement('input');
          chk.type = 'checkbox';
          chk.className = 'ecta-dd-check';
          chk.title = '勾选进行多引擎对比翻译';
          chk.checked = active;
          chk.addEventListener('click', (e) => e.stopPropagation());
          chk.addEventListener('change', () => {
            if (!chk.checked && state.selectionMode === 'single' && state.selectedSingleId === nid) {
              chk.checked = true;
              return;
            }
            toggleMultiItem(nid, chk.checked);
            renderDropdownContents();
          });
          row.appendChild(chk);

          body.appendChild(row);
        });
      }

      // Section 3: Follow Eudic Default
      const div2 = document.createElement('div');
      div2.className = 'ecta-dd-divider';
      body.appendChild(div2);

      const defRow = document.createElement('div');
      defRow.className = 'ecta-dd-item' + (state.selectionMode === 'eudic_default' ? ' is-active' : '');
      defRow.dataset.apiId = 'eudic_default';
      defRow.innerHTML =
        '<div class="ecta-dd-item-main"><span class="ecta-dd-radio"></span>' +
        '<div class="ecta-dd-name-wrap"><div class="ecta-dd-name">跟随欧路默认引擎设置</div>' +
        '<div class="ecta-dd-sub">使用欧路词典原本勾选的引擎组合</div></div></div>';
      defRow.addEventListener('click', (e) => {
        e.stopPropagation();
        selectEudicDefault();
      });
      body.appendChild(defRow);

      dd.appendChild(body);

      // Footer
      const footer = document.createElement('div');
      footer.className = 'ecta-dd-footer';

      const addBtn = document.createElement('button');
      addBtn.type = 'button';
      addBtn.className = 'ecta-btn ecta-btn-primary ecta-btn-sm';
      addBtn.textContent = '+ 添加自定义 API';
      addBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        closeDropdown();
        openManagerModal(true);
      });

      const mngBtn = document.createElement('button');
      mngBtn.type = 'button';
      mngBtn.className = 'ecta-btn ecta-btn-sm';
      mngBtn.textContent = '管理全部 API';
      mngBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        closeDropdown();
        openManagerModal(false);
      });

      footer.appendChild(addBtn);
      footer.appendChild(mngBtn);
      dd.appendChild(footer);
    };

    renderDropdownContents();
    document.body.appendChild(dd);
    activeDropdownEl = dd;

    // Position dropdown smartly inside viewport (vital for compact capture pop-up windows!)
    const rect = anchorEl.getBoundingClientRect();
    const ddRect = dd.getBoundingClientRect();
    let left = rect.left;
    if (left + ddRect.width > window.innerWidth - 8) {
      left = Math.max(8, window.innerWidth - ddRect.width - 8);
    }
    let top = rect.bottom + 5;
    if (top + ddRect.height > window.innerHeight - 8 && rect.top > ddRect.height + 12) {
      top = rect.top - ddRect.height - 5;
    }
    dd.style.left = `${Math.max(6, left)}px`;
    dd.style.top = `${Math.max(6, top)}px`;
  }

  // ============================================================================
  // Full Custom API Manager & Editor Modal
  // ============================================================================
  function createBlankApi(providerKey) {
    const p = providerKey || 'openai';
    const meta = PROVIDERS[p] || PROVIDERS.openai;
    return {
      id: `${CUSTOM_KEY_PREFIX}${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name:
        p === 'openai'
          ? 'Custom AI API'
          : p === 'deeplx'
          ? 'My DeepLX'
          : p === 'deepl'
          ? 'DeepL API'
          : p === 'gemini'
          ? 'Google Gemini'
          : p === 'claude'
          ? 'Claude AI'
          : p === 'baidu'
          ? '百度翻译 API'
          : p === 'niutrans'
          ? '小牛翻译 API'
          : p === 'youdao'
          ? '有道智云 API'
          : p === 'custom_http'
          ? 'Custom HTTP API'
          : meta.shortBadge + ' Translate',
      provider: p,
      apiUrl: meta.defaultUrl || '',
      apiKey: '',
      appId: '',
      model: meta.defaultModel || '',
      temperature: 0.3,
      stream: Boolean(meta.isLLM),
      showReasoning: true,
      toneStyle: 'direct',
      systemPrompt: '',
      httpMethod: 'POST',
      headersJson: '{"Content-Type": "application/json"}',
      bodyTemplate: '{"text": "{{text_json}}", "source": "{{from}}", "target": "{{to}}"}',
      responsePath: 'translation',
    };
  }

  function closeManagerModal() {
    if (activeModalEl) {
      activeModalEl.remove();
      activeModalEl = null;
    }
  }

  function openManagerModal(startWithNew) {
    closeManagerModal();
    state = loadState();

    // Working draft clone of APIs list
    let workingApis = JSON.parse(JSON.stringify(state.apis));
    let selectedIdx = 0;

    if (startWithNew || workingApis.length === 0) {
      const fresh = createBlankApi('openai');
      workingApis.push(fresh);
      selectedIdx = workingApis.length - 1;
    } else {
      const curIdx = workingApis.findIndex((a) => a.id === state.selectedSingleId);
      if (curIdx >= 0) selectedIdx = curIdx;
    }

    let testState = { status: 'idle', message: '' };

    const backdrop = document.createElement('div');
    backdrop.className = 'ecta-modal-backdrop';
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closeManagerModal();
    });

    const modal = document.createElement('div');
    modal.className = 'ecta-modal';
    backdrop.appendChild(modal);

    const renderModal = () => {
      const current = workingApis[selectedIdx];
      modal.innerHTML = '';

      // Header
      const header = document.createElement('div');
      header.className = 'ecta-modal-header';
      header.innerHTML =
        '<div class="ecta-modal-title"><span>⚡ 自定义翻译 API 管理器 (Custom Translate APIs)</span></div>';
      const closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.className = 'ecta-modal-close';
      closeBtn.innerHTML = '&times;';
      closeBtn.title = '关闭';
      closeBtn.addEventListener('click', closeManagerModal);
      header.appendChild(closeBtn);
      modal.appendChild(header);

      // Content split
      const content = document.createElement('div');
      content.className = 'ecta-modal-content';

      // Left Sidebar
      const sidebar = document.createElement('div');
      sidebar.className = 'ecta-sidebar';

      const sideTop = document.createElement('div');
      sideTop.className = 'ecta-sidebar-top';
      const newBtn = document.createElement('button');
      newBtn.type = 'button';
      newBtn.className = 'ecta-btn ecta-btn-primary';
      newBtn.style.width = '100%';
      newBtn.textContent = '+ 新增翻译 API';
      newBtn.addEventListener('click', () => {
        workingApis.push(createBlankApi('openai'));
        selectedIdx = workingApis.length - 1;
        testState = { status: 'idle', message: '' };
        renderModal();
      });
      sideTop.appendChild(newBtn);
      sidebar.appendChild(sideTop);

      const sideList = document.createElement('div');
      sideList.className = 'ecta-sidebar-list';
      workingApis.forEach((item, idx) => {
        const meta = PROVIDERS[item.provider] || { shortBadge: 'API' };
        const card = document.createElement('div');
        card.className = 'ecta-api-card' + (idx === selectedIdx ? ' is-selected' : '');

        const info = document.createElement('div');
        info.className = 'ecta-api-card-info';
        const tEl = document.createElement('div');
        tEl.className = 'ecta-api-card-title';
        tEl.textContent = item.name || '(未命名 API)';
        const sEl = document.createElement('div');
        sEl.className = 'ecta-api-card-type';
        sEl.textContent = `${meta.shortBadge}${meta.isLLM && item.model ? ' · ' + item.model : ''}`;
        info.appendChild(tEl);
        info.appendChild(sEl);
        card.appendChild(info);

        const ord = document.createElement('div');
        ord.className = 'ecta-api-card-Order';
        const upBtn = document.createElement('button');
        upBtn.type = 'button';
        upBtn.className = 'ecta-icon-btn';
        upBtn.textContent = '▲';
        upBtn.title = '上移';
        upBtn.disabled = idx === 0;
        upBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          if (idx > 0) {
            const tmp = workingApis[idx - 1];
            workingApis[idx - 1] = workingApis[idx];
            workingApis[idx] = tmp;
            selectedIdx = idx - 1;
            renderModal();
          }
        });
        const dnBtn = document.createElement('button');
        dnBtn.type = 'button';
        dnBtn.className = 'ecta-icon-btn';
        dnBtn.textContent = '▼';
        dnBtn.title = '下移';
        dnBtn.disabled = idx === workingApis.length - 1;
        dnBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          if (idx < workingApis.length - 1) {
            const tmp = workingApis[idx + 1];
            workingApis[idx + 1] = workingApis[idx];
            workingApis[idx] = tmp;
            selectedIdx = idx + 1;
            renderModal();
          }
        });
        ord.appendChild(upBtn);
        ord.appendChild(dnBtn);
        card.appendChild(ord);

        card.addEventListener('click', () => {
          selectedIdx = idx;
          testState = { status: 'idle', message: '' };
          renderModal();
        });
        sideList.appendChild(card);
      });
      sidebar.appendChild(sideList);

      // Import / Export backup buttons
      const sideBottom = document.createElement('div');
      sideBottom.className = 'ecta-sidebar-bottom';

      const expBtn = document.createElement('button');
      expBtn.type = 'button';
      expBtn.className = 'ecta-btn ecta-btn-sm';
      expBtn.style.flex = '1';
      expBtn.textContent = '导出备份';
      expBtn.addEventListener('click', () => {
        const blob = new Blob([JSON.stringify(workingApis, null, 2)], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'eudic-custom-translate-apis.json';
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1500);
      });

      const impBtn = document.createElement('button');
      impBtn.type = 'button';
      impBtn.className = 'ecta-btn ecta-btn-sm';
      impBtn.style.flex = '1';
      impBtn.textContent = '导入配置';
      impBtn.addEventListener('click', () => {
        const inp = document.createElement('input');
        inp.type = 'file';
        inp.accept = '.json,application/json';
        inp.addEventListener('change', () => {
          const file = inp.files && inp.files[0];
          if (!file) return;
          const reader = new FileReader();
          reader.onload = () => {
            try {
              const arr = JSON.parse(String(reader.result));
              const list = Array.isArray(arr) ? arr : arr.apis;
              if (!Array.isArray(list) || list.length === 0) throw new Error('Invalid JSON list');
              list.forEach((item) => {
                if (!item.id || !String(item.id).startsWith(CUSTOM_KEY_PREFIX)) {
                  item.id = `${CUSTOM_KEY_PREFIX}${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
                }
              });
              workingApis = list;
              selectedIdx = 0;
              testState = { status: 'ok', message: `成功导入 ${list.length} 个自定义 API（请点击右下角保存）` };
              renderModal();
            } catch (err) {
              testState = { status: 'err', message: '导入失败: ' + err.message };
              renderModal();
            }
          };
          reader.readAsText(file);
        });
        inp.click();
      });

      sideBottom.appendChild(impBtn);
      sideBottom.appendChild(expBtn);
      sidebar.appendChild(sideBottom);
      content.appendChild(sidebar);

      // Right Editor Pane
      const editor = document.createElement('div');
      editor.className = 'ecta-editor';
      const scroll = document.createElement('div');
      scroll.className = 'ecta-editor-scroll';

      if (current) {
        const pMeta = PROVIDERS[current.provider] || PROVIDERS.openai;

        // Row 1: Provider Type + Display Name
        const row1 = document.createElement('div');
        row1.className = 'ecta-form-grid ecta-form-row';

        const provCol = document.createElement('div');
        const provLabel = document.createElement('label');
        provLabel.className = 'ecta-label';
        provLabel.textContent = '接口协议类型 (API Type)';
        const provSel = document.createElement('select');
        provSel.className = 'ecta-select';
        Object.keys(PROVIDERS).forEach((k) => {
          const opt = document.createElement('option');
          opt.value = k;
          opt.textContent = PROVIDERS[k].label;
          if (k === current.provider) opt.selected = true;
          provSel.appendChild(opt);
        });
        provSel.addEventListener('change', () => {
          const nextP = provSel.value;
          const nextMeta = PROVIDERS[nextP];
          const prevMeta = PROVIDERS[current.provider];
          current.provider = nextP;
          if (!current.apiUrl || (prevMeta && current.apiUrl === prevMeta.defaultUrl)) {
            current.apiUrl = nextMeta.defaultUrl || '';
          }
          if (!nextMeta.isLLM) {
            current.model = '';
          } else if (nextMeta.defaultModel && (!current.model || (prevMeta && current.model === prevMeta.defaultModel))) {
            current.model = nextMeta.defaultModel;
          }
          current.stream = Boolean(nextMeta.isLLM);
          testState = { status: 'idle', message: '' };
          renderModal();
        });
        provCol.appendChild(provLabel);
        provCol.appendChild(provSel);

        const nameCol = document.createElement('div');
        const nameLabel = document.createElement('label');
        nameLabel.className = 'ecta-label';
        nameLabel.textContent = '显示名称 (Display Name)';
        const nameInp = document.createElement('input');
        nameInp.type = 'text';
        nameInp.className = 'ecta-input';
        nameInp.placeholder = '例如: DeepSeek V3 / 本地 Ollama / 公司翻译接口';
        nameInp.value = current.name || '';
        nameInp.addEventListener('input', () => {
          current.name = nameInp.value;
          const activeCardTitle = sideList.querySelectorAll('.ecta-api-card-title')[selectedIdx];
          if (activeCardTitle) activeCardTitle.textContent = current.name || '(未命名 API)';
        });
        nameCol.appendChild(nameLabel);
        nameCol.appendChild(nameInp);

        row1.appendChild(provCol);
        row1.appendChild(nameCol);
        scroll.appendChild(row1);

        // Row 2: Endpoint URL
        const urlRow = document.createElement('div');
        urlRow.className = 'ecta-form-row';
        const urlLabel = document.createElement('label');
        urlLabel.className = 'ecta-label';
        urlLabel.textContent =
          current.provider === 'custom_http'
            ? '请求地址模板 (Request URL)'
            : '接口地址 (API Endpoint / Base URL)';
        const urlInp = document.createElement('input');
        urlInp.type = 'text';
        urlInp.className = 'ecta-input';
        urlInp.value = current.apiUrl || '';
        urlInp.placeholder = pMeta.defaultUrl || 'https://...';
        urlInp.addEventListener('input', () => {
          current.apiUrl = urlInp.value;
        });
        urlRow.appendChild(urlLabel);
        urlRow.appendChild(urlInp);

        if (pMeta.urlChips) {
          const chips = document.createElement('div');
          chips.className = 'ecta-chips';
          pMeta.urlChips.forEach((c) => {
            const chip = document.createElement('button');
            chip.type = 'button';
            chip.className = 'ecta-chip';
            chip.textContent = c.label;
            chip.addEventListener('click', () => {
              current.apiUrl = c.url;
              urlInp.value = c.url;
              if (c.label === 'DeepSeek' && (!current.model || current.model === 'gpt-4o-mini')) {
                current.model = 'deepseek-chat';
                renderModal();
              } else if (c.label === 'Local Ollama' && (!current.model || current.model === 'gpt-4o-mini')) {
                current.model = 'qwen2.5:7b';
                renderModal();
              }
            });
            chips.appendChild(chip);
          });
          urlRow.appendChild(chips);
        }

        if (current.provider === 'openai') {
          const hint = document.createElement('div');
          hint.className = 'ecta-hint';
          hint.textContent = '支持填写完整 /v1/chat/completions 地址或服务商前缀域名（末尾加 # 可强制使用原地址不自动补全）。';
          urlRow.appendChild(hint);
        }
        scroll.appendChild(urlRow);

        // Row 3: Credentials (AppID + Key depending on provider)
        if (current.provider !== 'google_free') {
          const credRow = document.createElement('div');
          credRow.className =
            current.provider === 'baidu' || current.provider === 'youdao'
              ? 'ecta-form-grid ecta-form-row'
              : 'ecta-form-row';

          if (current.provider === 'baidu' || current.provider === 'youdao') {
            const appCol = document.createElement('div');
            const appLbl = document.createElement('label');
            appLbl.className = 'ecta-label';
            appLbl.textContent = current.provider === 'baidu' ? '百度翻译 APP ID' : '有道智云 应用 ID (AppKey)';
            const appInp = document.createElement('input');
            appInp.type = 'text';
            appInp.className = 'ecta-input';
            appInp.value = current.appId || '';
            appInp.addEventListener('input', () => {
              current.appId = appInp.value;
            });
            appCol.appendChild(appLbl);
            appCol.appendChild(appInp);
            credRow.appendChild(appCol);
          }

          const keyCol = document.createElement('div');
          const keyLbl = document.createElement('label');
          keyLbl.className = 'ecta-label';
          keyLbl.textContent =
            current.provider === 'mymemory_free'
              ? '联系邮箱 (选填，填写邮箱可免费提升每日额度至 50,000 字符)'
              : current.provider === 'baidu'
              ? '百度翻译 密钥 (Secret Key)'
              : current.provider === 'youdao'
              ? '有道智云 应用密钥 (AppSecret)'
              : current.provider === 'deeplx'
              ? '访问令牌 Token (选填，无鉴权留空)'
              : current.provider === 'openai'
              ? 'API Key (本地 Ollama 等无密钥服务可留空)'
              : current.provider === 'custom_http'
              ? 'API Key / Token (选填，可在请求头或 URL 中用 {{api_key}} 引用)'
              : 'API Key';
          const keyInp = document.createElement('input');
          keyInp.type = current.provider === 'mymemory_free' ? 'text' : 'password';
          keyInp.className = 'ecta-input';
          keyInp.placeholder = current.provider === 'mymemory_free' ? 'optional@example.com' : 'sk-...';
          keyInp.value = current.apiKey || '';
          keyInp.addEventListener('focus', () => {
            keyInp.type = 'text';
          });
          keyInp.addEventListener('blur', () => {
            if (current.provider !== 'mymemory_free') keyInp.type = 'password';
          });
          keyInp.addEventListener('input', () => {
            current.apiKey = keyInp.value;
          });
          keyCol.appendChild(keyLbl);
          keyCol.appendChild(keyInp);
          credRow.appendChild(keyCol);

          scroll.appendChild(credRow);
        }

        // Row 4: LLM Model, Temperature, Streaming & System Prompt
        if (pMeta.isLLM) {
          const llmGrid = document.createElement('div');
          llmGrid.className = 'ecta-form-grid ecta-form-row';

          const modCol = document.createElement('div');
          const modLbl = document.createElement('label');
          modLbl.className = 'ecta-label';
          modLbl.textContent = '模型名称 (Model ID - 可自由输入任意模型)';
          const modInp = document.createElement('input');
          modInp.type = 'text';
          modInp.className = 'ecta-input';
          modInp.placeholder = pMeta.defaultModel || 'gpt-4o-mini';
          modInp.value = current.model || '';
          modInp.addEventListener('input', () => {
            current.model = modInp.value;
          });
          modCol.appendChild(modLbl);
          modCol.appendChild(modInp);

          if (pMeta.modelChips) {
            const mChips = document.createElement('div');
            mChips.className = 'ecta-chips';
            pMeta.modelChips.forEach((mName) => {
              const chip = document.createElement('button');
              chip.type = 'button';
              chip.className = 'ecta-chip';
              chip.textContent = mName;
              chip.addEventListener('click', () => {
                current.model = mName;
                modInp.value = mName;
              });
              mChips.appendChild(chip);
            });
            modCol.appendChild(mChips);
          }

          const tempCol = document.createElement('div');
          const tempLbl = document.createElement('label');
          tempLbl.className = 'ecta-label';
          tempLbl.textContent = `采样温度 (Temperature: ${current.temperature ?? 0.3})`;
          const tempInp = document.createElement('input');
          tempInp.type = 'range';
          tempInp.min = '0';
          tempInp.max = '1.5';
          tempInp.step = '0.1';
          tempInp.style.width = '100%';
          tempInp.style.marginTop = '8px';
          tempInp.value = String(current.temperature ?? 0.3);
          tempInp.addEventListener('input', () => {
            current.temperature = Number(tempInp.value);
            tempLbl.textContent = `采样温度 (Temperature: ${current.temperature})`;
          });
          tempCol.appendChild(tempLbl);
          tempCol.appendChild(tempInp);

          const chkRow = document.createElement('div');
          chkRow.className = 'ecta-check-row';
          chkRow.style.marginTop = '10px';

          const stLbl = document.createElement('label');
          stLbl.className = 'ecta-check-label';
          const stChk = document.createElement('input');
          stChk.type = 'checkbox';
          stChk.checked = current.stream !== false;
          stChk.addEventListener('change', () => {
            current.stream = stChk.checked;
          });
          stLbl.appendChild(stChk);
          stLbl.appendChild(document.createTextNode('流式逐字输出 (Stream)'));
          chkRow.appendChild(stLbl);

          const rsLbl = document.createElement('label');
          rsLbl.className = 'ecta-check-label';
          const rsChk = document.createElement('input');
          rsChk.type = 'checkbox';
          rsChk.checked = Boolean(current.showReasoning);
          rsChk.addEventListener('change', () => {
            current.showReasoning = rsChk.checked;
          });
          rsLbl.appendChild(rsChk);
          rsLbl.appendChild(document.createTextNode('显示思考过程 (Reasoning)'));
          chkRow.appendChild(rsLbl);
          tempCol.appendChild(chkRow);

          llmGrid.appendChild(modCol);
          llmGrid.appendChild(tempCol);
          scroll.appendChild(llmGrid);

          const sysRow = document.createElement('div');
          sysRow.className = 'ecta-form-row';
          const sysLbl = document.createElement('label');
          sysLbl.className = 'ecta-label';
          sysLbl.textContent = '自定义系统提示词 (System Prompt - 选填，留空使用内置专业翻译指令)';
          const sysArea = document.createElement('textarea');
          sysArea.className = 'ecta-textarea';
          sysArea.placeholder =
            '留空即可自动适配目标语言与文风。支持变量 {{src_lang}}, {{target_lang}}。';
          sysArea.value = current.systemPrompt || '';
          sysArea.addEventListener('input', () => {
            current.systemPrompt = sysArea.value;
          });
          sysRow.appendChild(sysLbl);
          sysRow.appendChild(sysArea);
          scroll.appendChild(sysRow);
        }

        // Row 5: Custom HTTP Universal Template Fields
        if (current.provider === 'custom_http') {
          const httpGrid = document.createElement('div');
          httpGrid.className = 'ecta-form-grid ecta-form-row';

          const mCol = document.createElement('div');
          const mLbl = document.createElement('label');
          mLbl.className = 'ecta-label';
          mLbl.textContent = 'HTTP 请求方法 (Method)';
          const mSel = document.createElement('select');
          mSel.className = 'ecta-select';
          ['POST', 'GET'].forEach((m) => {
            const opt = document.createElement('option');
            opt.value = m;
            opt.textContent = m;
            if ((current.httpMethod || 'POST').toUpperCase() === m) opt.selected = true;
            mSel.appendChild(opt);
          });
          mSel.addEventListener('change', () => {
            current.httpMethod = mSel.value;
            renderModal();
          });
          mCol.appendChild(mLbl);
          mCol.appendChild(mSel);

          const pCol = document.createElement('div');
          const pLbl = document.createElement('label');
          pLbl.className = 'ecta-label';
          pLbl.textContent = '返回 JSON 提取路径 (Response Path)';
          const pInp = document.createElement('input');
          pInp.type = 'text';
          pInp.className = 'ecta-input';
          pInp.placeholder = '例如 data.translation 或 translations.0.text (纯文本返回可留空)';
          pInp.value = current.responsePath || '';
          pInp.addEventListener('input', () => {
            current.responsePath = pInp.value;
          });
          pCol.appendChild(pLbl);
          pCol.appendChild(pInp);

          httpGrid.appendChild(mCol);
          httpGrid.appendChild(pCol);
          scroll.appendChild(httpGrid);

          const hdrRow = document.createElement('div');
          hdrRow.className = 'ecta-form-row';
          const hdrLbl = document.createElement('label');
          hdrLbl.className = 'ecta-label';
          hdrLbl.textContent = '请求头 JSON (Request Headers)';
          const hdrArea = document.createElement('textarea');
          hdrArea.className = 'ecta-textarea';
          hdrArea.style.minHeight = '52px';
          hdrArea.value = current.headersJson || '{}';
          hdrArea.addEventListener('input', () => {
            current.headersJson = hdrArea.value;
          });
          hdrRow.appendChild(hdrLbl);
          hdrRow.appendChild(hdrArea);
          scroll.appendChild(hdrRow);

          if ((current.httpMethod || 'POST').toUpperCase() !== 'GET') {
            const bodyRow = document.createElement('div');
            bodyRow.className = 'ecta-form-row';
            const bodyLbl = document.createElement('label');
            bodyLbl.className = 'ecta-label';
            bodyLbl.textContent = '请求体模板 (Request Body)';
            const bodyArea = document.createElement('textarea');
            bodyArea.className = 'ecta-textarea';
            bodyArea.value = current.bodyTemplate || '';
            bodyArea.addEventListener('input', () => {
              current.bodyTemplate = bodyArea.value;
            });
            const hint = document.createElement('div');
            hint.className = 'ecta-hint';
            hint.textContent =
              '可用占位符: {{text_json}} (安全转义文本), {{text}}, {{text_urlencode}}, {{from}}, {{to}}, {{from_name}}, {{to_name}}, {{api_key}}';
            bodyRow.appendChild(bodyLbl);
            bodyRow.appendChild(bodyArea);
            bodyRow.appendChild(hint);
            scroll.appendChild(bodyRow);
          }
        }
      }

      editor.appendChild(scroll);

      // Sticky Test Result Banner right above footer so it's always immediately visible without scrolling
      if (current && testState.status !== 'idle') {
        const box = document.createElement('div');
        box.className =
          'ecta-test-box' +
          (testState.status === 'ok' ? ' is-ok' : testState.status === 'err' ? ' is-err' : '');
        box.textContent = testState.message;
        editor.appendChild(box);
      }

      // Editor Footer
      const footer = document.createElement('div');
      footer.className = 'ecta-editor-footer';

      const leftActions = document.createElement('div');
      leftActions.className = 'ecta-editor-footer-left';

      const testBtn = document.createElement('button');
      testBtn.type = 'button';
      testBtn.className = 'ecta-btn';
      testBtn.textContent = testState.status === 'loading' ? '测试中...' : '⚡ 测试此 API';
      testBtn.disabled = !current || testState.status === 'loading';
      testBtn.addEventListener('click', async () => {
        if (!current) return;
        testState = { status: 'loading', message: '正在发送测试句子: "Hello, custom translation API works!" ...' };
        renderModal();
        const t0 = performance.now();
        try {
          const res = await executeProviderTranslate(
            current,
            'Hello, custom translation API works!',
            'en',
            'zh-CN',
            false,
            undefined,
            null
          );
          const ms = Math.round(performance.now() - t0);
          testState = {
            status: 'ok',
            message: `✓ 连接成功 (${ms} ms)\n测试原文: Hello, custom translation API works!\n翻译结果: ${res.translation}`,
          };
        } catch (err) {
          const ms = Math.round(performance.now() - t0);
          testState = {
            status: 'err',
            message: `✕ 测试失败 (${ms} ms): ${err.message || err}`,
          };
        }
        renderModal();
      });

      const dupBtn = document.createElement('button');
      dupBtn.type = 'button';
      dupBtn.className = 'ecta-btn';
      dupBtn.textContent = '复制';
      dupBtn.disabled = !current;
      dupBtn.addEventListener('click', () => {
        if (!current) return;
        const copy = JSON.parse(JSON.stringify(current));
        copy.id = `${CUSTOM_KEY_PREFIX}${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        copy.name = `${copy.name} (副本)`;
        workingApis.splice(selectedIdx + 1, 0, copy);
        selectedIdx += 1;
        testState = { status: 'idle', message: '' };
        renderModal();
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'ecta-btn ecta-btn-danger';
      delBtn.textContent = '删除';
      delBtn.disabled = !current || workingApis.length <= 1;
      delBtn.title = workingApis.length <= 1 ? '请至少保留一个自定义 API' : '删除当前 API';
      delBtn.addEventListener('click', () => {
        if (workingApis.length <= 1) return;
        workingApis.splice(selectedIdx, 1);
        selectedIdx = Math.max(0, Math.min(selectedIdx, workingApis.length - 1));
        testState = { status: 'idle', message: '' };
        renderModal();
      });

      leftActions.appendChild(testBtn);
      leftActions.appendChild(dupBtn);
      leftActions.appendChild(delBtn);

      const rightActions = document.createElement('div');
      rightActions.className = 'ecta-editor-footer-right';

      const saveOnlyBtn = document.createElement('button');
      saveOnlyBtn.type = 'button';
      saveOnlyBtn.className = 'ecta-btn';
      saveOnlyBtn.textContent = '保存列表';
      saveOnlyBtn.addEventListener('click', () => {
        const st = loadState();
        st.apis = workingApis;
        const validIds = new Set([
          ...workingApis.map((a) => a.id),
          ...cachedNativeEngines.map((e) => nativeItemId(e)),
        ]);
        st.selectedMultiIds = (st.selectedMultiIds || []).filter((id) => validIds.has(id));
        if (!validIds.has(st.selectedSingleId) && workingApis[0]) {
          st.selectedSingleId = workingApis[0].id;
        }
        saveState(st);
        closeManagerModal();
        triggerRetranslateIfHasInput();
      });

      const saveUseBtn = document.createElement('button');
      saveUseBtn.type = 'button';
      saveUseBtn.className = 'ecta-btn ecta-btn-primary';
      saveUseBtn.textContent = '保存并立即使用此 API';
      saveUseBtn.disabled = !current;
      saveUseBtn.addEventListener('click', () => {
        const st = loadState();
        st.apis = workingApis;
        if (current) {
          st.selectionMode = 'single';
          st.selectedSingleId = current.id;
          st.selectedMultiIds = [current.id];
        }
        saveState(st);
        closeManagerModal();
        triggerRetranslateIfHasInput();
      });

      rightActions.appendChild(saveOnlyBtn);
      rightActions.appendChild(saveUseBtn);

      footer.appendChild(leftActions);
      footer.appendChild(rightActions);
      editor.appendChild(footer);

      content.appendChild(editor);
      modal.appendChild(content);
    };

    renderModal();
    document.body.appendChild(backdrop);
    activeModalEl = backdrop;
  }

  // ============================================================================
  // Mounting Toolbar Switcher into Main Translation, Mouse Capture & Reader
  // ============================================================================
  function createSwitcherWidget() {
    const wrap = document.createElement('div');
    wrap.className = 'ecta-switcher-wrap';

    const group = document.createElement('div');
    group.className = 'ecta-pill-group';

    const mainBtn = document.createElement('button');
    mainBtn.type = 'button';
    mainBtn.className = 'ecta-pill-btn';

    const dot = document.createElement('span');
    dot.className = 'ecta-pill-dot';
    const label = document.createElement('span');
    label.className = 'ecta-pill-label';
    const caret = document.createElement('span');
    caret.className = 'ecta-pill-caret';
    caret.textContent = '▾';

    mainBtn.appendChild(dot);
    mainBtn.appendChild(label);
    mainBtn.appendChild(caret);

    mainBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      openDropdownForButton(group);
    });

    const gearBtn = document.createElement('button');
    gearBtn.type = 'button';
    gearBtn.className = 'ecta-pill-gear';
    gearBtn.title = '添加或管理自定义翻译 API';
    gearBtn.textContent = '⚙';
    gearBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      closeDropdown();
      openManagerModal(false);
    });

    group.appendChild(mainBtn);
    group.appendChild(gearBtn);
    wrap.appendChild(group);
    return wrap;
  }

  function ensureSwitcherMounted() {
    if (isOptionsRoute()) return;

    const translateBox = document.getElementById('translateBox');
    if (translateBox) {
      const isCapture = translateBox.classList.contains('capture');
      if (isCapture) {
        // Remove stale switcher from lang-container if layout switched to capture
        translateBox.querySelectorAll('.lang-container .ecta-switcher-wrap').forEach((el) => el.remove());
        const toolbar = translateBox.querySelector('.toolbar');
        if (toolbar && !toolbar.querySelector('.ecta-switcher-wrap')) {
          const widget = createSwitcherWidget();
          const settingContainer = toolbar.querySelector('.setting-container');
          if (settingContainer) {
            toolbar.insertBefore(widget, settingContainer);
          } else {
            toolbar.appendChild(widget);
          }
          updateAllSwitcherPills();
        }
      } else {
        // Main Translation Tab: mount cleanly on the right side of .lang-container (next to language pair)
        translateBox.querySelectorAll('.toolbar .ecta-switcher-wrap').forEach((el) => el.remove());
        const langBar = translateBox.querySelector('.lang-container');
        if (langBar && !langBar.querySelector('.ecta-switcher-wrap')) {
          langBar.appendChild(createSwitcherWidget());
          updateAllSwitcherPills();
        }
      }
    }

    // Reader right-side translation panel
    const readerToolbar = document.querySelector('#translatePanel .toolbar');
    if (readerToolbar && !readerToolbar.querySelector('.ecta-switcher-wrap')) {
      readerToolbar.appendChild(createSwitcherWidget());
      updateAllSwitcherPills();
    }
  }

  function bootObserver() {
    ensureSwitcherMounted();
    const obs = new MutationObserver(() => {
      ensureSwitcherMounted();
    });
    obs.observe(document.documentElement, { childList: true, subtree: true });

    document.addEventListener('click', (e) => {
      if (activeDropdownEl && !activeDropdownEl.contains(e.target)) {
        closeDropdown();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (activeDropdownEl) closeDropdown();
        else if (activeModalEl) closeManagerModal();
      }
    });

    window.addEventListener('storage', (e) => {
      if (!e.key || e.key === STORAGE_KEY || e.key === NATIVE_CACHE_KEY) {
        state = loadState();
        cachedNativeEngines = loadCachedNativeEngines();
        updateAllSwitcherPills();
      }
    });

    window.addEventListener('focus', () => {
      state = loadState();
      updateAllSwitcherPills();
    });

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) {
        state = loadState();
        updateAllSwitcherPills();
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootObserver);
  } else {
    bootObserver();
  }
})();
