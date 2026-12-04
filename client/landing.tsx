import { ArrowRight } from "lucide-react";
import { defaultWatch } from "../shared/watch.js";
import type { ReactNode } from "react";
import type { Route } from "./router";
import { WatchViewport } from "./viewport";

export function Landing({ onNavigate, account, signedIn }: {
  onNavigate: (route: Route) => void;
  account: ReactNode;
  signedIn: boolean;
}) {
  const config = defaultWatch();

  return (
    <main className="landing">
      <header className="landing__nav">
        <a className="landing__brand" href="/">Yatharth&apos;s Watch Studio</a>
        <div className="landing__links">
        <a href="/blog" onClick={event => { event.preventDefault(); onNavigate({ kind: "blog" }); }}>Blog</a>
        {signedIn ? <a href="/designs" onClick={(event) => {
          event.preventDefault();
          onNavigate({ kind: "designs" });
        }}>Saved designs</a> : <a href="/login" onClick={event => {
          event.preventDefault(); onNavigate({ kind: "login", next: { kind: "designs" } });
        }}>Log in</a>}
        {account}
        </div>
      </header>
      <div className="landing__copy">
        <h1>A watch.<br /><span>Entirely yours.</span></h1>
        <p className="landing__lede">
          The case. The dial. Every little detail.<br />Bring your own watch into view.
        </p>
        <div className="landing__actions">
          <button type="button" className="btn btn--primary" onClick={() => {
            onNavigate(signedIn ? { kind: "studio", id: null } : { kind: "signup", next: { kind: "studio", id: null } });
          }}>
            Create a watch <ArrowRight size={18} aria-hidden="true" />
          </button>
        </div>
        <p className="landing__note">A concept studio for the watch you have in mind.</p>
      </div>
      <div className="landing__stage">
        <WatchViewport config={config} view="three-quarter" framing="full" presentation="showcase" className="landing__canvas"
          ariaLabel="Slowly rotating watch with a closed strap. Drag to explore." />
      </div>
      <footer className="landing__footer">
        <span>Choose. Refine. Make it yours.</span>
        <span>Live 3D preview</span>
      </footer>
    </main>
  );
}
