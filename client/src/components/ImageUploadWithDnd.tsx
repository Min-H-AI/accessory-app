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
import { Upload, X } from "lucide-react";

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
}: ImageUploadWithDndProps) {
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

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
    </div>
  );
}
