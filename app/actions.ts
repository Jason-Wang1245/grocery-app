'use server';

import { randomUUID } from 'crypto';
import { eq } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { db } from '../db';
import { items as itemsTable, groups as groupsTable, groupItems } from '../db/schema';
import type { Category } from './components/data';

type ItemInput = { name: string; nameZh?: string | null; cat: Category; qty: number; image?: string | null };
type GroupInput = { store: string; date: string; items: string[] };

export async function createItem(data: ItemInput) {
  await db.insert(itemsTable).values({
    id: randomUUID(),
    name: data.name,
    nameZh: data.nameZh?.trim() ? data.nameZh.trim() : null,
    cat: data.cat,
    qty: data.qty,
    hue: 38,
    image: data.image ?? null,
  });
  revalidatePath('/');
}

export async function updateItem(id: string, data: ItemInput) {
  await db
    .update(itemsTable)
    .set({
      name: data.name,
      nameZh: data.nameZh?.trim() ? data.nameZh.trim() : null,
      cat: data.cat,
      qty: data.qty,
      image: data.image ?? null,
    })
    .where(eq(itemsTable.id, id));
  revalidatePath('/');
}

export async function deleteItem(id: string) {
  await db.delete(itemsTable).where(eq(itemsTable.id, id));
  revalidatePath('/');
}

export async function createGroup(data: GroupInput) {
  const id = randomUUID();
  await db.transaction(async (tx) => {
    await tx.insert(groupsTable).values({
      id,
      store: data.store,
      date: data.date,
      completed: false,
    });
    if (data.items.length > 0) {
      await tx.insert(groupItems).values(
        data.items.map((itemId, position) => ({ groupId: id, itemId, position })),
      );
    }
  });
  revalidatePath('/');
}

export async function updateGroup(id: string, data: GroupInput) {
  await db.transaction(async (tx) => {
    await tx
      .update(groupsTable)
      .set({ store: data.store, date: data.date })
      .where(eq(groupsTable.id, id));
    await tx.delete(groupItems).where(eq(groupItems.groupId, id));
    if (data.items.length > 0) {
      await tx.insert(groupItems).values(
        data.items.map((itemId, position) => ({ groupId: id, itemId, position })),
      );
    }
  });
  revalidatePath('/');
}

export async function completeGroup(id: string) {
  await db.update(groupsTable).set({ completed: true }).where(eq(groupsTable.id, id));
  revalidatePath('/');
}
