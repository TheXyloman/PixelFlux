import { useEffect, useEffectEvent, useState } from "react";
import { fetchPreview } from "../api";
import { DisplayPlayer } from "../components/display-player";
import type { PreviewPayload } from "../../shared/types";

const AUTO_SWITCH_STORAGE_KEY = "pixelflux:auto-switch-tiles";

async function requestFullscreen(): Promise<void> {
  if (document.fullscreenElement) {
    await document.exitFullscreen();
    return;
  }

  await document.documentElement.requestFullscreen?.();
}

function FullscreenIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M5 9V5h4M15 5h4v4M19 15v4h-4M9 19H5v-4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function SettingsIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M12 8.8a3.2 3.2 0 1 0 0 6.4a3.2 3.2 0 0 0 0-6.4Zm8 3.2l-1.9-.8c-.1-.4-.3-.8-.5-1.2l.8-1.9l-2-2l-1.9.8c-.4-.2-.8-.4-1.2-.5L12 4l-1.3 1.9c-.4.1-.8.3-1.2.5l-1.9-.8l-2 2l.8 1.9c-.2.4-.4.8-.5 1.2L4 12l1.9.8c.1.4.3.8.5 1.2l-.8 1.9l2 2l1.9-.8c.4.2.8.4 1.2.5L12 20l1.3-1.9c.4-.1.8-.3 1.2-.5l1.9.8l2-2l-.8-1.9c.2-.4.4-.8.5-1.2L20 12Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function PauseIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M8 6v12M16 6v12"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function PlayIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="m9 7 8 5-8 5V7Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function DisplayPage() {
  const [preview, setPreview] = useState<PreviewPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(Boolean(document.fullscreenElement));
  const [autoSwitchTiles, setAutoSwitchTiles] = useState(true);

  const loadPreview = useEffectEvent(async () => {
    try {
      const nextPreview = await fetchPreview();
      setPreview(nextPreview);
      setError(null);
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : "Preview failed.");
    }
  });

  useEffect(() => {
    void loadPreview();
  }, []);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(AUTO_SWITCH_STORAGE_KEY);
      if (stored === "false") {
        setAutoSwitchTiles(false);
      }
    } catch {
      // Ignore storage access issues and fall back to auto switching enabled.
    }
  }, []);

  useEffect(() => {
    const interval = window.setInterval(() => {
      void loadPreview();
    }, preview?.settings.previewPollMs ?? 15000);

    return () => window.clearInterval(interval);
  }, [preview?.settings.previewPollMs]);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
    };
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(AUTO_SWITCH_STORAGE_KEY, String(autoSwitchTiles));
    } catch {
      // Ignore storage access issues; the toggle still works for the current session.
    }
  }, [autoSwitchTiles]);

  return (
    <main className={isFullscreen ? "display-route is-fullscreen" : "display-route"}>
      <section className="display-stage">
        <DisplayPlayer
          preview={preview}
          pixelSize={preview?.settings.display.pixelSize ?? 20}
          scaleMode="adaptive"
          showMeta={false}
          showLabel={false}
          advanceOnTap
          autoSwitchTiles={autoSwitchTiles}
        />
      </section>
      <div className="display-controls-overlay">
        <button
          className="display-control-button"
          onClick={() => setAutoSwitchTiles((current) => !current)}
          aria-label={autoSwitchTiles ? "Pause auto switching" : "Resume auto switching"}
          aria-pressed={autoSwitchTiles}
          title={autoSwitchTiles ? "Pause auto switching" : "Resume auto switching"}
          type="button"
        >
          {autoSwitchTiles ? <PauseIcon /> : <PlayIcon />}
        </button>
        <button
          className="display-control-button"
          onClick={() => void requestFullscreen()}
          aria-label="Toggle fullscreen"
          title="Toggle fullscreen"
          type="button"
        >
          <FullscreenIcon />
        </button>
        <a
          className="display-control-button"
          href="/settings"
          aria-label="Open settings"
          title="Open settings"
        >
          <SettingsIcon />
        </a>
      </div>
      {error ? <p className="error-banner display-error">{error}</p> : null}
    </main>
  );
}
