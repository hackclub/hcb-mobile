import OrganizationFormPage from "@/components/organizations/transfer/OrganizationFormPage";
import NewPaymentForm from "@/components/payments/NewPaymentForm";

export default function NewPaymentPage() {
  return (
    <OrganizationFormPage>
      {(organization) => <NewPaymentForm organization={organization} />}
    </OrganizationFormPage>
  );
}
