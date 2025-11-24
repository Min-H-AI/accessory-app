import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { z } from "zod";
import { 
  createProduct, 
  getProductById, 
  getProductsByUserId, 
  getAllProducts,
  updateProduct, 
  deleteProduct,
  searchProducts,
  createImage,
  getImagesByProductId,
  deleteImage,
  createGeneratedImage,
  getGeneratedImagesByProductId,
  deleteGeneratedImage
} from "./db";
import { storagePut } from "./storage";
import { invokeLLM } from "./_core/llm";
import { generateImage } from "./_core/imageGeneration";

// カテゴリーの定義
const categoryEnum = z.enum(["bracelet", "necklace", "earring", "piercing", "ring", "other"]);

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  products: router({
    // 商品一覧取得
    list: publicProcedure.query(async () => {
      return await getAllProducts();
    }),

    // ユーザーの商品一覧取得
    myList: protectedProcedure.query(async ({ ctx }) => {
      return await getProductsByUserId(ctx.user.id);
    }),

    // 商品詳細取得
    getById: publicProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        return await getProductById(input.id);
      }),

    // 商品作成
    create: protectedProcedure
      .input(z.object({
        name: z.string().min(1).max(100),
        category: categoryEnum,
        mainStone: z.string().max(100).optional(),
        description: z.string().min(1),
        price: z.number().min(0),
        cost: z.number().min(0),
      }))
      .mutation(async ({ ctx, input }) => {
        return await createProduct({
          ...input,
          userId: ctx.user.id,
        });
      }),

    // 商品更新
    update: protectedProcedure
      .input(z.object({
        id: z.number(),
        name: z.string().min(1).max(100).optional(),
        category: categoryEnum.optional(),
        mainStone: z.string().max(100).optional(),
        description: z.string().min(1).optional(),
        price: z.number().min(0).optional(),
        cost: z.number().min(0).optional(),
      }))
      .mutation(async ({ input }) => {
        const { id, ...data } = input;
        return await updateProduct(id, data);
      }),

    // 商品削除
    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await deleteProduct(input.id);
        return { success: true };
      }),

    // 商品検索
    search: publicProcedure
      .input(z.object({ query: z.string() }))
      .query(async ({ input }) => {
        return await searchProducts(input.query);
      }),

    // AI説明文生成
    generateDescription: protectedProcedure
      .input(z.object({
        category: categoryEnum,
        mainStone: z.string().optional(),
        imageUrl: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        const categoryNames: Record<string, string> = {
          bracelet: "ブレスレット",
          necklace: "ネックレス",
          earring: "イヤリング",
          piercing: "ピアス",
          ring: "リング",
          other: "アクセサリー"
        };

        const prompt = `この天然石アクセサリーの商品説明文を生成してください。

商品種類: ${categoryNames[input.category]}
${input.mainStone ? `メインの石: ${input.mainStone}` : ''}

以下の要素を含めてください:
- 石の種類と特性
- 期待される効果や意味
- デザインの魅力
- 100〜300文字程度

自然で魅力的な商品説明文を作成してください。`;

        const messages: Array<{
          role: "system" | "user" | "assistant";
          content: string | Array<{ type: "text"; text: string } | { type: "image_url"; image_url: { url: string } }>;
        }> = [
          { role: "system", content: "あなたは天然石アクセサリーの専門家です。魅力的で自然な商品説明文を作成してください。" },
        ];

        if (input.imageUrl) {
          messages.push({
            role: "user",
            content: [
              { type: "text", text: prompt },
              { type: "image_url", image_url: { url: input.imageUrl } }
            ]
          });
        } else {
          messages.push({ role: "user", content: prompt });
        }

        const response = await invokeLLM({ messages });
        return { description: response.choices[0].message.content };
      }),

    // AIタイトル生成
    generateTitle: protectedProcedure
      .input(z.object({
        category: categoryEnum,
        mainStone: z.string().optional(),
        imageUrl: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        const categoryNames: Record<string, string> = {
          bracelet: "ブレスレット",
          necklace: "ネックレス",
          earring: "イヤリング",
          piercing: "ピアス",
          ring: "リング",
          other: "アクセサリー"
        };

        const prompt = `この天然石アクセサリーの魅力的な商品名を生成してください。

商品種類: ${categoryNames[input.category]}
${input.mainStone ? `メインの石: ${input.mainStone}` : ''}

条件:
- 20文字以内
- 石の名前と種類を含む
- 読みやすく覚えやすい
- 商品名のみを返してください（説明や補足情報は不要）`;

        const messages: Array<{
          role: "system" | "user" | "assistant";
          content: string | Array<{ type: "text"; text: string } | { type: "image_url"; image_url: { url: string } }>;
        }> = [
          { role: "system", content: "あなたは天然石アクセサリーのネーミング専門家です。魅力的で記憶に残る商品名を作成してください。" },
        ];

        if (input.imageUrl) {
          messages.push({
            role: "user",
            content: [
              { type: "text", text: prompt },
              { type: "image_url", image_url: { url: input.imageUrl } }
            ]
          });
        } else {
          messages.push({ role: "user", content: prompt });
        }

        const response = await invokeLLM({ messages });
        const content = response.choices[0].message.content;
        const title = typeof content === 'string' ? content.trim() : "";
        return { title };
      }),
  }),

  images: router({
    // 商品の画像一覧取得
    listByProduct: publicProcedure
      .input(z.object({ productId: z.number() }))
      .query(async ({ input }) => {
        return await getImagesByProductId(input.productId);
      }),

    // 画像アップロード
    upload: protectedProcedure
      .input(z.object({
        productId: z.number(),
        imageData: z.string(), // base64
        imageType: z.enum(["main", "sub", "worn"]),
        order: z.number().default(0),
      }))
      .mutation(async ({ ctx, input }) => {
        // base64をBufferに変換
        const base64Data = input.imageData.replace(/^data:image\/\w+;base64,/, '');
        const buffer = Buffer.from(base64Data, 'base64');
        
        // S3にアップロード
        const fileKey = `products/${input.productId}/${Date.now()}-${Math.random().toString(36).substring(7)}.jpg`;
        const { url } = await storagePut(fileKey, buffer, 'image/jpeg');
        
        // DBに保存
        return await createImage({
          productId: input.productId,
          imageUrl: url,
          imageKey: fileKey,
          imageType: input.imageType,
          order: input.order,
        });
      }),

    // 画像削除
    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await deleteImage(input.id);
        return { success: true };
      }),
  }),

  generatedImages: router({
    // 商品の生成画像一覧取得
    listByProduct: publicProcedure
      .input(z.object({ productId: z.number() }))
      .query(async ({ input }) => {
        return await getGeneratedImagesByProductId(input.productId);
      }),

    // 着画生成
    generate: protectedProcedure
      .input(z.object({
        productId: z.number(),
        productImageUrl: z.string(),
        category: categoryEnum,
        modelType: z.string().optional(),
        background: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        const categoryNames: Record<string, string> = {
          bracelet: "bracelet",
          necklace: "necklace",
          earring: "earring",
          piercing: "piercing",
          ring: "ring",
          other: "accessory"
        };

        const prompt = `A professional product photography showing a person wearing a ${categoryNames[input.category]}.
Style: Clean, minimalist, natural lighting.
${input.background ? `Background: ${input.background}.` : 'Background: Simple and clean.'}
${input.modelType ? `Model: ${input.modelType}.` : ''}
Focus on the accessory details. High quality, elegant composition.`;

        // AI画像生成
        const { url: generatedImageUrl } = await generateImage({
          prompt,
          originalImages: [{
            url: input.productImageUrl,
            mimeType: "image/jpeg"
          }]
        });

        if (!generatedImageUrl) {
          throw new Error("画像生成に失敗しました");
        }

        // S3に保存（generateImageが返すURLをそのまま使用）
        const fileKey = `generated/${input.productId}/${Date.now()}-${Math.random().toString(36).substring(7)}.jpg`;
        
        // DBに保存
        return await createGeneratedImage({
          productId: input.productId,
          imageUrl: generatedImageUrl,
          imageKey: fileKey,
          modelType: input.modelType ?? null,
          background: input.background ?? null,
          prompt: prompt ?? null,
        });
      }),

    // 着画削除
    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await deleteGeneratedImage(input.id);
        return { success: true };
      }),
  }),
});

export type AppRouter = typeof appRouter;
