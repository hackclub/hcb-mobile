export const BASE = process.env.EXPO_PUBLIC_API_BASE.replace("/api/v4", "");

export const shareUrl = {
  org: (slug: string) => `${BASE}/${slug}`,
  transaction: (id: string) => `${BASE}/hcb/${id.slice(4)}`,
  card: (id: string) => `${BASE}/stripe_cards/${id.slice(4)}`,
  cardGrant: (id: string) => `${BASE}/grants/${id.slice(4)}`,
  cardGrantPreAuth: (id: string) =>
    `${BASE}/grants/${id.slice(4)}/pre_authorizations`,
  checkDeposit: (orgSlug: string, id: string) =>
    `${BASE}/${orgSlug}/check-deposits/${id.slice(4)}`,
  invoice: (id: string) => `${BASE}/invoices/${id.slice(4)}`,
  invite: (slugOrId: string) => `${BASE}/invites/${slugOrId}`,
  donations: (orgSlug: string) => `${BASE}/donations/start/${orgSlug}`,
  donation: (id: string) => `${BASE}/donations/${id.slice(4)}`,
  payment: (id: string) => `${BASE}/payments/${id.slice(4)}`,
  newPayment: (
    orgSlug: string,
    prefill: { payeeId?: string; amountCents?: number; purpose?: string } = {},
  ) => {
    const query = [
      prefill.payeeId && `payee_id=${prefill.payeeId.slice(4)}`,
      prefill.amountCents && `amount_cents=${prefill.amountCents}`,
      prefill.purpose && `purpose=${encodeURIComponent(prefill.purpose)}`,
    ].filter(Boolean);
    const url = `${BASE}/${orgSlug}/payments/new`;
    return query.length ? `${url}?${query.join("&")}` : url;
  },
  wiseTransfer: (orgSlug: string) => `${BASE}/${orgSlug}/wise_transfers/new`,
  reimbursement: (orgSlug: string, id: string) =>
    `${BASE}/${orgSlug}/reimbursement/reports/${id.slice(4)}`,
};
