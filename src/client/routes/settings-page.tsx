import {
  startTransition,
  useDeferredValue,
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState
} from "react";
import {
  createApp,
  deleteApp,
  fetchApps,
  fetchTileBackup,
  fetchIcons,
  fetchPreview,
  fetchSettings,
  importTileBackup,
  saveApp,
  searchWeatherLocations,
  testHttpIntegration,
  testWebhookIntegration,
  uploadCalendarFile,
  updateSettings
} from "../api";
import { AppEditor } from "../components/app-editor";
import { DisplayPlayer } from "../components/display-player";
import { renderIconPreviewFrames } from "../../shared/display/renderers";
import type {
  AppDefinition,
  AppInstance,
  IconCatalogItem,
  PixelFluxSettings,
  PreviewPayload,
  WeatherLocationResult
} from "../../shared/types";

function sortApps(apps: AppInstance[]): AppInstance[] {
  return [...apps].sort((left, right) => left.order - right.order);
}

function moveApp(apps: AppInstance[], appId: string, direction: -1 | 1): AppInstance[] {
  const sorted = sortApps(apps);
  const index = sorted.findIndex((app) => app.id === appId);
  const nextIndex = index + direction;

  if (index < 0 || nextIndex < 0 || nextIndex >= sorted.length) {
    return sorted;
  }

  const next = [...sorted];
  const [item] = next.splice(index, 1);
  next.splice(nextIndex, 0, item);

  return next.map((app, order) => ({
    ...app,
    order
  }));
}

async function readFileText(file: File): Promise<string> {
  if (typeof file.text === "function") {
    return file.text();
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(reader.error ?? new Error("Failed to read file."));
    reader.readAsText(file);
  });
}

export function SettingsPage() {
  const importBackupInputRef = useRef<HTMLInputElement | null>(null);
  const [settings, setSettings] = useState<PixelFluxSettings | null>(null);
  const [apps, setApps] = useState<AppInstance[]>([]);
  const [definitions, setDefinitions] = useState<AppDefinition[]>([]);
  const [availableIcons, setAvailableIcons] = useState<IconCatalogItem[]>([]);
  const [preview, setPreview] = useState<PreviewPayload | null>(null);
  const [selectedAppId, setSelectedAppId] = useState<string | null>(null);
  const [iconPreviewOpen, setIconPreviewOpen] = useState(false);
  const [selectedPreviewIconId, setSelectedPreviewIconId] = useState<string>("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [locationQuery, setLocationQuery] = useState("");
  const [locationResults, setLocationResults] = useState<WeatherLocationResult[]>([]);
  const deferredLocationQuery = useDeferredValue(locationQuery);
  const orderedApps = useMemo(() => sortApps(apps), [apps]);
  const enabledAppCount = useMemo(
    () => orderedApps.filter((app) => app.enabled && !app.runtime.hiddenFromRotation).length,
    [orderedApps]
  );

  const selectedApp = apps.find((app) => app.id === selectedAppId) ?? null;
  const selectedDefinition = definitions.find(
    (definition) => definition.kind === selectedApp?.kind
  );
  const selectedPreviewIcon =
    availableIcons.find((icon) => icon.id === selectedPreviewIconId) ?? availableIcons[0] ?? null;
  const iconPreviewPayload = useMemo(
    () =>
      settings && selectedPreviewIcon
        ? {
            generatedAt: new Date().toISOString(),
            settings,
            apps: [
              {
                appId: "icon-preview",
                name: selectedPreviewIcon.label,
                kind: "webhook_metric" as const,
                durationMs: 5000,
                status: {
                  status: "healthy" as const,
                  hiddenFromRotation: false
                },
                frames: renderIconPreviewFrames(selectedPreviewIcon.id)
              }
            ]
          }
        : null,
    [settings, selectedPreviewIcon?.id, selectedPreviewIcon?.label]
  );

  const refreshAll = useEffectEvent(async () => {
    try {
      const [nextSettings, nextApps, nextPreview, nextIcons] = await Promise.all([
        fetchSettings(),
        fetchApps(),
        fetchPreview(),
        fetchIcons()
      ]);
      setSettings(nextSettings);
      setApps(sortApps(nextApps.apps));
      setDefinitions(nextApps.definitions);
      setAvailableIcons(nextIcons);
      setSelectedPreviewIconId((current) => current || nextIcons[0]?.id || "");
      setPreview(nextPreview);
      setSelectedAppId((current) => current ?? nextApps.apps[0]?.id ?? null);
      setError(null);
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : "Failed to load.");
    }
  });

  useEffect(() => {
    void refreshAll();
  }, []);

  useEffect(() => {
    const interval = window.setInterval(() => {
      void fetchPreview().then(setPreview).catch(() => undefined);
    }, preview?.settings.previewPollMs ?? 15000);

    return () => window.clearInterval(interval);
  }, [preview?.settings.previewPollMs]);

  useEffect(() => {
    if (!deferredLocationQuery.trim()) {
      setLocationResults([]);
      return;
    }

    const timeout = window.setTimeout(() => {
      startTransition(() => {
        void searchWeatherLocations(deferredLocationQuery)
          .then(setLocationResults)
          .catch(() => setLocationResults([]));
      });
    }, 250);

    return () => window.clearTimeout(timeout);
  }, [deferredLocationQuery]);

  async function handleCreateApp(kind: AppInstance["kind"]) {
    try {
      const created = await createApp(kind);
      setApps((current) => sortApps([...current, created]));
      setSelectedAppId(created.id);
      setMessage(`${created.name} created.`);
      const nextPreview = await fetchPreview();
      setPreview(nextPreview);
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : "Create failed.");
    }
  }

  async function handleSaveSettings() {
    if (!settings) {
      return;
    }

    try {
      const saved = await updateSettings(settings);
      setSettings(saved);
      setPreview(await fetchPreview());
      setMessage("Settings saved.");
      setError(null);
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : "Settings save failed.");
    }
  }

  async function handleSaveApp(app: AppInstance) {
    try {
      const saved = await saveApp(app);
      setApps((current) =>
        sortApps(current.map((item) => (item.id === saved.id ? saved : item)))
      );
      setPreview(await fetchPreview());
      setMessage(`${saved.name} saved.`);
      setError(null);
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : "App save failed.");
    }
  }

  async function handleDeleteApp(app: AppInstance) {
    try {
      await deleteApp(app.id);
      const nextApps = await fetchApps();
      const nextPreview = await fetchPreview();
      setApps(sortApps(nextApps.apps));
      setDefinitions(nextApps.definitions);
      setSelectedAppId((current) =>
        current === app.id ? nextApps.apps[0]?.id ?? null : current
      );
      setPreview(nextPreview);
      setMessage(`${app.name} deleted.`);
      setError(null);
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : "Delete failed.");
    }
  }

  async function handleTestHttp(app: AppInstance) {
    try {
      const result = await testHttpIntegration(app.id, app.config);
      setMessage(`${result.label}: ${result.value}`);
      setError(null);
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : "HTTP test failed.");
    }
  }

  async function handleTestWebhook(app: AppInstance) {
    try {
      const result = await testWebhookIntegration(app.id, app.config);
      setApps((current) =>
        current.map((item) =>
          item.id === app.id
            ? {
                ...item,
                state: {
                  kind: "webhook_metric",
                  icon: result.icon,
                  data: result.data,
                  updatedAt: result.updatedAt
                },
                runtime: {
                  ...item.runtime,
                  status: "healthy",
                  hiddenFromRotation: false,
                  message: `Last test returned icon "${result.icon}" with data "${result.data}".`,
                  lastSuccessAt: result.updatedAt,
                  lastUpdatedAt: result.updatedAt
                }
              }
            : item
        )
      );
      setMessage(`${result.icon}: ${result.data}`);
      setError(null);
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : "Webhook test failed.");
    }
  }

  async function handleUploadCalendarIcs(app: AppInstance, file: File) {
    try {
      const uploaded = await uploadCalendarFile(file);
      const nextApp: AppInstance = {
        ...app,
        config: {
          ...app.config,
          sourceMode: "upload",
          uploadedFilePath: uploaded.filePath,
          uploadedFileName: uploaded.fileName
        }
      };
      const saved = await saveApp(nextApp);
      setApps((current) =>
        sortApps(current.map((item) => (item.id === saved.id ? saved : item)))
      );
      setPreview(await fetchPreview());
      setMessage(`${uploaded.fileName} uploaded and linked to ${saved.name}.`);
      setError(null);
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : "Calendar upload failed.");
    }
  }

  async function handleReorder(appId: string, direction: -1 | 1) {
    const nextApps = moveApp(apps, appId, direction);
    setApps(nextApps);

    try {
      const saved = await Promise.all(nextApps.map((app) => saveApp(app)));
      setApps(sortApps(saved));
      setPreview(await fetchPreview());
      setMessage("Rotation order saved.");
      setError(null);
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : "Reorder failed.");
    }
  }

  async function handleExportTileBackup() {
    try {
      const backup = await fetchTileBackup();
      const blob = new Blob([JSON.stringify(backup, null, 2)], {
        type: "application/json"
      });
      const url = URL.createObjectURL(blob);
      const stamp = backup.exportedAt.slice(0, 10);
      const link = document.createElement("a");
      link.href = url;
      link.download = `pixelflux-tiles-${stamp}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      setMessage(
        backup.notes?.length
          ? `Tile backup exported. ${backup.notes.join(" ")}`
          : "Tile backup exported."
      );
      setError(null);
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : "Tile export failed.");
    }
  }

  async function handleImportTileBackup(file: File) {
    try {
      const parsed = JSON.parse(await readFileText(file));
      const result = await importTileBackup(parsed);
      const nextApps = await fetchApps();
      const nextPreview = await fetchPreview();
      setApps(sortApps(nextApps.apps));
      setDefinitions(nextApps.definitions);
      setPreview(nextPreview);
      setSelectedAppId((current) => current ?? nextApps.apps[0]?.id ?? null);
      setMessage(
        result.warnings.length
          ? `Imported ${result.importedCount} tile${result.importedCount === 1 ? "" : "s"}. ${result.warnings.join(" ")}`
          : `Imported ${result.importedCount} tile${result.importedCount === 1 ? "" : "s"}.`
      );
      setError(null);
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : "Tile import failed.");
    }
  }

  if (!settings) {
    return (
      <main className="settings-route">
        <div className="loading-card">
          Loading <span className="brand-word">PixelFlux</span>…
        </div>
      </main>
    );
  }

  return (
    <main className="settings-route">
      <section className="hero">
        <div>
          <p className="eyebrow brand-mark">PixelFlux v1</p>
          <h1 className="brand-heading">
            <span className="brand-word">PixelFlux</span>
          </h1>
          <p className="hero-tagline-tail">turns time, weather, and live signals into motion.</p>
          <p className="hero-copy">
            Tune the clock, weather, calendar, JSON sources, and webhook-driven tiles,
            then open the kiosk display route.
          </p>
        </div>
        <div className="hero-actions">
          <a className="primary" href="/display">
            Open display
          </a>
          <button className="secondary" onClick={() => setIconPreviewOpen(true)}>
            Preview icons
          </button>
          <button className="secondary" onClick={() => void refreshAll()}>
            Refresh data
          </button>
        </div>
      </section>

      {message ? <p className="success-banner">{message}</p> : null}
      {error ? <p className="error-banner">{error}</p> : null}

      <section className="settings-grid">
        <section className="panel preview-panel settings-panel-full">
          <div className="panel-header">
            <div>
              <p className="eyebrow">Preview</p>
              <h2>Live rotation</h2>
              <p className="panel-copy">
                {enabledAppCount} active tile{enabledAppCount === 1 ? "" : "s"} in the current queue.
              </p>
            </div>
          </div>
          <div className="settings-preview-shell">
            <DisplayPlayer
              preview={preview}
              pixelSize={12}
              scaleMode="adaptive"
              showMeta={false}
              showLabel={false}
            />
          </div>
        </section>

        <section className="panel settings-panel-full">
          <div className="panel-header">
            <div>
              <p className="eyebrow">Display</p>
              <h2>Global settings</h2>
              <p className="panel-copy">
                Set the clock, display feel, and weather source defaults used across every tile.
              </p>
            </div>
            <button className="primary" type="button" onClick={handleSaveSettings}>
              Save settings
            </button>
          </div>
          <div className="settings-layout">
            <section className="settings-group">
              <div className="settings-group-header">
                <h3>Display</h3>
                <p>Base clock format, pixel density, and overall screen feel.</p>
              </div>
              <div className="field-grid">
                <label className="field">
                  <span>Timezone</span>
                  <input
                    value={settings.display.timezone}
                    onChange={(event) =>
                      setSettings({
                        ...settings,
                        display: {
                          ...settings.display,
                          timezone: event.target.value
                        }
                      })
                    }
                  />
                </label>
                <label className="field">
                  <span>Locale</span>
                  <input
                    value={settings.display.locale}
                    onChange={(event) =>
                      setSettings({
                        ...settings,
                        display: {
                          ...settings.display,
                          locale: event.target.value
                        }
                      })
                    }
                  />
                </label>
                <label className="field">
                  <span>Pixel size</span>
                  <input
                    type="number"
                    min={8}
                    max={40}
                    value={settings.display.pixelSize}
                    onChange={(event) =>
                      setSettings({
                        ...settings,
                        display: {
                          ...settings.display,
                          pixelSize: Number(event.target.value)
                        }
                      })
                    }
                  />
                </label>
                <label className="field">
                  <span>Brightness</span>
                  <input
                    type="number"
                    min={0.2}
                    max={1}
                    step={0.05}
                    value={settings.display.brightness}
                    onChange={(event) =>
                      setSettings({
                        ...settings,
                        display: {
                          ...settings.display,
                          brightness: Number(event.target.value)
                        }
                      })
                    }
                  />
                </label>
                <label className="field">
                  <span>Text scroll speed</span>
                  <input
                    type="number"
                    min={4}
                    max={30}
                    step={0.2}
                    value={settings.display.scrollSpeed}
                    onChange={(event) =>
                      setSettings({
                        ...settings,
                        display: {
                          ...settings.display,
                          scrollSpeed: Number(event.target.value)
                        }
                      })
                    }
                  />
                </label>
                <label className="field">
                  <span>Grid visibility</span>
                  <input
                    type="number"
                    min={0.1}
                    max={1}
                    step={0.05}
                    value={settings.display.offPixelVisibility}
                    onChange={(event) =>
                      setSettings({
                        ...settings,
                        display: {
                          ...settings.display,
                          offPixelVisibility: Number(event.target.value)
                        }
                      })
                    }
                  />
                </label>
                <label className="field toggle toggle-card">
                  <span>24-hour clock</span>
                  <input
                    type="checkbox"
                    checked={settings.display.use24Hour}
                    onChange={(event) =>
                      setSettings({
                        ...settings,
                        display: {
                          ...settings.display,
                          use24Hour: event.target.checked
                        }
                      })
                    }
                  />
                </label>
              </div>
            </section>

            <section className="settings-group">
              <div className="settings-group-header">
                <h3>Weather</h3>
                <p>Choose units and the active location used by the weather tile.</p>
              </div>
              <div className="field-grid">
                <label className="field">
                  <span>Weather units</span>
                  <select
                    value={settings.weather.units}
                    onChange={(event) =>
                      setSettings({
                        ...settings,
                        weather: {
                          ...settings.weather,
                          units: event.target.value as PixelFluxSettings["weather"]["units"]
                        }
                      })
                    }
                  >
                    <option value="celsius">Celsius</option>
                    <option value="fahrenheit">Fahrenheit</option>
                  </select>
                </label>
                <label className="field field-span">
                  <span>Weather location</span>
                  <input
                    value={settings.weather.locationName}
                    onChange={(event) =>
                      setSettings({
                        ...settings,
                        weather: {
                          ...settings.weather,
                          locationName: event.target.value
                        }
                      })
                    }
                  />
                </label>
              </div>
            </section>

            <section className="settings-group">
              <div className="settings-group-header">
                <h3>Location search</h3>
                <p>Search by city, then apply a result to replace the active weather location.</p>
              </div>
              <div className="field-grid">
                <label className="field field-span">
                  <span>Search location</span>
                  <input
                    value={locationQuery}
                    placeholder="Search by city name"
                    onChange={(event) => setLocationQuery(event.target.value)}
                  />
                </label>
              </div>

              {locationResults.length ? (
                <div className="location-results">
                  {locationResults.map((result) => (
                    <button
                      key={`${result.name}-${result.latitude}`}
                      className="location-chip"
                      type="button"
                      onClick={() =>
                        setSettings({
                          ...settings,
                          weather: {
                            ...settings.weather,
                            locationName: `${result.name}, ${result.country}`,
                            latitude: result.latitude,
                            longitude: result.longitude
                          }
                        })
                      }
                    >
                      {result.name}, {result.country}
                    </button>
                  ))}
                </div>
              ) : (
                <p className="settings-helper">
                  Search results appear here as you type a city or region.
                </p>
              )}
            </section>
          </div>

          <p className="settings-helper settings-footer-note">
            Save after changing display or weather defaults so the preview and active tiles stay in sync.
          </p>
        </section>
      </section>

      <section className="workspace-shell">
        <aside className="workspace-sidebar">
          <section className="panel workspace-panel workspace-panel-compact">
            <div className="panel-header">
              <div>
                <p className="eyebrow">Utilities</p>
                <h2>Backup & transfer</h2>
                <p className="panel-copy">
                  Move tile setups between installs without cached state or payload data.
                </p>
              </div>
            </div>
            <div className="panel-actions">
              <button
                className="secondary"
                type="button"
                onClick={() => void handleExportTileBackup()}
              >
                Export tiles
              </button>
              <button
                className="secondary"
                type="button"
                onClick={() => importBackupInputRef.current?.click()}
              >
                Import tiles
              </button>
              <input
                ref={importBackupInputRef}
                className="visually-hidden"
                type="file"
                accept="application/json,.json"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) {
                    void handleImportTileBackup(file);
                    event.target.value = "";
                  }
                }}
              />
            </div>
            <p className="settings-helper">
              Uploaded ICS files are not included in backups and need re-upload after import.
            </p>
          </section>

          <section className="panel workspace-panel workspace-panel-compact">
            <div className="panel-header">
              <div>
                <p className="eyebrow">Library</p>
                <h2>Add tile</h2>
                <p className="panel-copy">
                  Create a new clock, weather, calendar, HTTP, or n8n-driven tile.
                </p>
              </div>
            </div>
            <div className="app-create-row">
              {definitions.map((definition) => (
                <button
                  key={definition.kind}
                  className="secondary"
                  type="button"
                  onClick={() => void handleCreateApp(definition.kind)}
                >
                  Add {definition.name}
                </button>
              ))}
            </div>
          </section>

          <section className="panel workspace-panel workspace-rotation-panel">
            <div className="panel-header">
              <div>
                <p className="eyebrow">Apps</p>
                <h2>Rotation order</h2>
                <p className="panel-copy">
                  Choose a tile to edit, then move it up or down in the live queue.
                </p>
              </div>
            </div>

            <div className="workspace-summary">
              <span>{orderedApps.length} total tile{orderedApps.length === 1 ? "" : "s"}</span>
              <span>{enabledAppCount} active in rotation</span>
            </div>

            <div className="app-list">
              {orderedApps.map((app, index) => (
                <article
                  key={app.id}
                  className={app.id === selectedAppId ? "app-card selected" : "app-card"}
                  onClick={() => setSelectedAppId(app.id)}
                >
                  <div className="app-card-main">
                    <span className="app-position">{index + 1}</span>
                    <div>
                      <p className="app-title">{app.name}</p>
                      <p className="app-subtitle">{app.kind.replace(/_/g, " ")}</p>
                    </div>
                  </div>
                  <div className="app-card-meta">
                    <span className={`status-pill status-${app.runtime.status}`}>
                      {app.runtime.status}
                    </span>
                    <div className="order-controls">
                      <button
                        className="icon-button"
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          void handleReorder(app.id, -1);
                        }}
                      >
                        ↑
                      </button>
                      <button
                        className="icon-button"
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          void handleReorder(app.id, 1);
                        }}
                      >
                        ↓
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        </aside>

        <div className="workspace-editor-shell">
          <AppEditor
            app={selectedApp}
            definition={selectedDefinition}
            availableIcons={availableIcons}
            onChange={(nextApp) =>
              setApps((current) =>
                current.map((item) => (item.id === nextApp.id ? nextApp : item))
              )
            }
            onSave={(app) => void handleSaveApp(app)}
            onDelete={(app) => void handleDeleteApp(app)}
            onTestHttp={(app) => void handleTestHttp(app)}
            onTestWebhook={(app) => void handleTestWebhook(app)}
            onUploadCalendarFile={(app, file) => void handleUploadCalendarIcs(app, file)}
          />
        </div>
      </section>

      {iconPreviewOpen ? (
        <div
          className="modal-backdrop"
          onClick={() => setIconPreviewOpen(false)}
          role="presentation"
        >
          <section
            className="modal-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="icon-preview-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="panel-header">
              <div>
                <p className="eyebrow">Webhook icons</p>
                <h2 id="icon-preview-title">Icon preview</h2>
              </div>
              <button
                className="secondary"
                type="button"
                onClick={() => setIconPreviewOpen(false)}
              >
                Close
              </button>
            </div>
            <div className="field-grid">
              <label className="field field-span">
                <span>Icon</span>
                <select
                  value={selectedPreviewIcon?.id ?? ""}
                  onChange={(event) => setSelectedPreviewIconId(event.target.value)}
                >
                  {availableIcons.map((icon) => (
                    <option key={icon.id} value={icon.id}>
                      {icon.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="modal-preview-shell">
              <DisplayPlayer
                key={selectedPreviewIcon?.id ?? "icon-preview"}
                preview={iconPreviewPayload}
                pixelSize={10}
                scaleMode="fixed"
                showMeta={false}
                showLabel={false}
              />
            </div>
            <div className="callout">
              <span>Webhook name: {selectedPreviewIcon?.id ?? "n/a"}</span>
            </div>
          </section>
        </div>
      ) : null}
    </main>
  );
}
