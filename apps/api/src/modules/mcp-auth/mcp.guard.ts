import { unauthorizedMcp } from "./oauth.service";
import { isAllowedEmail, readAccessToken } from "./oauth.tokens";

/**
 * /mcp accepts only MCP OAuth access tokens (not the REST API's), and only for allowed emails:
 * the list is checked on every request, so removing an email cuts access at once.
 * Returns a 401 response with the discovery header, or null when the request may go on.
 */
export const guardMcp = async (request: Request): Promise<Response | null> => {
  const bearer = request.headers.get("authorization")?.match(/^Bearer +(\S+)$/i)?.[1];
  if (!bearer) return unauthorizedMcp();
  const claims = await readAccessToken(bearer);
  if (!claims) return unauthorizedMcp("Invalid or expired token");
  if (!isAllowedEmail(claims.sub)) return unauthorizedMcp("This account is not allowed");
  return null;
};
