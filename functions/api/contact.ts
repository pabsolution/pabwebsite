import {
  contactOptionsResponse,
  handleContactRequest,
  type ContactEnv,
} from "../../shared/contact";

export async function onRequestPost(context: {
  request: Request;
  env: ContactEnv;
}): Promise<Response> {
  return handleContactRequest(context.request, context.env);
}

export async function onRequestOptions(): Promise<Response> {
  return contactOptionsResponse();
}
