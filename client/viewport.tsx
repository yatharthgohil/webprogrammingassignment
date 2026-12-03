import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { CameraView, WatchConfig } from "../shared/watch.js";
import type { WatchHandle } from "./watch/types.js";
import { mountWatch } from "./watch/index.js";

interface WatchViewportProps {
  config: WatchConfig;
  view: CameraView;
  className?: string;
  style?: CSSProperties;
  ariaLabel: string;
}

export function WatchViewport({
  config,
  view,
  className,
  style,
  ariaLabel,
}: WatchViewportProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const handleRef = useRef<WatchHandle | null>(null);
  const initialConfig = useRef(config);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas === null) {
      return;
    }
    try {
      handleRef.current = mountWatch(canvas, initialConfig.current);
      setError(null);
    } catch {
      handleRef.current = null;
      setError(
        "3D preview is unavailable. This browser or graphics setting may be blocking WebGL.",
      );
    }
    return () => {
      handleRef.current?.dispose();
      handleRef.current = null;
    };
  }, []);

  useEffect(() => {
    handleRef.current?.update(config);
  }, [config]);

  useEffect(() => {
    handleRef.current?.setView(view);
  }, [view]);

  if (error !== null) {
    return (
      <div className="viewport-error" role="alert">
        {error}
      </div>
    );
  }

  return (
    <canvas
      ref={canvasRef}
      className={className}
      style={style}
      role="img"
      aria-label={ariaLabel}
    />
  );
}
