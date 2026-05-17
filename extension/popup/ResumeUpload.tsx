import { useState, useEffect } from "react";
import type { ResumeData } from "@/types/resume";
import { extractTextFromFile } from "@/parsers/index";

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export default function ResumeUpload() {
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<{
    type: "error" | "success" | "info";
    text: string;
  } | null>(null);
  const [resumeData, setResumeData] = useState<ResumeData | null>(null);

  useEffect(() => {
    chrome.runtime.sendMessage({ type: "GET_RESUME" }, (response) => {
      if (response?.resumeData) setResumeData(response.resumeData);
    });
  }, []);

  const loadSampleResume = async () => {
    setLoading(true);
    setStatus({ type: "info", text: "Loading sample resume..." });
    try {
      const response = await chrome.runtime.sendMessage({
        type: "LOAD_SAMPLE_RESUME",
      });
      if (response?.success && response.resumeData) {
        setResumeData(response.resumeData);
        setStatus({
          type: "success",
          text: "Sample resume loaded. No PDF or API key needed.",
        });
      } else {
        setStatus({ type: "error", text: response?.error ?? "Failed to load sample" });
      }
    } catch (err) {
      setStatus({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to load sample",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(true);
    setStatus({ type: "info", text: "Extracting text from file..." });

    try {
      const buffer = await file.arrayBuffer();
      const mimeType =
        file.type ||
        (file.name.endsWith(".pdf")
          ? "application/pdf"
          : "application/vnd.openxmlformats-officedocument.wordprocessingml.document");

      // Extract text in popup (has window/DOM) — pdf-parse fails in service workers
      const rawText = await extractTextFromFile(buffer, mimeType);

      if (!rawText.trim()) {
        setStatus({ type: "error", text: "No text could be extracted from the file." });
        return;
      }

      setStatus({ type: "info", text: "Parsing resume with Gemini..." });

      const response = await chrome.runtime.sendMessage({
        type: "PARSE_RESUME",
        payload: {
          rawText,
          fileName: file.name,
          fileBase64: arrayBufferToBase64(buffer),
        },
      });

      if (response?.success && response.resumeData) {
        setResumeData(response.resumeData);
        setStatus({ type: "success", text: "Resume parsed and saved." });
      } else {
        setStatus({ type: "error", text: response?.error ?? "Parse failed" });
      }
    } catch (err) {
      setStatus({
        type: "error",
        text: err instanceof Error ? err.message : "Upload failed",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="section">
      <p className="hint">Upload PDF or DOCX, or use the sample below to test without uploading.</p>

      <button
        type="button"
        className="btn btn-secondary"
        onClick={loadSampleResume}
        disabled={loading}
        style={{ marginBottom: 12 }}
      >
        Load sample resume (Narendra Nishad)
      </button>

      <label htmlFor="resume-file">Resume file</label>
      <input
        id="resume-file"
        type="file"
        accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        onChange={handleFile}
        disabled={loading}
      />
      {status && <div className={`status ${status.type}`}>{status.text}</div>}
      {resumeData && (
        <>
          <label>Parsed JSON</label>
          <pre className="json-preview">{JSON.stringify(resumeData, null, 2)}</pre>
        </>
      )}
    </div>
  );
}
