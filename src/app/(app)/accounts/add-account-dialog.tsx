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
import { addAccountAction } from "./actions";
import { ACCOUNT_TYPES, type AccountType } from "@/server/domain/account";

const ACCOUNT_TYPE_LABELS: Record<AccountType, string> = {
  cash: "Cash",
  bank: "Bank Account",
  mutual_fund: "Mutual Fund",
  stock: "Stock",
  gold: "Gold",
  epf: "EPF",
  nps: "NPS",
  ppf: "PPF",
  real_estate: "Real Estate",
  crypto: "Crypto",
  loan: "Loan",
  credit_card: "Credit Card",
};

export function AddAccountDialog() {
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  async function handleSubmit(formData: FormData) {
    setSubmitting(true);
    await addAccountAction(formData);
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
            Add account
          </Button>
        }
      />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add an account</DialogTitle>
        </DialogHeader>
        <form ref={formRef} action={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Name</Label>
            <Input id="name" name="name" placeholder="HDFC Savings" required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="type">Type</Label>
            <Select name="type" defaultValue="bank" required>
              <SelectTrigger id="type" className="w-full">
                <SelectValue>
                  {(value: AccountType) => ACCOUNT_TYPE_LABELS[value]}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {ACCOUNT_TYPES.map((type) => (
                  <SelectItem key={type} value={type}>
                    {ACCOUNT_TYPE_LABELS[type]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="balanceRupees">Current balance (₹)</Label>
            <Input
              id="balanceRupees"
              name="balanceRupees"
              type="number"
              step="0.01"
              placeholder="150000"
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="institution">Institution (optional)</Label>
            <Input id="institution" name="institution" placeholder="HDFC Bank" />
          </div>
          <DialogFooter>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Adding…" : "Add account"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
