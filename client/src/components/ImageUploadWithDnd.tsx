import { useCallback } from "react";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  rectSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Upload, X, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { useState } from "react";

interface ImagePreview {
  id?: number;
  file?: File;
  preview: string;
  type: "main" | "sub";
  order: number;
  isExisting?: boolean;
}

interface ImageUploadWithDndProps {
  images: ImagePreview[];
  onImagesChange: (images: ImagePreview[]) => void;
  onImageUpload: (files: FileList | null) => void;
  onImageRemove: (index: number) => void;
  maxImages?: number;
  productId?: number;
  category?: string;
}

function SortableImage({
  image,
  index,
  onRemove,
}: {
  image: ImagePreview;
  index: number;
  onRemove: (index: number) => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: `image-${index}` });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="relative group cursor-move"
      {...attributes}
      {...listeners}
    >
      <img
        src={image.preview}
        alt={`Preview ${index + 1}`}
        className="w-full h-32 object-cover rounded-lg"
      />
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onRemove(index);
        }}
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
  );
}

export default function ImageUploadWithDnd({
  images,
  onImagesChange,
  onImageUpload,
  onImageRemove,
  maxImages = 5,
  productId,
  category,
}: ImageUploadWithDndProps) {
  const [generateDialogOpen, setGenerateDialogOpen] = useState(false);
  const [modelType, setModelType] = useState("female");
  const [background, setBackground] = useState("simple");
  const [isGenerating, setIsGenerating] = useState(false);

  const generateWornImage = trpc.generatedImages.generate.useMutation();
  const utils = trpc.useUtils();
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleGenerateWornImage = async () => {
    if (!productId || !category) {
      toast.error("商品情報が不足しています");
      return;
    }

    const mainImage = images.find(img => img.type === "main");
    if (!mainImage) {
      toast.error("メイン画像が見つかりません");
      return;
    }

    setIsGenerating(true);
    try {
      await generateWornImage.mutateAsync({
        productId,
        productImageUrl: mainImage.preview,
        category: category as "bracelet" | "necklace" | "earring" | "piercing" | "ring" | "other",
        modelType,
        background,
      });

      toast.success("着画を生成しました");
      if (productId) {
        utils.generatedImages.listByProduct.invalidate({ productId });
      }
      setGenerateDialogOpen(false);
    } catch (error) {
      toast.error("着画の生成に失敗しました");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      const oldIndex = images.findIndex((_, i) => `image-${i}` === active.id);
      const newIndex = images.findIndex((_, i) => `image-${i}` === over.id);

      const newImages = arrayMove(images, oldIndex, newIndex);
      
      // 最初の画像を常にメインに設定
      const updatedImages = newImages.map((img, i) => ({
        ...img,
        type: i === 0 ? ("main" as const) : ("sub" as const),
        order: i,
      }));

      onImagesChange(updatedImages);
    }
  };

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      onImageUpload(e.dataTransfer.files);
    },
    [onImageUpload]
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
  }, []);

  if (images.length === 0) {
    return (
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
          onChange={(e) => onImageUpload(e.target.files)}
        />
      </div>
    );
  }

  return (
    <div>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <SortableContext
          items={images.map((_, i) => `image-${i}`)}
          strategy={rectSortingStrategy}
        >
          <div className="grid grid-cols-5 gap-4 mb-4">
            {images.map((image, index) => (
              <SortableImage
                key={`image-${index}`}
                image={image}
                index={index}
                onRemove={onImageRemove}
              />
            ))}
            {images.length < maxImages && (
              <div
                onClick={() =>
                  document.getElementById("image-upload-more")?.click()
                }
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
                  onChange={(e) => onImageUpload(e.target.files)}
                />
              </div>
            )}
          </div>
        </SortableContext>
      </DndContext>
      <p className="text-sm text-muted-foreground">
        ドラッグして並び替えができます。最初の画像がメイン画像になります。
      </p>

      {/* 着画生成ボタン */}
      {productId && category && images.length > 0 && (
        <Button
          type="button"
          variant="outline"
          className="w-full mt-4"
          onClick={() => setGenerateDialogOpen(true)}
        >
          <Sparkles className="w-4 h-4 mr-2" />
          この画像から着画を生成
        </Button>
      )}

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
                  <span className="inline-block animate-spin mr-2">⏳</span>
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
    </div>
  );
}