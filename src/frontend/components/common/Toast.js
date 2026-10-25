/* Floating alerts. `window.rootGdrToast(message, {variant})` shows one;
   an htmx fragment that lands with a `data-toast` attribute answers through
   the same API, so nothing embeds the message in the page flow. */
(function () {
  "use strict";
  if (window.rootGdrToast) return;

  var current = null;
  var timer = null;

  function build(message, variant) {
    var toast = document.createElement("div");
    toast.className = "toast" + (variant === "error" ? " toast-error" : "");
    toast.setAttribute("role", variant === "error" ? "alert" : "status");
    if (variant !== "error") toast.setAttribute("aria-live", "polite");

    var text = document.createElement("span");
    text.className = "toast__message";
    text.textContent = message;
    toast.appendChild(text);

    var close = document.createElement("button");
    close.type = "button";
    close.className = "toast__close";
    close.setAttribute("aria-label", "Chiudi notifica");
    close.textContent = "×";
    close.addEventListener("click", hide);
    toast.appendChild(close);
    return toast;
  }

  function hide() {
    if (timer) { clearTimeout(timer); timer = null; }
    if (!current) return;
    var leaving = current;
    current = null;
    leaving.dataset.open = "false";
    window.setTimeout(function () { leaving.remove(); }, 240);
  }

  function container() {
    return document.getElementById("toaster");
  }

  function show(message, options) {
    if (!message) return;
    hide();
    var variant = (options && options.variant) || "error";
    current = build(message, variant);
    var host = container() || document.body;
    host.appendChild(current);
    // The transition needs one frame from insertion to the open state.
    window.requestAnimationFrame(function () {
      if (current) current.dataset.open = "true";
    });
    timer = window.setTimeout(hide, variant === "error" ? 10000 : 5000);
    return current;
  }

  window.rootGdrToast = show;

  document.addEventListener("htmx:afterSwap", function (event) {
    var target = event.target;
    if (!(target instanceof Element)) return;
    var source = target.matches("[data-toast]") ? target : target.querySelector("[data-toast]");
    if (!source) return;
    var message = source.getAttribute("data-toast");
    source.removeAttribute("data-toast");
    if (message) show(message, {variant: "error"});
  });
})();
