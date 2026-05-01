import 'server-only';
import { asc, desc } from 'drizzle-orm';
import { db } from './index';
import { items as itemsTable, groups as groupsTable, recipients as recipientsTable } from './schema';
import { placeholderImg, type Group, type Item, type Recipient } from '../app/components/data';

function rowToItem(row: typeof itemsTable.$inferSelect): Item {
  return {
    id: row.id,
    name: row.name,
    nameZh: row.nameZh,
    hue: row.hue,
    img: row.image ?? placeholderImg(row.name.toUpperCase(), row.hue, row.hue - 10),
  };
}

export async function getItems(): Promise<Item[]> {
  const rows = await db.select().from(itemsTable).orderBy(asc(itemsTable.createdAt));
  return rows.map(rowToItem);
}

export async function getGroups(): Promise<Group[]> {
  const rows = await db.query.groups.findMany({
    with: {
      groupItems: { orderBy: (gi, { asc }) => [asc(gi.position)] },
    },
    orderBy: [desc(groupsTable.createdAt)],
  });
  return rows.map((g) => ({
    id: g.id,
    store: g.store,
    date: g.date,
    completed: g.completed,
    items: g.groupItems.map((gi) => ({ itemId: gi.itemId, qty: gi.qty })),
  }));
}

export async function getRecipients(): Promise<Recipient[]> {
  const rows = await db.select().from(recipientsTable).orderBy(asc(recipientsTable.createdAt));
  return rows.map((r) => ({ id: r.id, label: r.label, phone: r.phone }));
}
