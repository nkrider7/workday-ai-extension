#!/usr/bin/env python3
"""Tiny localhost bridge between the Chrome extension and Browser Use."""

from __future__ import annotations

import asyncio
import json
import os
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from typing import Any

from browser_use import Agent, Browser, ChatGoogle

HOST = os.environ.get("LOCAL_BROWSER_USE_HOST", "127.0.0.1")
PORT = int(os.environ.get("LOCAL_BROWSER_USE_PORT", "8765"))
MODEL = os.environ.get("LOCAL_BROWSER_USE_MODEL", "gemini-2.0-flash-lite")


def build_task(url: str, resume: dict[str, Any]) -> str:
    resume_json = json.dumps(resume, ensure_ascii=False)
    return f"""
Open this job application URL: {url}

Fill the application form using the resume data below.
- Do not submit the final application.
- If you are uncertain about a field, leave it blank rather than guessing.
- Prefer exact values from the resume data.
- Stop once the visible page is filled or you reach a final review/submit step.

Resume JSON:
{resume_json}
""".strip()


async def run_agent(url: str, resume: dict[str, Any]) -> dict[str, Any]:
    browser = Browser()
    llm = ChatGoogle(model=MODEL)
    agent = Agent(task=build_task(url, resume), llm=llm, browser=browser)
    history = await agent.run()
    return {
        "ok": True,
        "model": MODEL,
        "final_result": str(history.final_result()) if hasattr(history, "final_result") else None,
    }


class Handler(BaseHTTPRequestHandler):
    def _send_json(self, status: int, payload: dict[str, Any]) -> None:
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self) -> None:  # noqa: N802
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.end_headers()

    def do_GET(self) -> None:  # noqa: N802
        if self.path == "/health":
            self._send_json(200, {"ok": True, "model": MODEL})
            return
        self._send_json(404, {"error": "Not found"})

    def do_POST(self) -> None:  # noqa: N802
        if self.path != "/run":
            self._send_json(404, {"error": "Not found"})
            return

        try:
            length = int(self.headers.get("Content-Length", "0"))
            payload = json.loads(self.rfile.read(length) or b"{}")
            url = payload["url"]
            resume = payload["resume"]

            if not isinstance(url, str) or not url.startswith(("http://", "https://")):
                raise ValueError("A valid http(s) URL is required")
            if not isinstance(resume, dict):
                raise ValueError("Resume data must be an object")

            result = asyncio.run(run_agent(url, resume))
            self._send_json(200, result)
        except Exception as exc:  # noqa: BLE001
            self._send_json(500, {"error": str(exc)})

    def log_message(self, format: str, *args: Any) -> None:
        return


if __name__ == "__main__":
    print(f"Local Browser Use bridge listening on http://{HOST}:{PORT}")
    ThreadingHTTPServer((HOST, PORT), Handler).serve_forever()
