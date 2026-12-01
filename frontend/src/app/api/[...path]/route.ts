import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

interface RouteContext {
  params: Promise<{ path: string[] }>;
}

type HeadersWithSetCookie = Headers & {
  getSetCookie?: () => string[];
};

function getProxyTarget(): string | null {
  const value = process.env.API_PROXY_TARGET ?? process.env.INTERNAL_API_URL;
  if (!value) return null;
  return value.replace(/\/+$/, "");
}

function buildUpstreamUrl(path: string[], search: string, target: string): URL {
  const suffix = path.map((segment) => encodeURIComponent(segment)).join("/");
  const url = new URL(`/api/${suffix}`, target);
  url.search = search;
  return url;
}

async function proxy(request: Request, context: RouteContext): Promise<Response> {
  const target = getProxyTarget();
  if (!target) {
    return NextResponse.json(
      { error: "proxy_target_not_configured" },
      { status: 500 }
    );
  }

  const { path } = await context.params;
  const incoming = new URL(request.url);
  const upstreamUrl = buildUpstreamUrl(path, incoming.search, target);

  const requestHeaders = new Headers();
  for (const name of ["accept", "authorization", "content-type", "cookie"]) {
    const value = request.headers.get(name);
    if (value) requestHeaders.set(name, value);
  }

  const body =
    request.method === "GET" || request.method === "HEAD"
      ? undefined
      : await request.arrayBuffer();

  let upstream: Response;
  try {
    upstream = await fetch(upstreamUrl, {
      method: request.method,
      headers: requestHeaders,
      body,
      cache: "no-store",
    });
  } catch {
    return NextResponse.json({ error: "upstream_unavailable" }, { status: 502 });
  }

  const responseHeaders = new Headers();
  upstream.headers.forEach((value, key) => {
    if (key.toLowerCase() !== "set-cookie") {
      responseHeaders.set(key, value);
    }
  });

  const setCookie = (upstream.headers as HeadersWithSetCookie).getSetCookie;
  const cookies =
    typeof setCookie === "function"
      ? setCookie.call(upstream.headers)
      : [upstream.headers.get("set-cookie")].filter(
          (value): value is string => Boolean(value)
        );

  for (const value of cookies) {
    responseHeaders.append("set-cookie", value);
  }

  responseHeaders.set("cache-control", "no-store");
  responseHeaders.delete("content-encoding");
  responseHeaders.delete("content-length");
  responseHeaders.delete("transfer-encoding");

  return new Response(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: responseHeaders,
  });
}

export async function GET(request: Request, context: RouteContext) {
  return proxy(request, context);
}

export async function POST(request: Request, context: RouteContext) {
  return proxy(request, context);
}

export async function PUT(request: Request, context: RouteContext) {
  return proxy(request, context);
}

export async function PATCH(request: Request, context: RouteContext) {
  return proxy(request, context);
}

export async function DELETE(request: Request, context: RouteContext) {
  return proxy(request, context);
}

export async function HEAD(request: Request, context: RouteContext) {
  return proxy(request, context);
}

export async function OPTIONS(request: Request, context: RouteContext) {
  return proxy(request, context);
}
