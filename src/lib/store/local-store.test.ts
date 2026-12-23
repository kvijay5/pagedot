import fs from "fs";
import os from "os";
import path from "path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { localStore } from "./local-store";
import { StoreError } from "../types";

let tmpDir = "";

beforeEach(() => {
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "pagedot-test-"));
  process.env.PAGEDOT_LOCAL_DB_PATH = path.join(tmpDir, "db.json");
  process.env.PAGEDOT_LOCAL_SCREENSHOTS_DIR = path.join(tmpDir, "shots");
});

afterEach(() => {
  delete process.env.PAGEDOT_LOCAL_DB_PATH;
  delete process.env.PAGEDOT_LOCAL_SCREENSHOTS_DIR;
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

describe("localStore paywall & CRUD", () => {
  it("auto-provisions 1 starter project and blocks 2nd active project on Free", async () => {
    const user = await localStore.getOrCreateUser(null, "tester@example.com");
    const projects = await localStore.listProjects(user.id);
    expect(projects).toHaveLength(1);

    await expect(
      localStore.createProject(user.id, {
        name: "Second Site",
        domain: "https://two.example.com",
      })
    ).rejects.toMatchObject({ code: "PAYWALL_PROJECT_LIMIT", status: 402 });
  });

  it("redacts Pin #4+ on Free and unlocks immediately after upgrade", async () => {
    const user = await localStore.getOrCreateUser(null, "paywall@example.com");
    const [project] = await localStore.listProjects(user.id);

    for (let i = 1; i <= 4; i++) {
      await localStore.createPin(project.publicKey, {
        comment: `Client note #${i}`,
        authorName: "Client",
        pageUrl: "https://staging.example.com/pricing",
        viewportW: 390,
        viewportH: 844,
        browser: "Chrome 131",
        os: "iOS",
        cssSelector: "#cta",
        clickXPct: 50,
        clickYPct: 50,
        screenshotDataUrl: null,
      });
    }

    const freeList = await localStore.listPins(user.id, project.id);
    expect(freeList.counts.total).toBe(4);
    expect(freeList.counts.locked).toBe(1);
    const pin4Free = freeList.pins.find((p) => p.pinNumber === 4);
    expect(pin4Free?.locked).toBe(true);
    expect(pin4Free && "comment" in pin4Free).toBe(false);

    // Upgrade to solo_lifetime
    await localStore.updateUserPlan({ userId: user.id }, "solo_lifetime", "cus_solo");

    const paidList = await localStore.listPins(user.id, project.id);
    expect(paidList.counts.locked).toBe(0);
    const pin4Paid = paidList.pins.find((p) => p.pinNumber === 4);
    expect(pin4Paid?.locked).toBe(false);
    if (pin4Paid && !pin4Paid.locked) {
      expect(pin4Paid.comment).toBe("Client note #4");
    }

    // 2nd project now succeeds
    const second = await localStore.createProject(user.id, {
      name: "Client Two",
      domain: "https://client2.example.com",
    });
    expect(second.name).toBe("Client Two");
  });

  it("enforces 1 free Markdown export then blocks 2nd export on Free", async () => {
    const user = await localStore.getOrCreateUser(null, "export@example.com");
    const first = await localStore.consumeExportCredit(user.id);
    expect(first.freeExportsUsed).toBe(1);

    await expect(localStore.consumeExportCredit(user.id)).rejects.toBeInstanceOf(
      StoreError
    );
  });
});
