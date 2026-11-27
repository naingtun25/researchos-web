import { NextResponse } from "next/server";

const FEEDS = [
  {
    category: "Disinformation & Media Repression",
    burmese: "သတင်းတု / မီဒီယာဖိနှိပ်မှု",
    url: "https://news.google.com/rss/search?q=Myanmar+disinformation+OR+censorship+OR+%22press+freedom%22+OR+%22media+repression%22+when:5d&hl=en-US&gl=US&ceid=US:en",
    filter: false,
  },
  {
    category: "Myanmar Politics & Governance",
    burmese: "မြန်မာ့နိုင်ငံရေး / အုပ်ချုပ်ရေး",
    url: "https://news.google.com/rss/search?q=Myanmar+politics+OR+junta+OR+NUG+OR+governance+when:3d&hl=en-US&gl=US&ceid=US:en",
    filter: false,
  },
  {
    category: "Human Security & Conflict",
    burmese: "လူသားလုံခြုံရေး / ပဋိပက္ခ",
    url: "https://news.google.com/rss/search?q=Myanmar+conflict+OR+refugees+OR+%22human+rights%22+OR+UN+when:3d&hl=en-US&gl=US&ceid=US:en",
    filter: false,
  },
  {
    category: "SEA Digital Governance & AI",
    burmese: "ဒေသတွင်း ဒစ်ဂျစ်တယ် / AI မူဝါဒ",
    url: "https://news.google.com/rss/search?q=ASEAN+OR+%22Southeast+Asia%22+%22digital+governance%22+OR+disinformation+OR+%22AI+policy%22+when:5d&hl=en-US&gl=US&ceid=US:en",
    filter: false,
  },
  {
    category: "BBC Asia",
    burmese: "BBC အာရှသတင်း",
    url: "https://feeds.bbci.co.uk/news/world/asia/rss.xml",
    filter: true,
  },
];

const KEYWORDS = [
  "myanmar",
  "burma",
  "asean",
  "thailand",
  "disinformation",
  "misinformation",
  "censorship",
  "press",
  "media",
  "digital",
  "junta",
  "rohingya",
  "refugee",
  "human rights",
  "southeast asia",
  "ai",
];

function decodeXml(str: string): string {
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim();
}

function extractTag(block: string, tag: string): string {
  const m = block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, "i"));
  return m ? decodeXml(m[1]) : "";
}

export async function GET() {
  const seen = new Set<string>();
  const items: Array<{
    category: string;
    burmese: string;
    title: string;
    source: string;
    pubDate: string;
    link: string;
  }> = [];

  await Promise.all(
    FEEDS.map(async (feed) => {
      try {
        const resp = await fetch(feed.url, {
          headers: { "User-Agent": "ResearchOS-Web-RSS/1.0" },
          next: { revalidate: 300 },
        });
        if (!resp.ok) return;
        const xml = await resp.text();
        const matches = xml.match(/<item[\s\S]*?<\/item>/gi) || [];
        let count = 0;
        for (const block of matches) {
          if (count >= 6) break;
          const title = extractTag(block, "title");
          const link = extractTag(block, "link");
          const pubDate = extractTag(block, "pubDate");
          const source = extractTag(block, "source") || feed.category;
          if (!title) continue;
          if (feed.filter && !KEYWORDS.some((k) => title.toLowerCase().includes(k))) {
            continue;
          }
          const norm = title.toLowerCase();
          if (seen.has(norm)) continue;
          seen.add(norm);
          items.push({
            category: feed.category,
            burmese: feed.burmese,
            title,
            source,
            pubDate,
            link,
          });
          count++;
        }
      } catch {
        // skip unreachable feed
      }
    })
  );

  return NextResponse.json({ updatedAt: new Date().toISOString(), items });
}
