import { z } from "zod";

const pageHeaderSchema = z.object({
  type: z.literal("PageHeader"),
  props: z.object({ title: z.string(), subtitle: z.string().optional() }),
});

const statCardSchema = z.object({
  type: z.literal("StatCard"),
  props: z.object({ label: z.string(), value: z.string() }),
});

const dataTableSchema = z.object({
  type: z.literal("DataTable"),
  props: z.object({
    columns: z.array(z.string()),
    rows: z.array(z.array(z.string())),
    dataSource: z.string(),
  }),
});

const formSchema = z.object({
  type: z.literal("Form"),
  props: z.object({
    fields: z.array(z.string()),
    submitLabel: z.string(),
    action: z.string(),
  }),
});

const statusBadgeSchema = z.object({
  type: z.literal("StatusBadge"),
  props: z.object({
    label: z.string(),
    tone: z.enum(["neutral", "success", "warning"]),
  }),
});

const buttonSchema = z.object({
  type: z.literal("Button"),
  props: z.object({
    label: z.string(),
    action: z.string(),
    target: z.string().optional(),
  }),
});

const kanbanSchema = z.object({
  type: z.literal("KanbanBoard"),
  props: z.object({
    columns: z.array(z.object({ name: z.string(), cards: z.array(z.string()) })),
    dataSource: z.string(),
  }),
});

const detailPanelSchema = z.object({
  type: z.literal("DetailPanel"),
  props: z.object({
    rows: z.array(z.object({ label: z.string(), value: z.string() })),
  }),
});

export const uiPageSpecSchema = z.object({
  pageId: z.string(),
  route: z.string(),
  title: z.string(),
  roles: z.array(z.string()),
  components: z.array(
    z.discriminatedUnion("type", [
      pageHeaderSchema,
      statCardSchema,
      dataTableSchema,
      formSchema,
      statusBadgeSchema,
      buttonSchema,
      kanbanSchema,
      detailPanelSchema,
    ]),
  ),
});

export const uiSpecSchema = z.array(uiPageSpecSchema);
