import { pgTable, text, integer, boolean, timestamp, primaryKey } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

export const items = pgTable('items', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  nameZh: text('name_zh'),
  hue: integer('hue').notNull().default(38),
  image: text('image'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const groups = pgTable('groups', {
  id: text('id').primaryKey(),
  store: text('store').notNull(),
  date: text('date').notNull(),
  completed: boolean('completed').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const groupItems = pgTable(
  'group_items',
  {
    groupId: text('group_id')
      .notNull()
      .references(() => groups.id, { onDelete: 'cascade' }),
    itemId: text('item_id')
      .notNull()
      .references(() => items.id, { onDelete: 'cascade' }),
    position: integer('position').notNull().default(0),
    qty: integer('qty').notNull().default(1),
  },
  (t) => [primaryKey({ columns: [t.groupId, t.itemId] })],
);

export const groupsRelations = relations(groups, ({ many }) => ({
  groupItems: many(groupItems),
}));

export const itemsRelations = relations(items, ({ many }) => ({
  groupItems: many(groupItems),
}));

export const groupItemsRelations = relations(groupItems, ({ one }) => ({
  group: one(groups, { fields: [groupItems.groupId], references: [groups.id] }),
  item: one(items, { fields: [groupItems.itemId], references: [items.id] }),
}));

export const recipients = pgTable('recipients', {
  id: text('id').primaryKey(),
  label: text('label').notNull(),
  phone: text('phone').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});
