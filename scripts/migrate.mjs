import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import postgres from "postgres";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set, skipping migrations");
  process.exit(0);
}

const dir = path.join(process.cwd(), "pg", "migrations");
const files = (await readdir(dir)).filter((file) => file.endsWith(".sql")).sort();
const sql = postgres(url, { max: 1, connect_timeout: 15 });

try {
  for (const file of files) {
    const body = await readFile(path.join(dir, file), "utf8");
    console.log(`applying ${file}`);
    await sql.unsafe(body);
  }
  console.log(`applied ${files.length} migration files`);
} finally {
  await sql.end();
}
