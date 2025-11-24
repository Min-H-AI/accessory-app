import { useState } from "react";
import { useLocation, useRoute } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { ArrowLeft, Edit, Trash2, Loader2, Image as ImageIcon, Sparkles, Download, ArrowUp, Home } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";

const CATEGORY_LABELS: Record<string, string> = {
  bracelet: "ブレスレット",
  necklace: "ネックレス",
  earring: "イヤリング",
  piercing: "ピアス",
  ring: "リング",
  other: "その他",
};

export default function ProductDetail() {
  const [, navigate] = useLocation();
  const [, params] = useRoute("/products/:id");
  const productId = params?.id ? Number(params.id) : 0;

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [generateDialogOpen, setGenerateDialogOpen] = useState(false);
  const [modelType, setModelType] = useState("female");
  const [background, setBackground] = useState("simple");
  const [isGenerating, setIsGenerating] = useState(false);

  const { data: product, isLoading } = trpc.products.getById.useQuery({ id: productId });
  const { data: images } = trpc.images.listByProduct.useQuery({ productId });
  const { data: generatedImages } = trpc.generatedImages.listByProduct.useQuery({ productId });
  
  const deleteProduct = trpc.products.delete.useMutation({
    onSuccess: () => {
      toast.success("商品を削除しました");
      navigate("/products");
    },
    onError: () => {
      toast.error("商品の削除に失敗しました");
    },
  });

  const generateWornImage = trpc.generatedImages.generate.useMutation();
  const deleteGeneratedImage = trpc.generatedImages.delete.useMutation();
  const utils = trpc.useUtils();

  const handleDeleteGeneratedImage = async (imageId: number) => {
    try {
      await deleteGeneratedImage.mutateAsync({ id: imageId });
      await utils.generatedImages.listByProduct.invalidate({ productId });
      toast.success("着画を削除しました");
    } catch (error) {
      toast.error("着画の削除に失敗しました");
    }
  };

  const handleDelete = async () => {
    await deleteProduct.mutateAsync({ id: productId });
    setDeleteDialogOpen(false);
  };

  const handleDownloadImage = async (imageUrl: string, filename: string) => {
    try {
      const response = await fetch(imageUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast.success("画像をダウンロードしました");
    } catch (error) {
      toast.error("ダウンロードに失敗しました");
    }
  };

  const handleGenerateWornImage = async () => {
    if (!product) return;

    const mainImage = images?.find(img => img.imageType === "main");
    if (!mainImage) {
      toast.error("メイン画像が見つかりません");
      return;
    }

    setIsGenerating(true);
    try {
      await generateWornImage.mutateAsync({
        productId: product.id,
        productImageUrl: mainImage.imageUrl,
        category: product.category,
        modelType,
        background,
      });

      toast.success("着画を生成しました");
      utils.generatedImages.listByProduct.invalidate({ productId });
      setGenerateDialogOpen(false);
    } catch (error) {
      toast.error("着画の生成に失敗しました");
    } finally {
      setIsGenerating(false);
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

  const profit = product.price - product.cost;
  const profitRate = ((profit / product.price) * 100).toFixed(1);

  const handleScrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-background py-8">
      <div className="container max-w-6xl">
        {/* ヘッダー */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex gap-2">
            <Button variant="ghost" onClick={() => navigate("/")}>
              <Home className="w-4 h-4 mr-2" />
              ホーム
            </Button>
            <Button variant="ghost" onClick={() => navigate("/products")}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              一覧に戻る
            </Button>
            <Button variant="outline" onClick={handleScrollToTop}>
              <ArrowUp className="w-4 h-4 mr-2" />
              トップへ
            </Button>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => navigate(`/products/${productId}/edit`)}>
              <Edit className="w-4 h-4 mr-2" />
              編集
            </Button>
            <Button variant="destructive" onClick={() => setDeleteDialogOpen(true)}>
              <Trash2 className="w-4 h-4 mr-2" />
              削除
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* 画像エリア */}
          <div>
            <Card>
              <CardContent className="p-6">
                <div className="aspect-square bg-muted rounded-lg mb-4 flex items-center justify-center">
                  {images && images.length > 0 ? (
                    <img
                      src={images.find(img => img.imageType === "main")?.imageUrl || images[0].imageUrl}
                      alt={product.name}
                      className="w-full h-full object-cover rounded-lg cursor-pointer"
                      onClick={() => setSelectedImage(images.find(img => img.imageType === "main")?.imageUrl || images[0].imageUrl)}
                    />
                  ) : (
                    <ImageIcon className="w-16 h-16 text-muted-foreground" />
                  )}
                </div>
                {images && images.length > 1 && (
                  <div className="grid grid-cols-4 gap-2">
                    {images?.map((image, index) => (
                      <div
                        key={image.id}
                        className="aspect-square bg-muted rounded relative group"
                      >
                        <img
                          src={image.imageUrl}
                          alt=""
                          className="w-full h-full object-cover rounded cursor-pointer"
                          onClick={() => setSelectedImage(image.imageUrl)}
                        />
                        <Button
                          size="icon"
                          variant="secondary"
                          className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDownloadImage(image.imageUrl, `${product.name}_${index + 1}.jpg`);
                          }}
                        >
                          <Download className="w-4 h-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* 着画 */}
            {generatedImages && generatedImages.length > 0 && (
              <Card className="mt-4">
                <CardHeader>
                  <CardTitle>着画</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-3 gap-2">
                    {generatedImages.map((image, index) => (
                      <div
                        key={image.id}
                        className="aspect-square bg-muted rounded relative group"
                      >
                        <img
                          src={image.imageUrl}
                          alt="着画"
                          className="w-full h-full object-cover rounded cursor-pointer"
                          onClick={() => setSelectedImage(image.imageUrl)}
                        />
                        <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
                          <Button
                            size="icon"
                            variant="secondary"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDownloadImage(image.imageUrl, `${product.name}_着画_${index + 1}.jpg`);
                            }}
                          >
                            <Download className="w-4 h-4" />
                          </Button>
                          <Button
                            size="icon"
                            variant="destructive"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteGeneratedImage(image.id);
                            }}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* 商品情報 */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-2xl">{product.name}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">カテゴリー</p>
                  <p className="font-medium">{CATEGORY_LABELS[product.category]}</p>
                </div>

                {product.mainStone && (
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">メインの石</p>
                    <p className="font-medium">{product.mainStone}</p>
                  </div>
                )}

                <div>
                  <p className="text-sm text-muted-foreground mb-1">説明・石の意味</p>
                  <p className="whitespace-pre-wrap">{product.description}</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>価格情報</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground">販売価格</span>
                    <span className="text-2xl font-bold text-primary">¥{product.price.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground">材料原価</span>
                    <span className="text-lg">¥{product.cost.toLocaleString()}</span>
                  </div>
                  <div className="border-t pt-4">
                    <div className="flex justify-between items-center mb-2">
                      <span className="font-semibold">利益</span>
                      <span className="text-xl font-bold text-secondary">¥{profit.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="font-semibold">利益率</span>
                      <span className="text-xl font-bold text-accent">{profitRate}%</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>登録情報</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">登録日時</span>
                  <span>{new Date(product.createdAt).toLocaleString("ja-JP")}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">更新日時</span>
                  <span>{new Date(product.updatedAt).toLocaleString("ja-JP")}</span>
                </div>
              </CardContent>
            </Card>

            <Button className="w-full" onClick={() => setGenerateDialogOpen(true)}>
              <Sparkles className="w-4 h-4 mr-2" />
              着画を生成
            </Button>
          </div>
        </div>
      </div>

      {/* 削除確認ダイアログ */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>商品を削除しますか?</DialogTitle>
            <DialogDescription>
              この操作は取り消せません。商品に関連する画像もすべて削除されます。
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
              キャンセル
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={deleteProduct.isPending}
            >
              {deleteProduct.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  削除中...
                </>
              ) : (
                "削除する"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 着画生成ダイアログ */}
      <Dialog open={generateDialogOpen} onOpenChange={setGenerateDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>着画を生成</DialogTitle>
            <DialogDescription>
              モデルと背景を選択してください
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="modelType">モデルタイプ</Label>
              <Select value={modelType} onValueChange={setModelType}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="female">女性モデル</SelectItem>
                  <SelectItem value="male">男性モデル</SelectItem>
                  <SelectItem value="hand">手元のみ</SelectItem>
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
                  <SelectItem value="simple">シンプル</SelectItem>
                  <SelectItem value="cafe">カフェ</SelectItem>
                  <SelectItem value="nature">自然</SelectItem>
                  <SelectItem value="studio">スタジオ</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setGenerateDialogOpen(false)}>
              キャンセル
            </Button>
            <Button
              onClick={handleGenerateWornImage}
              disabled={isGenerating}
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  生成中...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 mr-2" />
                  生成
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 画像拡大モーダル */}
      <Dialog open={!!selectedImage} onOpenChange={() => setSelectedImage(null)}>
        <DialogContent className="max-w-4xl">
          {selectedImage && (
            <img src={selectedImage} alt="" className="w-full h-auto" />
          )}
        </DialogContent>
      </Dialog>

      {/* Homeに移動ボタン */}
      <div className="fixed bottom-8 right-8 z-50">
        <Button
          size="lg"
          onClick={() => navigate("/")}
          className="rounded-full shadow-lg bg-primary text-primary-foreground hover:bg-primary/90"
        >
          <Home className="w-5 h-5 mr-2" />
          Homeに移動
        </Button>
      </div>
    </div>
  );
}
