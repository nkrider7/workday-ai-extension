import { SAMPLE_RESUME, SAMPLE_RAW_TEXT } from "@/data/sampleResume";
import { parseResumeWithGemini } from "@/ai/parser";
import { aiSemanticMatch } from "@/ai/semanticMatcher";
import {
  getStorage,
  saveResume,
  saveSettings,
  clearFillLogs,
} from "@/utils/storage";
import type { ParseResumePayload, SaveSettingsPayload } from "@/types/messages";
import type { RunLocalBrowserUsePayload } from "@/types/messages";
import type { ResumeData } from "@/types/resume";
import { log, error } from "@/utils/logger";

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  const handle = async () => {
    switch (message.type) {
      case "PARSE_RESUME": {
        const payload = message.payload as ParseResumePayload;
        try {
          const resumeData = await parseResumeWithGemini(payload.rawText);

          await saveResume(
            resumeData,
            payload.rawText,
            payload.fileName,
            payload.fileBase64
          );

          sendResponse({ success: true, resumeData });
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          error("Parse resume failed:", msg);
          sendResponse({ success: false, error: msg });
        }
        break;
      }

      case "LOAD_SAMPLE_RESUME": {
        try {
          await saveResume(
            SAMPLE_RESUME,
            SAMPLE_RAW_TEXT,
            "sample-resume-narendra-nishad.json"
          );
          sendResponse({ success: true, resumeData: SAMPLE_RESUME });
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          error("Load sample resume failed:", msg);
          sendResponse({ success: false, error: msg });
        }
        break;
      }

      case "SEMANTIC_MATCH": {
        const { resume, label, description } = message.payload as {
          resume: ResumeData;
          label: string;
          description?: string;
        };
        try {
          const result = await aiSemanticMatch(label, description, resume);
          if (result) {
            sendResponse({
              field: result.field,
              value: result.value,
              confidence: result.confidence,
            });
          } else {
            sendResponse(null);
          }
        } catch (err) {
          error("Semantic match failed:", err);
          sendResponse(null);
        }
        break;
      }

      case "GET_RESUME": {
        const data = await getStorage();
        sendResponse({
          resumeData: data.resumeData,
          resumeRawText: data.resumeRawText,
          resumeFileName: data.resumeFileName,
        });
        break;
      }

      case "GET_SETTINGS": {
        const data = await getStorage();
        sendResponse({ settings: data.settings, fillLogs: data.fillLogs });
        break;
      }

      case "SAVE_SETTINGS": {
        const { settings } = message.payload as SaveSettingsPayload;
        await saveSettings(settings);
        sendResponse({ success: true });
        break;
      }

      case "RUN_LOCAL_BROWSER_USE": {
        const { url } = message.payload as RunLocalBrowserUsePayload;
        const data = await getStorage();

        if (!data.resumeData) {
          sendResponse({ success: false, error: "Upload a resume first." });
          break;
        }

        try {
          const baseUrl = data.settings.localBrowserUseUrl.replace(/\/$/, "");
          const response = await fetch(`${baseUrl}/run`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              url,
              resume: data.resumeData,
            }),
          });

          const result = await response.json();
          if (!response.ok) {
            throw new Error(result?.error ?? `Local service returned ${response.status}`);
          }

          sendResponse({ success: true, result });
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          sendResponse({
            success: false,
            error:
              `Could not reach local Browser Use service at ${data.settings.localBrowserUseUrl}. ${msg}`,
          });
        }
        break;
      }

      case "CLEAR_LOGS": {
        await clearFillLogs();
        sendResponse({ success: true });
        break;
      }

      default:
        sendResponse({ error: "Unknown message type" });
    }
  };

  handle();
  return true;
});

log("Background service worker started");
