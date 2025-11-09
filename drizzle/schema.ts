import { int, mysqlEnum, mysqlTable, text, timestamp, varchar } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Products table - 商品情報を管理
 */
export const products = mysqlTable("products", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(), // 作成者ID
  name: varchar("name", { length: 100 }).notNull(), // 作品名
  category: mysqlEnum("category", [
    "bracelet",
    "necklace",
    "earring",
    "piercing",
    "ring",
    "other"
  ]).notNull(), // 作品の種類
  mainStone: varchar("mainStone", { length: 100 }), // メインの石（オプション）
  description: text("description").notNull(), // 説明・石の意味
  price: int("price").notNull(), // 販売価格（円）
  cost: int("cost").notNull(), // 材料原価（円）
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Product = typeof products.$inferSelect;
export type InsertProduct = typeof products.$inferInsert;

/**
 * Images table - 商品画像を管理
 */
export const images = mysqlTable("images", {
  id: int("id").autoincrement().primaryKey(),
  productId: int("productId").notNull(), // 外部キー
  imageUrl: text("imageUrl").notNull(), // 画像のURL
  imageKey: varchar("imageKey", { length: 255 }).notNull(), // S3のキー
  imageType: mysqlEnum("imageType", ["main", "sub", "worn"]).notNull(), // メイン/サブ/着画
  order: int("order").notNull().default(0), // 表示順序
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Image = typeof images.$inferSelect;
export type InsertImage = typeof images.$inferInsert;

/**
 * Generated images table - AI生成着画を管理
 */
export const generatedImages = mysqlTable("generatedImages", {
  id: int("id").autoincrement().primaryKey(),
  productId: int("productId").notNull(), // 外部キー
  imageUrl: text("imageUrl").notNull(), // 生成画像のURL
  imageKey: varchar("imageKey", { length: 255 }).notNull(), // S3のキー
  modelType: varchar("modelType", { length: 50 }), // 男性/女性/手元
  background: varchar("background", { length: 50 }), // 背景タイプ
  prompt: text("prompt"), // 使用したプロンプト
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type GeneratedImage = typeof generatedImages.$inferSelect;
export type InsertGeneratedImage = typeof generatedImages.$inferInsert;
