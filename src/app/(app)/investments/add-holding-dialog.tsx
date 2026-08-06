"use client";

import { useRef, useState } from "react";
import { Plus } from "lucide-react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { addHoldingAction } from "./actions";
import type { Account } from "@/server/domain/account";

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export function AddHoldingDialog({ accounts }: { accounts: Account[] }) {
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  async function handleSubmit(formData: FormData) {
    setSubmitting(true);
    await addHoldingAction(formData);
    setSubmitting(false);
    setOpen(false);
    formRef.current?.reset();
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button>
            <Plus className="size-4" />
            Add holding
          </Button>
        }
      />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add a holding</DialogTitle>
        </DialogHeader>
        <form ref={formRef} action={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="holding-account">Account</Label>
            <Select name="accountId" required>
              <SelectTrigger id="holding-account" className="w-full">
                <SelectValue placeholder="Which account holds this?" />
              </SelectTrigger>
              <SelectContent>
                {accounts.map((account) => (
                  <SelectItem key={account.id} value={account.id}>
                    {account.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="holding-name">Fund / stock name</Label>
            <Input id="holding-name" name="name" placeholder="Nifty 50 Index Fund" required />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="holding-units">Units</Label>
              <Input id="holding-units" name="units" type="number" step="0.000001" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="holding-purchase-date">Purchase date</Label>
              <Input
                id="holding-purchase-date"
                name="purchaseDate"
                type="date"
                defaultValue={todayIsoDate()}
                required
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="holding-avg-cost">Avg cost / unit (₹)</Label>
              <Input
                id="holding-avg-cost"
                name="avgCostPerUnitRupees"
                type="number"
                step="0.01"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="holding-nav">Current NAV / price (₹)</Label>
              <Input
                id="holding-nav"
                name="currentNavRupees"
                type="number"
                step="0.01"
                required
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Adding…" : "Add holding"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
