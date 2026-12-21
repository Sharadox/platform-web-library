import type { Kysely } from "kysely";
import { sql } from "kysely";
import { renderPdf } from "@sharadox/pdf-web-library/pdf-render";
import { writeDocumentCompany } from "@sharadox/platform-web-library/document-company-write";
import { writeDocumentDate } from "@sharadox/platform-web-library/document-date-write";
import { readDocumentLook } from "@sharadox/platform-web-library/document-look";
import { readDocumentWords } from "@sharadox/platform-web-library/document-words";
import { WorkshopSheetDocument } from "@sharadox/platform-web-library/workshop-sheet-document";
import type { DocumentTableRow } from "@sharadox/platform-web-library/document-table/type";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";
import type { PlatformServer } from "@sharadox/platform-web-library/platform-server/type";
import type { RenderedDocument } from "@sharadox/platform-web-library/rendered-document/type";

/**
 * A job's workshop sheet (`WorkshopSheetDocument`), to print, in `locale` (the company's first language unless told):
 * the client, the job's title, start and deadline; each active item in order with its type's words, quantity and
 * storage location, then its tasks (and the job's own tasks last) in order, each with its materials (stock items and
 * quantities) and "Done" once finished. Prices never show. Null when there is no such job.
 *
 * @example
 * const { bytes } = (await renderWorkshopSheetPdf(server, jobId))!;
 */
export async function renderWorkshopSheetPdf(
  server: PlatformServer,
  jobId: string,
  {
    locale = server.configuration.company.locales[0]!,
    database = server.database,
  }: {
    locale?: string;
    database?: Kysely<PlatformDatabase>;
  } = {},
): Promise<RenderedDocument | null> {
  const { configuration } = server;
  const words = readDocumentWords(locale);
  const named = configuration.words[locale] ?? {};
  const job = await database
    .selectFrom("job")
    .innerJoin("party", "party.id", "job.client_party_id")
    .leftJoin("job_start", "job_start.job_id", "job.id")
    .leftJoin("job_deadline", "job_deadline.job_id", "job.id")
    .select([
      "job.number",
      "job.title",
      "party.name",
      sql<string | null>`to_char(job_start.starts_on, 'YYYY-MM-DD')`.as("starts_on"),
      sql<string | null>`to_char(job_deadline.due_on, 'YYYY-MM-DD')`.as("due_on"),
    ])
    .where("job.id", "=", jobId)
    .executeTakeFirst();
  if (!job) return null;
  const items = await database
    .selectFrom("item")
    .innerJoin("item_type", "item_type.id", "item.item_type_id")
    .leftJoin("item_location", "item_location.item_id", "item.id")
    .leftJoin("storage_location", "storage_location.id", "item_location.storage_location_id")
    .select(["item.id", "item.description", "item.quantity", "item_type.identifier", "storage_location.code"])
    .where("item.job_id", "=", jobId)
    .where((expression) =>
      expression.not(
        expression.exists(expression.selectFrom("item_canceled").whereRef("item_canceled.item_id", "=", "item.id")),
      ),
    )
    .orderBy("item.position")
    .execute();
  const tasks = await database
    .selectFrom("task")
    .innerJoin("task_type", "task_type.id", "task.task_type_id")
    .leftJoin("task_item", "task_item.task_id", "task.id")
    .leftJoin("task_job", "task_job.task_id", "task.id")
    .select((expression) => [
      "task.id",
      "task_item.item_id",
      "task_type.identifier",
      expression
        .exists(expression.selectFrom("task_finished").whereRef("task_finished.task_id", "=", "task.id"))
        .as("finished"),
    ])
    .where((expression) =>
      expression.or([
        expression("task_job.job_id", "=", jobId),
        expression(
          "task_item.item_id",
          "in",
          expression.selectFrom("item").select("item.id").where("item.job_id", "=", jobId),
        ),
      ]),
    )
    .where((expression) =>
      expression.not(
        expression.exists(expression.selectFrom("task_canceled").whereRef("task_canceled.task_id", "=", "task.id")),
      ),
    )
    .orderBy("task.position")
    .execute();
  const materials =
    tasks.length === 0
      ? []
      : await database
          .selectFrom("task_material")
          .innerJoin("stock_item", "stock_item.id", "task_material.stock_item_id")
          .select(["task_material.task_id", "stock_item.name", "task_material.quantity"])
          .where(
            "task_material.task_id",
            "in",
            tasks.map((task) => task.id),
          )
          .orderBy("stock_item.name")
          .execute();
  const number = (value: string | number) =>
    new Intl.NumberFormat(words.locale, { maximumFractionDigits: 3 }).format(Number(value));
  const taskRows = (itemId: string | null) =>
    tasks
      .filter((task) => task.item_id === itemId)
      .flatMap((task): DocumentTableRow[] => {
        const used = materials.filter((material) => material.task_id === task.id);
        const [first, ...others] = used;
        return [
          {
            values: {
              item: named[`platform.task_type.${task.identifier}`] ?? task.identifier,
              materials: first?.name ?? "",
              quantity: first ? number(first.quantity) : "",
              done: task.finished ? words.done : "",
            },
            note: true,
          },
          ...others.map((material) => ({
            values: { materials: material.name, quantity: number(material.quantity) },
            note: true,
          })),
        ];
      });
  const rows: DocumentTableRow[] = [
    ...items.flatMap((item): DocumentTableRow[] => {
      const type = named[`platform.item_type.${item.identifier}`];
      return [
        {
          values: {
            item: type ? `${item.description} · ${type}` : item.description,
            quantity: number(item.quantity),
            location: item.code ?? "",
          },
        },
        ...taskRows(item.id),
      ];
    }),
    ...(tasks.some((task) => task.item_id === null) ? [{ values: { item: words.job } }, ...taskRows(null)] : []),
  ];
  const title = `${words.workshopSheet} · ${job.number}`;
  const bytes = await renderPdf(
    <WorkshopSheetDocument
      language={words.locale}
      title={title}
      look={readDocumentLook(configuration.documents.branding)}
      company={writeDocumentCompany(configuration, words)}
      job={{
        left: [
          { label: words.name, value: job.name },
          { label: words.job, value: job.title },
        ],
        right: [
          {
            label: words.date,
            value: writeDocumentDate(server.now?.() ?? new Date(), words.locale, configuration.company.timeZone),
          },
          ...(job.starts_on ? [{ label: words.start, value: writeDocumentDate(job.starts_on, words.locale) }] : []),
          ...(job.due_on ? [{ label: words.deadline, value: writeDocumentDate(job.due_on, words.locale) }] : []),
        ],
      }}
      columns={[
        { key: "item", label: words.item, width: 4 },
        { key: "materials", label: words.materials, width: 3 },
        { key: "quantity", label: words.quantity, width: 1.5, align: "end" },
        { key: "location", label: words.location, width: 1.5 },
        { key: "done", label: words.done, width: 1 },
      ]}
      rows={rows}
      pageLabel={words.page}
    />,
  );
  return { bytes, locale, name: `${title}.pdf` };
}
