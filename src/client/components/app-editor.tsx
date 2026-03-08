import type { AppDefinition, AppInstance, IconCatalogItem } from "../../shared/types";

interface AppEditorProps {
  app: AppInstance | null;
  definition?: AppDefinition;
  availableIcons: IconCatalogItem[];
  onChange: (app: AppInstance) => void;
  onSave: (app: AppInstance) => void;
  onDelete: (app: AppInstance) => void;
  onTestHttp: (app: AppInstance) => void;
  onTestWebhook: (app: AppInstance) => void;
  onUploadCalendarFile: (app: AppInstance, file: File) => void;
}

function toNumber(value: string): number {
  const next = Number(value);
  return Number.isFinite(next) ? next : 0;
}

export function AppEditor({
  app,
  definition,
  availableIcons,
  onChange,
  onSave,
  onDelete,
  onTestHttp,
  onTestWebhook,
  onUploadCalendarFile
}: AppEditorProps) {
  if (!app || !definition) {
    return (
      <section className="panel app-editor empty-panel">
        <h2>App Editor</h2>
        <p>Select an app from the list or add a new one.</p>
      </section>
    );
  }

  return (
    <section className="panel app-editor">
      <div className="panel-header">
        <div>
          <p className="eyebrow">{definition.name}</p>
          <h2>{app.name}</h2>
        </div>
        <span className={`status-pill status-${app.runtime.status}`}>
          {app.runtime.status}
        </span>
      </div>

      <div className="field-grid">
        <label className="field">
          <span>Name</span>
          <input
            value={app.name}
            onChange={(event) => onChange({ ...app, name: event.target.value })}
          />
        </label>

        <label className="field">
          <span>Duration (ms)</span>
          <input
            type="number"
            min={1000}
            step={500}
            value={app.durationMs}
            onChange={(event) =>
              onChange({ ...app, durationMs: toNumber(event.target.value) })
            }
          />
        </label>

        <label className="field toggle">
          <span>Enabled</span>
          <input
            type="checkbox"
            checked={app.enabled}
            onChange={(event) => onChange({ ...app, enabled: event.target.checked })}
          />
        </label>
      </div>

      {definition.configSchema.length ? (
        <div className="field-grid">
          {definition.configSchema.map((field) => {
            const value = app.config[field.key];

            if (field.type === "select") {
              return (
                <label className="field" key={field.key}>
                  <span>{field.label}</span>
                  <select
                    value={String(value ?? "")}
                    onChange={(event) =>
                      onChange({
                        ...app,
                        config: {
                          ...app.config,
                          [field.key]: event.target.value
                        }
                      })
                    }
                  >
                    {(field.options ?? []).map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>
              );
            }

            if (field.type === "textarea") {
              return (
                <label className="field field-span" key={field.key}>
                  <span>{field.label}</span>
                  <textarea
                    value={String(value ?? "")}
                    placeholder={field.placeholder}
                    onChange={(event) =>
                      onChange({
                        ...app,
                        config: {
                          ...app.config,
                          [field.key]: event.target.value
                        }
                      })
                    }
                  />
                </label>
              );
            }

            return (
              <label className="field" key={field.key}>
                <span>{field.label}</span>
                <input
                  type={
                    field.type === "password"
                      ? "password"
                      : field.type === "number"
                        ? "number"
                        : "text"
                  }
                  value={String(value ?? "")}
                  placeholder={field.placeholder}
                  min={field.min}
                  max={field.max}
                  step={field.step}
                  onChange={(event) =>
                    onChange({
                      ...app,
                      config: {
                        ...app.config,
                        [field.key]:
                          field.type === "number"
                            ? toNumber(event.target.value)
                            : event.target.value
                      }
                    })
                  }
                />
                {field.help ? <small>{field.help}</small> : null}
              </label>
            );
          })}
        </div>
      ) : null}

      {app.kind === "calendar" ? (
        <div className="callout">
          <strong>Calendar input</strong>
          <span>
            Use either a private ICS URL or upload a local `.ics` file. The selected
            source mode decides which one PixelFlux reads.
          </span>
          {app.config.uploadedFileName ? (
            <span>Current upload: {String(app.config.uploadedFileName)}</span>
          ) : null}
          <label className="file-upload">
            <span>Upload ICS file</span>
            <input
              type="file"
              accept=".ics,text/calendar"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) {
                  onUploadCalendarFile(app, file);
                  event.target.value = "";
                }
              }}
            />
          </label>
        </div>
      ) : null}

      {app.kind === "webhook_metric" ? (
        <div className="callout">
          <strong>n8n webhook contract</strong>
          <span>PixelFlux sends a POST with the `action` header and expects JSON shaped like:</span>
          <code>{'{"icon":"check","data":"42"}'}</code>
          {app.config.url ? <code>{String(app.config.url)}</code> : null}
          <span>
            Available icons: {availableIcons.map((icon) => icon.id).join(", ")}
          </span>
          <span>Use the Preview icons button in settings to inspect how each icon renders.</span>
        </div>
      ) : null}

      <div className="callout">
        <strong>Source status</strong>
        <span>{app.runtime.message ?? "Source healthy or waiting for first payload."}</span>
        {app.runtime.lastSuccessAt ? (
          <span>Last success: {new Date(app.runtime.lastSuccessAt).toLocaleString()}</span>
        ) : null}
        {app.runtime.lastErrorAt ? (
          <span>Last error: {new Date(app.runtime.lastErrorAt).toLocaleString()}</span>
        ) : null}
      </div>

      <div className="editor-actions">
        {app.kind === "http_metric" ? (
          <button className="secondary" type="button" onClick={() => onTestHttp(app)}>
            Test HTTP source
          </button>
        ) : null}
        {app.kind === "webhook_metric" ? (
          <button
            className="secondary"
            type="button"
            onClick={() => onTestWebhook(app)}
          >
            Test webhook source
          </button>
        ) : null}
        <button className="secondary danger" type="button" onClick={() => onDelete(app)}>
          Delete
        </button>
        <button className="primary" type="button" onClick={() => onSave(app)}>
          Save app
        </button>
      </div>
    </section>
  );
}
