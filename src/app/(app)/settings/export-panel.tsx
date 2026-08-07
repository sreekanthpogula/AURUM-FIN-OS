"use client";

import { useState } from "react";
import { Download, Lock } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

async function downloadResponse(response: Response, fallbackName: string) {
  const disposition = response.headers.get("Content-Disposition") ?? "";
  const match = disposition.match(/filename="([^"]+)"/);
  const filename = match?.[1] ?? fallbackName;

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function ExportPanel() {
  const [passphrase, setPassphrase] = useState("");
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleExport(encrypted: boolean) {
    setError(null);
    if (encrypted && passphrase.length < 8) {
      setError("Passphrase must be at least 8 characters.");
      return;
    }
    setDownloading(true);
    try {
      const response = await fetch("/api/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(encrypted ? { passphrase } : {}),
      });
      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(body.error ?? "Export failed");
      }
      await downloadResponse(response, encrypted ? "aurumos-export.enc" : "aurumos-export.json");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Export failed");
    } finally {
      setDownloading(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-section-heading">Export Your Data</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">
          Download everything AurumOS has for your account — accounts,
          transactions, holdings, goals, insurance policies (including
          plaintext policy numbers, since this is your own explicit
          export), and documents.
        </p>

        <Button
          variant="outline"
          onClick={() => handleExport(false)}
          disabled={downloading}
          className="w-full sm:w-auto"
        >
          <Download className="size-4" />
          {downloading ? "Preparing…" : "Download as JSON"}
        </Button>

        <div className="space-y-2 border-t border-border pt-4">
          <Label htmlFor="export-passphrase">Or encrypt it with a passphrase (AES-256-GCM)</Label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              id="export-passphrase"
              type="password"
              placeholder="At least 8 characters"
              value={passphrase}
              onChange={(e) => setPassphrase(e.target.value)}
              className="sm:max-w-xs"
            />
            <Button onClick={() => handleExport(true)} disabled={downloading}>
              <Lock className="size-4" />
              {downloading ? "Preparing…" : "Download encrypted"}
            </Button>
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <p className="text-xs text-muted-foreground">
            Nothing is stored — if you lose the passphrase, the file can&apos;t be
            recovered. Decrypt later with Node.js:
          </p>
          <pre className="overflow-x-auto rounded-lg bg-muted p-3 text-xs">
{`const fs = require("fs");
const crypto = require("crypto");
const buf = fs.readFileSync("aurumos-export.enc");
const salt = buf.subarray(0, 16), iv = buf.subarray(16, 28);
const tag = buf.subarray(28, 44), data = buf.subarray(44);
const key = crypto.scryptSync("<your passphrase>", salt, 32);
const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
decipher.setAuthTag(tag);
console.log(Buffer.concat([decipher.update(data), decipher.final()]).toString());`}
          </pre>
        </div>
      </CardContent>
    </Card>
  );
}
