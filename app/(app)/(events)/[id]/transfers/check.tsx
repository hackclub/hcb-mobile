import CheckTransferScreen from "@/components/organizations/transfer/CheckTransfer";
import OrganizationFormPage from "@/components/organizations/transfer/OrganizationFormPage";

export default function CheckTransferPage() {
  return (
    <OrganizationFormPage>
      {(organization) => <CheckTransferScreen organization={organization} />}
    </OrganizationFormPage>
  );
}
