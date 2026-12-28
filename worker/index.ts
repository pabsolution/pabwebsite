import {
  contactOptionsResponse,
  handleContactRequest,
  type ContactEnv,
} from "../shared/contact";

interface Env extends ContactEnv {
  ASSETS: Fetcher;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/api/contact") {
      if (request.method === "OPTIONS") {
        return contactOptionsResponse();
      }
      if (request.method === "POST") {
        return handleContactRequest(request, env);
      }
      return new Response(JSON.stringify({ success: false, error: "Method not allowed." }), {
        status: 405,
        headers: {
          "content-type": "application/json; charset=utf-8",
          Allow: "POST, OPTIONS",
        },
      });
    }

    return env.ASSETS.fetch(request);
  },
};
