import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "./style.css";
createRoot(document.getElementById("root")).render(<React.StrictMode><App /></React.StrictMode>);

if ("serviceWorker" in navigator && window.isSecureContext) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js", {
      scope: "./",
      updateViaCache: "none"
    }).then(registration => {
      // Check for a new worker on each app load so UI fixes are not hidden
      // behind a long-lived service-worker script cache.
      registration.update().catch(() => {});
    }).catch(() => {});
  }, { once: true });
}
