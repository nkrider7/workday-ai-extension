import { useState, useEffect } from "react";
import type { FillReport } from "@/types/fields";

export default function RunPanel() {
  const [running, setRunning] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);
  const [report, setReport] = useState<FillReport | null>(null);
  const [tabError, setTabError] = useState<string | null>(null);
  const [localStatus, setLocalStatus] = useState<string | null>(null);

  const refreshLogs = () => {
    chrome.runtime.sendMessage({ type: "GET_SETTINGS" }, (response) => {
      if (response?.fillLogs) setLogs(response.fillLogs.slice(-20));
    });
  };

  useEffect(() => {
    refreshLogs();
    const interval = setInterval(refreshLogs, 2000);
    return () => clearInterval(interval);
  }, []);

  const startAutofill = async (mode: "page" | "continue") => {
    setRunning(true);
    setTabError(null);
    setReport(null);

    try {
      const [tab] = await chrome.tabs.query({
        active: true,
        currentWindow: true,
      });
      if (!tab?.id) {
        setTabError("No active tab found.");
        return;
      }

      const response = await chrome.tabs.sendMessage(tab.id, {
        type: "START_AUTOFILL",
        payload: { mode },
      });

      if (response?.report) {
        setReport(response.report);
      } else if (chrome.runtime.lastError) {
        setTabError(
          "Could not reach page. Open a Workday apply page or test fixture and reload."
        );
      }
    } catch (err) {
      setTabError(err instanceof Error ? err.message : "Autofill failed");
    } finally {
      setRunning(false);
      refreshLogs();
    }
  };

  const startLocalBrowserUse = async () => {
    setRunning(true);
    setTabError(null);
    setLocalStatus(null);

    try {
      const [tab] = await chrome.tabs.query({
        active: true,
        currentWindow: true,
      });

      if (!tab?.url) {
        setTabError("No active tab URL found.");
        return;
      }

      const response = await chrome.runtime.sendMessage({
        type: "RUN_LOCAL_BROWSER_USE",
        payload: { url: tab.url },
      });

      if (!response?.success) {
        setTabError(response?.error ?? "Local Browser Use run failed.");
        return;
      }

      setLocalStatus("Local Browser Use task started in a separate browser session.");
    } catch (err) {
      setTabError(err instanceof Error ? err.message : "Local Browser Use failed");
    } finally {
      setRunning(false);
    }
  };

  const clearLogs = () => {
    chrome.runtime.sendMessage({ type: "CLEAR_LOGS" }, () => {
      setLogs([]);
    });
  };

  return (
    <div className="section">
      <p className="hint">Open a Workday application page, then start autofill.</p>

      <button
        className="btn btn-primary"
        disabled={running}
        onClick={() => startAutofill("page")}
      >
        {running ? "Running..." : "Auto Fill This Page"}
      </button>

      <button
        className="btn btn-secondary"
        disabled={running}
        onClick={() => startAutofill("continue")}
      >
        Fill &amp; Continue
      </button>

      <button
        className="btn btn-secondary"
        disabled={running}
        onClick={startLocalBrowserUse}
      >
        Run Local Browser Use
      </button>

      {tabError && <div className="status error">{tabError}</div>}
      {localStatus && <div className="status success">{localStatus}</div>}

      {report && (
        <div className="status info">
          Step: {report.step ?? "unknown"} | Filled:{" "}
          {report.results.filter((r) => r.success).length}/
          {report.results.length}
          {report.awaitingUserSubmit && " — Submit manually on review page"}
        </div>
      )}

      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 12 }}>
        <label>Activity log</label>
        <button
          type="button"
          onClick={clearLogs}
          style={{
            fontSize: 11,
            background: "none",
            border: "none",
            color: "#085ff7",
            cursor: "pointer",
          }}
        >
          Clear
        </button>
      </div>

      <div className="log-panel">
        {logs.length === 0 ? (
          <div className="log-line">No activity yet.</div>
        ) : (
          logs.map((line, i) => (
            <div key={i} className="log-line">
              {line}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
