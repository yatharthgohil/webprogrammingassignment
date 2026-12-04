import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { CameraView, WatchConfig } from "../shared/watch.js";
import type { WatchHandle } from "./watch/types.js";
import { mountWatch } from "./watch/index.js";

interface WatchViewportProps {
  config: WatchConfig;
  view: CameraView;
  viewRevision?: number;
  framing?: "detail" | "full";
  className?: string;
  style?: CSSProperties;
  ariaLabel: string;
}

export function WatchViewport({
  config,
  view,
  viewRevision = 0,
  framing = "detail",
  className,
  style,
  ariaLabel,
}: WatchViewportProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const handleRef = useRef<WatchHandle | null>(null);
  const initialConfig = useRef(config);
  const [failure, setFailure] = useState<
    { kind: "startup" | "update"; message: string } | null
  >(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas === null) {
      return;
    }
    try {
      handleRef.current = mountWatch(canvas, initialConfig.current);
      setFailure(null);
    } catch {
      handleRef.current = null;
      setFailure({
        kind: "startup",
        message: "3D preview is unavailable. This browser or graphics setting may be blocking WebGL.",
      });
    }
    return () => {
      handleRef.current?.dispose();
      handleRef.current = null;
    };
  }, []);

  useEffect(() => {
    try {
      handleRef.current?.update(config);
      setFailure(current => current?.kind === "update" ? null : current);
    } catch (error: unknown) {
      setFailure({
        kind: "update",
        message: error instanceof Error ? error.message : "The preview could not update. The previous view is still shown.",
      });
    }
  }, [config]);

  useEffect(() => {
    handleRef.current?.setView(view);
  }, [view, viewRevision]);

  useEffect(() => {
    handleRef.current?.setFraming(framing);
  }, [framing]);

  if (failure?.kind === "startup") {
    return (
      <div className="viewport-error" role="alert">
        {failure.message}
      </div>
    );
  }

  return (
    <>
      <canvas
        ref={canvasRef}
        className={className}
        style={style}
        role="img"
        aria-label={ariaLabel}
      />
      {failure?.kind === "update" ? (
        <div className="viewport-notice" role="alert">{failure.message}</div>
      ) : null}
    </>
  );
}
