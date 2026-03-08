import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { DisplayPage } from "./routes/display-page";
import { SettingsPage } from "./routes/settings-page";

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/settings" replace />} />
        <Route path="/display" element={<DisplayPage />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Routes>
    </BrowserRouter>
  );
}
