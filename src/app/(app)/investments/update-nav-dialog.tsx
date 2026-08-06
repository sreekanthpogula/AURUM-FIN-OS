"use client";

import { useRef, useState } from "react";
import { RefreshCw } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { minorUnitsToRupees } from "@/server/domain/money";
import { updateNavAction } from "./actions";

export function UpdateNavDialog({
  holdingId,
  holdingName,
  currentNav,
}: {
  holdingId: string;
  holdingName: string;
  currentNav: number;
}) {
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  async function handleSubmit(formData: FormData) {
    setSubmitting(true);
    await updateNavAction(formData);
    setSubmitting(false);
    setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button size="icon" variant="ghost" aria-label={`Update NAV for ${holdingName}`}>
            <RefreshCw className="size-4" />
          </Button>
        }
      />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Update NAV — {holdingName}</DialogTitle>
        </DialogHeader>
        <form ref={formRef} action={handleSubmit} className="space-y-4">
          <input type="hidden" name="holdingId" value={holdingId} />
          <div className="space-y-2">
            <Label htmlFor="new-nav">Current NAV / price (₹)</Label>
            <Input
              key={currentNav}
              id="new-nav"
              name="currentNavRupees"
              type="number"
              step="0.01"
              defaultValue={minorUnitsToRupees(currentNav)}
              required
            />
          </div>
          <DialogFooter>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Updating…" : "Update"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
