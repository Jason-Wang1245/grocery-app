import { db } from './index';
import { items as itemsTable, groups as groupsTable, groupItems } from './schema';
import { CATALOGUE, GROUPS_SEED } from '../app/components/data';

async function main() {
  console.log('Clearing tables…');
  await db.delete(groupItems);
  await db.delete(groupsTable);
  await db.delete(itemsTable);

  console.log(`Inserting ${CATALOGUE.length} items…`);
  await db.insert(itemsTable).values(
    CATALOGUE.map((it) => ({
      id: it.id,
      name: it.name,
      nameZh: it.nameZh,
      cat: it.cat,
      qty: it.qty,
      hue: it.hue,
    })),
  );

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
        g.items.map((itemId, position) => ({ groupId: g.id, itemId, position })),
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
