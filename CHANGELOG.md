# Changelog

## [1.0.0] - 2026-12-18

### Added
- Quick Translation API Switcher dropdown mounted directly inside Eudic's Main Translation tab, Mouse Pop-up Sentence Translator, and Document Reader panel.
- Single-click instant API switching and multi-engine side-by-side comparison mode via checkboxes.
- Real-time synchronization across Eudic's Main Window and Mouse Pop-up Capture Window, plus full adaptation to Eudic's Light, Dark, Sepia, and Green themes.
- Full Custom API Manager modal supporting 11 provider formats:
  - OpenAI-compatible AI Chat (`/v1/chat/completions`, SSE streaming, `<think>` / `reasoning_content` display, and tone presets)
  - Google Gemini Official API
  - Anthropic Claude Official API
  - DeepL Official API (Free `:fx` and Pro)
  - DeepLX endpoints
  - Google Web Translate (Free, no key required)
  - MyMemory Translate (Free, no key required)
  - Baidu Translate Official API (pure-JS MD5 signing)
  - NiuTrans Official API
  - Youdao Zhiyun v3 Official API (pure-JS SHA-256 signing)
  - Universal Custom HTTP / Webhook endpoints (`GET`/`POST`, custom headers, body placeholders, and nested JSON path extraction)
- Built-in live API tester, JSON configuration import/export backup, and auto-detecting Windows PowerShell installer/uninstaller (`install.bat` / `uninstall.bat`).
