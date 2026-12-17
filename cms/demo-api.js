(() => {
  const config = window.CMS_CONFIG || {};
  if (!config.demo) return;

  const KEY = "portfolio-cms-local-demo-v1";
  const REGISTRY_KEY = "portfolio-cms-local-demo-registry-v1";
  const ACTIVE_KEY = "portfolio-cms-local-demo-active-site-v1";
  const DB = "portfolio-cms-local-demo-media-v1";
  const STORE = "objects";
  const DEMO_USER = { id: "9af77ead-70a6-43be-b0a2-f2d4d9047124", email: "demo@portfolio.local", role: "authenticated" };
  const now = () => new Date().toISOString();
  const id = () => crypto.randomUUID();
  const stamp = now();
  const project = (id, titleFa, titleEn, slug, categoryFa, categoryEn, summaryFa, summaryEn, cover, status, sortOrder, sections) => ({
    id, title_fa: titleFa, title_en: titleEn, slug, category_fa: categoryFa, category_en: categoryEn, year: 2026,
    summary_fa: summaryFa, summary_en: summaryEn, overview_fa: "یک تجربهٔ دیجیتال ساده و روشن برای نیازهای روزمره.", overview_en: "A clear digital experience shaped around everyday needs.", overview_images: [],
    solution_fa: "ساختار اطلاعات بازطراحی شد تا مسیرهای اصلی سریع‌تر و قابل‌فهم‌تر باشند.", solution_en: "The information structure was reshaped to make key journeys clear and quick.", solution_images: [],
    results_fa: "مسیر کوتاه‌تر، تمرکز بیشتر و تجربه‌ای منسجم در همهٔ اندازه‌ها.", results_en: "Shorter journeys, clearer focus, and a consistent experience across screens.", results_images: [],
    content_sections: sections, cover_url: cover, status, published_at: status === "published" ? stamp : null,
    sort_order: sortOrder, created_at: stamp, updated_at: stamp
  });
  const demoSection = (type, title, body, image = "") => ({ id: crypto.randomUUID(), type, title_fa: title, title_en: title, body_fa: body, body_en: body, ...(image ? { image, images: [{ src: image, alt: title }] } : {}) });
  const sites = [
    { id: "studio-north", name: "استودیو نورث", domain: "north.example.test", initials: "N", description: "پورتفولیوی طراحی محصول" },
    { id: "morrow", name: "مورو", domain: "morrow.example.test", initials: "M", description: "نمونهٔ سایت شخصی" },
    { id: "onda", name: "اوندا", domain: "onda.example.test", initials: "O", description: "پورتفولیوی استودیو" },
    { id: "forma", name: "فرما", domain: "forma.example.test", initials: "F", description: "پورتفولیوی طراح مستقل" }
  ];
  const seeds = site => {
    const projects = [
      project("f604fc7e-e7b3-4ee3-a187-5fd309b704af", "آرورا؛ بانکداری روزمره", "Aurora Everyday Banking", "aurora-banking", "بانکداری دیجیتال", "Digital Banking", "تجربه‌ای روشن برای مدیریت پول روزمره.", "A clearer way to manage everyday money.", "/assets/demo-cover-aurora.svg", "published", 0, [demoSection("text", "تعریف مسئله", "کارهای مالی روزمره باید ساده و قابل‌پیش‌بینی باشند."), demoSection("gallery", "راهکار", "یک تجربهٔ یکپارچه برای پرداخت و پیگیری هزینه‌ها.", "/assets/demo-cover-aurora.svg")]),
      project("8fdf10a1-d6b0-4b13-b02a-9c2c02dc5278", "فرما؛ فضای مالی شخصی", "Forma Personal Finance", "forma-finance", "مدیریت مالی", "Personal Finance", "دیدی منظم‌تر از هزینه‌ها و هدف‌های مالی.", "A more organized view of spending and goals.", "/assets/demo-cover-forma.svg", "published", 1, [demoSection("text", "یک نگاه منظم", "نمایش هزینه‌ها به زبان ساده و با اولویت‌های روشن."), demoSection("metrics", "نتیجه", "گزارش‌ها و هدف‌ها کنار هم قرار گرفتند.")]),
      project("be3f4db2-20d7-420a-afac-4f2dc7f10d88", "مونو؛ فضای کار تیمی", "Mono Team Workspace", "mono-workspace", "ابزار همکاری", "Collaboration", "پیش‌نویس یک فضای کاری برای تیم‌های کوچک.", "An early workspace concept for small teams.", "/assets/demo-cover-mono.svg", "draft", 2, [demoSection("text", "شروع مسیر", "این پروژه هنوز در مرحلهٔ پیش‌نویس است.")])
    ];
    const articles = [
      { id: "9e6d492e-4829-48e1-9b82-d6f5f2d3f0b0", title_fa: "چطور یک جریان پیچیده را ساده کنیم؟", title_en: "Making a Complex Flow Feel Simple", slug: "simple-complex-flows", excerpt_fa: "چند راه برای کم‌کردن اصطکاک در مسیرهای روزمره.", excerpt_en: "Ways to reduce friction in everyday product journeys.", body_fa: "سادگی از حذف جزئیات شروع نمی‌شود؛ از شناخت تصمیم‌های واقعی کاربر شروع می‌شود.", body_en: "Simplicity starts with understanding the decisions people actually need to make.", article_type: "Article", reading_time: 4, article_images: [], cover_url: "/assets/demo-cover-forma.svg", status: "published", published_at: stamp, created_at: stamp, updated_at: stamp },
      { id: "44fb01b8-8ee8-44c9-a786-0ac1988ce322", title_fa: "یادداشت‌هایی دربارهٔ طراحی فرم‌ها", title_en: "Notes on Designing Forms", slug: "notes-on-forms", excerpt_fa: "فرم خوب، گفت‌وگویی کوتاه و روشن است.", excerpt_en: "A good form is a short, clear conversation.", body_fa: "در این پیش‌نویس دربارهٔ ترتیب سؤال‌ها، پیش‌فرض‌ها و بازخورد لحظه‌ای می‌نویسم.", body_en: "A draft about question order, defaults, and immediate feedback.", article_type: "Note", reading_time: 3, article_images: [], cover_url: "", status: "draft", published_at: null, created_at: stamp, updated_at: stamp }
    ];
    const lab = [
      { id: "aab38617-e514-4f6c-92f6-b8fa9c680c51", title: "A calmer daily planner", slug: "calmer-daily-planner", short_description: "آزمایشی دربارهٔ برنامه‌ریزی سبک‌تر و قابل‌انعطاف.", content_type: "experiment", project_status: "prototype", status: "published", sort_order: 0, cover_image: "/assets/demo-cover-mono.svg", thumbnail_image: "/assets/demo-cover-mono.svg", started_at: "2026-03", last_activity_date: "2026-11-28", role: "Product design", collaborators: "", tags: ["planning", "prototype"], external_links: [], related_thoughts: [], related_work: [], seo_title: "", seo_description: "", sections: [{ type: "text", title: "The question", intro: "Can a planner make room for change?", body: "A small experiment in flexible daily planning." }], published_at: stamp, created_at: stamp, updated_at: stamp },
      { id: "53bd7eb4-8ccc-43f5-a635-c1849829ff28", title: "Pocket Garden", slug: "pocket-garden", short_description: "ایدهٔ کوچک برای مراقبت از چند گیاه خانگی.", content_type: "seed", project_status: "seed", status: "draft", sort_order: 1, cover_image: "", thumbnail_image: "", started_at: "2026-10", last_activity_date: "2026-10-12", role: "", collaborators: "", tags: ["seed"], external_links: [], related_thoughts: [], related_work: [], seo_title: "", seo_description: "", sections: [], published_at: null, created_at: stamp, updated_at: stamp }
    ];
    const values = {
      name_en: site.name, name_fa: site.name, role_en: "Independent Product Designer", role_fa: "طراح محصول مستقل",
      avatar_url: "/assets/cms-default-avatar.svg", site_icon_url: "/assets/cms-default-avatar.svg", site_description_en: "A sample portfolio managed with Studio CMS.", site_description_fa: "یک نمونهٔ نمایشی برای مدیریت محتوا با Studio CMS.",
      profile_intro_en: "I shape clear digital products from complex ideas.", bio_en: "A fictional profile for exploring the CMS demo.", profile_skills: JSON.stringify([{ name: "Product design", items: "Research\nInteraction design\nPrototyping" }]), profile_tools: "Figma\nFigJam\nPrototyping",
      profile_experience: JSON.stringify([{ role: "Product Designer", company: site.name, start: "2024", end: "", description: "Designing useful digital products." }]),
      profile_education: JSON.stringify([{ degree: "Interaction Design", institution: "Design School", start: "2020", end: "2024", description: "" }]),
      profile_courses_heading: "Learning in public", profile_courses_intro: "A sample list for the CMS demo.", profile_courses: JSON.stringify([{ stage: "Product craft", stage_date: "2025–2026", title: "Designing with systems", provider: "Studio North", date: "2026", url: "" }]),
      email: "hello@example.test", location: "Remote", linkedin_url: "", behance_url: "", instagram_url: "", github_url: "", telegram_url: "", website_url: "",
      hero_title_fa: "تجربه‌های دیجیتال روشن‌تر", hero_title_en: "Clearer digital experiences", hero_subtitle_fa: "یک محتوای نمونه برای دیدن امکانات پنل.", hero_subtitle_en: "Sample content to explore the CMS.", about_fa: "این داده‌ها فقط در مرورگر شما ذخیره می‌شوند.", about_en: "This sample data stays in your browser."
    };
    return {
      projects, articles, lab_posts: lab, site_settings: Object.entries(values).map(([key, value]) => ({ key, value })),
      cms_admins: [{ user_id: DEMO_USER.id }], published_projects: projects.filter(x => x.status === "published").map(p => ({ project_id: p.id, slug: p.slug, sort_order: p.sort_order, snapshot: { ...p }, published_at: stamp })), project_versions: []
    };
  };

  function registry() {
    try { return JSON.parse(localStorage.getItem(REGISTRY_KEY)) || sites; }
    catch { return sites; }
  }
  if (!localStorage.getItem(REGISTRY_KEY)) localStorage.setItem(REGISTRY_KEY, JSON.stringify(sites));
  let activeSiteId = sessionStorage.getItem(ACTIVE_KEY) || "";
  function readState(siteId = activeSiteId) {
    const site = registry().find(item => item.id === siteId) || sites[0];
    const key = `${KEY}:${site.id}`;
    try { return JSON.parse(localStorage.getItem(key)) || seeds(site); }
    catch { return seeds(site); }
  }
  let db = readState();
  function save() { if (activeSiteId) localStorage.setItem(`${KEY}:${activeSiteId}`, JSON.stringify(db)); }
  function selectSite(siteId) {
    if (!registry().some(site => site.id === siteId)) throw new Error("این پورتفولیو در دسترس نیست.");
    activeSiteId = siteId; sessionStorage.setItem(ACTIVE_KEY, siteId); db = readState(siteId);
    if (!localStorage.getItem(`${KEY}:${siteId}`)) save();
    return registry().find(site => site.id === siteId);
  }
  function clearSite() { activeSiteId = ""; sessionStorage.removeItem(ACTIVE_KEY); db = readState(""); }
  function openMediaDb() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(`${DB}:${activeSiteId || "unselected"}`, 1);
      request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: "name" });
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }
  async function mediaTransaction(mode, callback) {
    const database = await openMediaDb();
    return new Promise((resolve, reject) => {
      const transaction = database.transaction(STORE, mode);
      const result = callback(transaction.objectStore(STORE));
      transaction.oncomplete = () => { database.close(); resolve(result?.result); };
      transaction.onerror = transaction.onabort = () => { database.close(); reject(transaction.error); };
    });
  }
  const parseBody = async body => {
    if (!body) return null;
    if (body instanceof Blob) return body;
    if (typeof body === "string") { try { return JSON.parse(body); } catch { return body; } }
    return body;
  };
  const filtersFor = params => [...params.entries()].filter(([key, value]) => !["select", "order", "limit", "offset", "on_conflict"].includes(key) && value !== "");
  function matches(row, filters) {
    return filters.every(([key, expression]) => {
      if (expression.startsWith("eq.")) return String(row[key] ?? "") === decodeURIComponent(expression.slice(3));
      if (expression.startsWith("is.")) return String(row[key] ?? "null") === expression.slice(3);
      if (expression.startsWith("in.(") && expression.endsWith(")")) return expression.slice(4, -1).split(",").map(x => x.replace(/^"|"$/g, "")).includes(String(row[key]));
      return true;
    });
  }
  function selectRows(table, url) {
    let rows = [...(db[table] || [])].filter(row => matches(row, filtersFor(url.searchParams)));
    const order = url.searchParams.get("order");
    if (order) for (const spec of order.split(",").reverse()) {
      const [key, direction] = spec.split(".");
      rows.sort((a, b) => { const av = a[key] ?? "", bv = b[key] ?? ""; const comparison = typeof av === "number" && typeof bv === "number" ? av - bv : String(av).localeCompare(String(bv)); return direction === "desc" ? -comparison : comparison; });
    }
    const offset = Number(url.searchParams.get("offset") || 0), limit = Number(url.searchParams.get("limit") || rows.length || 0);
    rows = rows.slice(offset, limit ? offset + limit : undefined);
    const columns = url.searchParams.get("select");
    if (columns && columns !== "*") { const keys = columns.split(","); rows = rows.map(row => Object.fromEntries(keys.filter(key => key in row).map(key => [key, row[key]]))); }
    return rows;
  }
  const response = value => value;
  async function request(path, options = {}) {
    const url = new URL(path, location.origin), method = (options.method || "GET").toUpperCase(), body = await parseBody(options.body);
    if (url.pathname === "/auth/v1/token") {
      if (url.searchParams.get("grant_type") === "password") {
        if (body?.email?.toLowerCase() !== DEMO_USER.email || body?.password !== "demo1234") throw new Error("Invalid login credentials");
        return response({ access_token: "local-demo-access", refresh_token: "local-demo-refresh", expires_in: 3600, user: DEMO_USER });
      }
      return response({ access_token: "local-demo-access", refresh_token: "local-demo-refresh", expires_in: 3600, user: DEMO_USER });
    }
    if (url.pathname === "/auth/v1/user") {
      if (method === "PUT") return response({ user: DEMO_USER });
      return response(DEMO_USER);
    }
    if (url.pathname === "/auth/v1/logout" || url.pathname === "/auth/v1/recover") return response({});
    const tableMatch = url.pathname.match(/^\/rest\/v1\/([a-z_]+)$/);
    if (tableMatch) {
      const table = tableMatch[1]; db[table] ||= [];
      if (method === "GET") return response(selectRows(table, url));
      if (method === "POST") {
        const incoming = Array.isArray(body) ? body : [body];
        for (const value of incoming) {
          if (!value) continue;
          const conflictKey = url.searchParams.get("on_conflict") || (table === "site_settings" ? "key" : table === "published_projects" ? "project_id" : "");
          const existing = conflictKey ? db[table].find(row => row[conflictKey] === value[conflictKey]) : null;
          if (existing) Object.assign(existing, value, { updated_at: now() });
          else db[table].push({ id: value.id || id(), created_at: now(), updated_at: now(), ...value });
        }
        save(); return response((options.headers?.Prefer || "").includes("return=representation") ? incoming.map(x => db[table].find(row => row.id === x.id || row.slug === x.slug) || x) : null);
      }
      if (method === "PATCH") {
        const rows = db[table].filter(row => matches(row, filtersFor(url.searchParams)));
        rows.forEach(row => Object.assign(row, body || {}, { updated_at: now() })); save(); return response(rows);
      }
      if (method === "DELETE") {
        const removed = db[table].filter(row => matches(row, filtersFor(url.searchParams)));
        db[table] = db[table].filter(row => !removed.includes(row));
        if (table === "projects") { const ids = new Set(removed.map(row => row.id)); db.published_projects = (db.published_projects || []).filter(row => !ids.has(row.project_id)); db.project_versions = (db.project_versions || []).filter(row => !ids.has(row.project_id)); }
        save(); return response(null);
      }
    }
    if (url.pathname === "/storage/v1/object/list/portfolio-media" && method === "POST") {
      const database = await openMediaDb();
      return new Promise((resolve, reject) => { const req = database.transaction(STORE).objectStore(STORE).getAll(); req.onsuccess = () => { database.close(); resolve(req.result.map(file => ({ name: file.name, created_at: file.created_at, metadata: { mimetype: file.type } }))); }; req.onerror = () => { database.close(); reject(req.error); }; });
    }
    if (url.pathname.startsWith("/storage/v1/object/portfolio-media/") && method === "POST") {
      const name = decodeURIComponent(url.pathname.split("/").at(-1));
      await mediaTransaction("readwrite", store => store.put({ name, blob: body, type: options.headers?.["Content-Type"] || body?.type || "application/octet-stream", created_at: now() }));
      return response({ Key: name });
    }
    if (url.pathname === "/storage/v1/object/portfolio-media" && method === "DELETE") {
      const names = body?.prefixes || [];
      await Promise.all(names.map(name => mediaTransaction("readwrite", store => store.delete(name)))); return response({});
    }
    throw new Error(`Demo API does not support ${method} ${url.pathname}`);
  }
  async function initialize() {
    if (!("serviceWorker" in navigator)) return;
    try {
      if (!navigator.serviceWorker.controller) {
        await navigator.serviceWorker.register("/demo-sw.js");
        await navigator.serviceWorker.ready;
        location.reload();
      }
    } catch (error) { console.warn("Local demo image storage is unavailable:", error); }
  }
  async function reset() {
    for (const site of registry()) localStorage.removeItem(`${KEY}:${site.id}`);
    localStorage.removeItem(REGISTRY_KEY); clearSite();
    await Promise.all(registry().map(site => new Promise(resolve => { const request = indexedDB.deleteDatabase(`${DB}:${site.id}`); request.onsuccess = request.onerror = request.onblocked = resolve; })));
    sessionStorage.removeItem("cms-session");
    location.reload();
  }
  window.CMSDemoAPI = { request, initialize, reset, credentials: { email: DEMO_USER.email, password: "demo1234" }, sites: () => registry(), currentSite: () => registry().find(site => site.id === activeSiteId) || null, activeSiteId: () => activeSiteId, selectSite, clearSite };
})();
