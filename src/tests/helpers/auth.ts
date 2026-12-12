import { makeAccessToken } from "@/tests/fixtures";

export function authHeaders(token: string = makeAccessToken()) {
  return { authorization: `Bearer ${token}` };
}
