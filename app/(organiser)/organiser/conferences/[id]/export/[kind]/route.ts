import { getCurrentSession } from "@/lib/auth/guards";
import { canOrganise, findConference } from "@/lib/conferences";
import { paperTable, reviewTable, toCsv } from "@/lib/conferences/reports";
import { slugify } from "@/lib/conferences/schema";
import { toXlsx } from "@/lib/conferences/xlsx";
import { isUuid } from "@/lib/format";

/**
 * A conference's papers or reviews as a spreadsheet: Excel (.xlsx) by
 * default, or CSV with ?format=csv. For the conference's organisers and
 * administrators only: the reviews sheet names every reviewer.
 */
export async function GET(
  request: Request,
  { params }: RouteContext<"/organiser/conferences/[id]/export/[kind]">,
) {
  const { id, kind } = await params;
  const format = new URL(request.url).searchParams.get("format") === "csv" ? "csv" : "xlsx";

  const session = await getCurrentSession();
  if (!session || !isUuid(id) || (kind !== "papers" && kind !== "reviews")) {
    return new Response(null, { status: 404 });
  }
  if (!(await canOrganise(session.user, id))) return new Response(null, { status: 404 });

  const conference = await findConference(id);
  if (!conference) return new Response(null, { status: 404 });

  const table = kind === "papers" ? await paperTable(id) : await reviewTable(id);
  const date = new Date().toISOString().slice(0, 10);
  const filename = `${slugify(conference.name)}-${kind}-${date}.${format}`;
  const headers = {
    "Content-Disposition": `attachment; filename="${filename}"`,
    "Cache-Control": "no-store",
  };

  if (format === "csv") {
    return new Response(toCsv(table.header, table.rows), {
      headers: { ...headers, "Content-Type": "text/csv; charset=utf-8" },
    });
  }
  const bytes = toXlsx(kind === "papers" ? "Papers" : "Reviews", table.header, table.rows);
  return new Response(new Uint8Array(bytes), {
    headers: {
      ...headers,
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    },
  });
}
