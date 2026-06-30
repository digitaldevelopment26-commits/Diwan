import { createRoot, type Root } from "react-dom/client";
import App from "./App";
import "./index.css";

const container = document.getElementById("root");
if (!container) {
  throw new Error("Root element #root not found");
}

const root: Root =
  (import.meta.hot
    ? (import.meta.hot.data.root as Root | undefined)
    : undefined) ?? createRoot(container);

if (import.meta.hot) {
  import.meta.hot.data.root = root;
  import.meta.hot.dispose(() => {
    root.unmount();
  });
}

root.render(<App />);
