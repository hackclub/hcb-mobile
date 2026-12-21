import DisbursementScreen from "@/components/organizations/transfer/Disbursement";
import OrganizationFormPage from "@/components/organizations/transfer/OrganizationFormPage";

export default function HcbTransferPage() {
  return (
    <OrganizationFormPage>
      {(organization) => <DisbursementScreen organization={organization} />}
    </OrganizationFormPage>
  );
}
