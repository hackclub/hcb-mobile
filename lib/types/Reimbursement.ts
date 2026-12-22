import Organization from "./Organization";
import User from "./User";

import { palette } from "@/styles/theme";

// The reimbursement API serializes embedded users with `full_name`
// (see Receipt.uploader) while expand=user yields the standard `name`.
export type ReimbursementUser = User & { full_name?: string };

export interface ReimbursementReport {
  id: string;
  name: string;
  created_at: string;
  status:
    | "draft"
    | "submitted"
    | "reimbursement_requested"
    | "reimbursement_approved"
    | "reimbursed"
    | "rejected"
    | "reversed";
  currency: string;
  amount_cents: number;
  maximum_amount_cents: number | null;
  submitted_at: string | null;
  reimbursement_requested_at: string | null;
  reimbursement_approved_at: string | null;
  reimbursed_at: string | null;
  rejected_at: string | null;
  user: ReimbursementUser | string;
  reviewer: ReimbursementUser | string | null;
  organization: Organization | string;
}

export interface Receipt {
  id: string;
  url: string;
  preview_url: string;
  filename: string;
  uploader: { id: string; full_name: string } | null;
}

export interface ReimbursementExpense {
  id: string;
  memo: string | null;
  description: string | null;
  category: string | null;
  expense_type: "standard" | "mileage" | "fee";
  amount_cents: number;
  value: number;
  status: "pending" | "approved";
  approved_at: string | null;
}

export const EXPENSE_CATEGORIES = [
  "Advertising / Marketing",
  "Customs Fees",
  "Dues & Subscriptions",
  "Equipment & Furniture",
  "Food & Entertainment",
  "Gifts",
  "Janitorial & Maintenance",
  "Mileage",
  "Office Supplies",
  "Postage & Shipping",
  "Prizes",
  "Project Supplies",
  "Software",
  "Taxes & Licenses",
  "Technical Infrastructure",
  "Training",
  "Travel",
] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export function reportStatusText(
  status: ReimbursementReport["status"],
): string {
  switch (status) {
    case "draft":
      return "Draft";
    case "submitted":
      return "Review requested";
    case "reimbursement_requested":
      return "Processing";
    case "reimbursement_approved":
      return "In transit";
    case "reimbursed":
      return "Reimbursed";
    case "rejected":
      return "Rejected";
    case "reversed":
      return "Canceled";
  }
}

export function reportStatusColor(
  status: ReimbursementReport["status"],
): string {
  switch (status) {
    case "draft":
      return palette.muted;
    case "submitted":
      return palette.info;
    case "reimbursement_requested":
      return palette.purple;
    case "reimbursement_approved":
    case "reimbursed":
      return palette.success;
    case "rejected":
      return palette.red;
    case "reversed":
      return palette.orange;
  }
}

/** Key of an organization's report list, shared so that refreshes match it. */
export const reimbursementReportsKey = (organizationId: string) =>
  `reimbursement_reports?organization_id=${organizationId}&expand=user`;
