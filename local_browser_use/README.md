# Local Browser Use companion

This is an optional **separate** automation path. It does not control the
extension's current tab; it starts a local Browser Use agent in its own browser
session.

## Why this exists

- The extension's built-in autofill remains best for filling the page already
  open in Chrome.
- This companion is useful when you want an agent-style workflow powered by the
  open-source Browser Use package.
- It stays on the self-hosted path instead of calling Browser Use Cloud.

## Setup

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install browser-use
python -m browser_use install
export GOOGLE_API_KEY="your-google-ai-studio-key"
python local_browser_use/server.py
```

The server listens on `http://127.0.0.1:8765` by default.

Optional environment variables:

```bash
export LOCAL_BROWSER_USE_PORT=8765
export LOCAL_BROWSER_USE_MODEL="gemini-2.0-flash-lite"
```

## Use from the extension

1. Upload a resume in the extension.
2. Open the target application page.
3. In **Settings**, keep the local service URL as `http://127.0.0.1:8765`.
4. In **Run**, click **Run Local Browser Use**.

The agent is instructed to fill fields but **not submit** the final application.
