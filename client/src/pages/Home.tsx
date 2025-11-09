import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { APP_TITLE } from "@/const";
import { Gem, Sparkles, Image as ImageIcon, Search } from "lucide-react";

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted">
      {/* ヘッダー */}
      <header className="border-b bg-card/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="container py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Gem className="w-8 h-8 text-primary" />
            <h1 className="text-2xl font-bold">{APP_TITLE}</h1>
          </div>
          <Link href="/products">
            <Button>商品一覧を見る</Button>
          </Link>
        </div>
      </header>

      {/* ヒーローセクション */}
      <section className="container py-20 text-center">
        <div className="max-w-3xl mx-auto">
          <h2 className="text-5xl font-bold mb-6 bg-gradient-to-r from-primary via-secondary to-accent bg-clip-text text-transparent">
            天然石アクセサリーを
            <br />
            もっと簡単に管理
          </h2>
          <p className="text-xl text-muted-foreground mb-8">
            商品登録から説明文生成、着画作成まで。
            <br />
            ハンドメイド作家のための、オールインワン管理システム
          </p>
          <div className="flex gap-4 justify-center">
            <Link href="/products/new">
              <Button size="lg" className="text-lg px-8">
                商品を登録する
              </Button>
            </Link>
            <Link href="/products">
              <Button size="lg" variant="outline" className="text-lg px-8">
                商品一覧を見る
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* 機能紹介 */}
      <section className="container py-16">
        <h3 className="text-3xl font-bold text-center mb-12">主な機能</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card className="border-2 hover:border-primary transition-colors">
            <CardHeader>
              <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
                <Gem className="w-6 h-6 text-primary" />
              </div>
              <CardTitle>簡単登録</CardTitle>
              <CardDescription>
                ドラッグ&ドロップで画像をアップロード。商品情報を入力するだけで簡単に登録できます。
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="border-2 hover:border-secondary transition-colors">
            <CardHeader>
              <div className="w-12 h-12 bg-secondary/10 rounded-lg flex items-center justify-center mb-4">
                <Sparkles className="w-6 h-6 text-secondary" />
              </div>
              <CardTitle>AI説明文生成</CardTitle>
              <CardDescription>
                商品画像と石の情報から、魅力的な説明文を自動生成。時間を大幅に節約できます。
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="border-2 hover:border-accent transition-colors">
            <CardHeader>
              <div className="w-12 h-12 bg-accent/10 rounded-lg flex items-center justify-center mb-4">
                <ImageIcon className="w-6 h-6 text-accent" />
              </div>
              <CardTitle>着画生成</CardTitle>
              <CardDescription>
                AIで着用イメージを自動生成。撮影の手間なく、商品の魅力を伝えられます。
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="border-2 hover:border-primary transition-colors">
            <CardHeader>
              <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
                <Search className="w-6 h-6 text-primary" />
              </div>
              <CardTitle>検索・管理</CardTitle>
              <CardDescription>
                作品名や石の名前で検索。カテゴリーや価格でフィルタリングして、効率的に管理できます。
              </CardDescription>
            </CardHeader>
          </Card>
        </div>
      </section>

      {/* 利益管理 */}
      <section className="container py-16">
        <div className="bg-card rounded-2xl p-12 border-2">
          <div className="max-w-2xl mx-auto text-center">
            <h3 className="text-3xl font-bold mb-6">利益を見える化</h3>
            <p className="text-lg text-muted-foreground mb-8">
              販売価格と材料原価を入力すると、利益と利益率を自動計算。
              <br />
              ビジネスの健全性を一目で把握できます。
            </p>
            <div className="grid grid-cols-3 gap-6 mb-8">
              <div className="bg-primary/10 rounded-lg p-6">
                <p className="text-sm text-muted-foreground mb-2">販売価格</p>
                <p className="text-3xl font-bold text-primary">¥3,500</p>
              </div>
              <div className="bg-muted rounded-lg p-6">
                <p className="text-sm text-muted-foreground mb-2">材料原価</p>
                <p className="text-3xl font-bold">¥1,500</p>
              </div>
              <div className="bg-secondary/10 rounded-lg p-6">
                <p className="text-sm text-muted-foreground mb-2">利益率</p>
                <p className="text-3xl font-bold text-secondary">57%</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="container py-20 text-center">
        <div className="max-w-2xl mx-auto">
          <h3 className="text-4xl font-bold mb-6">今すぐ始めましょう</h3>
          <p className="text-xl text-muted-foreground mb-8">
            天然石アクセサリーの管理を、もっとスマートに。
          </p>
          <Link href="/products/new">
            <Button size="lg" className="text-lg px-12">
              最初の商品を登録する
            </Button>
          </Link>
        </div>
      </section>

      {/* フッター */}
      <footer className="border-t bg-card/50 backdrop-blur-sm py-8">
        <div className="container text-center text-sm text-muted-foreground">
          <p>&copy; 2024 {APP_TITLE}. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
