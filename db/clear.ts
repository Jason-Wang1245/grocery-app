import postgres from 'postgres';
import { drizzle } from 'drizzle-orm/postgres-js';
import * as schema from './schema';
import { items as itemsTable, groups as groupsTable, groupItems } from './schema';

const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL is not set');
const client = postgres(url, { max: 1 });
const db = drizzle(client, { schema });

async function main() {
  console.log('Clearing tables…');
  await db.delete(groupItems);
  await db.delete(groupsTable);
  await db.delete(itemsTable);
  console.log('Done.');
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
