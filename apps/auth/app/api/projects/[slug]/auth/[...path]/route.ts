import { getIdentityPool } from "@netgarage/auth/server";
import { projectRequest } from "@netgarage/auth/projects";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
async function handler(
  request: Request,
  context: { params: Promise<{ slug: string; path: string[] }> },
) {
  if (process.env.AUTH_PROJECTS_ENABLED !== "1")
    return new Response(null, { status: 404 });
  const { slug, path } = await context.params;
  return projectRequest(getIdentityPool(), request, slug, path);
}
export { handler as GET, handler as POST };
