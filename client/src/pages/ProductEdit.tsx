import { useState, useCallback, useEffect } from "react";
import { useLocation, useRoute } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { Upload, X, Loader2, Sparkles, ArrowLeft } from "lucide-react";

const CATEGORIES = [
  { value: "bracelet", label: "ブレスレット" },
  { value: "necklace", label: "ネックレス" },
  { value: "earring", label: "イヤリング" },
  { value: "piercing", label: "ピアス" },
  { value: "ring", label: "リング" },
  { value: "other", label: "その他" },
] as const;

interface ImagePreview {
  id?: number;
  file?: File;
  preview: string;
  type: "main" | "sub";
  order: number;
  isExisting?: boolean;
}

export default function ProductEdit() {
  const [, navigate] = useLocation();
  const [, params] = useRoute("/products/:id/edit");
  const productId = params?.id ? Number(params.id) : 0;

  const [images, setImages] = useState<ImagePreview[]>([]);
  const [formData, setFormData] = useState({
    name: "",
    category: "" as any,
    mainStone: "",
    description: "",
    price: "",
    cost: "",
  });
  const [isGenerating, setIsGenerating] = useState(false);

  const { data: product, isLoading } = trpc.products.getById.useQuery({ id: productId });
  const { data: existingImages } = trpc.images.listByProduct.useQuery({ productId });
  
  const updateProduct = trpc.products.update.useMutation();
  const uploadImage = trpc.images.upload.useMutation();
  const deleteImage = trpc.images.delete.useMutation();
  const generateDescription = trpc.products.generateDescription.useMutation();
  const utils = trpc.useUtils();

  // 既存データの読み込み
  useEffect(() => {
    if (product) {
      setFormData({
        name: product.name,
        category: product.category,
        mainStone: product.mainStone || "",
        description: product.description,
        price: product.price.toString(),
        cost: product.cost.toString(),
      });
    }
  }, [product]);

  useEffect(() => {
    if (existingImages) {
      setImages(existingImages.map(img => ({
        id: img.id,
        preview: img.imageUrl,
        type: img.imageType as "main" | "sub",
        order: img.order,
        isExisting: true,
      })));
    }
  }, [existingImages]);

  // 画像アップロード処理
  const handleImageUpload = useCallback((files: FileList | null) => {
    if (!files) return;

    const newImages: ImagePreview[] = [];
    const remainingSlots = 5 - images.length;

    for (let i = 0; i < Math.min(files.length, remainingSlots); i++) {
      const file = files[i];
      if (!file.type.startsWith("image/")) continue;

      const reader = new FileReader();
      reader.onload = (e) => {
        const preview = e.target?.result as string;
        newImages.push({
          file,
          preview,
          type: images.length === 0 && newImages.length === 0 ? "main" : "sub",
          order: images.length + newImages.length,
          isExisting: false,
        });

        if (newImages.length === Math.min(files.length, remainingSlots)) {
          setImages((prev) => [...prev, ...newImages]);
        }
      };
      reader.readAsDataURL(file);
    }
  }, [images.length]);

  // ドラッグ&ドロップ処理
  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    handleImageUpload(e.dataTransfer.files);
  }, [handleImageUpload]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
  }, []);

  // 画像削除
  const removeImage = async (index: number) => {
    const image = images[index];
    
    if (image.isExisting && image.id) {
      try {
        await deleteImage.mutateAsync({ id: image.id });
        toast.success("画像を削除しました");
      } catch (error) {
        toast.error("画像の削除に失敗しました");
        return;
      }
    }

    setImages((prev) => {
      const newImages = prev.filter((_, i) => i !== index);
      if (newImages.length > 0 && prev[index].type === "main") {
        newImages[0].type = "main";
      }
      return newImages.map((img, i) => ({ ...img, order: i }));
    });
  };

  // AI説明文生成
  const handleGenerateDescription = async () => {
    if (!formData.category) {
      toast.error("作品の種類を選択してください");
      return;
    }

    setIsGenerating(true);
    try {
      const mainImage = images.find(img => img.type === "main");
      const result = await generateDescription.mutateAsync({
        category: formData.category,
        mainStone: formData.mainStone || undefined,
        imageUrl: mainImage?.preview,
      });

      if (typeof result.description === 'string') {
        setFormData(prev => ({ ...prev, description: result.description as string }));
      }
      toast.success("説明文を生成しました");
    } catch (error) {
      toast.error("説明文の生成に失敗しました");
    } finally {
      setIsGenerating(false);
    }
  };

  // 利益計算
  const profit = formData.price && formData.cost 
    ? Number(formData.price) - Number(formData.cost)
    : 0;
  const profitRate = formData.price && Number(formData.price) > 0
    ? ((profit / Number(formData.price)) * 100).toFixed(1)
    : "0";

  // フォーム送信
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name || !formData.category || !formData.description || !formData.price || !formData.cost) {
      toast.error("必須項目を入力してください");
      return;
    }

    try {
      // 商品更新
      await updateProduct.mutateAsync({
        id: productId,
        name: formData.name,
        category: formData.category,
        mainStone: formData.mainStone || undefined,
        description: formData.description,
        price: Number(formData.price),
        cost: Number(formData.cost),
      });

      // 新しい画像をアップロード
      for (const image of images.filter(img => !img.isExisting && img.file)) {
        await uploadImage.mutateAsync({
          productId: productId,
          imageData: image.preview,
          imageType: image.type,
          order: image.order,
        });
      }

      toast.success("商品を更新しました");
      utils.products.getById.invalidate({ id: productId });
      navigate(`/products/${productId}`);
    } catch (error) {
      toast.error("商品の更新に失敗しました");
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground mb-4">商品が見つかりません</p>
          <Button onClick={() => navigate("/products")}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            一覧に戻る
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background py-8">
      <div className="container max-w-4xl">
        <div className="flex items-center gap-4 mb-8">
          <Button variant="ghost" onClick={() => navigate(`/products/${productId}`)}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            戻る
          </Button>
          <h1 className="text-3xl font-bold">商品編集</h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* 画像アップロード */}
          <Card>
            <CardHeader>
              <CardTitle>商品画像</CardTitle>
              <CardDescription>メイン画像1枚 + サブ画像最大4枚まで登録できます</CardDescription>
            </CardHeader>
            <CardContent>
              <div>
                <div className="grid grid-cols-5 gap-4 mb-4">
                  {images.map((image, index) => (
                    <div key={index} className="relative group">
                      <img
                        src={image.preview}
                        alt={`Preview ${index + 1}`}
                        className="w-full h-32 object-cover rounded-lg"
                      />
                      <button
                        type="button"
                        onClick={() => removeImage(index)}
                        className="absolute top-1 right-1 bg-destructive text-destructive-foreground rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <X className="w-4 h-4" />
                      </button>
                      {image.type === "main" && (
                        <div className="absolute bottom-1 left-1 bg-primary text-primary-foreground text-xs px-2 py-1 rounded">
                          メイン
                        </div>
                      )}
                    </div>
                  ))}
                  {images.length < 5 && (
                    <div
                      onClick={() => document.getElementById("image-upload-more")?.click()}
                      onDrop={handleDrop}
                      onDragOver={handleDragOver}
                      className="w-full h-32 border-2 border-dashed border-border rounded-lg flex items-center justify-center cursor-pointer hover:border-primary transition-colors"
                    >
                      <Upload className="w-8 h-8 text-muted-foreground" />
                      <input
                        id="image-upload-more"
                        type="file"
                        accept="image/*"
                        multiple
                        className="hidden"
                        onChange={(e) => handleImageUpload(e.target.files)}
                      />
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 商品情報 */}
          <Card>
            <CardHeader>
              <CardTitle>商品情報</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="mainStone">メインの石（オプション）</Label>
                  <Input
                    id="mainStone"
                    placeholder="例: アメジスト"
                    value={formData.mainStone}
                    onChange={(e) => setFormData(prev => ({ ...prev, mainStone: e.target.value }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="category">作品の種類 *</Label>
                  <Select value={formData.category} onValueChange={(value) => setFormData(prev => ({ ...prev, category: value as any }))}>
                    <SelectTrigger>
                      <SelectValue placeholder="選択してください" />
                    </SelectTrigger>
                    <SelectContent>
                      {CATEGORIES.map((cat) => (
                        <SelectItem key={cat.value} value={cat.value}>
                          {cat.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="name">作品名 *</Label>
                <Input
                  id="name"
                  placeholder="例: アメジストブレスレット"
                  maxLength={100}
                  value={formData.name}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  required
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="description">説明・石の意味 *</Label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleGenerateDescription}
                    disabled={isGenerating || !formData.category}
                  >
                    {isGenerating ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        生成中...
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4 mr-2" />
                        AIで説明文を生成
                      </>
                    )}
                  </Button>
                </div>
                <Textarea
                  id="description"
                  placeholder="石の特性や効果、デザインの魅力を記入してください"
                  rows={6}
                  maxLength={500}
                  value={formData.description}
                  onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  required
                />
                <p className="text-sm text-muted-foreground text-right">
                  {formData.description.length} / 500
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="price">販売価格（円）*</Label>
                  <Input
                    id="price"
                    type="number"
                    min="0"
                    placeholder="3500"
                    value={formData.price}
                    onChange={(e) => setFormData(prev => ({ ...prev, price: e.target.value }))}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="cost">材料原価（円）*</Label>
                  <Input
                    id="cost"
                    type="number"
                    min="0"
                    placeholder="1500"
                    value={formData.cost}
                    onChange={(e) => setFormData(prev => ({ ...prev, cost: e.target.value }))}
                    required
                  />
                </div>
              </div>

              {/* 利益表示 */}
              {formData.price && formData.cost && (
                <div className="bg-muted p-4 rounded-lg">
                  <div className="grid grid-cols-3 gap-4 text-center">
                    <div>
                      <p className="text-sm text-muted-foreground">利益</p>
                      <p className="text-xl font-bold text-primary">¥{profit.toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">利益率</p>
                      <p className="text-xl font-bold text-secondary">{profitRate}%</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">原価率</p>
                      <p className="text-xl font-bold">{(100 - Number(profitRate)).toFixed(1)}%</p>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* 送信ボタン */}
          <div className="flex gap-4">
            <Button
              type="button"
              variant="outline"
              className="flex-1"
              onClick={() => navigate(`/products/${productId}`)}
            >
              キャンセル
            </Button>
            <Button
              type="submit"
              className="flex-1"
              disabled={updateProduct.isPending || uploadImage.isPending}
            >
              {updateProduct.isPending || uploadImage.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  更新中...
                </>
              ) : (
                "更新する"
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
