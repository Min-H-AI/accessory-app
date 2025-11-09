import { useState, useCallback } from "react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { Upload, X, Loader2, Sparkles } from "lucide-react";

const CATEGORIES = [
  { value: "bracelet", label: "ブレスレット" },
  { value: "necklace", label: "ネックレス" },
  { value: "earring", label: "イヤリング" },
  { value: "piercing", label: "ピアス" },
  { value: "ring", label: "リング" },
  { value: "other", label: "その他" },
] as const;

interface ImagePreview {
  file: File;
  preview: string;
  type: "main" | "sub";
  order: number;
}

export default function ProductRegister() {
  const [, navigate] = useLocation();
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

  const createProduct = trpc.products.create.useMutation();
  const uploadImage = trpc.images.upload.useMutation();
  const generateDescription = trpc.products.generateDescription.useMutation();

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
  const removeImage = (index: number) => {
    setImages((prev) => {
      const newImages = prev.filter((_, i) => i !== index);
      // メイン画像を再設定
      if (newImages.length > 0 && prev[index].type === "main") {
        newImages[0].type = "main";
      }
      // order を再設定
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

    if (images.length === 0) {
      toast.error("画像を1枚以上アップロードしてください");
      return;
    }

    try {
      // 商品作成
      const product = await createProduct.mutateAsync({
        name: formData.name,
        category: formData.category,
        mainStone: formData.mainStone || undefined,
        description: formData.description,
        price: Number(formData.price),
        cost: Number(formData.cost),
      });

      // 画像アップロード
      for (const image of images) {
        await uploadImage.mutateAsync({
          productId: product.id,
          imageData: image.preview,
          imageType: image.type,
          order: image.order,
        });
      }

      toast.success("商品を登録しました");
      navigate("/products");
    } catch (error) {
      toast.error("商品の登録に失敗しました");
    }
  };

  return (
    <div className="min-h-screen bg-background py-8">
      <div className="container max-w-4xl">
        <h1 className="text-3xl font-bold mb-8">商品登録</h1>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* 画像アップロード */}
          <Card>
            <CardHeader>
              <CardTitle>商品画像</CardTitle>
              <CardDescription>メイン画像1枚 + サブ画像最大4枚まで登録できます</CardDescription>
            </CardHeader>
            <CardContent>
              {images.length === 0 ? (
                <div
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                  className="border-2 border-dashed border-border rounded-lg p-12 text-center hover:border-primary transition-colors cursor-pointer"
                  onClick={() => document.getElementById("image-upload")?.click()}
                >
                  <Upload className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                  <p className="text-lg mb-2">写真をドラッグ&ドロップ</p>
                  <p className="text-sm text-muted-foreground">またはクリックして選択</p>
                  <input
                    id="image-upload"
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={(e) => handleImageUpload(e.target.files)}
                  />
                </div>
              ) : (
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
              )}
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
              onClick={() => navigate("/products")}
            >
              キャンセル
            </Button>
            <Button
              type="submit"
              className="flex-1"
              disabled={createProduct.isPending || uploadImage.isPending}
            >
              {createProduct.isPending || uploadImage.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  登録中...
                </>
              ) : (
                "登録する"
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
