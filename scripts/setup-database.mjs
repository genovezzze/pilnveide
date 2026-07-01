import { readFile } from "node:fs/promises";
import { neon } from "@neondatabase/serverless";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL nav iestatīts");
}

function splitSql(source) {
  const statements = [];
  let current = "";
  let dollarTag = null;
  let singleQuoted = false;
  let doubleQuoted = false;
  let lineComment = false;
  let blockComment = false;

  for (let index = 0; index < source.length; index += 1) {
    const char = source[index];
    const next = source[index + 1];

    if (lineComment) {
      current += char;
      if (char === "\n") lineComment = false;
      continue;
    }
    if (blockComment) {
      current += char;
      if (char === "*" && next === "/") {
        current += next;
        index += 1;
        blockComment = false;
      }
      continue;
    }
    if (dollarTag) {
      if (source.startsWith(dollarTag, index)) {
        current += dollarTag;
        index += dollarTag.length - 1;
        dollarTag = null;
      } else {
        current += char;
      }
      continue;
    }
    if (!singleQuoted && !doubleQuoted && char === "-" && next === "-") {
      current += char + next;
      index += 1;
      lineComment = true;
      continue;
    }
    if (!singleQuoted && !doubleQuoted && char === "/" && next === "*") {
      current += char + next;
      index += 1;
      blockComment = true;
      continue;
    }
    if (!singleQuoted && !doubleQuoted && char === "$") {
      const match = source.slice(index).match(/^\$[A-Za-z_][A-Za-z0-9_]*\$|^\$\$/);
      if (match) {
        dollarTag = match[0];
        current += dollarTag;
        index += dollarTag.length - 1;
        continue;
      }
    }
    if (!doubleQuoted && char === "'" && source[index - 1] !== "\\") singleQuoted = !singleQuoted;
    if (!singleQuoted && char === '"' && source[index - 1] !== "\\") doubleQuoted = !doubleQuoted;
    if (!singleQuoted && !doubleQuoted && char === ";") {
      if (current.trim()) statements.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }

  if (current.trim()) statements.push(current.trim());
  return statements;
}

const sql = neon(connectionString);
const [status] = await sql`select to_regclass('public.courses') is not null as ready`;

const files = status.ready ? ["database/seed.sql"] : ["database/schema.sql", "database/seed.sql"];
if (status.ready) {
  const [dataStatus] = await sql`select exists(select 1 from public.courses) as seeded`;
  if (dataStatus.seeded) {
    console.log("Neon shēma un sākuma dati jau ir izveidoti.");
    process.exit(0);
  }
  console.log("Neon shēma jau ir izveidota; turpinu ar sākuma datiem.");
}

for (const file of files) {
  const source = await readFile(new URL(`../${file}`, import.meta.url), "utf8");
  const statements = splitSql(source);
  await sql.transaction(statements.map((statement) => sql.query(statement)));
  console.log(`${file}: izpildīti ${statements.length} SQL vaicājumi.`);
}

console.log("Neon datubāze ir gatava.");
