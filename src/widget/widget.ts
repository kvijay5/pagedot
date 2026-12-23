import { domToCanvas } from "modern-screenshot";

interface WidgetConfig {
  valid: boolean;
  projectName?: string;
  showBranding?: boolean;
}

interface PendingPin {
  clickXPct: number;
  clickYPct: number;
  clientX: number;
  clientY: number;
  pageUrl: string;
  viewportW: number;
  viewportH: number;
  browser: string;
  os: string;
  cssSelector: string;
  screenshotDataUrl: string | null;
}

const HOST_ID = "pagedot-widget-root";
const MAX_SCREENSHOT_BYTES = 150 * 1024;

function parseUserAgent(ua: string): { browser: string; os: string } {
  let browser = "Unknown Browser";
  if (/Edg\/([\d.]+)/.test(ua)) {
    browser = `Edge ${RegExp.$1.split(".")[0]}`;
  } else if (/Chrome\/([\d.]+)/.test(ua) && !/Chromium/.test(ua)) {
    browser = `Chrome ${RegExp.$1.split(".")[0]}`;
  } else if (/Firefox\/([\d.]+)/.test(ua)) {
    browser = `Firefox ${RegExp.$1.split(".")[0]}`;
  } else if (/Version\/([\d.]+).*Safari/.test(ua)) {
    browser = `Safari ${RegExp.$1.split(".")[0]}`;
  }

  let os = "Unknown OS";
  if (/iPhone|iPad|iPod/.test(ua)) os = "iOS";
  else if (/Android/.test(ua)) os = "Android";
  else if (/Mac OS X/.test(ua)) os = "macOS";
  else if (/Windows NT/.test(ua)) os = "Windows";
  else if (/Linux/.test(ua)) os = "Linux";

  return { browser, os };
}

function getCssSelector(el: Element): string {
  if (el.id) return `#${el.id}`;

  const dataAttr =
    el.getAttribute("data-testid") ||
    el.getAttribute("data-cta") ||
    el.getAttribute("data-section");
  if (dataAttr) {
    const attrName = el.hasAttribute("data-testid")
      ? "data-testid"
      : el.hasAttribute("data-cta")
        ? "data-cta"
        : "data-section";
    return `${el.tagName.toLowerCase()}[${attrName}="${dataAttr}"]`;
  }

  const parts: string[] = [];
  let current: Element | null = el;
  let depth = 0;

  while (current && current.nodeType === 1 && depth < 4) {
    const tag = current.tagName.toLowerCase();
    if (tag === "html" || tag === "body") break;
    if (current.id) {
      parts.unshift(`#${current.id}`);
      break;
    }

    let segment = tag;
    const classes = Array.from(current.classList)
      .filter((c) => c && !c.includes(":") && !c.includes("[") && c.length <= 24)
      .slice(0, 2);

    if (classes.length > 0) {
      segment += `.${classes.join(".")}`;
    } else if (current.parentElement) {
      const siblings = Array.from(current.parentElement.children).filter(
        (child) => child.tagName === current?.tagName
      );
      if (siblings.length > 1) {
        segment += `:nth-of-type(${siblings.indexOf(current) + 1})`;
      }
    }

    parts.unshift(segment);
    current = current.parentElement;
    depth += 1;
  }

  return parts.join(" > ") || el.tagName.toLowerCase();
}

function estimateBase64Bytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(",");
  if (commaIdx < 0) return Infinity;
  const b64 = dataUrl.slice(commaIdx + 1);
  return Math.floor((b64.length * 3) / 4);
}

async function captureViewportWebp(hostEl: HTMLElement): Promise<string | null> {
  const prevDisplay = hostEl.style.display;
  hostEl.style.display = "none";

  try {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const timeoutPromise = new Promise<null>((resolve) =>
      setTimeout(() => resolve(null), 4500)
    );

    const capturePromise = domToCanvas(document.documentElement, {
      width: vw,
      height: vh,
      scale: 1,
      style: {
        transform: `translate(${-window.scrollX}px, ${-window.scrollY}px)`,
        transformOrigin: "top left",
      },
      filter: (node) => {
        if (node instanceof HTMLElement && node.id === HOST_ID) return false;
        return true;
      },
    }).catch(() => null);

    const canvas = await Promise.race([capturePromise, timeoutPromise]);
    if (!canvas) return null;

    const scales = [1, 0.75, 0.55];
    const qualities = [0.72, 0.52, 0.36, 0.24];

    for (const scale of scales) {
      let targetCanvas = canvas;
      if (scale < 1) {
        const resized = document.createElement("canvas");
        resized.width = Math.max(1, Math.round(canvas.width * scale));
        resized.height = Math.max(1, Math.round(canvas.height * scale));
        const ctx = resized.getContext("2d");
        if (!ctx) continue;
        ctx.drawImage(canvas, 0, 0, resized.width, resized.height);
        targetCanvas = resized;
      }

      for (const quality of qualities) {
        let dataUrl = "";
        try {
          dataUrl = targetCanvas.toDataURL("image/webp", quality);
        } catch {
          return null;
        }
        if (
          dataUrl.startsWith("data:image/webp;base64,") &&
          estimateBase64Bytes(dataUrl) < MAX_SCREENSHOT_BYTES
        ) {
          return dataUrl;
        }
      }
    }

    return null;
  } catch {
    return null;
  } finally {
    hostEl.style.display = prevDisplay;
  }
}

function getWidgetStyles(): string {
  return `
    :host {
      all: initial !important;
      font-family: ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;
      color: #FAFAFA !important;
      box-sizing: border-box !important;
    }
    *, *::before, *::after {
      box-sizing: border-box;
      font-family: inherit;
    }
    .pd-pill-wrap {
      position: fixed;
      right: 16px;
      bottom: 16px;
      z-index: 2147483640;
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 4px;
    }
    .pd-pill {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      background: #121215;
      color: #FAFAFA;
      border: 1px solid #32323B;
      padding: 10px 14px;
      font-size: 13px;
      font-weight: 500;
      line-height: 1;
      cursor: pointer;
      transition: border-color 120ms ease, background-color 120ms ease;
    }
    .pd-pill:hover {
      border-color: #FF4D00;
      background: #18181C;
    }
    .pd-pill.pd-active {
      border-color: #FF4D00;
      background: #FF4D00;
      color: #FAFAFA;
    }
    .pd-dot {
      width: 8px;
      height: 8px;
      border-radius: 999px;
      background: #FF4D00;
      flex-shrink: 0;
    }
    .pd-pill.pd-active .pd-dot {
      background: #FAFAFA;
    }
    .pd-branding {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 10px;
      color: #A1A1AA;
      background: #0A0A0B;
      border: 1px solid #232329;
      padding: 3px 6px;
      text-decoration: none;
    }
    .pd-banner {
      position: fixed;
      top: 12px;
      left: 50%;
      transform: translateX(-50%);
      z-index: 2147483642;
      max-width: calc(100vw - 24px);
      display: flex;
      align-items: center;
      gap: 12px;
      background: #121215;
      border: 1px solid #FF4D00;
      padding: 8px 12px;
      font-size: 12px;
      color: #FAFAFA;
    }
    .pd-banner-text {
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .pd-btn-ghost {
      background: transparent;
      border: 1px solid #32323B;
      color: #A1A1AA;
      padding: 4px 8px;
      font-size: 11px;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      cursor: pointer;
      flex-shrink: 0;
    }
    .pd-btn-ghost:hover {
      border-color: #FAFAFA;
      color: #FAFAFA;
    }
    .pd-highlight {
      position: fixed;
      pointer-events: none;
      z-index: 2147483639;
      border: 2px solid #FF4D00;
      background: rgba(255, 77, 0, 0.08);
      display: none;
    }
    .pd-backdrop {
      position: fixed;
      inset: 0;
      z-index: 2147483643;
      background: rgba(10, 10, 11, 0.45);
    }
    .pd-popover {
      position: fixed;
      z-index: 2147483644;
      width: min(360px, calc(100vw - 24px));
      background: #121215;
      border: 1px solid #32323B;
      color: #FAFAFA;
      padding: 16px;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .pd-popover-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      border-bottom: 1px solid #232329;
      padding-bottom: 10px;
    }
    .pd-popover-title {
      font-size: 13px;
      font-weight: 600;
      color: #FAFAFA;
    }
    .pd-meta {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 11px;
      color: #A1A1AA;
      background: #0A0A0B;
      border: 1px solid #232329;
      padding: 6px 8px;
      word-break: break-all;
    }
    .pd-field {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .pd-label {
      font-size: 11px;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: #A1A1AA;
    }
    .pd-textarea, .pd-input {
      width: 100%;
      background: #0A0A0B;
      border: 1px solid #232329;
      color: #FAFAFA;
      padding: 8px 10px;
      font-size: 13px;
      outline: none;
      resize: vertical;
    }
    .pd-textarea:focus, .pd-input:focus {
      border-color: #FF4D00;
    }
    .pd-error {
      font-size: 12px;
      color: #FF4D00;
    }
    .pd-actions {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      gap: 8px;
    }
    .pd-btn-primary {
      background: #FF4D00;
      color: #FAFAFA;
      border: 1px solid #FF4D00;
      padding: 8px 14px;
      font-size: 13px;
      font-weight: 500;
      cursor: pointer;
    }
    .pd-btn-primary:hover {
      background: #E04300;
    }
    .pd-btn-primary:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }
    .pd-toast {
      position: fixed;
      right: 16px;
      bottom: 72px;
      z-index: 2147483645;
      background: #121215;
      border: 1px solid #22C55E;
      color: #FAFAFA;
      padding: 10px 14px;
      font-size: 12px;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      max-width: calc(100vw - 32px);
    }
  `;
}

function findScriptElement(): HTMLScriptElement | null {
  if (document.currentScript instanceof HTMLScriptElement) {
    return document.currentScript;
  }
  return document.querySelector<HTMLScriptElement>("script[data-project]");
}

async function initWidget(): Promise<void> {
  if (document.getElementById(HOST_ID)) return;

  const scriptEl = findScriptElement();
  const projectKey = scriptEl?.getAttribute("data-project")?.trim();
  if (!projectKey) return;

  let apiOrigin = window.location.origin;
  if (scriptEl?.src) {
    try {
      apiOrigin = new URL(scriptEl.src, window.location.href).origin;
    } catch {
      apiOrigin = window.location.origin;
    }
  }

  let config: WidgetConfig;
  try {
    const res = await fetch(
      `${apiOrigin}/api/widget/config?project=${encodeURIComponent(projectKey)}`,
      { mode: "cors" }
    );
    if (!res.ok) return;
    config = (await res.json()) as WidgetConfig;
    if (!config.valid) return;
  } catch {
    return;
  }

  const host = document.createElement("div");
  host.id = HOST_ID;
  document.body.appendChild(host);

  const shadow = host.attachShadow({ mode: "open" });
  const styleEl = document.createElement("style");
  styleEl.textContent = getWidgetStyles();
  shadow.appendChild(styleEl);

  const uiRoot = document.createElement("div");
  shadow.appendChild(uiRoot);

  const highlightEl = document.createElement("div");
  highlightEl.className = "pd-highlight";
  shadow.appendChild(highlightEl);

  let mode: "idle" | "selecting" | "composing" = "idle";
  let pendingPin: PendingPin | null = null;
  let toastText: string | null = null;
  let toastTimer: number | null = null;
  let errorText: string | null = null;
  let submitting = false;

  function showToast(msg: string) {
    toastText = msg;
    if (toastTimer !== null) window.clearTimeout(toastTimer);
    render();
    toastTimer = window.setTimeout(() => {
      toastText = null;
      render();
    }, 3200);
  }

  function isWidgetEvent(e: Event): boolean {
    const path = e.composedPath ? e.composedPath() : [];
    return path.includes(host) || e.target === host;
  }

  function handleMouseMove(e: MouseEvent) {
    if (mode !== "selecting") return;
    if (isWidgetEvent(e)) {
      highlightEl.style.display = "none";
      return;
    }
    const target = document.elementFromPoint(e.clientX, e.clientY);
    if (!target || target === host || target === document.documentElement) {
      highlightEl.style.display = "none";
      return;
    }
    const rect = target.getBoundingClientRect();
    highlightEl.style.display = "block";
    highlightEl.style.top = `${rect.top}px`;
    highlightEl.style.left = `${rect.left}px`;
    highlightEl.style.width = `${rect.width}px`;
    highlightEl.style.height = `${rect.height}px`;
  }

  async function handleDocumentClick(e: MouseEvent) {
    if (mode !== "selecting") return;
    if (isWidgetEvent(e)) return;

    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();

    highlightEl.style.display = "none";
    const target =
      (document.elementFromPoint(e.clientX, e.clientY) as Element | null) ||
      (e.target as Element | null) ||
      document.body;

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const clickXPct = Number(((e.clientX / Math.max(1, vw)) * 100).toFixed(2));
    const clickYPct = Number(((e.clientY / Math.max(1, vh)) * 100).toFixed(2));
    const { browser, os } = parseUserAgent(navigator.userAgent);
    const cssSelector = getCssSelector(target);

    mode = "composing";
    errorText = null;

    const screenshotDataUrl = await captureViewportWebp(host);

    pendingPin = {
      clickXPct,
      clickYPct,
      clientX: e.clientX,
      clientY: e.clientY,
      pageUrl: window.location.href,
      viewportW: vw,
      viewportH: vh,
      browser,
      os,
      cssSelector,
      screenshotDataUrl,
    };

    render();
  }

  function handleKeyDown(e: KeyboardEvent) {
    if (e.key === "Escape" && mode !== "idle") {
      mode = "idle";
      pendingPin = null;
      errorText = null;
      highlightEl.style.display = "none";
      render();
    }
  }

  document.addEventListener("mousemove", handleMouseMove, true);
  document.addEventListener("click", handleDocumentClick, true);
  document.addEventListener("keydown", handleKeyDown, true);

  function render() {
    uiRoot.innerHTML = "";

    // Floating pill
    const pillWrap = document.createElement("div");
    pillWrap.className = "pd-pill-wrap";

    const pillBtn = document.createElement("button");
    pillBtn.type = "button";
    pillBtn.className = `pd-pill ${mode === "selecting" ? "pd-active" : ""}`;
    pillBtn.setAttribute("data-pagedot-trigger", "true");
    pillBtn.innerHTML = `<span class="pd-dot"></span><span>${
      mode === "selecting" ? "Select element..." : "Leave feedback"
    }</span>`;
    pillBtn.addEventListener("click", () => {
      if (mode === "idle") {
        mode = "selecting";
        errorText = null;
      } else {
        mode = "idle";
        pendingPin = null;
        highlightEl.style.display = "none";
      }
      render();
    });
    pillWrap.appendChild(pillBtn);

    if (config.showBranding) {
      const badge = document.createElement("a");
      badge.className = "pd-branding";
      badge.href = apiOrigin;
      badge.target = "_blank";
      badge.rel = "noopener noreferrer";
      badge.textContent = "Powered by Pagedot";
      pillWrap.appendChild(badge);
    }

    uiRoot.appendChild(pillWrap);

    // Selection banner
    if (mode === "selecting") {
      const banner = document.createElement("div");
      banner.className = "pd-banner";

      const txt = document.createElement("span");
      txt.className = "pd-banner-text";
      txt.textContent = "Click any element to drop a pin";

      const cancelBtn = document.createElement("button");
      cancelBtn.type = "button";
      cancelBtn.className = "pd-btn-ghost";
      cancelBtn.textContent = "Cancel";
      cancelBtn.addEventListener("click", () => {
        mode = "idle";
        highlightEl.style.display = "none";
        render();
      });

      banner.appendChild(txt);
      banner.appendChild(cancelBtn);
      uiRoot.appendChild(banner);
    }

    // Comment popover
    if (mode === "composing" && pendingPin) {
      const pin = pendingPin;
      const backdrop = document.createElement("div");
      backdrop.className = "pd-backdrop";
      backdrop.addEventListener("click", () => {
        if (submitting) return;
        mode = "idle";
        pendingPin = null;
        errorText = null;
        render();
      });
      uiRoot.appendChild(backdrop);

      const popover = document.createElement("form");
      popover.className = "pd-popover";

      const isMobile = window.innerWidth <= 640;
      if (isMobile) {
        popover.style.left = "12px";
        popover.style.right = "12px";
        popover.style.bottom = "16px";
      } else {
        const popW = 360;
        const popH = 310;
        const left = Math.min(
          Math.max(12, pin.clientX + 12),
          Math.max(12, window.innerWidth - popW - 12)
        );
        const top = Math.min(
          Math.max(12, pin.clientY + 12),
          Math.max(12, window.innerHeight - popH - 12)
        );
        popover.style.left = `${left}px`;
        popover.style.top = `${top}px`;
      }

      const head = document.createElement("div");
      head.className = "pd-popover-head";
      head.innerHTML = `<span class="pd-popover-title">Drop feedback pin</span>`;

      const closeBtn = document.createElement("button");
      closeBtn.type = "button";
      closeBtn.className = "pd-btn-ghost";
      closeBtn.textContent = "Close";
      closeBtn.addEventListener("click", () => {
        if (submitting) return;
        mode = "idle";
        pendingPin = null;
        errorText = null;
        render();
      });
      head.appendChild(closeBtn);
      popover.appendChild(head);

      const meta = document.createElement("div");
      meta.className = "pd-meta";
      meta.textContent = `${pin.viewportW}x${pin.viewportH} · ${pin.cssSelector}`;
      popover.appendChild(meta);

      const commentField = document.createElement("div");
      commentField.className = "pd-field";
      const commentLabel = document.createElement("label");
      commentLabel.className = "pd-label";
      commentLabel.textContent = "What needs fixing?";
      const textarea = document.createElement("textarea");
      textarea.className = "pd-textarea";
      textarea.rows = 3;
      textarea.placeholder = "Describe the visual bug or copy change...";
      textarea.setAttribute("data-pagedot-comment", "true");
      commentField.appendChild(commentLabel);
      commentField.appendChild(textarea);
      popover.appendChild(commentField);

      const nameField = document.createElement("div");
      nameField.className = "pd-field";
      const nameLabel = document.createElement("label");
      nameLabel.className = "pd-label";
      nameLabel.textContent = "Your name (optional)";
      const nameInput = document.createElement("input");
      nameInput.type = "text";
      nameInput.className = "pd-input";
      nameInput.placeholder = "e.g. Sarah";
      nameInput.setAttribute("data-pagedot-author", "true");
      nameField.appendChild(nameLabel);
      nameField.appendChild(nameInput);
      popover.appendChild(nameField);

      const errorEl = document.createElement("div");
      errorEl.className = "pd-error";
      errorEl.setAttribute("role", "alert");
      errorEl.textContent = errorText || "";
      errorEl.style.display = errorText ? "block" : "none";
      popover.appendChild(errorEl);

      const actions = document.createElement("div");
      actions.className = "pd-actions";

      const cancelAction = document.createElement("button");
      cancelAction.type = "button";
      cancelAction.className = "pd-btn-ghost";
      cancelAction.textContent = "Cancel";
      cancelAction.addEventListener("click", () => {
        if (submitting) return;
        mode = "idle";
        pendingPin = null;
        errorText = null;
        render();
      });

      const submitBtn = document.createElement("button");
      submitBtn.type = "submit";
      submitBtn.className = "pd-btn-primary";
      submitBtn.disabled = submitting;
      submitBtn.textContent = submitting ? "Saving..." : "Submit pin";
      submitBtn.setAttribute("data-pagedot-submit", "true");

      actions.appendChild(cancelAction);
      actions.appendChild(submitBtn);
      popover.appendChild(actions);

      popover.addEventListener("submit", async (ev) => {
        ev.preventDefault();
        if (submitting) return;

        const comment = textarea.value.trim();
        if (!comment) {
          errorText = "Enter a note before dropping this pin.";
          errorEl.textContent = errorText;
          errorEl.style.display = "block";
          textarea.focus();
          return;
        }

        submitting = true;
        submitBtn.disabled = true;
        submitBtn.textContent = "Saving...";
        errorText = null;
        errorEl.style.display = "none";

        try {
          const res = await fetch(`${apiOrigin}/api/pins`, {
            method: "POST",
            mode: "cors",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              projectKey,
              comment,
              authorName: nameInput.value.trim() || null,
              pageUrl: pin.pageUrl,
              viewportW: pin.viewportW,
              viewportH: pin.viewportH,
              browser: pin.browser,
              os: pin.os,
              cssSelector: pin.cssSelector,
              clickXPct: pin.clickXPct,
              clickYPct: pin.clickYPct,
              screenshotDataUrl: pin.screenshotDataUrl,
            }),
          });

          if (!res.ok) {
            throw new Error("Could not save pin.");
          }

          submitting = false;
          mode = "idle";
          pendingPin = null;
          showToast("Pin dropped — sent to the developer.");
        } catch {
          submitting = false;
          submitBtn.disabled = false;
          submitBtn.textContent = "Submit pin";
          errorText = "Could not save pin. Try again.";
          errorEl.textContent = errorText;
          errorEl.style.display = "block";
        }
      });

      uiRoot.appendChild(popover);
      window.setTimeout(() => textarea.focus(), 10);
    }

    // Toast confirmation
    if (toastText) {
      const toast = document.createElement("div");
      toast.className = "pd-toast";
      toast.setAttribute("role", "status");
      toast.textContent = toastText;
      uiRoot.appendChild(toast);
    }
  }

  render();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => {
    void initWidget();
  });
} else {
  void initWidget();
}
