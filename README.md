# Workday AI Autofill Extension

AI-powered Chrome extension that automates Workday job application forms using resume parsing, semantic field mapping, and dynamic DOM automation.

## Features

- **Resume parsing** — PDF/DOCX → structured JSON via Gemini
- **Semantic field mapping** — Heuristic aliases + AI fallback with confidence scoring
- **Dynamic DOM handling** — MutationObserver for Workday re-renders
- **Reliable autofill** — React-compatible input events, dropdowns, dates, file uploads
- **Multi-step navigation** — Fill & Continue across pages (never auto-submits)
- **Retry system** — Resilient element detection and dropdown interaction

## Architecture

Five engines:

1. **Resume Parsing** (`parsers/`, `ai/parser.ts`) — Extract text, Gemini → JSON
2. **Semantic Mapping** (`ai/semanticMatcher.ts`, `extension/content/fieldMapper.ts`) — Heuristics → AI
3. **DOM Detection** (`extension/content/detector.ts`, `utils/dom.ts`) — Label-based field discovery
4. **Autofill** (`extension/content/filler.ts`, `utils/events.ts`) — Type-specific fill strategies
5. **Navigator** (`extension/content/navigator.ts`) — Step detection, Next button, review guard

```
Upload Resume → Parse (Gemini) → Storage
     ↓
Workday Page → Detect Fields → Map (Heuristic/AI) → Fill → Next (optional)
     ↓
Review Page → User submits manually
```

## AI Flow

1. **Heuristic match** — `FIELD_ALIASES` dictionary (e.g. "Given Name" → `personal.firstName`)
2. **Confidence check** — If score &lt; 0.75, call Gemini
3. **Cache** — `sessionStorage` per label to reduce API calls

## Resume Parsing

Uses `pdfjs-dist` (PDF) and `mammoth` (DOCX) in the popup to extract text, then Gemini in the background service worker with a strict JSON schema prompt.

## Semantic Mapping

```json
{ "field": "personal.firstName", "value": "Jane", "confidence": 0.95 }
```

Configurable confidence threshold in Settings (default 0.5).

## DOM Automation

- No hardcoded `#input-12` selectors
- Labels from `<label>`, `aria-label`, `aria-labelledby`, placeholder, `data-automation-id`
- `MutationObserver` with debounce for dynamic fields

## Retry Strategy

```ts
retry(fn, attempts = 3, delayMs = 400)
```

Used for dropdowns, post-navigation waits, and DOM idle detection.

## Limitations

- Workday tenants vary — custom widgets may need additional handlers
- Gemini API required for resume parsing and low-confidence mapping
- File upload requires resume stored during upload
- Live Workday testing requires real apply URL

## Setup

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Build extension**

   ```bash
   npm run build
   ```

3. **Load in Chrome**

   - Open `chrome://extensions`
   - Enable Developer mode
   - Load unpacked → select `dist/` folder

4. **Configure**

   - Open extension popup → **Settings**
   - Enter your [Gemini API key](https://aistudio.google.com/apikey)
   - Upload resume (PDF or DOCX) in **Resume** tab

5. **Run**

   - Open a Workday application page (or test fixture)
   - Click **Auto Fill This Page** or **Fill & Continue**

## Development

```bash
npm run dev    # Vite dev server with HMR
npm run build  # Production build to dist/
```

## Optional local Browser Use mode

If you want a separate agent-style workflow, this repo now includes a localhost
bridge in `local_browser_use/`. It launches Browser Use locally in a separate
browser session; it does **not** replace the extension's normal current-tab
autofill flow.

See `local_browser_use/README.md` for setup and usage.

### Test fixtures

```bash
npx serve tests/fixtures -p 3456
# Open http://127.0.0.1:3456/personal-info.html
```

### Playwright

```bash
npm run build
RUN_E2E=1 npm test
```

Optional live test:

```bash
WORKDAY_APPLY_URL="https://..." npm test tests/e2e/live.workday.spec.ts
```

## Demo Script

1. Upload resume in popup → show parsed JSON
2. Open Workday apply page (or `personal-info.html` fixture)
3. Click **Auto Fill This Page**
4. Show fields filled (Given Name, Email, etc.)
5. Navigate to experience page → **Fill & Continue**
6. Show mapping logs in activity panel
7. Reach review screen — extension stops
8. User clicks **Submit** manually

## Project Structure

```
extension/     Manifest, background, content scripts, popup UI
ai/            Gemini client, prompts, semantic matcher
parsers/       PDF, DOCX text extraction
types/         TypeScript interfaces
utils/         DOM helpers, retry, events, storage, logger
tests/         Fixtures + Playwright e2e
```
