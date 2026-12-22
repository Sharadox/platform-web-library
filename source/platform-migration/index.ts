import { auditMigration } from "@sharadox/database-web-library/audit-migration";
import { typeCountMigration } from "@sharadox/database-web-library/type-count-migration";
import { createTypeTable } from "@sharadox/database-web-library/type-table-create";
import { createTypeCheck } from "@sharadox/database-web-library/type-check-create";
import { checkIdentifier } from "@sharadox/database-web-library/identifier";
import type { Migration } from "@sharadox/database-web-library/migration/type";
import type {
  PlatformMigrationOptions,
  PlatformOutsideKey,
} from "@sharadox/platform-web-library/platform-migration/type";

/** The table that records which of the platform's own migrations a database has applied, in its schema. */
export const PLATFORM_MIGRATION_TABLE = "platform_migration";

/** Every table the platform's own migrations make (the domain libraries' are theirs). */
export const PLATFORM_TABLES = [
  "role_link",
  "payment_schedule_step",
  "payment_schedule_step_at_acceptance",
  "payment_schedule_step_before_delivery",
  "payment_schedule_step_on_delivery",
  "payment_schedule_step_gate_start",
  "payment_schedule_step_gate_delivery",
  "configuration_retired",
  "configuration_edited",
  "document_link",
  "document_link_quotation",
  "document_link_payment_request",
  "document_link_approval",
  "document_link_appointment",
  "party_choice",
  "party_choice_party",
  "job_payment_request",
  "job_invoice",
  "payment_invoice",
  "job_referral",
  "job_referral_link",
  "job_referral_coupon",
  "job_referral_manual",
  "job_commission",
  "discount_referral",
  "item_supplier_order_line",
  "item_stock_reservation",
  "task_material",
  "task_material_line",
  "task_stock_movement",
  "item_location",
  "task_appointment",
  "file_job",
  "file_item",
  "file_task",
  "file_approval",
  "file_supplier_order",
  "file_party",
  "file_staff_only",
  "work_type",
  "work_type_task_type",
  "work_type_staff_member",
  "task_blocked_seen",
  "message",
  "message_client",
  "message_referrer",
  "message_staff",
  "message_job",
  "message_sent",
  "message_send_failed",
  "refund_invoice",
  "item_type_material",
  "item_type_material_required",
  "item_type_material_stock_item",
] as const;

/**
 * The foreign keys the platform adds to the columns the domain libraries name by id only (each library's
 * `*_OUTSIDE_REFERENCES`), with the delete rule the plan gives each: documents, payers, suppliers, referrers and the
 * job a lead became stay while something names them.
 */
export const PLATFORM_OUTSIDE_KEYS: readonly PlatformOutsideKey[] = [
  { table: "job", column: "client_party_id", references: "party", onDelete: "restrict" },
  { table: "job_address", column: "address_id", references: "address", onDelete: "restrict" },
  { table: "quotation_file", column: "file_id", references: "file", onDelete: "restrict" },
  { table: "terms_version", column: "file_id", references: "file", onDelete: "restrict" },
  { table: "warehouse_address", column: "address_id", references: "address", onDelete: "restrict" },
  { table: "stock_item_supplier", column: "supplier_party_id", references: "party", onDelete: "restrict" },
  { table: "supplier_order", column: "supplier_party_id", references: "party", onDelete: "restrict" },
  { table: "payment_request", column: "payer_party_id", references: "party", onDelete: "restrict" },
  {
    table: "payment_request_step",
    column: "payment_schedule_step_id",
    references: "payment_schedule_step",
    onDelete: "restrict",
  },
  { table: "payment_request_file", column: "file_id", references: "file", onDelete: "restrict" },
  { table: "payment", column: "payer_party_id", references: "party", onDelete: "restrict" },
  { table: "stripe_customer", column: "party_id", references: "party", onDelete: "cascade" },
  { table: "invoice", column: "customer_party_id", references: "party", onDelete: "restrict" },
  { table: "invoice_file", column: "file_id", references: "file", onDelete: "restrict" },
  { table: "referral_code", column: "referrer_party_id", references: "party", onDelete: "restrict" },
  { table: "commission_payout", column: "referrer_party_id", references: "party", onDelete: "restrict" },
  { table: "commission_payout_document", column: "file_id", references: "file", onDelete: "restrict" },
  { table: "appointment", column: "address_id", references: "address", onDelete: "restrict" },
  { table: "lead_party", column: "party_id", references: "party", onDelete: "cascade" },
  { table: "lead_referral_code", column: "referral_code_id", references: "referral_code", onDelete: "cascade" },
  { table: "lead_item_type", column: "item_type_id", references: "item_type", onDelete: "cascade" },
  { table: "lead_quoted", column: "job_id", references: "job", onDelete: "restrict" },
];

/** An id column, the same in every table. */
const ID = "id uuid primary key default uuidv7() check (uuid_extract_version(id) = 7)";

/** A kebab-case identifier or key, case-insensitively unique in its table. */
const kebab = (column: string) => `${column} text not null check (${column} ~ '^[a-z0-9]+(-[a-z0-9]+)*$')`;
const kebabKey = (table: string, column: string) =>
  `create unique index ${table}_${column}_key on ${table} (lower(${column}));`;

/** A table joining two things, each row one link; `unique` lists the columns (or column groups) that are unique. */
const link = (table: string, columns: string[], constraints: string[] = []) => `
      create table ${table} (
        ${[ID, ...columns, ...constraints].join(",\n        ")}
      );
      select audit_columns('${table}');`;

/** A key to `table`, cascading unless told. */
const key = (column: string, table: string, rule: "cascade" | "restrict" = "cascade", unique = false) =>
  `${column} uuid not null${unique ? " unique" : ""} references ${table} (id) on delete ${rule}`;

/**
 * 0001: what the platform keeps of a company's configuration beside the work's (the Roles it declared, the payment
 * schedule, retired and edited rows), the links that open one thing from an email (`document_link`), and the
 * accounts whose verified emails match several clients (`party_choice`, until staff choose).
 */
function configurationMigration(schema: string, accountTable: string, roleTable: string, actorTable: string): string {
  const step = (name: string) => createTypeTable(`payment_schedule_step_${name}`, "payment_schedule_step");
  const documentTypes = ["quotation", "payment_request", "approval", "appointment"];
  return `
      create schema if not exists ${schema};
      ${auditMigration({ schema, actorTable })}
      ${typeCountMigration(schema)}

      -- The configuration's Role identifiers to the account system's Roles.
      ${link("role_link", [key("role_id", roleTable, "cascade", true), kebab("identifier")])}
      ${kebabKey("role_link", "identifier")}

      -- The payment schedule: what share is asked when, and what its payment unblocks.
      ${link("payment_schedule_step", [
        kebab("key"),
        "basis_points integer not null check (basis_points between 1 and 10000)",
        "position integer not null check (position >= 0)",
      ])}
      ${kebabKey("payment_schedule_step", "key")}
      ${step("at_acceptance")}
      ${step("before_delivery")}
      ${step("on_delivery")}
      ${createTypeCheck(
        "payment_schedule_step",
        [
          "payment_schedule_step_at_acceptance",
          "payment_schedule_step_before_delivery",
          "payment_schedule_step_on_delivery",
        ],
        "exactly-one",
        { name: "payment_schedule_step_moment" },
      )}
      ${step("gate_start")}
      ${step("gate_delivery")}
      ${createTypeCheck(
        "payment_schedule_step",
        ["payment_schedule_step_gate_start", "payment_schedule_step_gate_delivery"],
        "at-most-one",
        { name: "payment_schedule_step_gate" },
      )}

      -- Rows left out of the configuration but still used, and rows changed in the Configuration area.
      ${link(
        "configuration_retired",
        ["table_name text not null check (table_name ~ '^[a-z_]+$')", "row_id uuid not null"],
        ["unique (table_name, row_id)"],
      )}
      ${link(
        "configuration_edited",
        ["table_name text not null check (table_name ~ '^[a-z_]+$')", "row_id uuid not null"],
        ["unique (table_name, row_id)"],
      )}

      -- A link in an email opening one thing without signing in: its token's SHA-256, until it expires.
      ${link("document_link", [
        "token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$')",
        "expires_at timestamptz not null",
      ])}
      ${documentTypes
        .map((type) =>
          link(`document_link_${type}`, [
            key("document_link_id", "document_link", "cascade", true),
            key(`${type}_id`, type),
          ]),
        )
        .join("")}
      ${createTypeCheck(
        "document_link",
        documentTypes.map((type) => `document_link_${type}`),
        "exactly-one",
      )}

      -- An account whose verified emails match several clients: staff choose which is theirs.
      ${link("party_choice", [key("account_id", accountTable, "cascade", true)])}
      ${link(
        "party_choice_party",
        [key("party_choice_id", "party_choice"), key("party_id", "party")],
        ["unique (party_choice_id, party_id)"],
      )}
`;
}

/** 0002: the tables joining two libraries' things. */
function linkMigration(): string {
  const fileThings = ["job", "item", "task", "approval", "supplier_order", "party"];
  return `
      -- A job's payment requests and invoices; the invoices of a payment.
      ${link("job_payment_request", [key("job_id", "job", "restrict"), key("payment_request_id", "payment_request", "cascade", true)])}
      create index job_payment_request_job_id on job_payment_request (job_id);
      ${link("job_invoice", [key("job_id", "job", "restrict"), key("invoice_id", "invoice", "cascade", true)])}
      create index job_invoice_job_id on job_invoice (job_id);
      ${link("payment_invoice", [key("payment_id", "payment"), key("invoice_id", "invoice")], ["unique (payment_id, invoice_id)"])}
      create index payment_invoice_invoice_id on payment_invoice (invoice_id);

      -- The code that referred a job, how it arrived, the commission it earns and the discount it gives.
      ${link("job_referral", [key("job_id", "job", "cascade", true), key("referral_code_id", "referral_code", "restrict")])}
      create index job_referral_referral_code_id on job_referral (referral_code_id);
      ${createTypeTable("job_referral_link", "job_referral")}
      ${createTypeTable("job_referral_coupon", "job_referral")}
      ${createTypeTable("job_referral_manual", "job_referral")}
      ${createTypeCheck("job_referral", ["job_referral_link", "job_referral_coupon", "job_referral_manual"], "exactly-one")}
      ${link("job_commission", [key("job_id", "job", "cascade", true), key("commission_id", "commission", "cascade", true)])}
      ${link("discount_referral", [
        key("discount_id", "discount", "cascade", true),
        key("job_referral_id", "job_referral", "cascade", true),
      ])}

      -- Materials: what an item had ordered or set aside, what a task uses, and where a client's piece is.
      ${link(
        "item_supplier_order_line",
        [key("item_id", "item"), key("supplier_order_line_id", "supplier_order_line")],
        ["unique (item_id, supplier_order_line_id)"],
      )}
      create index item_supplier_order_line_line_id on item_supplier_order_line (supplier_order_line_id);
      ${link("item_stock_reservation", [key("item_id", "item"), key("stock_reservation_id", "stock_reservation", "cascade", true)])}
      create index item_stock_reservation_item_id on item_stock_reservation (item_id);
      ${link("task_material", [
        key("task_id", "task"),
        key("stock_item_id", "stock_item", "restrict"),
        "quantity numeric(12, 3) not null check (quantity > 0)",
      ])}
      create index task_material_task_id on task_material (task_id);
      ${link("task_material_line", [
        key("task_material_id", "task_material", "cascade", true),
        key("supplier_order_line_id", "supplier_order_line"),
      ])}
      ${link("task_stock_movement", [key("task_id", "task"), key("stock_movement_id", "stock_movement", "cascade", true)])}
      create index task_stock_movement_task_id on task_stock_movement (task_id);
      ${link("item_location", [key("item_id", "item", "cascade", true), key("storage_location_id", "storage_location")])}
      create index item_location_storage_location_id on item_location (storage_location_id);

      -- A visit task's appointment.
      ${link("task_appointment", [key("task_id", "task", "cascade", true), key("appointment_id", "appointment")])}
      create index task_appointment_appointment_id on task_appointment (appointment_id);

      -- What a file belongs to (one thing at most) and whether the client may see it.
      ${fileThings
        .map(
          (thing) => `${link(`file_${thing}`, [key("file_id", "file", "cascade", true), key(`${thing}_id`, thing)])}
      create index file_${thing}_${thing}_id on file_${thing} (${thing}_id);`,
        )
        .join("")}
      ${createTypeCheck(
        "file",
        fileThings.map((thing) => `file_${thing}`),
        "at-most-one",
        { name: "file_use" },
      )}
      ${createTypeTable("file_staff_only", "file")}
`;
}

/** 0003: the foreign keys of the columns the domain libraries name by id only. */
function outsideKeyMigration(): string {
  return PLATFORM_OUTSIDE_KEYS.map(
    ({ table, column, references, onDelete }) => `
      alter table ${table} add constraint ${table}_${column}_fkey
        foreign key (${column}) references ${references} (id) on delete ${onDelete};
      create index if not exists ${table}_${column}_index on ${table} (${column});`,
  ).join("");
}

/** 0004: the backups read every table of the schema, now and later (when the database has the backup Role). */
function backupGrantMigration(schema: string): string {
  return `
      do $$ begin
        if exists (select 1 from pg_roles where rolname = 'backup_reader') then
          grant usage on schema ${schema} to backup_reader;
          grant select on all tables in schema ${schema} to backup_reader;
          alter default privileges in schema ${schema} grant select on tables to backup_reader;
        end if;
      end $$;
`;
}

/** 0006: the open tasks seen blocked, so staff hear when each becomes ready (`tellReadyTasks`). */
function taskBlockedMigration(): string {
  return `
      ${link("task_blocked_seen", [key("task_id", "task", "cascade", true)])}
`;
}

/**
 * 0007: the outbox of what the flow tells people (`message`): written in the change's own transaction, sent after it
 * commits (`deliverPlatformMessages`), once (`message_sent`), each failed attempt kept (`message_send_failed`) for the
 * hourly run to try again. Who it is for is one of three types (`message_client`, `message_referrer`,
 * `message_staff`, exactly one); the job it concerns, when there is one, is a presence (`message_job`).
 */
function messageMigration(): string {
  const audience = ["client", "referrer", "staff"].map((type) => `message_${type}`);
  return `
      ${link("message", [kebab("identifier"), "subject_id uuid not null"])}
      ${audience.map((table) => createTypeTable(table, "message")).join("")}
      ${createTypeCheck("message", audience, "exactly-one", { name: "message_audience" })}
      ${link("message_job", [key("message_id", "message", "cascade", true), key("job_id", "job")])}
      ${link("message_sent", [key("message_id", "message", "cascade", true)])}
      ${link("message_send_failed", [
        key("message_id", "message"),
        "error_text text not null check (length(error_text) between 1 and 1000)",
      ])}
      create index message_send_failed_message_id_index on message_send_failed (message_id);
`;
}

/** 0008: the credit note a refund made (`refund_invoice`): its PDF goes with the refund's email. */
function refundInvoiceMigration(): string {
  return `
      ${link("refund_invoice", [key("refund_id", "refund", "cascade", true), key("invoice_id", "invoice", "cascade", true)])}
`;
}

/**
 * 0009: the materials an item type usually needs (the configuration's `itemTypes[].materials`), in order: whether
 * each is required, and the catalogue item it is by SKU when it names one (kept as text: the catalogue is staff's,
 * and may not have it yet).
 */
function itemTypeMaterialMigration(): string {
  return `
      ${link(
        "item_type_material",
        [key("item_type_id", "item_type"), "position integer not null check (position >= 0)"],
        ["unique (item_type_id, position)"],
      )}
      ${createTypeTable("item_type_material_required", "item_type_material")}
      ${link("item_type_material_stock_item", [
        key("item_type_material_id", "item_type_material", "cascade", true),
        "sku text not null check (length(sku) between 1 and 64)",
      ])}
`;
}

/**
 * 0005: work types (owner's decision, 2026-12-21): what staff make (upholstery, sewing, carpentry), apart from their
 * Roles, which say what they may do. A work type groups task types (`work_type_task_type`, from the configuration) and
 * staff members have work types (`work_type_staff_member`, set in the Staff area); the feed is filtered by them.
 */
function workTypeMigration(): string {
  return `
      ${link("work_type", [kebab("identifier")])}
      ${kebabKey("work_type", "identifier")}
      ${link(
        "work_type_task_type",
        [key("work_type_id", "work_type"), key("task_type_id", "task_type")],
        ["unique (work_type_id, task_type_id)"],
      )}
      create index work_type_task_type_task_type_id on work_type_task_type (task_type_id);
      ${link(
        "work_type_staff_member",
        [key("work_type_id", "work_type"), key("staff_member_id", "staff_member")],
        ["unique (work_type_id, staff_member_id)"],
      )}
      create index work_type_staff_member_staff_member_id on work_type_staff_member (staff_member_id);
`;
}

/**
 * platform-web-library's own migrations, forward only, applied after every domain library's (`migratePlatform`
 * runs them all in order): the platform's configuration tables, the link tables, the foreign keys the domain
 * libraries leave out, the backups' grant, the work types, the tasks seen blocked, the messages' outbox, the refunds' credit notes and the item types' usual materials, in `schema` (`platform` unless told). The same options must be given
 * every time, or the migrations read as changed.
 *
 * @example
 * await migrate(database, createPlatformMigrations(), { table: PLATFORM_MIGRATION_TABLE });
 */
export function createPlatformMigrations({
  schema = "platform",
  accountTable = "account.account",
  roleTable = "account.role",
  actorTable = "account.application_account",
}: PlatformMigrationOptions = {}): Migration[] {
  checkIdentifier(schema, "schema");
  checkIdentifier(accountTable, "table", { qualified: true });
  checkIdentifier(roleTable, "table", { qualified: true });
  checkIdentifier(actorTable, "table", { qualified: true });
  return [
    { name: "0001-configuration", sql: configurationMigration(schema, accountTable, roleTable, actorTable) },
    { name: "0002-link", sql: linkMigration() },
    { name: "0003-outside-key", sql: outsideKeyMigration() },
    { name: "0004-backup-grant", sql: backupGrantMigration(schema) },
    { name: "0005-work-type", sql: workTypeMigration() },
    { name: "0006-task-blocked", sql: taskBlockedMigration() },
    { name: "0007-message", sql: messageMigration() },
    { name: "0008-refund-invoice", sql: refundInvoiceMigration() },
    { name: "0009-item-type-material", sql: itemTypeMaterialMigration() },
  ];
}
