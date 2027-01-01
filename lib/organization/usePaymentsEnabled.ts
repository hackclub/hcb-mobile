import { OrganizationExpanded } from "@/lib/types/Organization";
import { useOfflineSWR } from "@/lib/useOfflineSWR";

export function paymentsEnabledKey(id: string) {
  return `organizations/${id}?expand=payments_enabled`;
}

/**
 * Whether the organization sends money through Payments. HCB is turning it on
 * one organization at a time: the ones that have it can't send ACH transfers,
 * checks or wires directly any more, and the ones that don't can't use Payments.
 *
 * `undefined` until HCB has answered. Never guess from that, because the wrong
 * form can only fail.
 */
export function usePaymentsEnabled(id: string | undefined) {
  const {
    data: organization,
    isLoading,
    error,
    mutate,
  } = useOfflineSWR<OrganizationExpanded>(id ? paymentsEnabledKey(id) : null);

  return {
    organization,
    paymentsEnabled: organization && organization.payments_enabled === true,
    isLoading,
    error,
    mutate,
  };
}
