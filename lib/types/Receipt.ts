import HcbApiObject from "./HcbApiObject";
import { TransactionCardCharge } from "./Transaction";
import User from "./User";

export default interface Receipt extends HcbApiObject<"rct"> {
  id: `${"rct"}_${string}`;
  url: string;
  created_at: string;
  preview_url?: string;
  filename: string;
  uploader?: User;
  /**
   * The charge HCB thinks a receipt in the bin belongs to. Missing on servers
   * that can't suggest or attach receipts, and when it's expanded below.
   */
  suggested_transaction_id?: string | null;
  suggested_transaction?: TransactionCardCharge | null;
}

export type ReceiptWithSuggestion = Receipt & {
  suggested_transaction: TransactionCardCharge;
};
