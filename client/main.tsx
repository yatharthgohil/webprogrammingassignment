import { createRoot } from "react-dom/client";

const container = document.getElementById("root");
if (container === null) {
  throw new Error("Missing #root element");
}

createRoot(container).render(
  <main>
    <h1>Yatharth's Watch Studio</h1>
  </main>,
);
