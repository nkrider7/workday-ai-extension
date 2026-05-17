import { useState, useEffect } from "react";
import type { AppSettings } from "@/types/workflow";
import { DEFAULT_SETTINGS } from "@/types/workflow";
import { FREE_GEMINI_MODELS } from "@/ai/models";

export default function Settings() {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [saved, setSaved] = useState(false);
  const [customAnswersText, setCustomAnswersText] = useState("");

  useEffect(() => {
    chrome.runtime.sendMessage({ type: "GET_SETTINGS" }, (response) => {
      if (response?.settings) {
        const nextSettings = {
          ...DEFAULT_SETTINGS,
          ...response.settings,
          geminiModel:
            response.settings.geminiModel ?? DEFAULT_SETTINGS.geminiModel,
        };
        setSettings(nextSettings);
        setCustomAnswersText(
          Object.entries(nextSettings.customFieldValues)
            .map(([label, value]) => `${label}: ${value}`)
            .join("\n")
        );
      }
    });
  }, []);

  const save = async () => {
    const customFieldValues = parseCustomAnswers(customAnswersText);
    const nextSettings = { ...settings, customFieldValues };
    await chrome.runtime.sendMessage({
      type: "SAVE_SETTINGS",
      payload: { settings: nextSettings },
    });
    setSettings(nextSettings);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="section">
      <label htmlFor="api-key">Gemini API Key</label>
      <input
        id="api-key"
        type="password"
        placeholder="Enter your Gemini API key"
        value={settings.geminiApiKey}
        onChange={(e) =>
          setSettings({ ...settings, geminiApiKey: e.target.value })
        }
      />
      <p className="hint">
        Get a free key at{" "}
        <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">
          aistudio.google.com/apikey
        </a>
        . Stored locally only.
      </p>

      <label htmlFor="gemini-model">AI model (free tier)</label>
      <select
        id="gemini-model"
        value={settings.geminiModel}
        onChange={(e) =>
          setSettings({ ...settings, geminiModel: e.target.value })
        }
        style={{
          width: "100%",
          padding: 8,
          marginBottom: 12,
          borderRadius: 4,
          border: "1px solid #ccc",
          fontSize: 13,
        }}
      >
        {FREE_GEMINI_MODELS.map((m) => (
          <option key={m.id} value={m.id}>
            {m.label}
          </option>
        ))}
      </select>
      <p className="hint">
        Use Flash-Lite to avoid quota errors. If one model is exceeded, the
        extension tries other free models automatically.
      </p>

      <label htmlFor="confidence">
        Confidence threshold: {settings.confidenceThreshold.toFixed(2)}
      </label>
      <input
        id="confidence"
        type="range"
        min="0.3"
        max="0.95"
        step="0.05"
        value={settings.confidenceThreshold}
        onChange={(e) =>
          setSettings({
            ...settings,
            confidenceThreshold: parseFloat(e.target.value),
          })
        }
      />
      <p className="hint">Fields below this confidence score will be skipped.</p>

      <label htmlFor="custom-answers">Custom answers</label>
      <textarea
        id="custom-answers"
        value={customAnswersText}
        onChange={(e) => setCustomAnswersText(e.target.value)}
        placeholder={"Country: India\nAuthorized to work: Yes\nNotice period: 30 days"}
      />
      <p className="hint">
        One answer per line as <strong>label: value</strong>. Exact labels win; close label matches are used when safe.
      </p>

      <label htmlFor="local-browser-use-url">Local Browser Use service URL</label>
      <input
        id="local-browser-use-url"
        type="url"
        placeholder="http://127.0.0.1:8765"
        value={settings.localBrowserUseUrl}
        onChange={(e) =>
          setSettings({ ...settings, localBrowserUseUrl: e.target.value })
        }
      />
      <p className="hint">
        Used only for the separate local Browser Use mode. Keep it on localhost
        if you want the free/self-hosted path.
      </p>

      <button className="btn btn-primary" onClick={save}>
        Save Settings
      </button>
      {saved && <div className="status success">Settings saved.</div>}
    </div>
  );
}

function parseCustomAnswers(text: string): Record<string, string> {
  const entries: Record<string, string> = {};

  for (const line of text.split("\n")) {
    const separator = line.indexOf(":");
    if (separator <= 0) continue;
    const label = line.slice(0, separator).trim();
    const value = line.slice(separator + 1).trim();
    if (label && value) entries[label] = value;
  }

  return entries;
}
