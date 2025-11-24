import { useState } from "react";
import { Link, useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Plus, Search, Image as ImageIcon, Home } from "lucide-react";

function ProductImage({ productId, productName }: { productId: number; productName: string }) {
  const { data: images } = trpc.images.listByProduct.useQuery({ productId });
  const mainImage = images?.find(img => img.imageType === "main") || images?.[0];

  return (
    <div className="aspect-square bg-muted relative">
      {mainImage ? (
        <img
          src={mainImage.imageUrl}
          alt={productName}
          className="w-full h-full object-cover"
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center text-muted-foreground">
          <ImageIcon className="w-12 h-12" />
        </div>
      )}
    </div>
  );
}

const CATEGORIES = [
  { value: "all", label: "すべて" },
  { value: "bracelet", label: "ブレスレット" },
  { value: "necklace", label: "ネックレス" },
  { value: "earring", label: "イヤリング" },
  { value: "piercing", label: "ピアス" },
  { value: "ring", label: "リング" },
  { value: "other", label: "その他" },
] as const;

export default function ProductList() {
  const [, navigate] = useLocation();
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [sortBy, setSortBy] = useState<"date" | "price" | "profit">("date");

  const { data: products, isLoading } = trpc.products.list.useQuery();

  // フィルタリングとソート
  const filteredProducts = products
    ?.filter((product) => {
      const matchesSearch = product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        product.mainStone?.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory = categoryFilter === "all" || product.category === categoryFilter;
      return matchesSearch && matchesCategory;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case "date":
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        case "price":
          return b.price - a.price;
        case "profit":
          return (b.price - b.cost) - (a.price - a.cost);
        default:
          return 0;
      }
    });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background py-8">
      <div className="container">
        {/* ヘッダー */}
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-3xl font-bold">商品一覧</h1>
          <Link href="/products/new">
            <Button>
              <Plus className="w-4 h-4 mr-2" />
              新規登録
            </Button>
          </Link>
        </div>

        {/* 検索・フィルター */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="作品名や石の名前で検索..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger>
              <SelectValue placeholder="カテゴリー" />
            </SelectTrigger>
            <SelectContent>
              {CATEGORIES.map((cat) => (
                <SelectItem key={cat.value} value={cat.value}>
                  {cat.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={sortBy} onValueChange={(value: any) => setSortBy(value)}>
            <SelectTrigger>
              <SelectValue placeholder="並び替え" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="date">登録日順</SelectItem>
              <SelectItem value="price">価格順</SelectItem>
              <SelectItem value="profit">利益率順</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* 商品カード */}
        {filteredProducts && filteredProducts.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {filteredProducts.map((product) => {
              const profit = product.price - product.cost;
              const profitRate = ((profit / product.price) * 100).toFixed(1);

              return (
                <Card key={product.id} className="overflow-hidden hover:shadow-lg transition-shadow cursor-pointer h-full">
                  <Link href={`/products/${product.id}`} style={{ textDecoration: 'none', color: 'inherit', display: 'block' }}>
                    <ProductImage productId={product.id} productName={product.name} />
                    <CardContent className="p-4">
                      <h3 className="font-semibold text-lg mb-2 line-clamp-1">{product.name}</h3>
                      <p className="text-2xl font-bold text-primary mb-2">¥{product.price.toLocaleString()}</p>
                      <div className="text-sm text-muted-foreground space-y-1">
                        <p>原価: ¥{product.cost.toLocaleString()}</p>
                        <p>利益: ¥{profit.toLocaleString()}</p>
                        <p className="text-secondary font-semibold">(利益率: {profitRate}%)</p>
                      </div>
                    </CardContent>
                  </Link>
                  <CardFooter className="p-4 pt-0 flex gap-2">
                    <Button variant="outline" size="sm" className="flex-1" asChild>
                      <Link href={`/products/${product.id}`}>詳細</Link>
                    </Button>
                    <Button variant="outline" size="sm" className="flex-1" asChild>
                      <Link href={`/products/${product.id}/edit`}>編集</Link>
                    </Button>
                  </CardFooter>
                </Card>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-16">
            <p className="text-muted-foreground mb-4">商品が登録されていません</p>
            <Link href="/products/new">
              <Button>
                <Plus className="w-4 h-4 mr-2" />
                最初の商品を登録
              </Button>
            </Link>
          </div>
        )}
      </div>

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
