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
import { addPolicyAction } from "./actions";
import { INSURANCE_TYPES, INSURANCE_TYPE_LABELS, type InsuranceType } from "@/server/domain/insurance";

export function AddPolicyDialog() {
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  async function handleSubmit(formData: FormData) {
    setSubmitting(true);
    await addPolicyAction(formData);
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
            Add policy
          </Button>
        }
      />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add an insurance policy</DialogTitle>
        </DialogHeader>
        <form ref={formRef} action={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="policy-type">Type</Label>
            <Select name="type" defaultValue="health" required>
              <SelectTrigger id="policy-type" className="w-full">
                <SelectValue>
                  {(value: InsuranceType) => INSURANCE_TYPE_LABELS[value]}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {INSURANCE_TYPES.map((type) => (
                  <SelectItem key={type} value={type}>
                    {INSURANCE_TYPE_LABELS[type]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="policy-provider">Provider</Label>
            <Input id="policy-provider" name="provider" placeholder="HDFC Ergo" required />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="policy-cover">Cover amount (₹)</Label>
              <Input id="policy-cover" name="coverAmountRupees" type="number" step="0.01" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="policy-premium">Premium (₹)</Label>
              <Input id="policy-premium" name="premiumAmountRupees" type="number" step="0.01" required />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="policy-frequency">Premium frequency</Label>
            <Select name="premiumFrequency" defaultValue="yearly" required>
              <SelectTrigger id="policy-frequency" className="w-full">
                <SelectValue>
                  {(value: string) => (value === "monthly" ? "Monthly" : "Yearly")}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="monthly">Monthly</SelectItem>
                <SelectItem value="yearly">Yearly</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="policy-number">Policy number (optional, encrypted)</Label>
            <Input id="policy-number" name="policyNumber" placeholder="POL-123456" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="policy-expiry">Expiry date (optional)</Label>
            <Input id="policy-expiry" name="expiryDate" type="date" />
          </div>
          <DialogFooter>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Adding…" : "Add policy"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
