import "@testing-library/jest-dom/vitest";

// jsdom has no showModal() or close() on <dialog>. These stand-ins only set the
// open attribute and fire the close event; they do not trap focus. Some test
// files run in plain Node, where there is no HTMLDialogElement.
if (typeof HTMLDialogElement !== "undefined") {
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function close() {
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  };
}

// jsdom has no ResizeObserver. This stand-in never fires. A test that needs
// resizes replaces it with vi.stubGlobal.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
