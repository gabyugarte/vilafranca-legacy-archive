
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  ArrowLeft,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  Users,
  UserRound,
} from "lucide-react";
import { PrivateImageUploader } from "@/components/admin/PrivateImageUploader";

type PioneerFamily = {
  id: string;
  name: string;
  order_index: number | null;
  photo_url: string | null;
  tribute: string | null;
  years: string | null;
};

type PioneerMember = {
  id: string;
  pioneer_id: string;
  name: string;
  photo_url: string | null;
  biography: string | null;
  order_index: number;
  is_published: boolean;
};


type PioneerTestimony = {
  id: string;
  member_id: string;
  title: string;
  content: string;
  photo_url: string | null;
  order_index: number;
  is_published: boolean;
};

type PioneerMemberPhoto = {
  id: string;
  member_id: string;
  image_path: string;
  description: string | null;
  order_index: number;
  is_published: boolean;
};


export function PioneersAdmin() {
  const qc = useQueryClient();

  const [editing, setEditing] = useState<PioneerFamily | null>(null);
  const [selectedFamily, setSelectedFamily] =
    useState<PioneerFamily | null>(null);

  const { data: families, isLoading } = useQuery({
    queryKey: ["admin", "pioneers"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("pioneers")
        .select("*")
        .order("order_index", { ascending: true });

      if (error) throw error;
      return data as PioneerFamily[];
    },
  });

  async function removeFamily(id: string) {
    const confirmed = confirm(
      "¿Eliminar esta familia y todos sus integrantes y testimonios? Esta acción no se puede deshacer."
    );

    if (!confirmed) return;

    const { error } = await supabase
      .from("pioneers")
      .delete()
      .eq("id", id);

    if (error) {
      alert(error.message);
      return;
    }

    if (selectedFamily?.id === id) {
      setSelectedFamily(null);
    }

    await qc.invalidateQueries({ queryKey: ["admin", "pioneers"] });
    await qc.invalidateQueries({ queryKey: ["pioneers"] });
  }

  return (
    <div className="space-y-6">
      {selectedFamily ? (
        <MembersPanel
          family={selectedFamily}
          onBack={() => setSelectedFamily(null)}
        />
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold">Familias pioneras</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Gestiona las familias que forman parte de la historia del barrio.
              </p>
            </div>

            <button
              onClick={() =>
                setEditing({
                  id: "",
                  name: "",
                  order_index: (families?.length ?? 0) + 1,
                  photo_url: null,
                  tribute: "",
                  years: "",
                })
              }
              className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm text-primary-foreground"
            >
              <Plus className="h-4 w-4" />
              Nueva familia
            </button>
          </div>

          {isLoading ? (
            <div className="grid place-items-center py-10">
              <Loader2 className="h-6 w-6 animate-spin" />
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {families?.map((family) => (
                <article
                  key={family.id}
                  className="rounded-2xl border border-border bg-card p-5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="grid h-11 w-11 place-items-center rounded-xl bg-primary/10 text-primary">
                        <Users className="h-5 w-5" />
                      </div>

                      <div>
                        <h3 className="font-semibold">{family.name}</h3>
                        {family.years && (
                          <p className="text-sm text-muted-foreground">
                            {family.years}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex gap-1">
                      <button
                        onClick={() => setEditing(family)}
                        aria-label={`Editar ${family.name}`}
                        className="rounded-full p-2 hover:bg-secondary"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>

                      <button
                        onClick={() => removeFamily(family.id)}
                        aria-label={`Eliminar ${family.name}`}
                        className="rounded-full p-2 text-destructive hover:bg-destructive/10"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {family.tribute && (
                    <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
                      {family.tribute}
                    </p>
                  )}

                  <p className="mt-4 text-xs text-muted-foreground">
                    Orden de aparición: {family.order_index ?? "Sin definir"}
                  </p>

                  <button
                    onClick={() => setSelectedFamily(family)}
                    className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary/10 px-4 py-3 text-sm font-medium text-primary transition-colors hover:bg-primary/20"
                  >
                    <Users className="h-4 w-4" />
                    Gestionar integrantes
                  </button>
                </article>
              ))}

              {families?.length === 0 && (
                <p className="col-span-full rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
                  Todavía no hay familias registradas.
                </p>
              )}
            </div>
          )}

          {editing && (
            <FamilyModal
              family={editing}
              onClose={() => setEditing(null)}
              onSaved={async () => {
                setEditing(null);
                await qc.invalidateQueries({
                  queryKey: ["admin", "pioneers"],
                });
                await qc.invalidateQueries({ queryKey: ["pioneers"] });
              }}
            />
          )}
        </>
      )}
    </div>
  );
}

function MembersPanel({
  family,
  onBack,
}: {
  family: PioneerFamily;
  onBack: () => void;
}) {
  const qc = useQueryClient();
  const [editingMember, setEditingMember] =
    useState<PioneerMember | null>(null);

  const [selectedMember, setSelectedMember] =
    useState<PioneerMember | null>(null);

  const [selectedPhotosMember, setSelectedPhotosMember] =
  useState<PioneerMember | null>(null);

  const { data: members, isLoading } = useQuery({
    queryKey: ["admin", "pioneer-members", family.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("pioneer_members")
        .select("*")
        .eq("pioneer_id", family.id)
        .order("order_index", { ascending: true });

      if (error) throw error;
      return data as PioneerMember[];
    },
  });

  async function removeMember(member: PioneerMember) {
    const confirmed = confirm(
      `¿Eliminar a ${member.name} y todos sus testimonios? Esta acción no se puede deshacer.`
    );

    if (!confirmed) return;

    const { error } = await supabase
      .from("pioneer_members")
      .delete()
      .eq("id", member.id);

    if (error) {
      alert(error.message);
      return;
    }

    await qc.invalidateQueries({
      queryKey: ["admin", "pioneer-members", family.id],
    });
    await qc.invalidateQueries({ queryKey: ["pioneers"] });
  }

 return (
  <div className="space-y-6">
    {selectedPhotosMember ? (
      <MemberPhotosPanel
        member={selectedPhotosMember}
        onBack={() => setSelectedPhotosMember(null)}
      />
    ) : selectedMember ? (
      <TestimoniesPanel
        member={selectedMember}
        onBack={() => setSelectedMember(null)}
      />
    ) : (
      <>
      <div>
        <button
          onClick={onBack}
          className="mb-4 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Volver a las familias
        </button>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm text-muted-foreground">Familia</p>
            <h2 className="text-2xl font-semibold">{family.name}</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Gestiona las personas que forman parte de esta familia.
            </p>
          </div>

          <button
            onClick={() =>
              setEditingMember({
                id: "",
                pioneer_id: family.id,
                name: "",
                photo_url: null,
                biography: "",
                order_index: (members?.length ?? 0) + 1,
                is_published: false,
              })
            }
            className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm text-primary-foreground"
          >
            <Plus className="h-4 w-4" />
            Añadir integrante
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="grid place-items-center py-10">
          <Loader2 className="h-6 w-6 animate-spin" />
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {members?.map((member) => (
            <article
              key={member.id}
              className="rounded-2xl border border-border bg-card p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="grid h-11 w-11 place-items-center rounded-xl bg-primary/10 text-primary">
                    <UserRound className="h-5 w-5" />
                  </div>

                  <div>
                    <h3 className="font-semibold">{member.name}</h3>
                    <span
                      className={`text-xs ${
                        member.is_published
                          ? "text-green-600"
                          : "text-muted-foreground"
                      }`}
                    >
                      {member.is_published ? "Publicado" : "Borrador"}
                    </span>
                  </div>
                </div>

                <div className="flex gap-1">
                  <button
                    onClick={() => setEditingMember(member)}
                    aria-label={`Editar ${member.name}`}
                    className="rounded-full p-2 hover:bg-secondary"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>

                  <button
                    onClick={() => removeMember(member)}
                    aria-label={`Eliminar ${member.name}`}
                    className="rounded-full p-2 text-destructive hover:bg-destructive/10"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {member.biography && (
                <p className="mt-4 line-clamp-3 text-sm text-muted-foreground">
                  {member.biography}
                </p>
              )}

              <p className="mt-3 text-xs text-muted-foreground">
                Orden de aparición: {member.order_index}
              </p>

<div className="mt-4 grid grid-cols-2 gap-2">
  <button
    onClick={() => setSelectedMember(member)}
    className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary/10 px-3 py-3 text-sm font-medium text-primary transition-colors hover:bg-primary/20"
  >
    Gestionar testimonios
  </button>

  <button
    onClick={() => setSelectedPhotosMember(member)}
    className="inline-flex items-center justify-center gap-2 rounded-xl bg-secondary px-3 py-3 text-sm font-medium transition-colors hover:bg-secondary/80"
  >
    Gestionar fotografías
  </button>
</div>
            </article>
          ))}

          {members?.length === 0 && (
            <p className="col-span-full rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
              Todavía no hay integrantes registrados en esta familia.
            </p>
          )}
        </div>
      )}

      {editingMember && (
        <MemberModal
          member={editingMember}
          onClose={() => setEditingMember(null)}
          onSaved={async () => {
            setEditingMember(null);
            await qc.invalidateQueries({
              queryKey: ["admin", "pioneer-members", family.id],
            });
            await qc.invalidateQueries({ queryKey: ["pioneers"] });
          }}
        />
      )}

      </>
    )}
  </div>
);
}

function FamilyModal({
  family,
  onClose,
  onSaved,
}: {
  family: PioneerFamily;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState(family);
  const [saving, setSaving] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();

    if (!form.name.trim()) {
      alert("Introduce el nombre de la familia.");
      return;
    }

    setSaving(true);

    const payload = {
      name: form.name.trim(),
      years: form.years?.trim() || null,
      tribute: form.tribute?.trim() || null,
      photo_url: form.photo_url || null,
      order_index: Number(form.order_index ?? 1),
    };

    const result = family.id
      ? await supabase.from("pioneers").update(payload).eq("id", family.id)
      : await supabase.from("pioneers").insert(payload);

    setSaving(false);

    if (result.error) {
      alert(result.error.message);
      return;
    }

    onSaved();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
      <form
        onSubmit={save}
        className="max-h-[calc(100vh-2rem)] w-full max-w-xl space-y-5 overflow-y-auto rounded-2xl bg-background p-6"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-xl font-bold">
            {family.id ? "Editar familia" : "Nueva familia"}
          </h2>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="rounded-full px-3 py-1 text-xl text-muted-foreground hover:bg-muted"
          >
            ×
          </button>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">Nombre de la familia</label>
          <input
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="w-full rounded-xl border border-border bg-background px-3 py-2"
            placeholder="Ej. Familia Moya"
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">Años o periodo</label>
          <input
            value={form.years ?? ""}
            onChange={(e) => setForm({ ...form, years: e.target.value })}
            className="w-full rounded-xl border border-border bg-background px-3 py-2"
            placeholder="Periodo histórico, si se conoce"
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">Reseña de la familia</label>
          <textarea
            rows={4}
            value={form.tribute ?? ""}
            onChange={(e) => setForm({ ...form, tribute: e.target.value })}
            className="w-full rounded-xl border border-border bg-background px-3 py-2"
            placeholder="Añade información histórica verificada..."
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">
            Fotografía de la familia
          </label>
          <PrivateImageUploader
            value={form.photo_url}
            onChange={(path) => setForm({ ...form, photo_url: path })}
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">Orden de aparición</label>
          <input
            type="number"
            min="1"
            value={form.order_index ?? 1}
            onChange={(e) =>
              setForm({ ...form, order_index: Number(e.target.value) })
            }
            className="w-full rounded-xl border border-border bg-background px-3 py-2"
          />
        </div>

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-border px-4 py-2"
          >
            Cancelar
          </button>

          <button
            type="submit"
            disabled={saving}
            className="rounded-full bg-primary px-5 py-2 text-primary-foreground disabled:opacity-60"
          >
            {saving ? "Guardando..." : "Guardar familia"}
          </button>
        </div>
      </form>
    </div>
  );
}

function MemberModal({
  member,
  onClose,
  onSaved,
}: {
  member: PioneerMember;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState(member);
  const [saving, setSaving] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();

    if (!form.name.trim()) {
      alert("Introduce el nombre del integrante.");
      return;
    }

    setSaving(true);

    const payload = {
      pioneer_id: member.pioneer_id,
      name: form.name.trim(),
      photo_url: form.photo_url || null,
      biography: form.biography?.trim() || null,
      order_index: Number(form.order_index || 1),
      is_published: form.is_published,
    };

    const result = member.id
      ? await supabase
          .from("pioneer_members")
          .update(payload)
          .eq("id", member.id)
      : await supabase.from("pioneer_members").insert(payload);

    setSaving(false);

    if (result.error) {
      alert(result.error.message);
      return;
    }

    onSaved();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
      <form
        onSubmit={save}
        className="max-h-[calc(100vh-2rem)] w-full max-w-xl space-y-5 overflow-y-auto rounded-2xl bg-background p-6"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-xl font-bold">
            {member.id ? "Editar integrante" : "Nuevo integrante"}
          </h2>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="rounded-full px-3 py-1 text-xl text-muted-foreground hover:bg-muted"
          >
            ×
          </button>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">Nombre</label>
          <input
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="w-full rounded-xl border border-border bg-background px-3 py-2"
            placeholder="Nombre del integrante"
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">Biografía</label>
          <textarea
            rows={5}
            value={form.biography ?? ""}
            onChange={(e) =>
              setForm({ ...form, biography: e.target.value })
            }
            className="w-full rounded-xl border border-border bg-background px-3 py-2"
            placeholder="Historia personal y aportaciones verificadas..."
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">Fotografía</label>
          <PrivateImageUploader
            value={form.photo_url}
            onChange={(path) => setForm({ ...form, photo_url: path })}
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">Orden de aparición</label>
          <input
            type="number"
            min="1"
            value={form.order_index}
            onChange={(e) =>
              setForm({ ...form, order_index: Number(e.target.value) })
            }
            className="w-full rounded-xl border border-border bg-background px-3 py-2"
          />
        </div>

        <label className="flex items-start gap-3 rounded-xl border border-border p-3">
          <input
            type="checkbox"
            checked={form.is_published}
            onChange={(e) =>
              setForm({ ...form, is_published: e.target.checked })
            }
            className="mt-1"
          />
          <span>
            <span className="block text-sm font-medium">
              Publicar perfil
            </span>
            <span className="block text-xs text-muted-foreground">
              Si está desactivado, el perfil permanecerá oculto en la web pública.
            </span>
          </span>
        </label>

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-border px-4 py-2"
          >
            Cancelar
          </button>

          <button
            type="submit"
            disabled={saving}
            className="rounded-full bg-primary px-5 py-2 text-primary-foreground disabled:opacity-60"
          >
            {saving ? "Guardando..." : "Guardar integrante"}
          </button>
        </div>
      </form>
    </div>
  );
}


function TestimoniesPanel({
  member,
  onBack,
}: {
  member: PioneerMember;
  onBack: () => void;
}) {
  const qc = useQueryClient();
  const [editing, setEditing] = useState<PioneerTestimony | null>(null);

  const { data: testimonies, isLoading } = useQuery({
    queryKey: ["admin", "pioneer-testimonies", member.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("pioneer_testimonies")
        .select("*")
        .eq("member_id", member.id)
        .order("order_index", { ascending: true });

      if (error) throw error;
      return data as PioneerTestimony[];
    },
  });

  async function remove(id: string) {
    if (!confirm("¿Eliminar definitivamente este testimonio?")) return;

    const { error } = await supabase
      .from("pioneer_testimonies")
      .delete()
      .eq("id", id);

    if (error) {
      alert(error.message);
      return;
    }

    await qc.invalidateQueries({
      queryKey: ["admin", "pioneer-testimonies", member.id],
    });
    await qc.invalidateQueries({ queryKey: ["pioneers"] });
  }

  return (
    <div className="space-y-6 rounded-2xl border border-border bg-card p-5">
      <div>
        <button
          onClick={onBack}
          className="mb-4 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Volver a los integrantes
        </button>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm text-muted-foreground">Testimonios de</p>
            <h3 className="text-xl font-semibold">{member.name}</h3>
          </div>

          <button
            onClick={() =>
              setEditing({
                id: "",
                member_id: member.id,
                title: "",
                content: "",
                photo_url: null,
                order_index: (testimonies?.length ?? 0) + 1,
                is_published: false,
              })
            }
            className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm text-primary-foreground"
          >
            <Plus className="h-4 w-4" />
            Nuevo testimonio
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="grid place-items-center py-8">
          <Loader2 className="h-6 w-6 animate-spin" />
        </div>
      ) : (
        <div className="space-y-3">
          {testimonies?.map((testimony) => (
            <article
              key={testimony.id}
              className="rounded-xl border border-border p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h4 className="font-semibold">{testimony.title}</h4>
                  <span
                    className={`text-xs ${
                      testimony.is_published
                        ? "text-green-600"
                        : "text-muted-foreground"
                    }`}
                  >
                    {testimony.is_published ? "Publicado" : "Borrador"}
                  </span>
                </div>

                <div className="flex gap-1">
                  <button
                    onClick={() => setEditing(testimony)}
                    aria-label="Editar testimonio"
                    className="rounded-full p-2 hover:bg-secondary"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>

                  <button
                    onClick={() => remove(testimony.id)}
                    aria-label="Eliminar testimonio"
                    className="rounded-full p-2 text-destructive hover:bg-destructive/10"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <p className="mt-3 line-clamp-3 text-sm text-muted-foreground">
                {testimony.content}
              </p>
            </article>
          ))}

          {testimonies?.length === 0 && (
            <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
              Todavía no hay testimonios registrados para esta persona.
            </p>
          )}
        </div>
      )}

      {editing && (
        <TestimonyModal
          testimony={editing}
          onClose={() => setEditing(null)}
          onSaved={async () => {
            setEditing(null);
            await qc.invalidateQueries({
              queryKey: ["admin", "pioneer-testimonies", member.id],
            });
            await qc.invalidateQueries({ queryKey: ["pioneers"] });
          }}
        />
      )}
    </div>
  );
}


function PrivatePhotoPreview({
  path,
  alt,
}: {
  path: string;
  alt: string;
}) {
  const [url, setUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadImage() {
      setLoading(true);
      setError(false);

      const { data, error } = await supabase.storage
        .from("pioneers")
        .createSignedUrl(path, 60 * 60);

      if (!active) return;

      if (error) {
        console.error("Error cargando fotografía:", error.message);
        setError(true);
      } else {
        setUrl(data.signedUrl);
      }

      setLoading(false);
    }

    void loadImage();

    return () => {
      active = false;
    };
  }, [path]);

  if (loading) {
    return (
      <div className="flex h-48 items-center justify-center rounded-xl bg-secondary">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error || !url) {
    return (
      <div className="flex h-48 items-center justify-center rounded-xl bg-secondary text-sm text-muted-foreground">
        No se pudo cargar la fotografía
      </div>
    );
  }

  return (
    <img
      src={url}
      alt={alt}
      className="h-48 w-full rounded-xl object-cover"
    />
  );
}

function MemberPhotosPanel({
  member,
  onBack,
}: {
  member: PioneerMember;
  onBack: () => void;
}) {
  const qc = useQueryClient();
  const [editing, setEditing] = useState<PioneerMemberPhoto | null>(null);

  const { data: photos, isLoading } = useQuery({
    queryKey: ["admin", "pioneer-member-photos", member.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("pioneer_member_photos")
        .select("*")
        .eq("member_id", member.id)
        .order("order_index", { ascending: true });

      if (error) throw error;
      return data as PioneerMemberPhoto[];
    },
  });

  async function remove(photo: PioneerMemberPhoto) {
    if (!confirm("¿Eliminar definitivamente esta fotografía?")) return;

    const { error } = await supabase
      .from("pioneer_member_photos")
      .delete()
      .eq("id", photo.id);

    if (error) {
      alert(error.message);
      return;
    }

    // Elimina también el archivo del almacenamiento privado.
    const { error: storageError } = await supabase.storage
      .from("pioneers")
      .remove([photo.image_path]);

    if (storageError) {
      console.error("No se pudo eliminar el archivo:", storageError.message);
    }

    await qc.invalidateQueries({
      queryKey: ["admin", "pioneer-member-photos", member.id],
    });
    await qc.invalidateQueries({ queryKey: ["pioneers"] });
  }

  return (
    <div className="space-y-6 rounded-2xl border border-border bg-card p-5">
      <div>
        <button
          onClick={onBack}
          className="mb-4 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Volver a los integrantes
        </button>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm text-muted-foreground">
              Galería histórica de
            </p>
            <h3 className="text-xl font-semibold">{member.name}</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Añade fotografías de esta persona, su familia y su época.
            </p>
          </div>

          <button
            onClick={() =>
              setEditing({
                id: "",
                member_id: member.id,
                image_path: "",
                description: "",
                order_index: (photos?.length ?? 0) + 1,
                is_published: false,
              })
            }
            className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm text-primary-foreground"
          >
            <Plus className="h-4 w-4" />
            Añadir fotografía
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="grid place-items-center py-8">
          <Loader2 className="h-6 w-6 animate-spin" />
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {photos?.map((photo) => (
            <article
              key={photo.id}
              className="overflow-hidden rounded-xl border border-border"
            >
              <div className="p-3">
              <PrivatePhotoPreview
  path={photo.image_path}
  alt={photo.description || `Fotografía de ${member.name}`}
/>
              </div>

              <div className="space-y-2 p-4 pt-0">
                <p className="text-sm text-muted-foreground">
                  {photo.description || "Sin descripción"}
                </p>

                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`text-xs ${
                      photo.is_published
                        ? "text-green-600"
                        : "text-muted-foreground"
                    }`}
                  >
                    {photo.is_published ? "Publicada" : "Borrador"}
                  </span>

                  <span className="text-xs text-muted-foreground">
                    Orden: {photo.order_index}
                  </span>
                </div>

                <div className="flex justify-end gap-2 border-t border-border pt-2">
                  <button
                    onClick={() => setEditing(photo)}
                    aria-label="Editar fotografía"
                    className="rounded-full p-2 hover:bg-secondary"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>

                  <button
                    onClick={() => remove(photo)}
                    aria-label="Eliminar fotografía"
                    className="rounded-full p-2 text-destructive hover:bg-destructive/10"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </article>
          ))}

          {photos?.length === 0 && (
            <p className="col-span-full rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
              Todavía no hay fotografías en esta galería.
            </p>
          )}
        </div>
      )}

      {editing && (
        <MemberPhotoModal
          photo={editing}
          onClose={() => setEditing(null)}
          onSaved={async () => {
            setEditing(null);
            await qc.invalidateQueries({
              queryKey: ["admin", "pioneer-member-photos", member.id],
            });
            await qc.invalidateQueries({ queryKey: ["pioneers"] });
          }}
        />
      )}
    </div>
  );
}

function MemberPhotoModal({
  photo,
  onClose,
  onSaved,
}: {
  photo: PioneerMemberPhoto;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState(photo);
  const [saving, setSaving] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();

    if (!form.image_path) {
      alert("Selecciona una fotografía antes de guardar.");
      return;
    }

    setSaving(true);

    const payload = {
      member_id: photo.member_id,
      image_path: form.image_path,
      description: form.description?.trim() || null,
      order_index: Number(form.order_index || 1),
      is_published: form.is_published,
    };

    const result = photo.id
      ? await supabase
          .from("pioneer_member_photos")
          .update(payload)
          .eq("id", photo.id)
      : await supabase
          .from("pioneer_member_photos")
          .insert(payload);

    setSaving(false);

    if (result.error) {
      alert(result.error.message);
      return;
    }

    onSaved();
  }

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-black/50 p-4">
      <form
        onSubmit={save}
        className="max-h-[calc(100vh-2rem)] w-full max-w-xl space-y-5 overflow-y-auto rounded-2xl bg-background p-6"
      >
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-xl font-bold">
            {photo.id ? "Editar fotografía" : "Añadir fotografía"}
          </h3>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="rounded-full px-3 py-1 text-xl text-muted-foreground hover:bg-muted"
          >
            ×
          </button>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">
            Fotografía histórica
          </label>

          <PrivateImageUploader
            value={form.image_path || null}
            onChange={(path) =>
              setForm({ ...form, image_path: path })
            }
          />

          <p className="text-xs text-muted-foreground">
            Puedes utilizar fotografías familiares, de actividades o de
            aquella época. No es necesario que aparezca únicamente esta persona.
          </p>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">
            Descripción (opcional)
          </label>

          <textarea
            rows={3}
            value={form.description ?? ""}
            onChange={(e) =>
              setForm({ ...form, description: e.target.value })
            }
            className="w-full rounded-xl border border-border bg-background px-3 py-2"
            placeholder="Fecha, actividad, lugar o personas que aparecen, si se conocen..."
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">
            Orden de aparición
          </label>

          <input
            type="number"
            min="1"
            value={form.order_index}
            onChange={(e) =>
              setForm({ ...form, order_index: Number(e.target.value) })
            }
            className="w-full rounded-xl border border-border bg-background px-3 py-2"
          />
        </div>

        <label className="flex items-start gap-3 rounded-xl border border-border p-3">
          <input
            type="checkbox"
            checked={form.is_published}
            onChange={(e) =>
              setForm({ ...form, is_published: e.target.checked })
            }
            className="mt-1"
          />

          <span>
            <span className="block text-sm font-medium">
              Publicar fotografía
            </span>
            <span className="block text-xs text-muted-foreground">
              Si está desactivado, la fotografía permanecerá oculta en la web pública.
            </span>
          </span>
        </label>

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-border px-4 py-2"
          >
            Cancelar
          </button>

          <button
            type="submit"
            disabled={saving}
            className="rounded-full bg-primary px-5 py-2 text-primary-foreground disabled:opacity-60"
          >
            {saving ? "Guardando..." : "Guardar fotografía"}
          </button>
        </div>
      </form>
    </div>
  );
}


function TestimonyModal({
  testimony,
  onClose,
  onSaved,
}: {
  testimony: PioneerTestimony;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState(testimony);
  const [saving, setSaving] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();

    if (!form.title.trim() || !form.content.trim()) {
      alert("El título y el contenido son obligatorios.");
      return;
    }

    setSaving(true);

    const payload = {
      member_id: testimony.member_id,
      title: form.title.trim(),
      content: form.content.trim(),
      photo_url: form.photo_url || null,
      order_index: Number(form.order_index || 1),
      is_published: form.is_published,
    };

    const result = testimony.id
      ? await supabase
          .from("pioneer_testimonies")
          .update(payload)
          .eq("id", testimony.id)
      : await supabase
          .from("pioneer_testimonies")
          .insert(payload);

    setSaving(false);

    if (result.error) {
      alert(result.error.message);
      return;
    }

    onSaved();
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-black/50 p-4">
      <form
        onSubmit={save}
        className="max-h-[calc(100vh-2rem)] w-full max-w-xl space-y-5 overflow-y-auto rounded-2xl bg-background p-6"
      >
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-xl font-bold">
            {testimony.id ? "Editar testimonio" : "Nuevo testimonio"}
          </h3>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="rounded-full px-3 py-1 text-xl text-muted-foreground hover:bg-muted"
          >
            ×
          </button>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">Título del testimonio</label>
          <input
            required
            value={form.title}
            onChange={(e) =>
              setForm({ ...form, title: e.target.value })
            }
            className="w-full rounded-xl border border-border bg-background px-3 py-2"
            placeholder="Ej. Mi experiencia en el barrio"
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">Contenido</label>
          <textarea
            required
            rows={7}
            value={form.content}
            onChange={(e) =>
              setForm({ ...form, content: e.target.value })
            }
            className="w-full rounded-xl border border-border bg-background px-3 py-2"
            placeholder="Escribe el testimonio con las palabras de la persona..."
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">
            Fotografía relacionada (opcional)
          </label>
          <PrivateImageUploader
            value={form.photo_url}
            onChange={(path) =>
              setForm({ ...form, photo_url: path })
            }
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">Orden de aparición</label>
          <input
            type="number"
            min="1"
            value={form.order_index}
            onChange={(e) =>
              setForm({ ...form, order_index: Number(e.target.value) })
            }
            className="w-full rounded-xl border border-border bg-background px-3 py-2"
          />
        </div>

        <label className="flex items-start gap-3 rounded-xl border border-border p-3">
          <input
            type="checkbox"
            checked={form.is_published}
            onChange={(e) =>
              setForm({ ...form, is_published: e.target.checked })
            }
            className="mt-1"
          />
          <span>
            <span className="block text-sm font-medium">
              Publicar testimonio
            </span>
            <span className="block text-xs text-muted-foreground">
              Si está desactivado, el testimonio permanecerá oculto en la web pública.
            </span>
          </span>
        </label>

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-border px-4 py-2"
          >
            Cancelar
          </button>

          <button
            type="submit"
            disabled={saving}
            className="rounded-full bg-primary px-5 py-2 text-primary-foreground disabled:opacity-60"
          >
            {saving ? "Guardando..." : "Guardar testimonio"}
          </button>
        </div>
      </form>
    </div>
  );
}
