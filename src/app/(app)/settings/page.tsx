import { ExportPanel } from "./export-panel";

export default function SettingsPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-page-title">Settings</h1>
        <p className="text-muted-foreground">Data export and account preferences.</p>
      </div>
      <ExportPanel />
    </div>
  );
}
