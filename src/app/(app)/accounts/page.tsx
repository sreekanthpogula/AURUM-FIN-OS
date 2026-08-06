import { auth } from "@/auth";
import { AccountsService } from "@/server/application/accounts";
import { DrizzleAccountRepository } from "@/server/infrastructure/db/account-repository";
import { AddAccountDialog } from "./add-account-dialog";
import { AccountList } from "./account-list";

export default async function AccountsPage() {
  const session = await auth();
  const userId = session!.user.id;

  const accountsService = new AccountsService(new DrizzleAccountRepository());
  const accounts = await accountsService.listAccounts(userId);
  const activeAccounts = accounts.filter((account) => !account.isArchived);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-page-title">Net Worth & Accounts</h1>
          <p className="text-muted-foreground">
            Every account you hold — cash, bank, investments, EPF, loans.
          </p>
        </div>
        <AddAccountDialog />
      </div>

      {activeAccounts.length === 0 ? (
        <p className="text-muted-foreground">
          No accounts yet. Add your first one to see it reflected on the
          dashboard.
        </p>
      ) : (
        <AccountList accounts={activeAccounts} />
      )}
    </div>
  );
}
