import { NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";

function readDirMd(dir: string) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".md"))
    .sort()
    .map((file) => {
      const fullPath = path.join(dir, file);
      const content = fs.readFileSync(fullPath, "utf-8");
      const titleMatch = content.match(/^#\s+(.+)$/m);
      return {
        file,
        title: titleMatch ? titleMatch[1].trim() : file.replace(/\.md$/, ""),
        content,
      };
    });
}

export async function GET() {
  const root = path.join(process.cwd(), "content");
  const templates = readDirMd(path.join(root, "templates"));
  const briefings = readDirMd(path.join(root, "briefings")).reverse();
  return NextResponse.json({ templates, briefings });
}
