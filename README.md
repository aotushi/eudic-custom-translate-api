# Eudic Custom Translation API Switcher (欧路词典自定义翻译 API 自由切换增强)

Add a **1-click custom translation API switcher** and **universal translation API manager** directly into **Eudic (欧路词典)** for Windows — working seamlessly across the **Main Translation tab**, **Mouse Pop-up Sentence Translator**, and **Reader panel** without modifying Eudic's core executable binaries.

为 Windows 版 **欧路词典 (Eudic)** 的「文本翻译」与「鼠标划词句子翻译弹窗」增加**翻译接口一键自由切换下拉框**与**全协议自定义翻译 API 管理器**，无需修改主程序二进制文件，支持随时一键安装或无损还原。

---

## Highlights / 核心特性

- **1-Click Instant API Switching (一键单选秒切)**: Pick any custom translation API or built-in Eudic engine right next to the language selector; existing input text automatically re-translates immediately.
- **Multi-API Side-by-Side Comparison (多引擎同时对比)**: Check multiple boxes in the dropdown to run 2+ translation APIs at once and compare translations stacked side by side.
- **Zero-Key Free Endpoints Built In (内置免 Key 免费翻译源)**: Ships pre-configured with `Google Translate (Free)` and `MyMemory Translate (Free)` out of the box.
- **11 Supported API Protocols (支持 11 种主流与自定义协议)**:
  1. **OpenAI-Compatible AI Chat** — OpenAI, DeepSeek, OpenRouter, SiliconFlow, Groq, Qwen, GLM, Moonshot, local **Ollama** (`http://127.0.0.1:11434/v1/chat/completions`), LM Studio, etc. Supports live SSE token streaming, `<think>` / `reasoning_content` display, custom system prompts, and tone style presets.
  2. **Google Gemini Official API** (`generativelanguage.googleapis.com`, streaming & non-streaming)
  3. **Anthropic Claude Official API** (`/v1/messages`, streaming & non-streaming)
  4. **DeepL Official API** (auto-detects Free `:fx` keys and Pro keys)
  5. **DeepLX** (self-hosted or community DeepLX `/translate` endpoints)
  6. **Google Web Translate (Free)**
  7. **MyMemory Translate (Free)**
  8. **Baidu Translate Official API / 百度翻译开放平台** (built-in pure-JS MD5 signing)
  9. **NiuTrans Official API / 小牛翻译**
  10. **Youdao Zhiyun v3 Official API / 有道智云** (built-in pure-JS SHA-256 signing)
  11. **Universal Custom HTTP / Webhook API** — connect any `GET` or `POST` JSON/text endpoint with custom headers, request body templates, and dot-path response extraction.
- **Live Connection Tester & JSON Backup (内置连接测试与配置导入/导出)**: Test latency and output directly inside the editor modal before saving, and export/import your API list as `.json` anytime.
- **Full Theme & Cross-Window Sync (多主题与划词弹窗实时同步)**: Automatically adapts to Eudic's Light, Dark, Sepia, and Green themes, and syncs active API choices instantly between the main window and mouse capture pop-up.

---

## Quick Start / 快速安装

### Option 1: Double-Click Installer (推荐：一键自动安装)

1. Download and extract the latest release (or clone this repository).
2. Double-click **`install.bat`**.
   - The script automatically detects your Eudic installation folder (via active process, Windows Registry `eudic://` protocol, Uninstall entries, or standard `Program Files` paths across drives), backs up Eudic's original `index.html` to `index.html.ecta-backup`, copies `src/custom-translate-api.css` and `src/custom-translate-api.js`, and restarts Eudic.

### Option 2: Specify Custom Eudic Path via PowerShell (手动指定欧路安装路径)

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\install.ps1 -EudicDir "D:\Program Files\eudic"
```

> **After Eudic Official Updates (欧路词典升级后重新应用):**
> When Eudic updates itself, its installer refreshes `dat\res\translation\index.html`. Simply run `install.bat` again — all of your configured custom APIs and keys remain preserved in Eudic's local profile storage (and you can also export a `.json` backup from the manager sidebar anytime).

---

## Uninstallation / 无损卸载还原

Double-click **`uninstall.bat`** (or run `scripts\uninstall.ps1`).
It restores `index.html.ecta-backup` back to the exact original `index.html` and removes the two added files (`custom-translate-api.css` and `custom-translate-api.js`).

---

## Universal Custom HTTP Placeholders / 自定义 HTTP 模板变量说明

When using the **Universal Custom HTTP / Webhook API** provider type, you can use the following placeholders in the **Request URL**, **Headers JSON**, and **Request Body**:

| Placeholder | Description |
| --- | --- |
| `{{text_json}}` | Source text safely escaped for embedding inside a JSON string value (`"..."`) |
| `{{text}}` | Raw unescaped source text |
| `{{text_urlencode}}` | URL-encoded source text (ideal for `GET` query parameters) |
| `{{from}}` | Source language code (`auto`, `en`, `zh-CN`, `zh-TW`, `ja`, `ko`, `fr`, `de`, `es`, `it`, `ru`) |
| `{{to}}` | Target language code (`zh-CN`, `en`, `ja`, etc.) |
| `{{from_name}}` | English language name (`English`, `Simplified Chinese`, etc.) |
| `{{to_name}}` | Target English language name (`Simplified Chinese`, `English`, etc.) |
| `{{api_key}}` | The optional API Key / Token configured on that item |

For **Response Path**, specify a dot-separated JSON path such as `data.translation`, `translations.0.text`, or `nested.resultText` (or leave blank for plain-text responses or automatic common-field detection).

---

## Repository Structure / 目录结构

```text
eudic-custom-translate-api/
├── src/
│   ├── custom-translate-api.css   # Theme-adaptive styles (Light / Dark / Sepia / Green)
│   └── custom-translate-api.js    # Switcher UI, QWebChannel bridge hook & 11 API runners
├── scripts/
│   ├── Resolve-EudicPath.ps1      # Multi-drive & Registry Eudic path auto-detector
│   ├── install.ps1                # Safe backup & idempotent installer
│   └── uninstall.ps1              # Clean rollback uninstaller
├── install.bat                    # One-click Windows installer entrypoint
├── uninstall.bat                  # One-click Windows uninstaller entrypoint
├── CHANGELOG.md
├── LICENSE
└── README.md
```

## License

Released under the [MIT License](./LICENSE).
