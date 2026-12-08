import { relations } from "drizzle-orm";
import { boolean, index, integer, pgEnum, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";

export const role = pgEnum("role", ["ADMIN", "STAFF", "CUSTOMER"]);
export const orderStatus = pgEnum("order_status", ["NEW", "ACCEPTED", "PREPARING", "READY", "DELIVERED", "CANCELLED"]);
export const paymentMethod = pgEnum("payment_method", ["CASH", "CARD", "INSTAPAY", "VODAFONE_CASH"]);
export const paymentStatus = pgEnum("payment_status", ["UNPAID", "PAID", "REFUNDED"]);

export const users = pgTable("users", {
  id: serial().primaryKey(),
  username: text().notNull().unique(),
  name: text().notNull().default(""),
  passwordHash: text("password_hash").notNull(),
  role: role().notNull().default("STAFF"),
  active: boolean().notNull().default(true),
});

export const tables = pgTable("cafe_tables", {
  number: integer().primaryKey(),
  active: boolean().notNull().default(true),
});

export const categories = pgTable("categories", {
  id: serial().primaryKey(),
  nameEn: text("name_en").notNull(),
  nameAr: text("name_ar").notNull(),
  sort: integer().notNull().default(0),
  icon: text().notNull().default("🍽️"),
});

export const items = pgTable("items", {
  id: serial().primaryKey(),
  categoryId: integer("category_id").notNull().references(() => categories.id),
  nameEn: text("name_en").notNull(),
  nameAr: text("name_ar").notNull(),
  descriptionEn: text("description_en").notNull().default(""),
  descriptionAr: text("description_ar").notNull().default(""),
  price: integer().notNull(), // piasters
  imageUrl: text("image_url").notNull().default(""),
  soldOut: boolean("sold_out").notNull().default(false),
  icon: text().notNull().default("☕"),
});

export const optionGroups = pgTable("option_groups", {
  id: serial().primaryKey(),
  itemId: integer("item_id").notNull().references(() => items.id, { onDelete: "cascade" }),
  nameEn: text("name_en").notNull(),
  nameAr: text("name_ar").notNull(),
  required: boolean().notNull().default(false),
  multiple: boolean().notNull().default(false),
});

export const options = pgTable("options", {
  id: serial().primaryKey(),
  groupId: integer("group_id").notNull().references(() => optionGroups.id, { onDelete: "cascade" }),
  nameEn: text("name_en").notNull(),
  nameAr: text("name_ar").notNull(),
  price: integer().notNull().default(0),
});

export const orders = pgTable("orders", {
  id: serial().primaryKey(),
  token: text().notNull().unique(),
  userId: integer("user_id").references(() => users.id), // empty for guests
  clientKey: text("client_key").notNull().unique(),
  tableNumber: integer("table_number").notNull(),
  status: orderStatus().notNull().default("NEW"),
  paymentMethod: paymentMethod("payment_method").notNull(),
  paymentStatus: paymentStatus("payment_status").notNull().default("UNPAID"),
  total: integer().notNull(),
  notes: text().notNull().default(""),
  cancelReason: text("cancel_reason"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index().on(t.createdAt), index().on(t.status)]);

// names and prices are copied so history never changes with the menu
export const orderItems = pgTable("order_items", {
  id: serial().primaryKey(),
  orderId: integer("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  nameEn: text("name_en").notNull(),
  nameAr: text("name_ar").notNull(),
  optionsEn: text("options_en").notNull().default(""),
  optionsAr: text("options_ar").notNull().default(""),
  unitPrice: integer("unit_price").notNull(),
  quantity: integer().notNull(),
}, (t) => [index().on(t.orderId)]);

export const orderEvents = pgTable("order_events", {
  id: serial().primaryKey(),
  orderId: integer("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  kind: text().notNull(), // STATUS or PAYMENT
  value: text().notNull(),
  actor: text().notNull(),
  note: text(),
  at: timestamp({ withTimezone: true }).notNull().defaultNow(),
}, (t) => [index().on(t.orderId)]);

export const categoriesRel = relations(categories, ({ many }) => ({ items: many(items) }));
export const itemsRel = relations(items, ({ one, many }) => ({
  category: one(categories, { fields: [items.categoryId], references: [categories.id] }),
  groups: many(optionGroups),
}));
export const groupsRel = relations(optionGroups, ({ one, many }) => ({
  item: one(items, { fields: [optionGroups.itemId], references: [items.id] }),
  options: many(options),
}));
export const optionsRel = relations(options, ({ one }) => ({
  group: one(optionGroups, { fields: [options.groupId], references: [optionGroups.id] }),
}));
export const ordersRel = relations(orders, ({ many }) => ({ items: many(orderItems), events: many(orderEvents) }));
export const orderItemsRel = relations(orderItems, ({ one }) => ({
  order: one(orders, { fields: [orderItems.orderId], references: [orders.id] }),
}));
export const orderEventsRel = relations(orderEvents, ({ one }) => ({
  order: one(orders, { fields: [orderEvents.orderId], references: [orders.id] }),
}));
