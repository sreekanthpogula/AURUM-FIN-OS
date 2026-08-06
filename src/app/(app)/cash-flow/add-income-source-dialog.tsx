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
import { addIncomeSourceAction } from "./actions";
import { INCOME_TYPES, INCOME_TYPE_LABELS, type IncomeType } from "@/server/domain/income";

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export function AddIncomeSourceDialog() {
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  async function handleSubmit(formData: FormData) {
    setSubmitting(true);
    await addIncomeSourceAction(formData);
    setSubmitting(false);
    setOpen(false);
    formRef.current?.reset();
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button variant="outline">
            <Plus className="size-4" />
            Add income source
          </Button>
        }
      />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add an income source</DialogTitle>
        </DialogHeader>
        <form ref={formRef} action={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="income-name">Name</Label>
            <Input id="income-name" name="name" placeholder="Primary salary" required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="income-type">Type</Label>
            <Select name="type" defaultValue="salary" required>
              <SelectTrigger id="income-type" className="w-full">
                <SelectValue>
                  {(value: IncomeType) => INCOME_TYPE_LABELS[value]}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {INCOME_TYPES.map((type) => (
                  <SelectItem key={type} value={type}>
                    {INCOME_TYPE_LABELS[type]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="income-frequency">Frequency</Label>
            <Select name="frequency" defaultValue="monthly" required>
              <SelectTrigger id="income-frequency" className="w-full">
                <SelectValue>
                  {(value: string) =>
                    value === "monthly" ? "Monthly" : value === "yearly" ? "Yearly" : "One-time"
                  }
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="monthly">Monthly</SelectItem>
                <SelectItem value="yearly">Yearly</SelectItem>
                <SelectItem value="one_time">One-time</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="income-amount">Amount per occurrence (₹)</Label>
            <Input id="income-amount" name="amountRupees" type="number" step="0.01" required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="income-start">Start date</Label>
            <Input
              id="income-start"
              name="startDate"
              type="date"
              defaultValue={todayIsoDate()}
              required
            />
          </div>
          <DialogFooter>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Adding…" : "Add income source"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
