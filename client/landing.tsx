import { defaultWatch } from "../shared/watch.js";
import type { Route } from "./router";
import { WatchViewport } from "./viewport";

export function Landing({ onNavigate }: { onNavigate: (route: Route) => void }) {
  const config = defaultWatch();

  return (
    <main className="landing">
      <div className="landing__copy">
        <p className="eyebrow">Desktop concept studio</p>
        <h1>Yatharth&apos;s Watch Studio</h1>
        <p className="landing__lede">
          Design a watch from the movement out, save named concepts, and open them again from one
          local library.
        </p>
        <div className="landing__actions">
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => {
              onNavigate({ kind: "studio", id: null });
            }}
          >
            Create a watch
          </button>
          <button
            type="button"
            className="btn btn--quiet"
            onClick={() => {
              onNavigate({ kind: "designs" });
            }}
          >
            Saved designs
          </button>
        </div>
      </div>
      <div className="landing__stage">
        <WatchViewport
          config={config}
          view="three-quarter"
          className="landing__canvas"
          ariaLabel="Default watch preview in three-quarter view"
        />
        <p className="landing__caption">Default configuration · Round case · Leather strap</p>
      </div>
    </main>
  );
}
