import { getIdentityPool } from "@netgarage/auth/server";
export async function GET(request: Request) {
  const id = new URL(request.url).searchParams.get("id");
  const row = (
    await getIdentityPool().query(
      'SELECT name,verified,client_type,icon FROM ba_oauth_client WHERE "clientId"=$1 AND NOT coalesce(disabled,false)',
      [id],
    )
  ).rows[0];
  if (!row) return new Response(null, { status: 404 });
  if (
    !row.verified ||
    !/^\/client-logos\/[a-z0-9_-]+\.(png|webp)$/.test(row.icon)
  )
    delete row.icon;
  return Response.json(row);
}
