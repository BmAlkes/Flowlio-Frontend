import { describe, expect, it } from "vitest";
import { conversationLink } from "./links";

describe("conversationLink", () => {
  it("opens the team page on the message's tab", () => {
    expect(conversationLink({ conversationId: "c1", messageId: "m1", visibility: "client" }, "user")).toBe("/dashboard/conversations?c=c1&m=m1&a=client");
  });
  it("a reply opens its thread", () => {
    expect(conversationLink({ conversationId: "c1", messageId: "r1", parentId: "m1", visibility: "internal" }, "operator")).toBe("/dashboard/conversations?c=c1&m=m1&t=1&a=internal");
  });
  it("clients go to the portal and never pick a tab", () => {
    expect(conversationLink({ conversationId: "c1", messageId: "m1", visibility: "client" }, "client")).toBe("/clients/conversations?c=c1&m=m1");
  });
  it("other notifications are left alone", () => {
    expect(conversationLink({ taskId: "t1" }, "user")).toBeNull();
    expect(conversationLink(null, "user")).toBeNull();
  });
});
