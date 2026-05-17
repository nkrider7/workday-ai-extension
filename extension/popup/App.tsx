import { useState } from "react";
import ResumeUpload from "./ResumeUpload";
import Settings from "./Settings";
import RunPanel from "./RunPanel";

type Tab = "resume" | "settings" | "run";

export default function App() {
  const [tab, setTab] = useState<Tab>("resume");

  return (
    <div className="app">
      <header className="header">
        <h1>Workday AI Autofill</h1>
      </header>
      <nav className="tabs">
        <button
          className={`tab ${tab === "resume" ? "active" : ""}`}
          onClick={() => setTab("resume")}
        >
          Resume
        </button>
        <button
          className={`tab ${tab === "settings" ? "active" : ""}`}
          onClick={() => setTab("settings")}
        >
          Settings
        </button>
        <button
          className={`tab ${tab === "run" ? "active" : ""}`}
          onClick={() => setTab("run")}
        >
          Run
        </button>
      </nav>
      <main className="content">
        {tab === "resume" && <ResumeUpload />}
        {tab === "settings" && <Settings />}
        {tab === "run" && <RunPanel />}
      </main>
    </div>
  );
}
