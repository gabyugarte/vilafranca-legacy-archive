
import { useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, Pencil, Trash2, ExternalLink, Video } from "lucide-react";

type InterviewStatus = "pending" | "approved" | "rejected";

type Interview = {
  id: string;
  title: string;
  person: string | null;
  video_url: string | null;
  thumbnail_url: string | null;
  summary: string | null;
  event_date: string | null;
  status: InterviewStatus;
  submitted_by: string | null;
  created_at: string;
};

const STATUS_LABELS: Record<InterviewStatus, string> = {
  pending: "Pendiente",
  approved: "Aprobada",
  rejected: "Rechazada",
};

export function InterviewsAdmin() {
  const qc = useQueryClient();

  const [filter, setFilter] = useState<"all" | InterviewStatus>("all");
  const [editing, setEditing] = useState<Interview | null>(null);

  const { data: interviews, isLoading, error } = useQuery({
    queryKey: ["admin", "interviews"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("interviews")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data as Interview[];
    },
  });

  const filteredInterviews = (interviews ?? []).filter((item) =>
    filter === "all" ? true : item.status === filter
  );

  async function removeInterview(id: string) {
    const confirmed = confirm(
      "¿Eliminar definitivamente esta entrevista? Esta acción no se puede deshacer."
    );

    if (!confirmed) return;

    const { error } = await supabase
      .from("interviews")
      .delete()
      .eq("id", id);

    if (error) {
      alert(error.message);
      return;
    }

    await refreshQueries();
  }

  async function refreshQueries() {
    await qc.invalidateQueries({ queryKey: ["admin", "interviews"] });
    await qc.invalidateQueries({ queryKey: ["interviews"] });
    await qc.invalidateQueries({ queryKey: ["admin", "moderation"] });
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">Entrevistas y vídeos</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Administra las entrevistas enviadas por los miembros del barrio.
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
                {interviews?.filter((item) => item.status === value).length ?? 0}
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
          No se pudieron cargar las entrevistas: {(error as Error).message}
        </div>
      ) : filteredInterviews.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-10 text-center">
          <Video className="mx-auto mb-3 h-8 w-8 text-muted-foreground" />
          <p className="font-medium">No hay entrevistas en esta categoría.</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Cuando haya nuevas aportaciones, aparecerán aquí.
          </p>
        </div>
      ) : (
        <div className="grid gap-4">
          {filteredInterviews.map((item) => (
            <article
              key={item.id}
              className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4 sm:flex-row"
            >
              {item.thumbnail_url ? (
                <img
                  src={item.thumbnail_url}
                  alt=""
                  className="h-36 w-full rounded-xl object-cover sm:w-48"
                />
              ) : (
                <div className="grid h-36 w-full place-items-center rounded-xl bg-muted sm:w-48">
                  <Video className="h-10 w-10 text-muted-foreground" />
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

                {item.person && (
                  <p className="mt-1 text-sm text-muted-foreground">
                    Entrevistado/a: {item.person}
                  </p>
                )}

                {item.summary && (
                  <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">
                    {item.summary}
                  </p>
                )}

                <div className="mt-4 flex flex-wrap gap-2">
                  {item.video_url && (
                    <a
                      href={item.video_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 rounded-full border border-border px-3 py-2 text-xs hover:bg-secondary"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      Ver vídeo
                    </a>
                  )}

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
                    onClick={() => removeInterview(item.id)}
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
        <InterviewEditor
          interview={editing}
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

function InterviewEditor({
  interview,
  onClose,
  onSaved,
}: {
  interview: Interview;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [form, setForm] = useState(interview);
  const [saving, setSaving] = useState(false);

  async function save(e: FormEvent) {
    e.preventDefault();

    if (!form.title.trim()) {
      alert("El título de la entrevista es obligatorio.");
      return;
    }

    setSaving(true);

    const payload = {
      title: form.title.trim(),
      person: form.person?.trim() || null,
      video_url: form.video_url?.trim() || null,
      thumbnail_url: form.thumbnail_url?.trim() || null,
      summary: form.summary?.trim() || null,
      event_date: form.event_date || null,
      status: form.status,
    };

    const { error } = await supabase
      .from("interviews")
      .update(payload)
      .eq("id", interview.id);

    setSaving(false);

    if (error) {
      alert(error.message);
      return;
    }

    await onSaved();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/60 p-4">
      <form
        onSubmit={save}
        className="my-auto max-h-[calc(100vh-2rem)] w-full max-w-xl space-y-5 overflow-y-auto rounded-2xl bg-background p-6"
      >
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold">Editar entrevista</h3>
            <p className="text-sm text-muted-foreground">
              Modifica la información y guarda los cambios.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-border px-3 py-1.5 text-sm"
          >
            Cerrar
          </button>
        </div>

        <label className="block space-y-1">
          <span className="text-sm font-medium">Título *</span>
          <input
            required
            value={form.title}
            onChange={(e) =>
              setForm({ ...form, title: e.target.value })
            }
            className="w-full rounded-xl border border-border bg-background px-3 py-2"
          />
        </label>

        <label className="block space-y-1">
          <span className="text-sm font-medium">Persona entrevistada</span>
          <input
            value={form.person ?? ""}
            onChange={(e) =>
              setForm({ ...form, person: e.target.value })
            }
            className="w-full rounded-xl border border-border bg-background px-3 py-2"
          />
        </label>

        <label className="block space-y-1">
          <span className="text-sm font-medium">Enlace del vídeo</span>
          <input
            type="url"
            value={form.video_url ?? ""}
            onChange={(e) =>
              setForm({ ...form, video_url: e.target.value })
            }
            className="w-full rounded-xl border border-border bg-background px-3 py-2"
          />
        </label>

        <label className="block space-y-1">
          <span className="text-sm font-medium">URL de la miniatura</span>
          <input
            type="url"
            value={form.thumbnail_url ?? ""}
            onChange={(e) =>
              setForm({ ...form, thumbnail_url: e.target.value })
            }
            className="w-full rounded-xl border border-border bg-background px-3 py-2"
          />
        </label>

        <label className="block space-y-1">
          <span className="text-sm font-medium">Resumen</span>
          <textarea
            rows={4}
            value={form.summary ?? ""}
            onChange={(e) =>
              setForm({ ...form, summary: e.target.value })
            }
            className="w-full rounded-xl border border-border bg-background px-3 py-2"
          />
        </label>

        <label className="block space-y-1">
          <span className="text-sm font-medium">Fecha de la entrevista</span>
          <input
            type="date"
            value={form.event_date ?? ""}
            onChange={(e) =>
              setForm({ ...form, event_date: e.target.value })
            }
            className="w-full rounded-xl border border-border bg-background px-3 py-2"
          />
        </label>

        <label className="block space-y-1">
          <span className="text-sm font-medium">Estado de publicación</span>
          <select
            value={form.status}
            onChange={(e) =>
              setForm({
                ...form,
                status: e.target.value as InterviewStatus,
              })
            }
            className="w-full rounded-xl border border-border bg-background px-3 py-2"
          >
            <option value="pending">Pendiente</option>
            <option value="approved">Aprobada</option>
            <option value="rejected">Rechazada</option>
          </select>
        </label>

        <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-border px-4 py-2 text-sm"
          >
            Cancelar
          </button>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2 text-sm text-primary-foreground disabled:opacity-50"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            {saving ? "Guardando..." : "Guardar cambios"}
          </button>
        </div>
      </form>
    </div>
  );
}
