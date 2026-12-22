import type { ColumnType, Generated } from "kysely";
import type { PartyDatabase } from "@sharadox/party-web-library/party-database/type";
import type { FileDatabase } from "@sharadox/file-web-library/file-database/type";
import type { WorkDatabase } from "@sharadox/work-web-library/work-database/type";
import type { StockDatabase } from "@sharadox/stock-web-library/stock-database/type";
import type { PaymentDatabase } from "@sharadox/payment-web-library/payment-database/type";
import type { InvoiceDatabase } from "@sharadox/invoice-web-library/invoice-database/type";
import type { ReferralDatabase } from "@sharadox/referral-web-library/referral-database/type";
import type { ScheduleDatabase } from "@sharadox/schedule-web-library/schedule-database/type";
import type { LeadDatabase } from "@sharadox/lead-web-library/lead-database/type";
import type { ReminderDatabase } from "@sharadox/reminder-web-library/reminder-database/type";

/** The four audit columns every table has, kept by the audit trigger. */
export interface AuditColumns {
  created_at: ColumnType<Date, Date | string | undefined, never>;
  created_by: ColumnType<string | null, string | null | undefined, never>;
  last_updated_at: ColumnType<Date | null, never, never>;
  last_updated_by: ColumnType<string | null, never, never>;
}

/** A row's own id (a UUIDv7 the database makes unless given) and its audit columns. */
export interface Row extends AuditColumns {
  id: Generated<string>;
}

/** A work type the configuration declares (`upholstery`). */
export interface WorkTypeTable extends Row {
  identifier: string;
}
/** A task type a work type groups. */
export interface WorkTypeTaskTypeTable extends Row {
  work_type_id: string;
  task_type_id: string;
}
/** A work type of a staff member. */
export interface WorkTypeStaffMemberTable extends Row {
  work_type_id: string;
  staff_member_id: string;
}
export interface RoleLinkTable extends Row {
  role_id: string;
  identifier: string;
}
export interface PaymentScheduleStepTable extends Row {
  key: string;
  basis_points: number;
  position: number;
}
export interface PaymentScheduleStepMarkTable extends Row {
  payment_schedule_step_id: string;
}
export interface ConfigurationRowTable extends Row {
  table_name: string;
  row_id: string;
}
export interface DocumentLinkTable extends Row {
  token_hash: string;
  expires_at: ColumnType<Date, Date | string, Date | string>;
}
export interface DocumentLinkQuotationTable extends Row {
  document_link_id: string;
  quotation_id: string;
}
export interface DocumentLinkPaymentRequestTable extends Row {
  document_link_id: string;
  payment_request_id: string;
}
export interface DocumentLinkApprovalTable extends Row {
  document_link_id: string;
  approval_id: string;
}
export interface DocumentLinkAppointmentTable extends Row {
  document_link_id: string;
  appointment_id: string;
}
/** A material an item type usually needs, at its place in the type's list. */
export interface ItemTypeMaterialTable extends Row {
  item_type_id: string;
  position: number;
}
/** Presence: the item type's material is required. */
export interface ItemTypeMaterialRequiredTable extends Row {
  item_type_material_id: string;
}
/** Presence: the catalogue item (by SKU) the item type's material is. */
export interface ItemTypeMaterialStockItemTable extends Row {
  item_type_material_id: string;
  sku: string;
}
export interface TaskBlockedSeenTable extends Row {
  task_id: string;
}
/** A message of the outbox (`PlatformMessage`): written with its change, sent after the commit. */
export interface MessageTable extends Row {
  identifier: string;
  subject_id: string;
}
/** A message's audience, or that it was sent: the message's id alone. */
export interface MessageMarkTable extends Row {
  message_id: string;
}
export interface MessageJobTable extends Row {
  message_id: string;
  job_id: string;
}
/** One attempt to send a message that failed, and why. */
export interface MessageSendFailedTable extends Row {
  message_id: string;
  error_text: string;
}
export interface PartyChoiceTable extends Row {
  account_id: string;
}
export interface PartyChoicePartyTable extends Row {
  party_choice_id: string;
  party_id: string;
}
export interface JobPaymentRequestTable extends Row {
  job_id: string;
  payment_request_id: string;
}
export interface JobInvoiceTable extends Row {
  job_id: string;
  invoice_id: string;
}
/** The credit note a refund made. */
export interface RefundInvoiceTable extends Row {
  refund_id: string;
  invoice_id: string;
}
export interface PaymentInvoiceTable extends Row {
  payment_id: string;
  invoice_id: string;
}
export interface JobReferralTable extends Row {
  job_id: string;
  referral_code_id: string;
}
export interface JobReferralMarkTable extends Row {
  job_referral_id: string;
}
export interface JobCommissionTable extends Row {
  job_id: string;
  commission_id: string;
}
export interface DiscountReferralTable extends Row {
  discount_id: string;
  job_referral_id: string;
}
export interface ItemSupplierOrderLineTable extends Row {
  item_id: string;
  supplier_order_line_id: string;
}
export interface ItemStockReservationTable extends Row {
  item_id: string;
  stock_reservation_id: string;
}
export interface TaskMaterialTable extends Row {
  task_id: string;
  stock_item_id: string;
  /** `numeric(12, 3)`: read as text, written as a number or text. */
  quantity: ColumnType<string, number | string, number | string>;
}
export interface TaskMaterialLineTable extends Row {
  task_material_id: string;
  supplier_order_line_id: string;
}
export interface TaskStockMovementTable extends Row {
  task_id: string;
  stock_movement_id: string;
}
export interface ItemLocationTable extends Row {
  item_id: string;
  storage_location_id: string;
}
export interface TaskAppointmentTable extends Row {
  task_id: string;
  appointment_id: string;
}
export interface FileJobTable extends Row {
  file_id: string;
  job_id: string;
}
export interface FileItemTable extends Row {
  file_id: string;
  item_id: string;
}
export interface FileTaskTable extends Row {
  file_id: string;
  task_id: string;
}
export interface FileApprovalTable extends Row {
  file_id: string;
  approval_id: string;
}
export interface FileSupplierOrderTable extends Row {
  file_id: string;
  supplier_order_id: string;
}
export interface FilePartyTable extends Row {
  file_id: string;
  party_id: string;
}
export interface FileStaffOnlyTable extends Row {
  file_id: string;
}

/** The platform's own tables (configuration it keeps, document links, party choices and every link table). */
export interface PlatformOwnDatabase {
  role_link: RoleLinkTable;
  work_type: WorkTypeTable;
  work_type_task_type: WorkTypeTaskTypeTable;
  work_type_staff_member: WorkTypeStaffMemberTable;
  payment_schedule_step: PaymentScheduleStepTable;
  payment_schedule_step_at_acceptance: PaymentScheduleStepMarkTable;
  payment_schedule_step_before_delivery: PaymentScheduleStepMarkTable;
  payment_schedule_step_on_delivery: PaymentScheduleStepMarkTable;
  payment_schedule_step_gate_start: PaymentScheduleStepMarkTable;
  payment_schedule_step_gate_delivery: PaymentScheduleStepMarkTable;
  configuration_retired: ConfigurationRowTable;
  configuration_edited: ConfigurationRowTable;
  document_link: DocumentLinkTable;
  document_link_quotation: DocumentLinkQuotationTable;
  document_link_payment_request: DocumentLinkPaymentRequestTable;
  document_link_approval: DocumentLinkApprovalTable;
  document_link_appointment: DocumentLinkAppointmentTable;
  party_choice: PartyChoiceTable;
  task_blocked_seen: TaskBlockedSeenTable;
  message: MessageTable;
  message_client: MessageMarkTable;
  message_referrer: MessageMarkTable;
  message_staff: MessageMarkTable;
  message_job: MessageJobTable;
  message_sent: MessageMarkTable;
  message_send_failed: MessageSendFailedTable;
  item_type_material: ItemTypeMaterialTable;
  item_type_material_required: ItemTypeMaterialRequiredTable;
  item_type_material_stock_item: ItemTypeMaterialStockItemTable;
  party_choice_party: PartyChoicePartyTable;
  job_payment_request: JobPaymentRequestTable;
  job_invoice: JobInvoiceTable;
  payment_invoice: PaymentInvoiceTable;
  refund_invoice: RefundInvoiceTable;
  job_referral: JobReferralTable;
  job_referral_link: JobReferralMarkTable;
  job_referral_coupon: JobReferralMarkTable;
  job_referral_manual: JobReferralMarkTable;
  job_commission: JobCommissionTable;
  discount_referral: DiscountReferralTable;
  item_supplier_order_line: ItemSupplierOrderLineTable;
  item_stock_reservation: ItemStockReservationTable;
  task_material: TaskMaterialTable;
  task_material_line: TaskMaterialLineTable;
  task_stock_movement: TaskStockMovementTable;
  item_location: ItemLocationTable;
  task_appointment: TaskAppointmentTable;
  file_job: FileJobTable;
  file_item: FileItemTable;
  file_task: FileTaskTable;
  file_approval: FileApprovalTable;
  file_supplier_order: FileSupplierOrderTable;
  file_party: FilePartyTable;
  file_staff_only: FileStaffOnlyTable;
}

/** Every table of the platform's schema: each domain library's and the platform's own. */
export type PlatformDatabase = PartyDatabase &
  FileDatabase &
  WorkDatabase &
  StockDatabase &
  PaymentDatabase &
  InvoiceDatabase &
  ReferralDatabase &
  ScheduleDatabase &
  LeadDatabase &
  ReminderDatabase &
  PlatformOwnDatabase;
