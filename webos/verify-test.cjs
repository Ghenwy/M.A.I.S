const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch({ headless: true });
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  const res = { checks: [], errors: [], console: [], network: [] };
  
  p.on("console", m => { if (m.type() === "error") res.console.push(m.text()); });
  p.on("response", r => { if (r.status() >= 400) res.network.push({ url: r.url(), status: r.status() }); });

  try {
    console.log("[1] Loading WebOS...");
    await p.goto("http://localhost:5173", { waitUntil: "networkidle", timeout: 30000 });
    await p.waitForTimeout(5000);

    console.log("[2] Listing dock items...");
    const dockItems = await p.$$(".dock-item");
    console.log("Found", dockItems.length, "dock items");
    for (const item of dockItems) {
      const title = await item.getAttribute("title");
      console.log("  -", title || "(no title)");
    }

    if (dockItems.length > 0) {
      console.log("[3] Clicking last dock item (Dashboard)...");
      const lastItem = dockItems[dockItems.length - 1];
      await lastItem.click();
      await p.waitForTimeout(3000);
      res.checks.push({ n: "Dashboard click", s: "PASS" });
    }

    await p.screenshot({ path: "/tmp/w2-dashboard.png" });

    console.log("[4] Checking for windows...");
    const windows = await p.$$(".window");
    console.log("Found", windows.length, "windows");

    console.log("[5] Checking tabs...");
    const tabs = await p.$$("button[role=tab]");
    const tabNames = [];
    for (const t of tabs) { const txt = await t.textContent(); if (txt) tabNames.push(txt.trim()); }
    console.log("Tabs:", tabNames);
    res.checks.push({ n: "Tabs", s: "INFO", d: tabNames.join(", ") || "none" });

    for (const t of tabs) {
      const txt = await t.textContent();
      if (txt && txt.includes("Agents")) { await t.click(); await p.waitForTimeout(1500); break; }
    }
    await p.screenshot({ path: "/tmp/w3-agents.png" });

    const obs = await p.$(".observatory-card");
    if (obs) {
      res.checks.push({ n: "Agent Observatory", s: "PASS" });
      const entries = await p.$$(".feed-item");
      res.checks.push({ n: "Agent entries", s: "INFO", d: entries.length + " entries" });
    } else {
      res.errors.push("Observatory not found");
    }

    const has403 = res.network.some(e => e.status === 403);
    res.checks.push({ n: "No 403 errors", s: has403 ? "FAIL" : "PASS" });

    for (const row of await p.$$(".tier-row")) {
      const name = await row.$eval(".tier-name", el => el.textContent).catch(() => "");
      const bg = await row.$eval(".tier-dot", el => getComputedStyle(el).backgroundColor).catch(() => "");
      if (name) res.checks.push({ n: "Tier " + name, s: "INFO", d: bg });
    }
  } catch (e) { res.errors.push(e.message); }

  await b.close();

  const pass = res.checks.filter(c => c.s === "PASS").length;
  const fail = res.checks.filter(c => c.s === "FAIL").length;
  console.log("\n=== RESULTS ===");
  console.log("PASS:", pass, "| FAIL:", fail);
  res.checks.forEach(c => {
    let i = "--";
    if (c.s === "PASS") i = "OK";
    else if (c.s === "FAIL") i = "XX";
    console.log("[" + i + "]", c.n + (c.d ? ": " + c.d : ""));
  });
  if (res.errors.length) console.log("\nErrors:", res.errors);
  console.log("\nScreenshots: /tmp/w2-dashboard.png /tmp/w3-agents.png");
})();
