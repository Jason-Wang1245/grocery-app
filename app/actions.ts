'use server';

import { randomUUID } from 'crypto';
import { eq } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { db } from '../db';
import { items as itemsTable, groups as groupsTable, groupItems, recipients as recipientsTable } from '../db/schema';
import { getGroups, getItems, getRecipients } from '../db/queries';
import { buildGroupComposite, formatGroupForSignal, sendSignalMessage } from './lib/signal';
import type { Locale } from './components/data';

type ItemInput = { name: string; nameZh?: string | null; image?: string | null };
type GroupInput = { store: string; date: string; items: { itemId: string; qty: number }[] };
type RecipientInput = { label: string; phone: string };

export async function createItem(data: ItemInput) {
  await db.insert(itemsTable).values({
    id: randomUUID(),
    name: data.name,
    nameZh: data.nameZh?.trim() ? data.nameZh.trim() : null,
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
        data.items.map((it, position) => ({ groupId: id, itemId: it.itemId, position, qty: it.qty })),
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
        data.items.map((it, position) => ({ groupId: id, itemId: it.itemId, position, qty: it.qty })),
      );
    }
  });
  revalidatePath('/');
}

export async function completeGroup(id: string) {
  await db.update(groupsTable).set({ completed: true }).where(eq(groupsTable.id, id));
  revalidatePath('/');
}

export async function createRecipient(data: RecipientInput) {
  const label = data.label.trim();
  const phone = data.phone.trim();
  if (!label || !phone) throw new Error('Label and phone are required');
  await db.insert(recipientsTable).values({ id: randomUUID(), label, phone });
  revalidatePath('/');
}

export async function deleteRecipient(id: string) {
  await db.delete(recipientsTable).where(eq(recipientsTable.id, id));
  revalidatePath('/');
}

export async function sendGroupToSignal(groupId: string, recipientIds: string[], locale: Locale = 'en') {
  const [groups, items, allRecipients] = await Promise.all([getGroups(), getItems(), getRecipients()]);
  const group = groups.find((g) => g.id === groupId);
  if (!group) throw new Error('Group not found');
  const phones = allRecipients.filter((r) => recipientIds.includes(r.id)).map((r) => r.phone);
  if (phones.length === 0) throw new Error('No recipients selected');
  const text = formatGroupForSignal(group, items, locale);
  const composite = await buildGroupComposite(group, items, locale);
  await sendSignalMessage(text, phones, composite ? [composite] : []);
}
