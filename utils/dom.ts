export function normalizeLabel(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function hashString(str: string): string {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0;
  }
  return Math.abs(hash).toString(36);
}

export function isVisible(el: HTMLElement): boolean {
  if (!el.offsetParent && getComputedStyle(el).position !== "fixed") {
    return false;
  }
  const style = getComputedStyle(el);
  return style.visibility !== "hidden" && style.display !== "none" && style.opacity !== "0";
}

export function isEnabled(el: HTMLElement): boolean {
  if (el.hasAttribute("disabled") || el.getAttribute("aria-disabled") === "true") {
    return false;
  }
  return true;
}

export function getLabelForElement(el: HTMLElement): string {
  const id = el.getAttribute("id");
  if (id) {
    const label = document.querySelector(`label[for="${CSS.escape(id)}"]`);
    if (label?.textContent) return label.textContent.trim();
  }

  const ariaLabel = el.getAttribute("aria-label");
  if (ariaLabel) return ariaLabel.trim();

  const labelledBy = el.getAttribute("aria-labelledby");
  if (labelledBy) {
    const parts = labelledBy.split(/\s+/).map((lid) => {
      const node = document.getElementById(lid);
      return node?.textContent?.trim() ?? "";
    });
    const joined = parts.filter(Boolean).join(" ");
    if (joined) return joined;
  }

  const parentLabel = el.closest("label");
  if (parentLabel?.textContent) {
    const clone = parentLabel.cloneNode(true) as HTMLElement;
    clone.querySelectorAll("input, textarea, select").forEach((n) => n.remove());
    const text = clone.textContent?.trim();
    if (text) return text;
  }

  const placeholder = el.getAttribute("placeholder");
  if (placeholder) return placeholder.trim();

  const automationId = el.getAttribute("data-automation-id");
  if (automationId) return automationId.replace(/-/g, " ").trim();

  const prev = el.previousElementSibling;
  if (prev?.textContent && prev.textContent.length < 80) {
    return prev.textContent.trim();
  }

  const fieldset = el.closest("fieldset");
  const legend = fieldset?.querySelector("legend");
  if (legend?.textContent) return legend.textContent.trim();

  return el.getAttribute("name") ?? "";
}

export function getDescriptionForElement(el: HTMLElement): string {
  const chunks: string[] = [];

  const describedBy = el.getAttribute("aria-describedby");
  if (describedBy) {
    for (const id of describedBy.split(/\s+/)) {
      const text = document.getElementById(id)?.textContent?.trim();
      if (text) chunks.push(text);
    }
  }

  const container =
    el.closest('[data-automation-id*="formField"], .field, fieldset, section') ??
    el.parentElement;
  if (container) {
    container
      .querySelectorAll<HTMLElement>(".help, .hint, small, [data-automation-id*='help']")
      .forEach((node) => {
        const text = node.textContent?.trim();
        if (text) chunks.push(text);
      });
  }

  const fieldset = el.closest("fieldset");
  const legend = fieldset?.querySelector("legend")?.textContent?.trim();
  if (legend) chunks.push(legend);

  const heading = el
    .closest("section, form, main, body")
    ?.querySelector("h1, h2, h3")
    ?.textContent?.trim();
  if (heading) chunks.push(heading);

  return Array.from(new Set(chunks))
    .filter((text) => text.length <= 240)
    .join(" | ");
}

export function getElementKey(el: HTMLElement): string {
  const tag = el.tagName.toLowerCase();
  const name = el.getAttribute("name") ?? "";
  const id = el.getAttribute("id") ?? "";
  const label = getLabelForElement(el);
  return `${tag}:${name}:${id}:${normalizeLabel(label)}`;
}

const NEXT_PATTERNS = /^(next|continue|save and continue)$/i;
const DENY_PATTERNS = /^(submit|apply|finish|send application)$/i;

export function findNextButton(): HTMLElement | null {
  const candidates = document.querySelectorAll<HTMLElement>(
    'button, [role="button"], a[href="#"]'
  );

  for (const el of candidates) {
    if (!isVisible(el) || !isEnabled(el)) continue;
    const text = (el.textContent ?? el.getAttribute("aria-label") ?? "").trim();
    if (!text) continue;
    if (DENY_PATTERNS.test(text)) continue;
    if (NEXT_PATTERNS.test(text)) return el;
  }
  return null;
}

export function findAddButton(): HTMLElement | null {
  const candidates = document.querySelectorAll<HTMLElement>(
    'button, [role="button"]'
  );
  for (const el of candidates) {
    if (!isVisible(el)) continue;
    const text = (el.textContent ?? "").trim().toLowerCase();
    if (/add (another |more )?(work )?experience|add row|add another/i.test(text)) {
      return el;
    }
  }
  return null;
}

export function waitForDomIdle(timeoutMs = 5000, idleMs = 500): Promise<void> {
  return new Promise((resolve, reject) => {
    let idleTimer: ReturnType<typeof setTimeout>;
    const timeout = setTimeout(() => {
      observer.disconnect();
      reject(new Error("DOM idle timeout"));
    }, timeoutMs);

    const observer = new MutationObserver(() => {
      clearTimeout(idleTimer);
      idleTimer = setTimeout(() => {
        observer.disconnect();
        clearTimeout(timeout);
        resolve();
      }, idleMs);
    });

    observer.observe(document.body, { childList: true, subtree: true });
    idleTimer = setTimeout(() => {
      observer.disconnect();
      clearTimeout(timeout);
      resolve();
    }, idleMs);
  });
}
