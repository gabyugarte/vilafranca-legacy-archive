
import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { PageHeader } from "@/components/page-header";
import { pioneersQuery } from "@/lib/queries.functions";
import {
  Sparkles,
  UserRound,
  BookOpen,
  X,
  MessageSquareQuote,
} from "lucide-react";

type SelectedMember = {
  name: string;
  testimonies: {
    id: string;
    title: string;
    content: string;
  }[];
};

type SelectedPhoto = {
  image_url: string;
  description: string | null;
};

export const Route = createFileRoute("/pioneros")({
  loader: ({ context }) => context.queryClient.ensureQueryData(pioneersQuery),
  head: () => ({
    meta: [
      { title: "Pioneros del Barrio Vilafranca" },
      {
        name: "description",
        content:
          "Reconocimiento a los pioneros y familias que fundaron y sostuvieron el Barrio Vilafranca.",
      },
      { property: "og:title", content: "Pioneros — Barrio Vilafranca" },
      {
        property: "og:description",
        content: "Reconocimiento a los pioneros del Barrio Vilafranca.",
      },
    ],
  }),
  component: PioneersPage,
});

function PioneersPage() {
  const { data: pioneers } = useSuspenseQuery(pioneersQuery);
  const [selectedMember, setSelectedMember] =
    useState<SelectedMember | null>(null);
      const [selectedPhoto, setSelectedPhoto] =
    useState<SelectedPhoto | null>(null);

  return (
    <>
      <PageHeader
        eyebrow="Reconocimiento"
        title="Pioneros del barrio"
        description="Con gratitud honramos a las personas y familias que edificaron los cimientos espirituales del Barrio Vilafranca."
      />

      <section className="mx-auto max-w-5xl px-4 py-16 sm:px-6">
        <div className="grid gap-8 md:grid-cols-2">
          {pioneers.map((family) => (
            <article
              key={family.id}
              className="rounded-2xl border border-border warm-gradient p-6 shadow-soft"
            >
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-warm-foreground" />
                <span className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                  Familia pionera
                </span>
              </div>

              <h2 className="mt-3 font-display text-2xl text-foreground">
                {family.name}
              </h2>

              {family.years && (
                <p className="mt-1 text-sm text-muted-foreground">
                  {family.years}
                </p>
              )}

              {family.tribute && (
                <p className="mt-3 leading-relaxed text-foreground/80">
                  {family.tribute}
                </p>
              )}

              {family.pioneer_members?.length > 0 && (
                <div className="mt-6 space-y-4 border-t border-border/70 pt-5">
                  {family.pioneer_members.map((member) => {
                    const testimonies = member.pioneer_testimonies ?? [];
                    const photos = member.pioneer_member_photos ?? [];
                    return (
                      <div
                        key={member.id}
                        className="rounded-xl border border-border/70 bg-background/50 p-4"
                      >
                        <div className="flex items-center gap-3">
                          <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-primary/10">
                            <UserRound className="h-7 w-7 text-primary" />
                          </div>

                          <div className="min-w-0 flex-1">
                            <h3 className="font-display text-lg font-semibold text-foreground">
                              {member.name}
                            </h3>

                            {testimonies.length > 0 ? (
                              <p className="mt-1 text-xs text-muted-foreground">
                                {testimonies.length}{" "}
                                {testimonies.length === 1
                                  ? "testimonio disponible"
                                  : "testimonios disponibles"}
                              </p>
                            ) : (
                              <p className="mt-1 text-xs text-muted-foreground">
                                Testimonios próximamente
                              </p>
                            )}
                          </div>
                        </div>
                        {photos.length > 0 && (
                          <div className="mt-4 border-t border-border/60 pt-4">
                            <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                              Recuerdos en fotografías
                            </p>

                            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                              {photos.map((photo) => (
                                <button
                                  key={photo.id}
                                  type="button"
                                  onClick={() =>
                                    photo.image_url &&
                                    setSelectedPhoto({
                                      image_url: photo.image_url,
                                      description: photo.description,
                                    })
                                  }
                                  disabled={!photo.image_url}
                                  aria-label={
                                    photo.description
                                      ? `Ampliar fotografía: ${photo.description}`
                                      : "Ampliar fotografía"
                                  }
                                  className="group aspect-square overflow-hidden rounded-lg border border-border/70 bg-muted transition-opacity hover:opacity-80 disabled:cursor-default"
                                >
                                  {photo.image_url && (
                                    <img
                                      src={photo.image_url}
                                      alt={photo.description || "Recuerdo histórico"}
                                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                                    />
                                  )}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                        {testimonies.length > 0 && (
                          <button
                            onClick={() =>
                              setSelectedMember({
                                name: member.name,
                                testimonies,
                              })
                            }
                            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary/10 px-4 py-3 text-sm font-medium text-primary transition-colors hover:bg-primary/20"
                          >
                            <BookOpen className="h-4 w-4" />
                            Leer {testimonies.length === 1
                              ? "testimonio"
                              : "testimonios"}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </article>
          ))}
        </div>
      </section>

      {selectedMember && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm"
          onKeyDown={(event) => {
            if (event.key === "Escape") setSelectedMember(null);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="testimony-modal-title"
            className="my-auto w-full max-w-2xl rounded-2xl border border-border bg-background p-6 shadow-2xl sm:p-8"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                  Memoria y testimonio
                </p>
                <h2
                  id="testimony-modal-title"
                  className="mt-2 font-display text-2xl text-foreground"
                >
                  {selectedMember.name}
                </h2>
              </div>

              <button
                onClick={() => setSelectedMember(null)}
                aria-label="Cerrar testimonios"
                className="rounded-full p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-6 max-h-[65vh] space-y-6 overflow-y-auto pr-2">
              {selectedMember.testimonies.map((testimony) => (
                <article
                  key={testimony.id}
                  className="rounded-xl border border-border bg-muted/30 p-5"
                >
                  <div className="mb-4 flex items-center gap-2">
                    <MessageSquareQuote className="h-5 w-5 shrink-0 text-primary" />
                    <h3 className="font-display text-lg font-semibold text-foreground">
                      {testimony.title}
                    </h3>
                  </div>

                  <p className="whitespace-pre-line text-sm leading-7 text-foreground/85">
                    {testimony.content}
                  </p>
                </article>
              ))}
            </div>

            <button
              onClick={() => setSelectedMember(null)}
              className="mt-6 w-full rounded-xl bg-primary px-5 py-3 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
            >
              Cerrar
            </button>
          </section>
        </div>
      )}

      {selectedPhoto && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
          onClick={() => setSelectedPhoto(null)}
          onKeyDown={(event) => {
            if (event.key === "Escape") setSelectedPhoto(null);
          }}
          role="dialog"
          aria-modal="true"
          aria-label="Fotografía histórica ampliada"
        >
          <button
            type="button"
            onClick={() => setSelectedPhoto(null)}
            aria-label="Cerrar fotografía"
            className="absolute right-4 top-4 z-10 rounded-full bg-white/10 p-3 text-white transition-colors hover:bg-white/20"
          >
            <X className="h-6 w-6" />
          </button>

          <div
            className="flex max-h-full max-w-full flex-col items-center"
            onClick={(event) => event.stopPropagation()}
          >
            <img
              src={selectedPhoto.image_url}
              alt={selectedPhoto.description || "Fotografía histórica"}
              className="max-h-[80vh] max-w-full rounded-lg object-contain shadow-2xl"
            />

            {selectedPhoto.description && (
              <p className="mt-4 max-w-2xl text-center text-sm leading-relaxed text-white/90">
                {selectedPhoto.description}
              </p>
            )}
          </div>
        </div>
      )}

    </>
  );
}
