import { NextRequest, NextResponse } from "next/server";

function reconstructAbstract(inv?: Record<string, number[]> | null): string {
  if (!inv || typeof inv !== "object") return "";
  const pairs: Array<[number, string]> = [];
  for (const [word, positions] of Object.entries(inv)) {
    for (const pos of positions) {
      pairs.push([pos, word]);
    }
  }
  pairs.sort((a, b) => a[0] - b[0]);
  return pairs.map((p) => p[1]).join(" ");
}

function formatApaAuthors(authorships: Array<{ author?: { display_name?: string } }>): string {
  const names: string[] = [];
  for (const a of authorships.slice(0, 6)) {
    const raw = a?.author?.display_name?.trim() || "";
    if (!raw) continue;
    const parts = raw.split(/\s+/);
    if (parts.length >= 2) {
      const surname = parts[parts.length - 1];
      const initials = parts
        .slice(0, -1)
        .map((p) => `${p[0]}.`)
        .join(" ");
      names.push(`${surname}, ${initials}`);
    } else {
      names.push(raw);
    }
  }
  if (names.length === 0) return "Unknown Author";
  if (names.length === 1) return names[0];
  if (authorships.length > 6) return `${names[0]} et al.`;
  return `${names.slice(0, -1).join(", ")}, & ${names[names.length - 1]}`;
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const query = (searchParams.get("q") || "Myanmar disinformation media repression").trim();
  const fromYear = searchParams.get("fromYear") || "2021";
  const sort = searchParams.get("sort") || "relevance_score:desc";
  const limit = Math.min(Math.max(Number(searchParams.get("limit") || "12"), 1), 25);

  const params = new URLSearchParams({
    search: query,
    "per-page": String(limit),
    sort,
    filter: `from_publication_date:${fromYear}-01-01`,
  });

  try {
    const resp = await fetch(`https://api.openalex.org/works?${params.toString()}`, {
      headers: { "User-Agent": "ResearchOS-Web/1.0 (academic-research)" },
      next: { revalidate: 300 },
    });

    if (!resp.ok) {
      return NextResponse.json({ error: `OpenAlex HTTP ${resp.status}` }, { status: 502 });
    }

    const data = await resp.json();
    const papers = (data.results || []).map((w: Record<string, unknown>) => {
      const title = String(w.title || "Untitled").trim();
      const year = (w.publication_year as number) || "n.d.";
      const doi = String(w.doi || "");
      const primaryLoc = w.primary_location as { source?: { display_name?: string } } | undefined;
      const venue = primaryLoc?.source?.display_name || "";
      const oa = w.open_access as { oa_url?: string } | undefined;
      const oaUrl = oa?.oa_url || "";
      const cited = Number(w.cited_by_count || 0);
      const authorsApa = formatApaAuthors(
        (w.authorships as Array<{ author?: { display_name?: string } }>) || []
      );
      const abstract = reconstructAbstract(w.abstract_inverted_index as Record<string, number[]>);
      let apa7 = `${authorsApa} (${year}). ${title}.`;
      if (venue) apa7 += ` *${venue}*.`;
      if (doi) apa7 += ` ${doi}`;

      return {
        id: String(w.id || title),
        title,
        authorsApa,
        year,
        venue,
        doi,
        citedByCount: cited,
        oaUrl,
        apa7,
        abstract,
      };
    });

    return NextResponse.json({ query, fromYear, papers });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to query OpenAlex" },
      { status: 500 }
    );
  }
}
