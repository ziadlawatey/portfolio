(() => {
  "use strict";

  const ACTIVE_CLASS = "has-glass-cursor";
  const VISIBLE_CLASS = "visible";
  const MOUSE = "mouse";

  const SELECTORS = {
    blocked: ':disabled, [aria-disabled="true"], .cursor-not-allowed',
    grabbing: ".cursor-grabbing",
    draggable: '[draggable="true"]',
    text: 'input:not([type="submit"], [type="button"], [type="checkbox"], [type="radio"]), textarea, [contenteditable="true"]',
    pointer:
      'a, button, [role="button"], summary, select, label[for], input[type="submit"], input[type="button"]',
  };

  // Click point of each cursor, in px from the top left of the cursor image.
  const HOTSPOTS = {
    default: [5.5, 3],
    pointer: [12.5, 2.5],
    text: [14, 14],
    grabbing: [14, 14],
    "not-allowed": [4.5, 3],
  };

  function resolveState(target, nativeCursor, pressed) {
    if (!(target instanceof Element)) return "default";
    if (target.closest(SELECTORS.blocked)) return "not-allowed";

    const isGrabbing =
      target.closest(SELECTORS.grabbing) ||
      nativeCursor.includes("grabbing") ||
      (pressed &&
        (target.closest(SELECTORS.draggable) || nativeCursor.includes("grab")));
    if (isGrabbing) return "grabbing";

    if (nativeCursor.includes("not-allowed")) return "not-allowed";
    if (target.closest(SELECTORS.text) || nativeCursor.includes("text"))
      return "text";
    if (
      target.closest(SELECTORS.pointer) ||
      nativeCursor.includes("pointer") ||
      nativeCursor.includes("grab")
    )
      return "pointer";

    return "default";
  }

  class GlassCursor {
    #root = document.documentElement;
    #el = document.createElement("div");
    #abort = new AbortController();
    #probe = { target: null, cursor: "auto" };
    #state = "default";
    #target = null;
    #x = 0;
    #y = 0;
    #pressed = false;
    #active = false;
    #frame = 0;

    constructor() {
      this.#build();
      this.#bind();
    }

    destroy() {
      this.#abort.abort();
      this.#deactivate();
      cancelAnimationFrame(this.#frame);
      this.#el.remove();
    }

    #build() {
      this.#el.className = "glass-cursor";
      this.#el.dataset.state = this.#state;
      this.#el.setAttribute("aria-hidden", "true");

      for (const className of ["gc-glass", "gc-outline"]) {
        const layer = document.createElement("span");
        layer.className = className;
        this.#el.append(layer);
      }

      document.body.append(this.#el);
    }

    #bind() {
      const { signal } = this.#abort;

      document.addEventListener("pointermove", (e) => this.#track(e), {
        signal,
        passive: true,
      });
      document.addEventListener("pointerdown", (e) => this.#track(e, true), {
        signal,
      });
      for (const type of ["pointerup", "pointercancel"]) {
        document.addEventListener(type, (e) => this.#track(e, false), {
          signal,
        });
      }

      // Give the real cursor back whenever the page stops receiving mouse
      // events: leaving the window, focusing DevTools, switching tabs.
      document.addEventListener(
        "mouseout",
        (e) => {
          if (!e.relatedTarget) this.#deactivate();
        },
        { signal },
      );
      window.addEventListener("blur", () => this.#deactivate(), { signal });
      document.addEventListener(
        "visibilitychange",
        () => document.hidden && this.#deactivate(),
        { signal },
      );
    }

    #track(e, pressed = this.#pressed) {
      if (e.pointerType !== MOUSE) {
        this.#deactivate();
        return;
      }

      if (pressed !== this.#pressed) this.#probe.target = null;

      this.#x = e.clientX;
      this.#y = e.clientY;
      this.#target = e.target;
      this.#pressed = pressed;

      this.#activate();
      this.#refresh();
    }

    #activate() {
      if (this.#active) return;
      this.#active = true;
      this.#root.classList.add(ACTIVE_CLASS);
      this.#el.classList.add(VISIBLE_CLASS);
    }

    #deactivate() {
      if (!this.#active) return;
      this.#active = false;
      this.#root.classList.remove(ACTIVE_CLASS);
      this.#el.classList.remove(VISIBLE_CLASS);
    }

    #refresh() {
      const next = resolveState(
        this.#target,
        this.#nativeCursor(this.#target),
        this.#pressed,
      );

      if (next !== this.#state) {
        this.#state = next;
        this.#el.dataset.state = next;
      }

      if (!this.#frame) {
        this.#frame = requestAnimationFrame(() => this.#render());
      }
    }

    #render() {
      this.#frame = 0;
      const [hx, hy] = HOTSPOTS[this.#state];
      this.#el.style.transform = `translate3d(${this.#x - hx}px, ${this.#y - hy}px, 0)`;
    }

    // The cursor your own CSS assigns to the element, read with the
    // "cursor: none" rule switched off for the duration of the lookup.
    #nativeCursor(target) {
      if (!(target instanceof Element)) return "auto";
      if (target === this.#probe.target) return this.#probe.cursor;

      this.#root.classList.remove(ACTIVE_CLASS);
      const cursor = getComputedStyle(target).cursor;
      this.#root.classList.add(ACTIVE_CLASS);

      this.#probe = { target, cursor };
      return cursor;
    }
  }

  const init = () => {
    if (!document.querySelector(".glass-cursor")) new GlassCursor();
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
