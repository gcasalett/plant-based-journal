import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

export const plants = sqliteTable('plants', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  species: text('species'),
  description: text('description'),
  imagePath: text('image_path'),
  createdAt: text('created_at').default(sql`CURRENT_TIMESTAMP`),
});

export const journalEntries = sqliteTable('journal_entries', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  plantId: integer('plant_id')
    .notNull()
    .references(() => plants.id, { onDelete: 'cascade' }),
  note: text('note').notNull(),
  createdAt: text('created_at').default(sql`CURRENT_TIMESTAMP`),
});

export const entryImages = sqliteTable('entry_images', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  entryId: integer('entry_id')
    .notNull()
    .references(() => journalEntries.id, { onDelete: 'cascade' }),
  imagePath: text('image_path').notNull(),
  createdAt: text('created_at').default(sql`CURRENT_TIMESTAMP`),
});
