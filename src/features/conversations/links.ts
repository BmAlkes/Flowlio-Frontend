/**
 * Where a conversation notification leads: the conversation, on the right tab (team or client),
 * scrolled to the message, with its thread open when the message was a reply.
 */
export function conversationLink(data: unknown, role: string | undefined): string | null {
  if (!data || typeof data !== "object") return null;
  const { conversationId, messageId, parentId, visibility } = data as Record<string, unknown>;
  if (typeof conversationId !== "string" || !conversationId) return null;
  const params = new URLSearchParams({ c: conversationId });
  const focus = typeof parentId === "string" && parentId ? parentId : typeof messageId === "string" ? messageId : null;
  if (focus) params.set("m", focus);
  if (typeof parentId === "string" && parentId) params.set("t", "1");
  if (role !== "client" && (visibility === "client" || visibility === "internal")) params.set("a", visibility);
  return `${role === "client" ? "/clients/conversations" : "/dashboard/conversations"}?${params}`;
}
