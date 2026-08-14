import type { paths } from "@/types/openapi";
import createClient, { Middleware } from "openapi-fetch";
import { getToken } from "./api";
import { API_BASE_URL } from "./constants";

const authMiddleware: Middleware = {
  onRequest({ request }) {
    const token = getToken("access_token");
    if (token) {
      request.headers.set("Authorization", `Bearer ${token}`);
    }
    return request;
  },
};

const openapiClient = createClient<paths>({
  baseUrl: API_BASE_URL,
});
openapiClient.use(authMiddleware);

export default openapiClient;
