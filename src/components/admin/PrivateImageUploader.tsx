
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { ImagePlus, Loader2 } from "lucide-react";

type PrivateImageUploaderProps = {
  value?: string | null;
  onChange: (path: string) => void;
};

export function PrivateImageUploader({
  value,
  onChange,
}: PrivateImageUploaderProps) {
  const [uploading, setUploading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState("");
  const [loadingPreview, setLoadingPreview] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;

    async function loadPreview() {
      if (!value) {
        setPreviewUrl("");
        return;
      }

      setLoadingPreview(true);

      const { data, error } = await supabase.storage
        .from("pioneers")
        .createSignedUrl(value, 60 * 60);

      if (!active) return;

      if (error) {
        console.error("Error generando vista previa:", error.message);
        setPreviewUrl("");
      } else {
        setPreviewUrl(data.signedUrl);
      }

      setLoadingPreview(false);
    }

    void loadPreview();

    return () => {
      active = false;
    };
  }, [value]);

  async function upload(file: File) {
    setUploading(true);

    try {
      const extension = file.name.split(".").pop() || "jpg";
      const uniqueId = `${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 10)}`;

      const path = `pioneers/${uniqueId}.${extension}`;

      const { error } = await supabase.storage
        .from("pioneers")
        .upload(path, file, {
          upsert: false,
        });

      if (error) throw error;

      onChange(path);
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : "No se pudo subir la fotografía."
      );
    } finally {
      setUploading(false);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  }

  return (
    <div className="space-y-3">
      {loadingPreview && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          Cargando fotografía...
        </div>
      )}

      {previewUrl && (
        <img
          src={previewUrl}
          alt="Vista previa de la fotografía"
          className="h-48 w-40 rounded-xl border object-cover"
        />
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        disabled={uploading}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void upload(file);
        }}
      />

      <button
        type="button"
        disabled={uploading}
        onClick={() => fileInputRef.current?.click()}
        className="inline-flex items-center gap-2 rounded-xl border border-primary/30 bg-primary/10 px-4 py-3 text-sm font-medium text-primary transition-colors hover:bg-primary/20 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {uploading ? (
          <>
            <Loader2 className="h-5 w-5 animate-spin" />
            Subiendo fotografía...
          </>
        ) : (
          <>
            <ImagePlus className="h-5 w-5" />
            {value ? "Cambiar fotografía" : "Seleccionar fotografía"}
          </>
        )}
      </button>

      <p className="text-xs text-muted-foreground">
        La fotografía se guardará en el almacenamiento privado del museo.
      </p>
    </div>
  );
}
