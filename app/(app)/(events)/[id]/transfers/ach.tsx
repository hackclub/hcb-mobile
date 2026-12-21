import AchTransferScreen from "@/components/organizations/transfer/AchTransfer";
import OrganizationFormPage from "@/components/organizations/transfer/OrganizationFormPage";

export default function AchTransferPage() {
  return (
    <OrganizationFormPage>
      {(organization) => <AchTransferScreen organization={organization} />}
    </OrganizationFormPage>
  );
}
