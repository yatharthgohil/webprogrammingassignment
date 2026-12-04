import { ChevronDown, LogOut } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { User } from "../shared/auth.js";

export function AccountMenu({ user, onLogout }: { user: User; onLogout: () => Promise<void> }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const dismiss = (event: PointerEvent) => {
      if (event.target instanceof Node && !ref.current?.contains(event.target)) {
        ref.current?.removeAttribute("open");
      }
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && ref.current?.open) {
        ref.current.removeAttribute("open");
        ref.current.querySelector("summary")?.focus();
      }
    };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", escape);
    };
  }, []);
  return <details ref={ref} className="account-menu">
    <summary aria-label="Your account"><span className="account-menu__avatar">{user.name.slice(0, 1).toUpperCase()}</span><ChevronDown size={12} aria-hidden="true" /></summary>
    <div className="account-menu__panel">
      <strong>{user.name}</strong>
      <span>@{user.username}</span>
      <button type="button" disabled={pending} onClick={() => {
        setPending(true); setError(null);
        void onLogout().catch((reason: unknown) => {
          setError(reason instanceof Error ? reason.message : "Could not log out. Try again.");
        }).finally(() => setPending(false));
      }}><LogOut size={15} aria-hidden="true" />{pending ? "Logging out…" : "Log out"}</button>
      {error ? <p role="alert">{error}</p> : null}
    </div>
  </details>;
}
