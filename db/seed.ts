import { readFile } from 'fs/promises';
import { extname, join } from 'path';
import postgres from 'postgres';
import { drizzle } from 'drizzle-orm/postgres-js';
import * as schema from './schema';
import { items as itemsTable, groups as groupsTable, groupItems } from './schema';
import { CATALOGUE_SEED, GROUPS_SEED } from '../app/components/data';

const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL is not set');
const client = postgres(url, { max: 1 });
const db = drizzle(client, { schema });

const MIME_BY_EXT: Record<string, string> = {
  '.jpg':  'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png':  'image/png',
  '.webp': 'image/webp',
  '.gif':  'image/gif',
  '.svg':  'image/svg+xml',
};

async function loadPublicImage(rel: string): Promise<string> {
  const path = join(process.cwd(), 'public', rel);
  const buf = await readFile(path);
  const mime = MIME_BY_EXT[extname(rel).toLowerCase()] ?? 'application/octet-stream';
  return `data:${mime};base64,${buf.toString('base64')}`;
}

async function main() {
  console.log('Clearing tables…');
  await db.delete(groupItems);
  await db.delete(groupsTable);
  await db.delete(itemsTable);

  console.log(`Inserting ${CATALOGUE_SEED.length} items…`);
  const itemRows = await Promise.all(
    CATALOGUE_SEED.map(async (it) => ({
      id: it.id,
      name: it.name,
      nameZh: it.nameZh,
      hue: it.hue,
      image: it.image ? await loadPublicImage(it.image) : null,
    })),
  );
  await db.insert(itemsTable).values(itemRows);

  console.log(`Inserting ${GROUPS_SEED.length} groups…`);
  for (const g of GROUPS_SEED) {
    await db.insert(groupsTable).values({
      id: g.id,
      store: g.store,
      date: g.date,
      completed: g.completed,
    });
    if (g.items.length > 0) {
      await db.insert(groupItems).values(
        g.items.map((it, position) => ({ groupId: g.id, itemId: it.itemId, position, qty: it.qty })),
      );
    }
  }

  console.log('Done.');
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
