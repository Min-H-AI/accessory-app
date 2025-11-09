import { useState } from "react";
import { useLocation, useRoute } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { ArrowLeft, Loader2, Sparkles } from "lucide-react";

const MODEL_TYPES = [
  { value: "female", label: "女性モデル" },
  { value: "male", label: "男性モデル" },
  { value: "hand", label: "手元のみ" },
];

const BACKGROUNDS = [
  { value: "simple", label: "シンプル" },
  { value: "cafe", label: "カフェ" },
  { value: "nature", label: "自然" },
  { value: "studio", label: "スタジオ" },
];

export default function GenerateWornImage() {
  const [, navigate] = useLocation();
  const [, params] = useRoute("/products/:id/generate-worn");
  const productId = params?.id ? Number(params.id) : 0;

  const [modelType, setModelType] = useState("female");
  const [background, setBackground] = useState("simple");
  const [generatedImageUrl, setGeneratedImageUrl] = useState<string | null>(null);

  const { data: product, isLoading: productLoading } = trpc.products.getById.useQuery({ id: productId });
  const { data: images } = trpc.images.listByProduct.useQuery({ productId });
  const generateWornImage = trpc.generatedImages.generate.useMutation();
  const utils = trpc.useUtils();

  const handleGenerate = async () => {
    if (!product) {
      toast.error("商品情報が読み込まれていません");
      return;
    }

    const mainImage = images?.find(img => img.imageType === "main");
    if (!mainImage) {
      toast.error("メイン画像が見つかりません");
      return;
    }

    try {
      const result = await generateWornImage.mutateAsync({
        productId: product.id,
        productImageUrl: mainImage.imageUrl,
        category: product.category,
        modelType,
        background,
      });

      setGeneratedImageUrl(result.imageUrl);
      toast.success("着画を生成しました");
      utils.generatedImages.listByProduct.invalidate({ productId });
    } catch (error) {
      toast.error("着画の生成に失敗しました");
    }
  };

  if (productLoading) {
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

  const mainImage = images?.find(img => img.imageType === "main");

  return (
    <div className="min-h-screen bg-background py-8">
      <div className="container max-w-4xl">
        <div className="flex items-center gap-4 mb-8">
          <Button variant="ghost" onClick={() => navigate(`/products/${productId}`)}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            戻る
          </Button>
          <h1 className="text-3xl font-bold">着画生成</h1>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* 設定エリア */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>商品情報</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="font-semibold text-lg mb-2">{product.name}</p>
                {mainImage && (
                  <div className="aspect-square bg-muted rounded-lg overflow-hidden">
                    <img
                      src={mainImage.imageUrl}
                      alt={product.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>生成設定</CardTitle>
                <CardDescription>モデルと背景を選択してください</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="modelType">モデルタイプ</Label>
                  <Select value={modelType} onValueChange={setModelType}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {MODEL_TYPES.map((type) => (
                        <SelectItem key={type.value} value={type.value}>
                          {type.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="background">背景</Label>
                  <Select value={background} onValueChange={setBackground}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {BACKGROUNDS.map((bg) => (
                        <SelectItem key={bg.value} value={bg.value}>
                          {bg.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <Button
                  className="w-full"
                  onClick={handleGenerate}
                  disabled={generateWornImage.isPending || !mainImage}
                >
                  {generateWornImage.isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      生成中...（20秒程度かかります）
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 mr-2" />
                      着画を生成
                    </>
                  )}
                </Button>

                {!mainImage && (
                  <p className="text-sm text-destructive text-center">
                    メイン画像が必要です
                  </p>
                )}
              </CardContent>
            </Card>
          </div>

          {/* プレビューエリア */}
          <div>
            <Card>
              <CardHeader>
                <CardTitle>生成結果</CardTitle>
                <CardDescription>生成された着画がここに表示されます</CardDescription>
              </CardHeader>
              <CardContent>
                {generatedImageUrl ? (
                  <div className="space-y-4">
                    <div className="aspect-square bg-muted rounded-lg overflow-hidden">
                      <img
                        src={generatedImageUrl}
                        alt="生成された着画"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        className="flex-1"
                        onClick={handleGenerate}
                        disabled={generateWornImage.isPending}
                      >
                        再生成
                      </Button>
                      <Button
                        className="flex-1"
                        onClick={() => navigate(`/products/${productId}`)}
                      >
                        完了
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="aspect-square bg-muted rounded-lg flex items-center justify-center">
                    <div className="text-center text-muted-foreground">
                      <Sparkles className="w-12 h-12 mx-auto mb-4" />
                      <p>設定を選択して生成ボタンを押してください</p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
