
import { useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, Pencil, Trash2, BookOpen, ImagePlus } from "lucide-react";

type StoryStatus = "pending" | "approved" | "rejected";

type FaithStory = {
  id: string;
  author: string;
  title: string;
  story: string;
  photo_url: string | null;
  event_date: string | null;
  status: StoryStatus;
  submitted_by: string | null;
  created_at: string;
};

const STATUS_LABELS: Record<StoryStatus, string> = {
  pending: "Pendiente",
  approved: "Aprobada",
  rejected: "Rechazada",
};

export function FaithStoriesAdmin() {
  const qc = useQueryClient();
  const [filter, setFilter] = useState<"all" | StoryStatus>("all");
  const [editing, setEditing] = useState<FaithStory | null>(null);

  const { data: stories, isLoading, error } = useQuery({
    queryKey: ["admin", "faith-stories"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("faith_stories")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data as FaithStory[];
    },
  });

  const filteredStories = (stories ?? []).filter((item) =>
    filter === "all" ? true : item.status === filter
  );

  async function refreshQueries() {
    await qc.invalidateQueries({ queryKey: ["admin", "faith-stories"] });
    await qc.invalidateQueries({ queryKey: ["stories"] });
    await qc.invalidateQueries({ queryKey: ["admin", "moderation"] });
  }

  async function removeStory(id: string) {
    const confirmed = confirm(
      "¿Eliminar definitivamente este testimonio? Esta acción no se puede deshacer."
    );

    if (!confirmed) return;

    const { error } = await supabase
      .from("faith_stories")
      .delete()
      .eq("id", id);

    if (error) {
      alert(error.message);
      return;
    }

    await refreshQueries();
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">Historias de Fe</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Administra los testimonios y experiencias espirituales compartidos por los miembros del barrio.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {(
          [
            ["all", "Todas"],
            ["pending", "Pendientes"],
            ["approved", "Aprobadas"],
            ["rejected", "Rechazadas"],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            onClick={() => setFilter(value)}
            className={`rounded-full px-4 py-2 text-sm transition ${
              filter === value
                ? "bg-primary text-primary-foreground"
                : "border border-border hover:bg-secondary"
            }`}
          >
            {label}
            {value !== "all" && (
              <span className="ml-2 opacity-75">
                {stories?.filter((item) => item.status === value).length ?? 0}
              </span>
            )}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="grid place-items-center py-12">
          <Loader2 className="h-7 w-7 animate-spin" />
        </div>
      ) : error ? (
        <div className="rounded-xl border border-destructive/30 p-5 text-sm text-destructive">
          No se pudieron cargar los testimonios: {(error as Error).message}
        </div>
      ) : filteredStories.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-10 text-center">
          <BookOpen className="mx-auto mb-3 h-8 w-8 text-muted-foreground" />
          <p className="font-medium">No hay testimonios en esta categoría.</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Cuando haya nuevas aportaciones, aparecerán aquí.
          </p>
        </div>
      ) : (
        <div className="grid gap-4">
          {filteredStories.map((item) => (
            <article
              key={item.id}
              className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4 sm:flex-row"
            >
              {item.photo_url ? (
                <img
                  src={item.photo_url}
                  alt=""
                  className="h-40 w-full rounded-xl object-cover sm:w-48"
                />
              ) : (
                <div className="grid h-40 w-full place-items-center rounded-xl bg-muted sm:w-48">
                  <ImagePlus className="h-10 w-10 text-muted-foreground" />
                </div>
              )}

              <div className="min-w-0 flex-1">
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium">
                    {STATUS_LABELS[item.status]}
                  </span>
                  {item.event_date && (
                    <span className="text-xs text-muted-foreground">
                      {item.event_date}
                    </span>
                  )}
                </div>

                <h3 className="font-semibold">{item.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  Autor/a: {item.author}
                </p>
                <p className="mt-3 line-clamp-3 text-sm text-muted-foreground">
                  {item.story}
                </p>

                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setEditing(item)}
                    className="inline-flex items-center gap-2 rounded-full bg-primary px-3 py-2 text-xs text-primary-foreground"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Editar
                  </button>

                  <button
                    type="button"
                    onClick={() => removeStory(item.id)}
                    className="inline-flex items-center gap-2 rounded-full border border-destructive/30 px-3 py-2 text-xs text-destructive hover:bg-destructive/10"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Eliminar
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {editing && (
        <FaithStoryEditor
          story={editing}
          onClose={() => setEditing(null)}
          onSaved={async () => {
            setEditing(null);
            await refreshQueries();
          }}
        />
      )}
    </div>
  );
}

function FaithStoryEditor({
  story,
  onClose,
  onSaved,
}: {
  story: FaithStory;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  
const [form, setForm] = useState(story);
const [saving, setSaving] = useState(false);
const [uploading, setUploading] = useState(false);

async function uploadPhoto(file: File) {
  setUploading(true);

  try {
    const { data: userData, error: userError } = await supabase.auth.getUser();

    if (userError || !userData.user) {
      throw new Error("No se pudo identificar al administrador.");
    }

    if (!file.type.startsWith("image/")) {
      throw new Error("Selecciona un archivo de imagen.");
    }

    const ext = file.name.split(".").pop() || "jpg";
    const uniqueId = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    const path = `submissions/${userData.user.id}/${uniqueId}.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from("media")
      .upload(path, file, {
        cacheControl: "3600",
        upsert: false,
        contentType: file.type,
      });

    if (uploadError) throw uploadError;

    const { data, error } = await supabase.storage
      .from("media")
      .createSignedUrl(path, 60 * 60 * 24 * 365 * 10);

    if (error) throw error;

    setForm((current) => ({
      ...current,
      photo_url: data.signedUrl,
    }));
  } catch (error) {
    alert(error instanceof Error ? error.message : "No se pudo subir la fotografía.");
  } finally {
    setUploading(false);
  }
}


  async function save(e: FormEvent) {
    e.preventDefault();

    if (!form.author.trim() || !form.title.trim() || !form.story.trim()) {
      alert("El autor, el título y el testimonio son obligatorios.");
      return;
    }

    setSaving(true);

    const payload = {
      author: form.author.trim(),
      title: form.title.trim(),
      story: form.story.trim(),
      photo_url: form.photo_url?.trim() || null,
      event_date: form.event_date || null,
      status: form.status,
    };

    const { error } = await supabase
      .from("faith_stories")
      .update(payload)
      .eq("id", story.id);

    setSaving(false);

    if (error) {
      alert(error.message);
      return;
    }

    await onSaved();
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/60 p-4">
      <form
        onSubmit={save}
        className="my-8 w-full max-w-2xl space-y-4 rounded-2xl border border-border bg-card p-6 shadow-xl"
      >
        <div className="flex items-center justify-between gap-4">
          <h3 className="text-lg font-semibold">Editar testimonio</h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-border px-3 py-1 text-sm hover:bg-secondary"
          >
            Cerrar
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-1 text-sm">
            <span className="block font-medium">Autor / Autora</span>
            <input
              required
              value={form.author}
              onChange={(e) =>
                setForm({ ...form, author: e.target.value })
              }
              className="w-full rounded-lg border border-border bg-background px-3 py-2"
            />
          </label>

          <label className="space-y-1 text-sm">
            <span className="block font-medium">Fecha del testimonio</span>
            <input
              type="date"
              value={form.event_date ?? ""}
              onChange={(e) =>
                setForm({ ...form, event_date: e.target.value || null })
              }
              className="w-full rounded-lg border border-border bg-background px-3 py-2"
            />
          </label>
        </div>

        <label className="block space-y-1 text-sm">
          <span className="font-medium">Título</span>
          <input
            required
            value={form.title}
            onChange={(e) =>
              setForm({ ...form, title: e.target.value })
            }
            className="w-full rounded-lg border border-border bg-background px-3 py-2"
          />
        </label>

        <label className="block space-y-1 text-sm">
          <span className="font-medium">Testimonio</span>
          <textarea
            required
            rows={10}
            value={form.story}
            onChange={(e) =>
              setForm({ ...form, story: e.target.value })
            }
            className="w-full rounded-lg border border-border bg-background px-3 py-2"
          />
        </label>


<div className="space-y-2">
  <span className="block text-sm font-medium">
    Fotografía del testimonio (opcional)
  </span>

  {form.photo_url && (
    <img
      src={form.photo_url}
      alt="Vista previa"
      className="max-h-56 w-full rounded-xl object-cover"
    />
  )}

  <div className="flex flex-wrap items-center gap-3">
    <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-border px-4 py-2 text-sm hover:bg-secondary">
      <ImagePlus className="h-4 w-4" />
      {uploading
        ? "Subiendo fotografía..."
        : form.photo_url
          ? "Reemplazar fotografía"
          : "Seleccionar fotografía"}
      <input
        type="file"
        accept="image/*"
        className="hidden"
        disabled={uploading}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void uploadPhoto(file);
          e.target.value = "";
        }}
      />
    </label>

    {form.photo_url && (
      <button
        type="button"
        onClick={() =>
          setForm({ ...form, photo_url: null })
        }
        className="text-sm text-destructive hover:underline"
      >
        Quitar fotografía
      </button>
    )}
  </div>
</div>


        <label className="block space-y-1 text-sm">
          <span className="font-medium">Estado de publicación</span>
          <select
            value={form.status}
            onChange={(e) =>
              setForm({
                ...form,
                status: e.target.value as StoryStatus,
              })
            }
            className="w-full rounded-lg border border-border bg-background px-3 py-2"
          >
            <option value="pending">Pendiente</option>
            <option value="approved">Aprobada</option>
            <option value="rejected">Rechazada</option>
          </select>
        </label>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-border px-4 py-2 text-sm hover:bg-secondary"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-full bg-primary px-5 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50"
          >
            {saving ? "Guardando..." : "Guardar cambios"}
          </button>
        </div>
      </form>
    </div>
  );
}
