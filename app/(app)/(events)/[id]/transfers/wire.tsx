import OrganizationFormPage from "@/components/organizations/transfer/OrganizationFormPage";
import WireTransferScreen from "@/components/organizations/transfer/WireTransfer";

export default function WireTransferPage() {
  return (
    <OrganizationFormPage>
      {(organization) => <WireTransferScreen organization={organization} />}
    </OrganizationFormPage>
  );
}
