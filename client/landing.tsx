import { defaultWatch } from "../shared/watch.js";
import type { Route } from "./router";
import { WatchViewport } from "./viewport";

export function Landing({ onNavigate }: { onNavigate: (route: Route) => void }) {
  const config = defaultWatch();

  return (
    <main className="landing">
      <div className="landing__copy">
        <p className="eyebrow">Watch design studio</p>
        <h1>Yatharth&apos;s Watch Studio</h1>
        <p className="landing__lede">
          Explore case shapes, dial colors, and straps. Save the watches you want to keep.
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
        <p className="landing__caption">40 mm · Automatic · Leather strap</p>
      </div>
    </main>
  );
}
