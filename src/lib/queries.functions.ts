import { createServerFn } from "@tanstack/react-start";
import { queryOptions } from "@tanstack/react-query";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

function serverClient() {
  return createClient<Database>(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_PUBLISHABLE_KEY!,
    {
      auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    },
  );
}

export const fetchEvents = createServerFn({ method: "GET" }).handler(async () => {
  const supabase = serverClient();
  const { data, error } = await supabase
    .from("events")
    .select("*")
    .eq("status", "approved")
    .order("event_date", { ascending: true });
  if (error) throw new Error(error.message);
  return data ?? [];
});

export const fetchBishops = createServerFn({ method: "GET" }).handler(async () => {
  const supabase = serverClient();

const { data, error } = await supabase
  .from("bishops")
  .select(`
    *,
    bishop_counselor_periods (*)
  `)
  .order("start_date", {
    ascending: false,
    nullsFirst: false,
  });

  if (error) throw new Error(error.message);

  return data ?? [];
});

export const fetchOrganizations = createServerFn({ method: "GET" }).handler(async () => {
  const supabase = serverClient();
const { data, error } = await supabase
  .from("organizations")
  .select("*")
  .order("order_index", { ascending: true });
  if (error) throw new Error(error.message);
  return data ?? [];
});

export const fetchBranchPresidents = createServerFn({ method: "GET" }).handler(async () => {
  const supabase = serverClient();
  const { data, error } = await supabase
    .from("branch_presidents")
    .select("*")
    .order("order_index", { ascending: true });
  if (error) throw new Error(error.message);
  return data ?? [];
});


export const fetchPioneers = createServerFn({ method: "GET" }).handler(async () => {
  const supabase = serverClient();

  const { data, error } = await supabase
    .from("pioneers")
    .select(`
      *,
      pioneer_members (
        *,
        pioneer_testimonies (*),
        pioneer_member_photos (*)
      )
    `)
    .order("order_index", { ascending: true });

  if (error) throw new Error(error.message);

  const families = (data ?? []).map((family) => ({
    ...family,
    pioneer_members: (family.pioneer_members ?? [])
      .filter((member) => member.is_published)
      .sort((a, b) => a.order_index - b.order_index)
      .map((member) => ({
        ...member,
        pioneer_testimonies: (member.pioneer_testimonies ?? [])
          .filter((testimony) => testimony.is_published)
          .sort((a, b) => a.order_index - b.order_index),
        pioneer_member_photos: (member.pioneer_member_photos ?? [])
          .filter((photo) => photo.is_published)
          .sort((a, b) => a.order_index - b.order_index),
      })),
  }));

  const storage = supabase.storage;

  return Promise.all(
    families.map(async (family) => ({
      ...family,
      pioneer_members: await Promise.all(
        family.pioneer_members.map(async (member) => ({
          ...member,
          pioneer_member_photos: await Promise.all(
            member.pioneer_member_photos.map(async (photo) => {
              const { data, error } = await storage
  .from("pioneers")
  .createSignedUrl(photo.image_path, 60 * 60);

              if (error) {
                console.error(
                  "Error generando enlace de fotografía:",
                  error.message,
                );
                return { ...photo, image_url: null };
              }

              return { ...photo, image_url: data.signedUrl };
            }),
          ),
        })),
      ),
    })),
  );
});


export const fetchStories = createServerFn({ method: "GET" }).handler(async () => {
  const supabase = serverClient();
  const { data, error } = await supabase
    .from("faith_stories")
    .select("*")
    .eq("status", "approved")
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return data ?? [];
});

export const fetchInterviews = createServerFn({ method: "GET" }).handler(async () => {
  const supabase = serverClient();
  const { data, error } = await supabase
    .from("interviews")
    .select("*")
    .eq("status", "approved");
  if (error) throw new Error(error.message);
  return data ?? [];
});

export const fetchDocuments = createServerFn({ method: "GET" }).handler(async () => {
  const supabase = serverClient();
  const { data, error } = await supabase
    .from("historical_documents")
    .select("*")
    .eq("status", "approved")
    .order("document_date", { ascending: false });
  if (error) throw new Error(error.message);
  return data ?? [];
});

export const fetchGallery = createServerFn({ method: "GET" }).handler(async () => {
  const supabase = serverClient();
  const { data, error } = await supabase
    .from("gallery_photos")
    .select("*")
    .eq("status", "approved")
    .order("photo_date", { ascending: false, nullsFirst: false });
  if (error) throw new Error(error.message);
  return data ?? [];
});

export const fetchHistory = createServerFn({ method: "GET" }).handler(async () => {
  const supabase = serverClient();

  const { data, error } = await supabase
    .from("history_chapters")
    .select("*")
    .eq("status", "approved")
    .order("order_index", { ascending: true });

  if (error) throw new Error(error.message);

  return data ?? [];
});

// Query options
export const eventsQuery = queryOptions({
  queryKey: ["events"],
  queryFn: () => fetchEvents(),
});
export const bishopsQuery = queryOptions({
  queryKey: ["bishops"],
  queryFn: () => fetchBishops(),
});
export const organizationsQuery = queryOptions({
  queryKey: ["organizations"],
  queryFn: () => fetchOrganizations(),
});
export const fetchOrganizationBySlug = createServerFn({ method: "GET" })
  .validator((slug: string) => slug)
  .handler(async ({ data: slug }) => {
    const supabase = serverClient();

    const { data, error } = await supabase
      .from("organizations")
      .select("*")
      .eq("slug", slug)
      .maybeSingle();

    if (error) throw new Error(error.message);

    return data;
  });
  export const organizationQuery = (slug: string) =>
  queryOptions({
    queryKey: ["organization", slug],
    queryFn: () => fetchOrganizationBySlug({ data: slug }),
  });
export const fetchOrganizationGallery = createServerFn({ method: "GET" })
  .validator((organizationId: string) => organizationId)
  .handler(async ({ data: organizationId }) => {
    const supabase = serverClient();

    const { data, error } = await supabase
      .from("gallery_photo_organizations")
      .select(`
        gallery_photos (*)
      `)
      .eq("organization_id", organizationId);

    if (error) throw new Error(error.message);

    return (
      data
        ?.map((item) => item.gallery_photos)
        .filter(
          (photo): photo is NonNullable<typeof photo> =>
            photo !== null &&
            photo.status === "approved",
        )
        .sort((a, b) => {
          if (!a.photo_date) return 1;
          if (!b.photo_date) return -1;

          return (
            new Date(b.photo_date).getTime() -
            new Date(a.photo_date).getTime()
          );
        }) ?? []
    );
  });

export const organizationGalleryQuery = (organizationId: string) =>
  queryOptions({
    queryKey: ["organization-gallery", organizationId],
    queryFn: () => fetchOrganizationGallery({ data: organizationId }),
  });
export const branchPresidentsQuery = queryOptions({
  queryKey: ["branch-presidents"],
  queryFn: () => fetchBranchPresidents(),
});
export const pioneersQuery = queryOptions({
  queryKey: ["pioneers"],
  queryFn: () => fetchPioneers(),
});
export const storiesQuery = queryOptions({
  queryKey: ["stories"],
  queryFn: () => fetchStories(),
});
export const interviewsQuery = queryOptions({
  queryKey: ["interviews"],
  queryFn: () => fetchInterviews(),
});
export const documentsQuery = queryOptions({
  queryKey: ["documents"],
  queryFn: () => fetchDocuments(),
});
export const galleryQuery = queryOptions({
  queryKey: ["gallery"],
  queryFn: () => fetchGallery(),
});
export const historyQuery = queryOptions({
  queryKey: ["history"],
  queryFn: () => fetchHistory(),
});

export const CATEGORY_LABELS: Record<string, string> = {
  hito: "Hito histórico",
  liderazgo: "Liderazgo",
  sociedad_socorro: "Sociedad de Socorro",
  primaria: "Primaria",
  hombres_jovenes: "Hombres Jóvenes",
  mujeres_jovenes: "Mujeres Jóvenes",
  escuela_dominical: "Escuela Dominical",
  elderes: "Cuórum de Élderes",
  servicio: "Servicio",
  actividad: "Actividad",
  general: "General",
};
