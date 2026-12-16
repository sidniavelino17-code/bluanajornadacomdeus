import { beforeEach, describe, expect, it, vi } from "vitest";

import { restoreSermons } from "@/lib/library";
import type { Sermon } from "@/lib/sermons";

const mocks = vi.hoisted(() => ({
  upsert: vi.fn(),
  remove: vi.fn(),
  from: vi.fn(),
  getSession: vi.fn(),
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: mocks.from,
    auth: { getSession: mocks.getSession },
  },
}));

const sermon: Sermon = {
  id: "old-id",
  user_id: "old-owner",
  title: "Mensagem restaurada",
  theme: "Fé",
  scripture: "Salmos 23",
  content: "Conteúdo",
  created_at: "2026-12-14T10:00:00Z",
  updated_at: "2026-12-14T10:00:00Z",
};

describe("Sermon restore", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.from.mockReturnValue({ upsert: mocks.upsert, delete: mocks.remove });
    mocks.upsert.mockResolvedValue({ error: null });
    mocks.getSession.mockResolvedValue({ data: { session: { user: { id: "current-owner" } } } });
  });

  it("merges into another account with a new id and the current owner, without deleting", async () => {
    await restoreSermons([sermon], false);

    expect(mocks.from).toHaveBeenCalledWith("sermons");
    expect(mocks.upsert).toHaveBeenCalledTimes(1);
    const restored = mocks.upsert.mock.calls[0]?.[0] as Sermon;
    expect(restored.id).not.toBe(sermon.id);
    expect(restored.user_id).toBe("current-owner");
    expect(mocks.remove).not.toHaveBeenCalled();
  });

  it("keeps the original id when restoring into the same account", async () => {
    await restoreSermons([sermon], true);

    const restored = mocks.upsert.mock.calls[0]?.[0] as Sermon;
    expect(restored.id).toBe("old-id");
    expect(restored.user_id).toBe("current-owner");
    expect(mocks.remove).not.toHaveBeenCalled();
  });
});
