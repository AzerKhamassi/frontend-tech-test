import "@testing-library/jest-dom";

// Unsent message drafts are kept in sessionStorage: never leak them between tests.
if (typeof window !== "undefined") {
  afterEach(() => window.sessionStorage.clear())
}

// jsdom does not implement <dialog> methods yet (server tests run without a DOM).
if (typeof HTMLDialogElement !== "undefined") {
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.open = true
  }
  HTMLDialogElement.prototype.close = function close() {
    if (!this.open) return
    this.open = false
    this.dispatchEvent(new Event("close"))
  }
}
