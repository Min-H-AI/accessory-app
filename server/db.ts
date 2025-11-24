import { eq, desc, and, like, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, users, products, InsertProduct, Product, images, InsertImage, Image, generatedImages, InsertGeneratedImage, GeneratedImage } from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// Product queries
export async function createProduct(product: InsertProduct): Promise<Product> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(products).values(product);
  const insertedId = Number(result[0].insertId);
  
  const inserted = await db.select().from(products).where(eq(products.id, insertedId)).limit(1);
  return inserted[0];
}

export async function getProductById(id: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(products).where(eq(products.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getProductsByUserId(userId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(products).where(eq(products.userId, userId)).orderBy(desc(products.createdAt));
}

export async function getAllProducts() {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(products).orderBy(desc(products.createdAt));
}

export async function updateProduct(id: number, data: Partial<InsertProduct>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.update(products).set(data).where(eq(products.id, id));
  return await getProductById(id);
}

export async function deleteProduct(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  // Delete related images first
  await db.delete(images).where(eq(images.productId, id));
  await db.delete(generatedImages).where(eq(generatedImages.productId, id));
  
  await db.delete(products).where(eq(products.id, id));
}

export async function searchProducts(query: string, userId?: number) {
  const db = await getDb();
  if (!db) return [];

  const conditions = [
    like(products.name, `%${query}%`)
  ];

  if (userId !== undefined) {
    conditions.push(eq(products.userId, userId));
  }

  return await db.select().from(products).where(and(...conditions)).orderBy(desc(products.createdAt));
}

// Image queries
export async function createImage(image: InsertImage): Promise<Image> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(images).values(image);
  const insertedId = Number(result[0].insertId);
  
  const inserted = await db.select().from(images).where(eq(images.id, insertedId)).limit(1);
  return inserted[0];
}

export async function getImagesByProductId(productId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(images).where(eq(images.productId, productId)).orderBy(images.order);
}

export async function deleteImage(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.delete(images).where(eq(images.id, id));
}

// Generated image queries
export async function createGeneratedImage(image: InsertGeneratedImage): Promise<GeneratedImage> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(generatedImages).values(image);
  const insertedId = Number(result[0].insertId);
  
  const inserted = await db.select().from(generatedImages).where(eq(generatedImages.id, insertedId)).limit(1);
  return inserted[0];
}

export async function getGeneratedImagesByProductId(productId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(generatedImages).where(eq(generatedImages.productId, productId)).orderBy(desc(generatedImages.createdAt));
}

export async function deleteGeneratedImage(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.delete(generatedImages).where(eq(generatedImages.id, id));
}
