(() => {
  const config = window.CMS_CONFIG || {};
  const base = String(config.supabaseUrl || "").replace(/\/$/, "");
  const anon = config.supabaseAnonKey || "";
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  if (!document.documentElement.dataset.cmsMenuDismissalBound) {
    document.documentElement.dataset.cmsMenuDismissalBound = "1";
    document.addEventListener("click", event => {
      const clickedRowMenu = event.target.closest?.(".row-menu");
      const clickedAddMenu = event.target.closest?.(".project-add-menu");
      document.querySelectorAll(".row-menu[open]").forEach(menu => {
        if (menu !== clickedRowMenu) menu.open = false;
      });
      document.querySelectorAll(".project-add-menu-list:not([hidden])").forEach(menu => {
        const owner = menu.closest(".project-add-menu");
        if (owner !== clickedAddMenu) {
          menu.hidden = true;
          owner?.querySelector(".project-add-tab")?.setAttribute("aria-expanded", "false");
        }
      });
      if (clickedRowMenu) {
        document.querySelectorAll(".project-add-menu-list:not([hidden])").forEach(menu => {
          menu.hidden = true;
          menu.closest(".project-add-menu")?.querySelector(".project-add-tab")?.setAttribute("aria-expanded", "false");
        });
      }
      if (clickedAddMenu) document.querySelectorAll(".row-menu[open]").forEach(menu => { menu.open = false; });
    });
  }
  const state = { token: "", refreshToken: "", expiresAt: 0, user: null, page: "overview", projects: [], articles: [], labPosts: [], media: [], settings: {}, homeContent: {}, settingsTab: "profile", projectEditorController: null, projectEditorBaseline: null, projectEditorReturnPage: "projects", projectMediaTarget: "", labMediaTarget: null, articlesNeedMigration: false, labNeedsMigration: false, projectMediaBucketMissing: false, projectListFilter: "all", articleListFilter: "all", labListFilter: "all", labTypeFilter: "all", labProjectStatusFilter: "all" };
  const pageNames = { overview: "نمای کلی", projects: "پروژه‌ها", articles: "مقاله‌ها", lab: "Lab", media: "گالری", identity: "هویت سایت", settings: "پروفایل", archive: "آرشیو" };
  const esc = (value = "") => String(value ?? "").replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);
  const asArray = value => Array.isArray(value) ? value : [];
  const configReady = () => Boolean(config.demo || (base && anon));
  function toast(message, error = false) { const el = document.createElement("div"); el.className = `toast${error ? " error" : ""}`; el.textContent = message; $("#toastRegion").append(el); setTimeout(() => el.remove(), 3600); }
  function setConnection(label, online = false) { const el = $("#connectionPill"); el.classList.toggle("online", online); $("span", el).textContent = label; }
  async function request(path, options = {}, auth = true) {
    if (config.demo) return window.CMSDemoAPI.request(path, options, auth);
    if (auth && state.token && state.refreshToken && state.expiresAt && state.expiresAt < Date.now() + 60000) await refreshSession();
    const headers = { apikey: anon, ...(options.body instanceof FormData ? {} : { "Content-Type": "application/json" }), ...(auth && state.token ? { Authorization: `Bearer ${state.token}` } : {}), ...options.headers };
    const response = await fetch(`${base}${path}`, { ...options, headers });
    const text = await response.text();
    let data; try { data = text ? JSON.parse(text) : null; } catch { data = text; }
    if (!response.ok) throw new Error(data?.msg || data?.message || data?.error_description || data?.details || data?.hint || data?.error || `خطای ارتباط (${response.status})`);
    return data;
  }
  const rest = (table, query = "") => `/rest/v1/${table}${query ? `?${query}` : ""}`;
  const rows = async (table, query) => request(rest(table, query));
  async function persist(itemType, payload, id) {
    const table = itemType === "project" ? "projects" : itemType === "lab" ? "lab_posts" : "articles";
    const path = rest(table, id ? `id=eq.${encodeURIComponent(id)}` : "");
    const saved = await request(path, { method: id ? "PATCH" : "POST", headers: { Prefer: "return=representation" }, body: JSON.stringify(payload) });
    if (!Array.isArray(saved) || !saved.length) throw new Error("تغییر ذخیره نشد؛ دسترسی این رکورد را بررسی کن.");
    return saved;
  }
  async function updateRecord(table, id, payload) {
    const updated = await request(rest(table, `id=eq.${encodeURIComponent(id)}`), { method: "PATCH", headers: { Prefer: "return=representation" }, body: JSON.stringify(payload) });
    if (!Array.isArray(updated) || !updated.length) throw new Error("تغییر اعمال نشد؛ رکورد پیدا نشد یا دسترسی کافی نیست.");
    return updated[0];
  }
  function databaseProject(project) {
    const title = project.title_en || project.title_fa || project.title || "";
    const category = [project.category_en || project.category || "", project.category_2 || ""].filter(Boolean).join(" · ");
    const sectionRows = Array.isArray(project.content_sections) ? project.content_sections : [];
    const sections = Array.isArray(project.content_sections) ? sectionRows.flatMap((section, index) => {
      const id = section.id || `section-${index + 1}`;
      const label = section.label_en ?? section.title_en ?? section.title_fa ?? "";
      const heading = section.heading_en ?? label;
      const navLabel = section.nav_label_en ?? label;
      const common = { _key: id, id, label, heading, navLabel, showInNavigation: section.show_in_navigation !== false, hidden: Boolean(section.hidden) };
      const body = String(section.body_en || section.body_fa || section.body || "").split(/\n\s*\n/).map(value => value.trim()).filter(Boolean);
      const images = (section.images || []).map(image => typeof image === "string" ? { src: image, alt: "" } : image).filter(image => image?.src);
      if (["text", "note"].includes(section.type)) {
        const separateGallery = images.some(image => image.size || image.title || image.description);
        const media = section.image_src ? { src: section.image_src, alt: section.image_alt || heading, width: 1600, height: 1000 } : !separateGallery && images[0] ? { src: images[0].src, alt: images[0].alt || heading, width: 1600, height: 1000 } : undefined;
        const main = { ...common, _type: "contentSection", body, ...(media ? { media } : {}) };
        const gallery = images.length > (media && !section.image_src ? 1 : 0) ? [{ _key: `${id}-gallery`, _type: "gallerySection", items: images.slice(media && !section.image_src ? 1 : 0).map((image, imageIndex) => ({ _key: `${id}-${imageIndex}`, src: image.src, alt: image.alt || heading, width: image.width || 1600, height: image.height || 1000, size: image.size === "narrow" ? "narrow" : "wide", ...(image.title ? { title: image.title } : {}), ...(image.description ? { description: image.description } : {}) })) }] : [];
        return [main, ...gallery];
      }
      if (section.type === "columns") return [{ ...common, _type: "columnsSection", columns: [{ title: section.left_title || "", body: section.left_body || "" }, { title: section.right_title || "", body: section.right_body || "" }] }];
      if (["gallery", "image"].includes(section.type)) {
        const galleryImages = section.type === "image" ? [{ src: section.image_src, alt: section.image_alt || heading }] : images;
        return galleryImages.some(image => image.src) ? [{ ...common, _type: "gallerySection", items: galleryImages.filter(image => image.src).map((image, imageIndex) => ({ _key: `${id}-${imageIndex}`, src: image.src, alt: image.alt || heading, width: image.width || 1600, height: image.height || 1000, size: image.size === "narrow" ? "narrow" : "wide", ...(image.title ? { title: image.title } : {}), ...(image.description ? { description: image.description } : {}) })) }] : [];
      }
      if (section.type === "quote") return [{ ...common, _type: "quoteSection", quote: section.quote_en || section.quote_fa || section.quote || "", attribution: section.author || "" }];
      if (section.type === "metrics") return [{ ...common, _type: "metricsSection", items: (section.items || []).map((item, itemIndex) => ({ _key: `${id}-${itemIndex}`, label: item.label_en || item.label_fa || item.label || "", value: item.value || "" })) }];
      if (section.type === "beforeAfter") return [{ ...common, _type: "beforeAfterSection", before: { src: section.before_src || "", alt: section.before_alt || "Before", width: 1600, height: 1000 }, after: { src: section.after_src || "", alt: section.after_alt || "After", width: 1600, height: 1000 } }];
      if (section.type === "code") return [{ ...common, _type: "codeSection", language: section.language || "text", code: section.code || "" }];
      if (section.type === "divider") return [{ _key: id, _type: "dividerSection", hidden: Boolean(section.hidden) }];
      return [];
    }) : Array.isArray(project.sections) ? project.sections : [];
    const heroUrl = project.cover_url || project.hero?.src || "";
    const existingFacts = Array.isArray(project.facts) ? project.facts : [];
    const roleFact = existingFacts.find(fact => /^(role|my role|نقش|نقش من)$/i.test(String(fact.label || "").trim()));
    const role = typeof project.role === "string" ? project.role.trim() : roleFact?.value || "";
    const facts = [...(role ? [{ label: "Role", value: role }] : []), ...existingFacts.filter(fact => !/^(role|my role|نقش|نقش من|category|year|دسته‌بندی|سال)$/i.test(String(fact.label || "").trim()) && fact.label && fact.value)];
    const hero = { ...((project.hero && typeof project.hero === "object") ? project.hero : {}), src: heroUrl, alt: project.cover_alt || project.hero?.alt || title, width: project.hero?.width || 1600, height: project.hero?.height || 1000 };
    return {
      slug: project.slug,
      title,
      category,
      year: String(project.year || ""),
      description: project.summary_en || project.summary_fa || project.description || project.overview_en || project.overview_fa || "",
      hero,
      facts,
      sections,
      external_url: project.external_url || null,
      seo: project.seo || { title: project.seo_title || title, description: project.seo_description || project.summary_en || project.summary_fa || "" },
      status: project.status || "draft",
      featured: Boolean(project.featured),
      sort_order: Number(project.sort_order || 0),
      published_at: project.published_at || null,
    };
  }
  function editorProject(row = {}) {
    const hero = row.hero && typeof row.hero === "object" ? row.hero : {};
    const sections = Array.isArray(row.sections) ? row.sections.flatMap((section, index) => {
      const id = section.id || section._key || `section-${index + 1}`;
      const meta = { id, title_en: section.label || "", label_en: section.label || "", heading_en: section.heading || "", nav_label_en: section.navLabel || section.label || "", show_in_navigation: section.showInNavigation !== false, hidden: Boolean(section.hidden) };
      if (section._type === "contentSection") return [{ ...meta, type: "text", body_en: (section.body || []).join("\n\n"), images: section.media ? [section.media] : [] }];
      if (section._type === "gallerySection") return [{ ...meta, type: "gallery", images: section.items || [] }];
      if (section._type === "quoteSection") return [{ ...meta, type: "quote", quote_en: section.quote || "", author: section.attribution || "" }];
      if (section._type === "metricsSection") return [{ ...meta, type: "metrics", items: (section.items || []).map(item => ({ label_en: item.label, value: item.value })) }];
      if (section._type === "beforeAfterSection") return [{ ...meta, type: "beforeAfter", before_src: section.before?.src || "", before_alt: section.before?.alt || "", after_src: section.after?.src || "", after_alt: section.after?.alt || "" }];
      if (section._type === "columnsSection") return [{ ...meta, type: "columns", left_title: section.columns?.[0]?.title || "", left_body: section.columns?.[0]?.body || "", right_title: section.columns?.[1]?.title || "", right_body: section.columns?.[1]?.body || "" }];
      if (section._type === "codeSection") return [{ ...meta, type: "code", language: section.language || "text", code: section.code || "" }];
      if (section._type === "dividerSection") return [{ id, type: "divider", hidden: Boolean(section.hidden) }];
      return [];
    }) : [];
    return { ...row, title_fa: "", title_en: row.title || "", category_fa: "", category_en: row.category || "", summary_fa: "", summary_en: row.description || "", cover_url: hero.src || "", cover_alt: hero.alt || "", content_sections: sections, seo_title: row.seo?.title || "", seo_description: row.seo?.description || "" };
  }
  window.CMSProjectData = { databaseProject, editorProject };
  async function saveProjectSnapshot(project) {
    const row = databaseProject({ ...project, status: "published" });
    const { status: _status, ...published } = row;
    await request(rest("published_projects", "on_conflict=project_id"), { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify({ project_id: project.id, ...published, updated_at: new Date().toISOString(), published_at: row.published_at || new Date().toISOString() }) });
    const visible = await rows("published_projects", `select=project_id&project_id=eq.${encodeURIComponent(project.id)}&limit=1`);
    if (!visible?.length) throw new Error("پروژه ذخیره شد، اما نسخهٔ عمومی آن در سایت ثبت نشد.");
  }
  async function removeProjectSnapshot(id) {
    await request(rest("published_projects", `project_id=eq.${encodeURIComponent(id)}`), { method: "DELETE", headers: { Prefer: "return=representation" } });
    const remaining = await rows("published_projects", `select=project_id&project_id=eq.${encodeURIComponent(id)}&limit=1`);
    if (remaining?.length) throw new Error("نسخهٔ عمومی پروژه از سایت برداشته نشد؛ دسترسی حذف را بررسی کن.");
  }
  async function recordProjectVersion(project, label) {
    await request(rest("project_versions"), { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ project_id: project.id, snapshot: project, label }) });
  }
  const legacyProjectFields = (payload, existing = {}) => databaseProject({ ...existing, ...payload, hero: existing.hero, seo: { title: payload.seo_title || payload.title, description: payload.seo_description || payload.summary_en || "" } });
  async function saveProjectFromEditor(status) {
    const form = $("#editorForm"), id = $("#editorDialog").dataset.id || "";
    const editor = $(".project-editor");
    if (editor?.dataset.activeTab !== "details") {
      editor.dataset.activeTab = "details";
      $(".project-details-panel").hidden = false;
      $$(".project-section-panel").forEach(panel => { panel.hidden = true; });
      if ($("#projectHistoryView")) $("#projectHistoryView").hidden = true;
      editor.classList.remove("is-history-active");
      $$("[data-project-tab]").forEach(button => button.classList.toggle("is-active", button.dataset.projectTab === "details"));
    }
    if (!form.reportValidity()) return;
    const button = status === "published" ? $("#publishProject") : $("#saveProjectDraft");
    button.disabled = true;
    const message = $("#projectEditorMessage");
    message.textContent = status === "published" ? "در حال انتشار…" : "در حال ذخیره…";
    try {
      const existing = state.projects.find(project => project.id === id) || {};
      const payload = legacyProjectFields(window.CMSProjectEditor.read(form), existing);
      const previouslyPublished = Boolean(id && state.projects.find(project => project.id === id)?.status === "published");
      const previousStatus = state.projects.find(project => project.id === id)?.status;
      payload.status = status === "published" || previouslyPublished ? "published" : previousStatus === "archived" ? "archived" : "draft";
      payload.published_at = status === "published" ? new Date().toISOString() : previouslyPublished ? state.projects.find(project => project.id === id)?.published_at || null : null;
      const saved = await persist("project", payload, id);
      const projectId = id || saved?.[0]?.id;
      if (!projectId) throw new Error("ذخیره انجام شد، اما شناسهٔ پروژه برنگشت.");
      const project = { ...payload, id: projectId };
      if (status === "published") await saveProjectSnapshot(project);
      else if (payload.status === "draft") await removeProjectSnapshot(projectId);
      try { await recordProjectVersion(project, status === "published" ? "انتشار در سایت" : "ذخیره تغییرات"); }
      catch { toast("محتوا ذخیره شد، اما تاریخچهٔ نسخه‌ها در دیتابیس آماده نیست.", true); }
      closeEditor();
      toast(status === "published" ? "پروژه در سایت منتشر شد." : previouslyPublished ? "تغییرات ذخیره شد؛ نسخهٔ سایت تا انتشار بعدی ثابت می‌ماند." : "پیش‌نویس ذخیره شد.");
      await loadData(); render();
    } catch (error) { message.textContent = error.message; toast(error.message, true); }
    finally { button.disabled = false; }
  }
  async function unpublishProject(id) {
    if (!confirm("این پروژه از سایت برداشته شود؟ پیش‌نویس آن در پنل می‌ماند.")) return;
    const project = state.projects.find(item => item.id === id);
    if (!project) return;
    const changed = await setProjectStatus(id, "draft");
    if (changed) {
      try {
        await recordProjectVersion({ ...project, status: "draft", published_at: null }, "برداشتن از سایت");
        closeEditor();
      } catch (error) { toast(error.message, true); }
    }
  }
  async function setProjectStatus(id, status) {
    const item = state.projects.find(project => project.id === id); if (!item) return;
    let updated = false;
    try {
      const publishedAt = status === "published" ? item.published_at || new Date().toISOString() : null;
      await updateRecord("projects", id, { status, published_at: publishedAt }); updated = true;
      if (status === "published") await saveProjectSnapshot({ ...item, status, published_at: publishedAt });
      else await removeProjectSnapshot(id);
      await loadData(); render(); toast(status === "published" ? "پروژه منتشر شد." : status === "archived" ? "پروژه به بایگانی رفت." : "پروژه مخفی شد.");
      return true;
    } catch (error) {
      if (updated) {
        try {
          await updateRecord("projects", id, { status: item.status, published_at: item.published_at || null });
          if (item.status === "published") await saveProjectSnapshot(item);
        } catch { /* preserve the original error for the user */ }
      }
      toast(error.message, true);
      return false;
    }
  }
  async function duplicateProject(id) {
    const source = state.projects.find(project => project.id === id); if (!source) return;
    const { id: _id, created_at: _created, updated_at: _updated, published_at: _published, ...copy } = source;
    copy.title_fa = `${source.title_fa || source.title_en || "پروژه"} — کپی`;
    copy.title_en = source.title_en ? `${source.title_en} — Copy` : "";
    copy.slug = `${makeSlug(source.slug || source.title_en || source.title_fa)}-copy-${Date.now().toString(36).slice(-4)}`;
    copy.status = "draft"; copy.published_at = null;
    try { await persist("project", databaseProject(copy)); await loadData(); render(); toast("یک کپی پیش‌نویس ساخته شد."); }
    catch (error) { toast(error.message, true); }
  }
  async function archiveProject(id, archived = true) {
    await setProjectStatus(id, archived ? "archived" : "draft");
  }
  function setSidebarOpen(open) {
    const sidebar = $("#sidebar");
    sidebar?.classList.toggle("open", open);
    $$("#menuButton, [data-project-sidebar-toggle]").forEach(button => button.setAttribute("aria-expanded", String(open)));
    let backdrop = $(".mobile-backdrop");
    if (open && !backdrop) {
      backdrop = document.createElement("button"); backdrop.className = "mobile-backdrop"; backdrop.type = "button"; backdrop.setAttribute("aria-label", "بستن منو");
      backdrop.addEventListener("click", () => setSidebarOpen(false)); document.body.append(backdrop);
    } else if (!open) backdrop?.remove();
  }
  function toggleSidebar() { setSidebarOpen(!$("#sidebar")?.classList.contains("open")); }
  function closeEditor() {
    const dialog = $("#editorDialog"); if (dialog.open) dialog.close();
    setSidebarOpen(false);
    document.body.classList.remove("project-editor-page-open");
    dialog.classList.remove("is-project-editor", "is-project-chooser", "is-lab-editor");
    state.projectEditorBaseline = null;
    state.projectEditorController?.abort(); state.projectEditorController = null;
    $("#editorForm").classList.remove("is-project-form");
    resetEditorFooter();
  }
  function projectEditorSnapshot() {
    const form = $("#editorForm");
    if (form && $("#editorDialog").dataset.kind === "article" && window.CMSArticleEditor) return JSON.stringify({ article: window.CMSArticleEditor.read(form), status: $("[name=status]", form)?.value || "draft" });
    if (!form?.classList.contains("is-project-form") || !window.CMSProjectEditor) return "";
    return JSON.stringify({ project: window.CMSProjectEditor.read(form), status: $("[name=status]", form)?.value || "draft" });
  }
  function projectEditorHasChanges() {
    return state.projectEditorBaseline !== null && projectEditorSnapshot() !== state.projectEditorBaseline;
  }
  function openProjectPage() {
    const dialog = $("#editorDialog");
    document.body.classList.add("project-editor-page-open");
    if (!dialog.open) dialog.show();
  }
  function resetEditorFooter() { $("#editorFooter").innerHTML = '<button class="button button-quiet" type="button" data-close-editor>انصراف</button><button class="button button-primary" id="saveButton" value="save">ذخیره تغییرات</button>'; $("#editorFooter [data-close-editor]")?.addEventListener("click", closeEditor); }
  function updateProjectPreview() {
    const form = $("#editorForm");
    if (form && $("#projectLivePreview")?.getAttribute("src")) window.CMSProjectEditor.preview(form, $(".project-preview-switch .is-active")?.dataset.previewDevice || "desktop");
    if (form) {
      const cover = form.querySelector(".project-cover-preview img"), coverValue = form.querySelector('[data-project-field="cover_url"]')?.value.trim();
      if (cover && coverValue) cover.src = coverValue;
      form.querySelectorAll(".project-image-field").forEach(field => {
        const control = field.querySelector("[data-project-field]"), list = field.querySelector(".project-image-preview-list");
        if (!control || !list) return;
        if (list.classList.contains("is-manageable")) {
          list.innerHTML = window.CMSProjectEditor.renderImageItems(control.value, field.querySelector(":scope > span")?.textContent || "تصویر");
          return;
        }
        const image = list.querySelector("img");
        if (!image) return;
        const first = control.value.trim().split(/\r?\n/)[0]?.split("|")[0]?.trim();
        if (first) image.src = first;
      });
    }
    const completion = $("#projectCompletion");
    if (form && completion) {
      const fields = ["title", "slug", "summary", "cover_url"].map(key => form.querySelector(`[data-project-field="${key}"]`)?.value.trim()).filter(Boolean).length;
    const sections = form.querySelectorAll(".project-section-panel").length;
      completion.textContent = `${Math.round((fields / 4) * 70 + Math.min(sections / 3, 1) * 30)}٪`;
    }
  }
  async function showProjectMediaPicker(target) {
    state.projectMediaTarget = target;
    const picker = $("#projectMediaPicker"); if (!picker) return;
    picker.hidden = false;
    if (!state.media.length) await loadMedia();
    renderProjectMediaChoices();
  }
  function renderProjectMediaChoices() {
    const grid = $("#projectMediaGrid"); if (!grid) return;
    const query = $("#projectMediaSearch")?.value.trim().toLowerCase() || "";
    const files = state.media.filter(file => file.name.toLowerCase().includes(query));
    grid.innerHTML = files.length ? files.map(file => `<button type="button" data-select-media="${esc(file.url)}" title="${esc(file.name)}"><img src="${esc(file.url)}" alt=""><span>${esc(file.name)}</span></button>`).join("") : '<p class="field-hint">تصویری پیدا نشد. از بخش رسانه‌ها فایل تازه آپلود کن.</p>';
  }
  function mountProjectEditor(item) {
    state.projectEditorController?.abort();
    state.projectEditorController = new AbortController();
    const { signal } = state.projectEditorController;
    const form = $("#editorForm");
    form.classList.add("is-project-form");
    $("#editorFields").innerHTML = window.CMSProjectEditor.render(item);
    if (state.projectEditorBaseline === null) state.projectEditorBaseline = projectEditorSnapshot();
    const tabsScroller = $(".project-tabs-scroller");
    const updateTabScrollControls = () => {
      if (!tabsScroller) return;
      const tabs = $$(".project-tab", tabsScroller);
      const previous = $("[data-project-tabs-scroll=previous]");
      const next = $("[data-project-tabs-scroll=next]");
      if (!tabs.length || !previous || !next) return;
      const bounds = tabsScroller.getBoundingClientRect();
      const visible = button => { const rect = button.getBoundingClientRect(); return rect.left >= bounds.left - 1 && rect.right <= bounds.right + 1; };
      const overflowing = tabsScroller.scrollWidth > tabsScroller.clientWidth + 1;
      previous.hidden = next.hidden = !overflowing;
      previous.disabled = visible(tabs[0]);
      next.disabled = visible(tabs[tabs.length - 1]);
    };
    if (tabsScroller) {
      tabsScroller.addEventListener("scroll", updateTabScrollControls, { passive: true, signal });
      window.addEventListener("resize", updateTabScrollControls, { passive: true, signal });
      if ("ResizeObserver" in window) {
        const observer = new ResizeObserver(updateTabScrollControls);
        observer.observe(tabsScroller);
        signal.addEventListener("abort", () => observer.disconnect(), { once: true });
      }
      requestAnimationFrame(updateTabScrollControls);
    }
    const projectTabs = $(".project-tabs-scroller");
    let draggedProjectTab = null;
    const clearProjectTabDrag = () => {
      projectTabs?.querySelectorAll(".is-dragging, .is-drop-target").forEach(tab => tab.classList.remove("is-dragging", "is-drop-target"));
      draggedProjectTab = null;
    };
    const syncProjectSectionOrder = () => {
      if (!projectTabs) return;
      const main = $(".project-editor-main"), history = $("#projectHistoryView");
      for (const tab of projectTabs.querySelectorAll("[data-project-section-tab]")) {
        const panel = [...main.querySelectorAll(".project-section-panel")].find(section => section.dataset.blockId === tab.dataset.projectTab);
        if (panel) main.insertBefore(panel, history || null);
      }
      updateProjectPreview();
    };
    projectTabs?.addEventListener("dragstart", event => {
      const tab = event.target.closest("[data-project-section-tab]");
      if (!tab) return;
      draggedProjectTab = tab;
      tab.classList.add("is-dragging");
      event.dataTransfer.effectAllowed = "move";
      event.dataTransfer.setData("text/plain", tab.dataset.projectTab);
    }, { signal });
    projectTabs?.addEventListener("dragover", event => {
      const target = event.target.closest("[data-project-section-tab]");
      if (!draggedProjectTab || !target || target === draggedProjectTab) return;
      event.preventDefault();
      projectTabs.querySelectorAll(".is-drop-target").forEach(tab => tab.classList.remove("is-drop-target"));
      target.classList.add("is-drop-target");
      event.dataTransfer.dropEffect = "move";
    }, { signal });
    projectTabs?.addEventListener("drop", event => {
      const target = event.target.closest("[data-project-section-tab]");
      if (!draggedProjectTab || !target || target === draggedProjectTab) return;
      event.preventDefault();
      const rect = target.getBoundingClientRect();
      const rtl = getComputedStyle(projectTabs).direction === "rtl";
      const insertBefore = rtl ? event.clientX > rect.left + rect.width / 2 : event.clientX < rect.left + rect.width / 2;
      projectTabs.insertBefore(draggedProjectTab, insertBefore ? target : target.nextSibling);
      clearProjectTabDrag();
      syncProjectSectionOrder();
    }, { signal });
    projectTabs?.addEventListener("dragend", clearProjectTabDrag, { signal });
    const title = $("[data-project-field=title]"), slug = $("[data-project-field=slug]");
    const autoSlug = () => { if (!item.id && !slug.dataset.touched) slug.value = makeSlug(title.value || ""); };
    title.addEventListener("input", autoSlug);
    slug.addEventListener("input", () => { slug.dataset.touched = "1"; });
    $("#editorFields").addEventListener("input", event => { updateProjectPreview(); if (event.target.id === "projectMediaSearch") renderProjectMediaChoices(); }, { signal });
    const liveFrame = $("#projectLivePreview");
    liveFrame?.addEventListener("load", updateProjectPreview, { signal });
    window.addEventListener("message", event => {
      if (event.origin === location.origin && event.source === liveFrame?.contentWindow && event.data?.type === "cms:project-preview-ready") updateProjectPreview();
    }, { signal });
    $("#projectMediaUpload")?.addEventListener("change", event => { if (event.target.files?.length) void uploadFiles(event.target.files, true); }, { signal });
    $("#editorFields").addEventListener("change", event => {
      if (!event.target.matches("[data-project-upload]") || !event.target.files?.length) return;
      const target = form.querySelector(`[data-project-field="${CSS.escape(event.target.dataset.projectUpload)}"]`);
      if (target) void uploadFiles(event.target.files, false, target);
    }, { signal });
    $("#editorFields").addEventListener("click", async event => {
      const back = event.target.closest("[data-project-back]");
      if (back) {
        if (projectEditorHasChanges() && !confirm("تغییرات ذخیره‌نشده‌اند. بدون ذخیره به فهرست پروژه‌ها برگردی؟")) return;
        const returnPage = state.projectEditorReturnPage || "projects";
        closeEditor();
        navigate(returnPage);
        return;
      }
      const scrollControl = event.target.closest("[data-project-tabs-scroll]");
      if (scrollControl && tabsScroller) {
        const step = Math.max(180, Math.round(tabsScroller.clientWidth * 0.72));
        const direction = scrollControl.dataset.projectTabsScroll === "next" ? -1 : 1;
        tabsScroller.scrollBy({ left: direction * step, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
        return;
      }
      const imageRemove = event.target.closest("[data-project-image-remove]");
      const imageMove = event.target.closest("[data-project-image-move]");
      if (imageRemove || imageMove) {
        const list = (imageRemove || imageMove).closest(".project-image-field"), control = list?.querySelector("[data-project-field]");
        if (!control) return;
        const lines = control.value.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
        const index = Number((imageRemove || imageMove).dataset.projectImageRemove ?? (imageRemove || imageMove).dataset.projectImageIndex);
        if (imageRemove) lines.splice(index, 1);
        else {
          const target = imageMove.dataset.projectImageMove === "up" ? index - 1 : index + 1;
          if (target >= 0 && target < lines.length) [lines[index], lines[target]] = [lines[target], lines[index]];
        }
        control.value = lines.join("\n");
        control.dispatchEvent(new Event("input", { bubbles: true }));
        return;
      }
      const tab = event.target.closest("[data-project-tab]");
      if (tab) {
        const editor = $(".project-editor");
        const requestedTab = tab.dataset.projectTab;
        let activeTab = requestedTab;
        if (requestedTab === "history") {
          if (editor.dataset.activeTab === "history") activeTab = editor.dataset.returnTab || "details";
          else editor.dataset.returnTab = editor.dataset.activeTab || "details";
        }
        editor.dataset.activeTab = activeTab;
        $(".project-details-panel").hidden = activeTab !== "details";
        $$(".project-section-panel").forEach(panel => { panel.hidden = panel.dataset.blockId !== activeTab; });
        $("#projectHistoryView").hidden = activeTab !== "history";
        editor.classList.toggle("is-history-active", activeTab === "history");
        if (activeTab === "history") {
          $(".project-preview-panel").hidden = true;
          editor.classList.remove("is-preview-open");
          $$("[data-preview-toggle]").forEach(button => {
          button.setAttribute("aria-expanded", "false");
          button.setAttribute("aria-pressed", "false");
          button.classList.remove("button-primary", "is-active");
          button.classList.add("button-secondary");
        });
        }
        $$("[data-project-tab]").forEach(button => {
          const selected = button.dataset.projectTab === activeTab;
          button.classList.toggle("is-active", selected);
          if (!button.classList.contains("project-header-action")) button.setAttribute("aria-current", selected ? "location" : "false");
          if (button.classList.contains("project-header-action")) {
            button.classList.toggle("button-primary", selected);
            button.classList.toggle("button-secondary", !selected);
            button.setAttribute("aria-pressed", String(selected));
          }
        });
        const previewAction = $("[data-preview-toggle]");
        if (previewAction) previewAction.hidden = activeTab === "history";
        if (!tab.classList.contains("project-header-action")) tab.scrollIntoView({ block: "nearest", inline: "nearest", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
        requestAnimationFrame(updateTabScrollControls);
        if (activeTab === "history" && item.id) void loadProjectHistory(item.id);
        else if (activeTab === "history") $("#projectHistoryList").innerHTML = '<span class="field-hint">پس از ذخیرهٔ پروژه، تاریخچهٔ آن نمایش داده می‌شود.</span>';
        return;
      }
      const category = event.target.closest("[data-project-category]");
      if (category) {
        const detail = $(".project-details-panel"), first = detail.querySelector('[data-project-field="category"]'), second = detail.querySelector('[data-project-field="category_2"]'), value = category.dataset.projectCategory;
        const selected = [first.value, second.value].filter(Boolean);
        if (selected.includes(value)) { if (first.value === value) first.value = second.value; second.value = ""; }
        else if (!first.value) first.value = value;
        else if (!second.value) second.value = value;
        else { toast("حداکثر دو دسته‌بندی می‌توانی انتخاب کنی.", true); return; }
        detail.querySelectorAll("[data-project-category]").forEach(button => button.classList.toggle("is-selected", [first.value, second.value].includes(button.dataset.projectCategory)));
        updateProjectPreview(); return;
      }
      if (event.target.closest(".project-add-tab")) {
        const menu = $(".project-add-menu-list"), button = $(".project-add-tab"); menu.hidden = !menu.hidden; button.setAttribute("aria-expanded", String(!menu.hidden)); return;
      }
      const openMenu = $(".project-add-menu-list");
      if (openMenu && !openMenu.hidden && !event.target.closest(".project-add-menu")) { openMenu.hidden = true; $(".project-add-tab")?.setAttribute("aria-expanded", "false"); }
      const previewToggle = event.target.closest("[data-preview-toggle]");
      if (previewToggle) {
        const editor = $(".project-editor"), panel = $(".project-preview-panel"), frame = $("#projectLivePreview");
        const isOpen = !panel.hidden;
        panel.hidden = isOpen;
        editor.classList.toggle("is-preview-open", !isOpen);
        previewToggle.setAttribute("aria-expanded", String(!isOpen));
        previewToggle.setAttribute("aria-pressed", String(!isOpen));
        previewToggle.classList.toggle("button-primary", !isOpen);
        previewToggle.classList.toggle("button-secondary", isOpen);
        if (!isOpen && frame && !frame.getAttribute("src")) frame.src = frame.dataset.previewSrc;
        if (!isOpen) updateProjectPreview();
        return;
      }
      if (event.target.closest("[data-preview-close]")) {
        const editor = $(".project-editor"), panel = $(".project-preview-panel");
        panel.hidden = true; editor.classList.remove("is-preview-open");
        $$("[data-preview-toggle]").forEach(button => {
          button.setAttribute("aria-expanded", "false");
          button.setAttribute("aria-pressed", "false");
          button.classList.remove("button-primary", "is-active");
          button.classList.add("button-secondary");
        });
        return;
      }
      if (event.target.closest("[data-project-sidebar-toggle]")) { toggleSidebar(); return; }
      const template = event.target.closest("[data-project-template]");
      if (template) {
        const current = window.CMSProjectEditor.read(form);
        current.id = item.id; current.status = item.status;
        current.content_sections = window.CMSProjectEditor.fromTemplate(template.dataset.projectTemplate);
        const base = { ...item, ...current };
        $("#editorFields").innerHTML = window.CMSProjectEditor.render(base);
        mountProjectEditor(base);
        return;
      }
      const chooseTemplate = event.target.closest("[data-choose-template]");
      if (chooseTemplate) {
        const project = { status: "draft", year: new Date().getFullYear(), content_sections: window.CMSProjectEditor.fromTemplate(chooseTemplate.dataset.chooseTemplate) };
        $("#editorEyebrow").textContent = "ویرایشگر پروژه"; $("#editorTitle").textContent = "افزودن پروژه";
        $("#editorDialog").classList.remove("is-project-chooser");
        $("#editorFields").innerHTML = window.CMSProjectEditor.render(project);
        mountProjectEditor(project); return;
      }
      const add = event.target.closest("[data-project-add]");
      if (add) {
        const current = window.CMSProjectEditor.read(form);
        const type = add.dataset.projectAdd;
        const id = globalThis.crypto?.randomUUID?.() || `section-${Date.now()}`;
        const sectionDefaults = {
          text: { title_en: "New section", body_fa: "", body_en: "", images: [] }, gallery: { title_en: "Gallery", images: [] },
          image: { title_en: "Image", image_src: "", image_alt: "" }, note: { title_en: "Note", body_fa: "", body_en: "" },
          quote: { title_en: "Quote", quote_fa: "", quote_en: "", author: "" }, code: { title_en: "Code", language: "text", code: "" },
          divider: { title_en: "Divider" },
          columns: { left_title: "", left_body: "", right_title: "", right_body: "" },
          metrics: { title_en: "Results", items: [] }, beforeAfter: { title_en: "Before and after", before_src: "", after_src: "", before_alt: "", after_alt: "" }
        };
        current.content_sections.push({ id, type, title_fa: "", ...sectionDefaults[type] });
        const next = { ...item, ...current, activeTab: id };
        $("#editorFields").innerHTML = window.CMSProjectEditor.render(next); mountProjectEditor(next); return;
      }
      const remove = event.target.closest("[data-block-remove]");
      const move = event.target.closest("[data-block-move]");
      if (remove || move) {
        const current = window.CMSProjectEditor.read(form);
        const index = Number((remove || move).dataset.index ?? (remove || move).dataset.blockRemove);
        if (remove) current.content_sections.splice(index, 1);
        else { const target = move.dataset.blockMove === "up" ? index - 1 : index + 1; if (target >= 0 && target < current.content_sections.length) [current.content_sections[index], current.content_sections[target]] = [current.content_sections[target], current.content_sections[index]]; }
        const next = { ...item, ...current, activeTab: current.content_sections[0]?.id || "details" };
        $("#editorFields").innerHTML = window.CMSProjectEditor.render(next); mountProjectEditor(next); return;
      }
      const device = event.target.closest("[data-preview-device]");
      if (device) { $$("[data-preview-device]").forEach(button => button.classList.toggle("is-active", button === device)); updateProjectPreview(); }
      const pick = event.target.closest("[data-pick-media]");
      if (pick) {
        const wrapper = pick.closest(".project-image-field") || pick.closest(".project-cover-card");
        const target = wrapper?.querySelector(`[data-project-field="${CSS.escape(pick.dataset.pickMedia)}"]`);
        void showProjectMediaPicker(target);
      }
      if (event.target.closest("[data-close-media-picker]")) $("#projectMediaPicker").hidden = true;
      const selection = event.target.closest("[data-select-media]");
      if (selection) {
        const target = state.projectMediaTarget, url = selection.dataset.selectMedia;
        if (target) { target.value = (target.dataset.projectField === "images" || target.tagName === "TEXTAREA") && target.value.trim() ? `${target.value.trim()}\n${url}` : url; target.dispatchEvent(new Event("input", { bubbles: true })); }
        $("#projectMediaPicker").hidden = true;
      }
      if (event.target.id === "projectMediaSearch") renderProjectMediaChoices();
      if (event.target.closest("#saveProjectDraft")) void saveProjectFromEditor("draft");
      if (event.target.closest("#publishProject, [data-project-publish]")) void saveProjectFromEditor("published");
      if (event.target.closest("#unpublishProject")) void unpublishProject(item.id);
      if (event.target.closest("#refreshProjectHistory")) void loadProjectHistory(item.id);
      const removeVersion = event.target.closest("[data-delete-version]");
      if (removeVersion) void deleteProjectVersion(item.id, removeVersion.dataset.deleteVersion);
      const restore = event.target.closest("[data-restore-version]");
      if (restore) void restoreProjectVersion(item.id, restore.dataset.restoreVersion);
    }, { signal });
    updateProjectPreview();
    if (item.id) void loadProjectHistory(item.id);
  }
  function articleEditorSnapshot() { return projectEditorSnapshot(); }
  function refreshArticleEditor() {
    const form = $("#editorForm");
    const completion = $("#articleCompletion");
    if (form && completion) {
      const article = window.CMSArticleEditor.read(form);
      const completed = [article.title_en, article.slug, article.excerpt_en, article.body_en, article.cover_url].filter(Boolean).length;
      completion.textContent = `${Math.round(completed / 5 * 100)}٪`;
    }
    if (form) {
      const cover = form.querySelector(".article-cover-card .project-cover-preview img"), coverUrl = form.querySelector("[data-article-cover-url]")?.value.trim();
      if (cover && coverUrl) cover.src = coverUrl;
      window.CMSArticleEditor.renderSlidesForForm(form);
    }
  }
  function setArticleTab(requestedTab) {
    const editor = $(".article-editor"), current = editor.dataset.activeTab;
    let activeTab = requestedTab;
    if (requestedTab === "history") {
      if (current === "history") activeTab = editor.dataset.returnTab || "details";
      else editor.dataset.returnTab = current || "details";
    }
    editor.dataset.activeTab = activeTab;
    editor.classList.toggle("is-history-active", activeTab === "history");
    $("[data-article-panel='details']").hidden = activeTab !== "details";
    $("[data-article-panel='images']").hidden = activeTab !== "images";
    $("#projectHistoryView").hidden = activeTab !== "history";
    $$('[data-project-tab]').forEach(button => {
      const selected = button.dataset.projectTab === activeTab;
      button.classList.toggle("is-active", selected);
      if (button.classList.contains("project-header-action")) {
        button.classList.toggle("button-primary", selected);
        button.classList.toggle("button-secondary", !selected);
        button.setAttribute("aria-pressed", String(selected));
      } else button.setAttribute("aria-current", selected ? "location" : "false");
    });
  }
  function mountArticleEditor(item) {
    state.projectEditorController?.abort();
    state.projectEditorController = new AbortController();
    const { signal } = state.projectEditorController, form = $("#editorForm"), fields = $("#editorFields");
    form.classList.remove("is-project-form");
    fields.innerHTML = window.CMSArticleEditor.render(item);
    state.projectEditorBaseline = articleEditorSnapshot();
    const title = $('[data-article-field="title_en"]'), slug = $('[data-article-field="slug"]');
    const autoSlug = () => { if (!item.id && !slug.dataset.touched) slug.value = makeSlug(title.value || ""); };
    title.addEventListener("input", autoSlug);
    slug.addEventListener("input", () => { slug.dataset.touched = "1"; });
    fields.addEventListener("input", event => { if (event.target.id === "projectMediaSearch") renderProjectMediaChoices(); refreshArticleEditor(); }, { signal });
    fields.addEventListener("change", event => {
      if (event.target.matches("[data-article-cover-upload]") && event.target.files?.length) void uploadFiles(event.target.files, false, form.querySelector('[data-article-field="cover_url"]'));
      if (event.target.matches("[data-article-slides-upload]") && event.target.files?.length) void uploadFiles(event.target.files, false, form.querySelector('[data-article-field="article_images_text"]'));
    }, { signal });
    fields.addEventListener("click", async event => {
      const crumb = event.target.closest("[data-article-crumb]");
      if (crumb) {
        if (projectEditorHasChanges() && !confirm("تغییرات ذخیره‌نشده‌اند. بدون ذخیره از این صفحه خارج شوی؟")) return;
        const page = crumb.dataset.articleCrumb;
        closeEditor(); navigate(page === "articles" ? "articles" : "overview"); return;
      }
      const back = event.target.closest("[data-project-back]");
      if (back) {
        if (projectEditorHasChanges() && !confirm("تغییرات ذخیره‌نشده‌اند. بدون ذخیره به فهرست مقاله‌ها برگردی؟")) return;
        const returnPage = state.projectEditorReturnPage || "articles"; closeEditor(); navigate(returnPage); return;
      }
      const tab = event.target.closest("[data-project-tab]");
      if (tab) { setArticleTab(tab.dataset.projectTab); if (tab.dataset.projectTab !== "history") tab.scrollIntoView({ block: "nearest", inline: "nearest" }); return; }
      if (event.target.closest("[data-project-sidebar-toggle]")) { toggleSidebar(); return; }
      const type = event.target.closest("[data-article-type]");
      if (type) {
        form.querySelector('[data-article-field="article_type"]').value = type.dataset.articleType;
        fields.querySelectorAll("[data-article-type]").forEach(button => { const selected = button === type; button.classList.toggle("is-selected", selected); button.setAttribute("aria-pressed", String(selected)); });
        return;
      }
      const remove = event.target.closest("[data-article-slide-remove]"), move = event.target.closest("[data-article-slide-move]");
      if (remove || move) {
        const control = fields.querySelector('[data-article-field="article_images_text"]'), lines = control.value.split(/\r?\n/).map(line => line.trim()).filter(Boolean), index = Number((remove || move).dataset.articleSlideRemove ?? (remove || move).dataset.articleSlideIndex);
        if (remove) lines.splice(index, 1);
        else { const target = move.dataset.articleSlideMove === "up" ? index - 1 : index + 1; if (target >= 0 && target < lines.length) [lines[index], lines[target]] = [lines[target], lines[index]]; }
        control.value = lines.join("\n"); control.dispatchEvent(new Event("input", { bubbles: true })); return;
      }
      const pick = event.target.closest("[data-pick-media]");
      if (pick) { const target = fields.querySelector(`[data-project-field="${CSS.escape(pick.dataset.pickMedia)}"]`); if (target) await showProjectMediaPicker(target); return; }
      if (event.target.closest("[data-close-media-picker]")) { $("#projectMediaPicker").hidden = true; return; }
      const selection = event.target.closest("[data-select-media]");
      if (selection) {
        const target = state.projectMediaTarget, url = selection.dataset.selectMedia;
        if (target) { target.value = target.tagName === "TEXTAREA" && target.value.trim() ? `${target.value.trim()}\n${url}` : url; target.dispatchEvent(new Event("input", { bubbles: true })); }
        $("#projectMediaPicker").hidden = true; return;
      }
      if (event.target.id === "projectMediaSearch") renderProjectMediaChoices();
      if (event.target.closest("#saveArticleDraft")) void saveArticleFromEditor("draft");
      if (event.target.closest("#publishArticle")) void saveArticleFromEditor("published");
      if (event.target.closest("#unpublishArticle")) void unpublishArticle(item.id);
    }, { signal });
    refreshArticleEditor();
  }
  async function saveArticleFromEditor(intent) {
    const form = $("#editorForm"), dialog = $("#editorDialog"), id = dialog.dataset.id || "", article = state.articles.find(row => row.id === id) || {};
    if (!form.reportValidity()) return;
    const button = intent === "published" ? $("#publishArticle") : $("#saveArticleDraft"), message = $("#projectEditorMessage");
    button.disabled = true; message.textContent = intent === "published" ? "در حال انتشار…" : "در حال ذخیره…";
    try {
      const payload = { ...window.CMSArticleEditor.read(form), title_fa: article.title_fa || "", excerpt_fa: article.excerpt_fa || "", body_fa: article.body_fa || "", status: intent === "published" || article.status === "published" ? "published" : article.status === "archived" ? "archived" : "draft", published_at: intent === "published" ? new Date().toISOString() : article.status === "published" ? article.published_at || null : null };
      const saved = await persist("article", payload, id), articleId = id || saved?.[0]?.id;
      if (!articleId) throw new Error("مقاله ذخیره شد، اما شناسهٔ آن برنگشت.");
      closeEditor(); toast(intent === "published" ? "مقاله منتشر شد." : article.status === "published" ? "تغییرات مقاله ذخیره شد." : "پیش‌نویس مقاله ذخیره شد."); await loadData(); render();
    } catch (error) { message.textContent = error.message; toast(error.message, true); }
    finally { button.disabled = false; }
  }
  async function unpublishArticle(id) {
    if (!confirm("این مقاله از سایت برداشته شود؟ پیش‌نویس آن در پنل می‌ماند.")) return;
    try { await updateRecord("articles", id, { status: "draft", published_at: null }); closeEditor(); toast("مقاله از سایت برداشته شد و به‌صورت پیش‌نویس ماند."); await loadData(); render(); }
    catch (error) { toast(error.message, true); }
  }
  async function loadProjectHistory(id) {
    const list = $("#projectHistoryList"); if (!list) return;
    list.innerHTML = '<span class="field-hint project-history-empty">در حال بارگذاری تاریخچه…</span>';
    try {
      const versions = await rows("project_versions", `select=id,label,created_at&project_id=eq.${encodeURIComponent(id)}&order=created_at.desc&limit=20`);
      list.innerHTML = versions.length ? versions.map(version => {
        const createdAt = new Date(version.created_at);
        const time = Number.isNaN(createdAt.valueOf()) ? "—" : new Intl.DateTimeFormat("fa-IR", { hour: "2-digit", minute: "2-digit" }).format(createdAt);
        return `<article class="project-history-row"><div class="project-history-row-actions"><button type="button" class="button button-destructive-secondary button-small" data-delete-version="${esc(version.id)}" aria-label="حذف نسخه ${esc(version.label)}"><img src="/assets/cms-figma-action-trash.svg" alt=""><span>حذف</span></button><button type="button" class="button button-secondary button-small" data-restore-version="${esc(version.id)}">بازیابی</button></div><span data-label="ساعت">${time}</span><span data-label="تاریخ">${localDate(version.created_at)}</span><span class="project-history-type" data-label="نوع">${esc(version.label)}</span></article>`;
      }).join("") : '<span class="field-hint project-history-empty">هنوز نسخه‌ای ثبت نشده است.</span>';
    } catch (error) { list.innerHTML = `<span class="field-hint project-history-empty">تاریخچه در دسترس نیست: ${esc(error.message)}</span>`; }
  }
  async function deleteProjectVersion(projectId, versionId) {
    if (!confirm("این نسخه از تاریخچه برای همیشه حذف شود؟")) return;
    try {
      await request(rest("project_versions", `id=eq.${encodeURIComponent(versionId)}&project_id=eq.${encodeURIComponent(projectId)}`), { method: "DELETE" });
      toast("نسخهٔ تاریخچه حذف شد.");
      await loadProjectHistory(projectId);
    } catch (error) { toast(error.message, true); }
  }
  async function restoreProjectVersion(projectId, versionId) {
    if (!confirm("نسخهٔ انتخاب‌شده جای محتوای فعلی پیش‌نویس را بگیرد؟")) return;
    try {
      const current = state.projects.find(project => project.id === projectId);
      if (current) await recordProjectVersion(current, "پیش از بازیابی");
      const [version] = await rows("project_versions", `select=snapshot&id=eq.${encodeURIComponent(versionId)}&project_id=eq.${encodeURIComponent(projectId)}&limit=1`);
      if (!version?.snapshot) throw new Error("نسخه پیدا نشد.");
      const snapshot = { ...version.snapshot, status: current?.status || "draft", published_at: current?.published_at || null };
      const { id: _id, created_at: _created, updated_at: _updated, ...changes } = snapshot;
      await updateRecord("projects", projectId, changes);
      toast("نسخه بازیابی شد؛ برای نمایش عمومی آن را دوباره منتشر کن.");
      await loadData(); render(); closeEditor();
    } catch (error) { toast(error.message, true); }
  }
  async function removeRecord(type, id) {
    const table = type === "project" ? "projects" : type === "lab" ? "lab_posts" : "articles";
    const project = type === "project" ? state.projects.find(item => item.id === id) : null;
    if (type === "project") await removeProjectSnapshot(id);
    try {
      const removed = await request(rest(table, `id=eq.${encodeURIComponent(id)}`), { method: "DELETE", headers: { Prefer: "return=representation" } });
      if (!Array.isArray(removed) || !removed.length) throw new Error("حذف انجام نشد؛ رکورد پیدا نشد یا دسترسی حذف وجود ندارد.");
    } catch (error) {
      if (project?.status === "published") {
        try { await saveProjectSnapshot(project); }
        catch { throw new Error(`${error.message} نسخهٔ عمومی پروژه هم بازیابی نشد؛ وضعیت دیتابیس را بررسی کن.`); }
      }
      throw error;
    }
  }
  function makeSlug(text) { return text.trim().toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9\u0600-\u06ff]+/g, "-").replace(/^-|-$/g, ""); }
  function saveSession() { sessionStorage.setItem("cms-session", JSON.stringify({ token: state.token, refreshToken: state.refreshToken, user: state.user, expires: state.expiresAt })); }
  async function refreshSession() { const data = await request("/auth/v1/token?grant_type=refresh_token", { method: "POST", body: JSON.stringify({ refresh_token: state.refreshToken }) }, false); state.token = data.access_token; state.refreshToken = data.refresh_token; state.expiresAt = Date.now() + (data.expires_in || 3600) * 1000; state.user = data.user || state.user; saveSession(); }
  const localDate = value => value ? new Intl.DateTimeFormat("fa-IR", { year: "numeric", month: "short", day: "numeric" }).format(new Date(value)) : "—";
  const titleOf = item => item.title_en || item.title_fa || "بدون عنوان";
  const statusMarkup = status => `<span class="status-badge ${status === "published" ? "status-published" : status === "archived" ? "status-archived" : status === "hidden" ? "status-hidden" : "status-draft"}">${status === "published" ? "منتشرشده" : status === "archived" ? "بایگانی" : status === "hidden" ? "مخفی" : "پیش‌نویس"}</span>`;
  const imgOrPlaceholder = (url, klass = "table-thumb") => url ? `<img class="${klass}" src="${esc(url)}" alt="" loading="lazy">` : `<span class="${klass} empty">▧</span>`;
  function statCard(label, number, note, icon) { return `<article class="stat-card"><div class="stat-top"><span class="stat-label">${label}</span><span class="stat-icon">${icon}</span></div><div class="stat-number">${number}</div><div class="stat-note">${note}</div></article>`; }
  function pageHeading(kicker, title, description, action = "") { return `<div class="page-heading"><div><span class="eyebrow">${kicker}</span><h1>${title}</h1><p>${description}</p></div>${action ? `<div class="heading-actions">${action}</div>` : ""}</div>`; }
  function render() {
    $("#breadcrumbCurrent").textContent = pageNames[state.page];
    $$(".nav-item").forEach(el => el.classList.toggle("active", el.dataset.page === state.page));
    const content = $("#pageContent");
    const previousPage = content.dataset.renderedPage;
    if (state.page === "overview") content.innerHTML = renderOverview();
    else if (state.page === "projects") content.innerHTML = renderCollection("projects");
    else if (state.page === "articles") content.innerHTML = renderCollection("articles");
    else if (state.page === "lab") content.innerHTML = renderLabCollection();
    else if (state.page === "media") content.innerHTML = renderMedia();
    else if (state.page === "archive") content.innerHTML = renderArchive();
    else if (state.page === "identity" || state.page === "settings") content.innerHTML = renderSettings();
    else content.innerHTML = renderOverview();
    content.dataset.renderedPage = state.page;
    if (previousPage && previousPage !== state.page && typeof content.animate === "function" && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      content.animate([{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "translateY(0)" }], { duration: 190, easing: "cubic-bezier(.2,.75,.25,1)" });
    }
    bindPage();
    bindRowActions(); bindProjectRowActions();
  }
  const labTypeName = type => ({ seed: "Seed", experiment: "Experiment", unfinished: "Unfinished Product" }[type] || type);
  const labStatusName = status => ({ seed: "Seed", exploring: "Exploring", prototype: "Prototype", paused: "Paused", archived: "Archived", revived: "Revived" }[status] || status);
  function labFilterMenu(label, filter, options, selectedValue) {
    const selectedLabel = options.find(([value]) => value === selectedValue)?.[1] || label;
    return `<details class="row-menu lab-filter-menu" data-lab-filter-menu="${filter}"><summary aria-label="${esc(label)}"><img src="/assets/cms-figma-chevron-down.svg" alt=""><span dir="rtl" data-default-label="${esc(label)}">${esc(selectedValue === "all" ? label : selectedLabel)}</span></summary><div role="listbox" aria-label="${esc(label)}">${options.map(([value, optionLabel]) => `<button type="button" role="option" aria-selected="${selectedValue === value}" data-lab-option="${filter}" data-value="${value}">${esc(optionLabel)}</button>`).join("")}</div></details>`;
  }
  function labRow(item) {
    const archived = item.status === "archived";
    const visibilityLabel = item.status === "published" ? "مخفی‌کردن" : "نمایش در سایت";
    const visibilityIcon = item.status === "published" ? "cms-figma-action-eye.svg" : "cms-figma-action-eye-slash.svg";
    const statusLabel = item.status === "published" ? "منتشرشده" : archived ? "بایگانی" : "مخفی";
    const statusClass = item.status === "published" ? "status-published" : archived ? "status-archived" : "status-draft";
    return `<tr class="project-list-row lab-list-row" data-project-row="${esc(item.id)}"><td><div class="project-title-cell"><span class="project-title-copy"><strong>${esc(item.title)}</strong><small>/${esc(item.slug || "")}</small></span>${imgOrPlaceholder(item.thumbnail_image || item.cover_image)}<button type="button" class="project-order-handle" data-lab-order-handle="${esc(item.id)}" draggable="true" aria-label="برای جابه‌جایی پست بکشید" title="برای جابه‌جایی بکشید"><span></span><span></span><span></span></button></div></td><td><span class="lab-type-pill">${labTypeName(item.content_type)}</span></td><td>${labStatusName(item.project_status)}</td><td><span class="status-badge ${statusClass}">${statusLabel}</span></td><td>${localDate(item.updated_at || item.created_at)}</td><td><div class="row-actions project-row-actions lab-row-actions" dir="ltr"><button type="button" class="icon-button project-row-icon" data-edit="${esc(item.id)}" data-type="lab" title="ویرایش" aria-label="ویرایش"><img src="/assets/cms-figma-action-edit.svg" alt=""></button><button type="button" class="icon-button project-row-icon" data-lab-toggle="${esc(item.id)}" title="${visibilityLabel}" aria-label="${visibilityLabel}"><img src="/assets/${visibilityIcon}" alt=""></button><details class="row-menu"><summary class="icon-button project-row-icon" aria-label="عملیات بیشتر" title="عملیات بیشتر"><img src="/assets/cms-figma-action-more.svg" alt=""></summary><div><button type="button" data-lab-duplicate="${esc(item.id)}">ساخت کپی</button><button type="button" data-lab-archive="${esc(item.id)}" data-archived="${archived ? "false" : "true"}">${archived ? "بازگردانی از بایگانی" : "بایگانی"}</button><button type="button" class="is-danger" data-delete="${esc(item.id)}" data-type="lab">حذف</button></div></details></div></td></tr>`;
  }
  function renderLabCollection() {
    const action = `<button class="button button-primary" data-create="lab">＋ پست Lab جدید</button>`;
    const rows = [...state.labPosts].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)).map(labRow).join("");
    const statusTabs = `<div class="project-filter-tabs lab-status-tabs" role="group" aria-label="فیلتر وضعیت پست Lab"><button type="button" class="${state.labListFilter === "all" ? "is-active" : ""}" data-lab-filter="all">همه</button><button type="button" class="${state.labListFilter === "published" ? "is-active" : ""}" data-lab-filter="published">منتشرشده</button><button type="button" class="${state.labListFilter === "draft" ? "is-active" : ""}" data-lab-filter="draft">مخفی</button><button type="button" class="${state.labListFilter === "archived" ? "is-active" : ""}" data-lab-filter="archived">بایگانی</button></div>`;
    const typeOptions = [["all", "همهٔ انواع"], ["seed", "Seed"], ["experiment", "Experiment"], ["unfinished", "Unfinished Product"]];
    const projectStatusOptions = [["all", "همهٔ وضعیت‌ها"], ...["seed","exploring","prototype","paused","archived","revived"].map(value => [value, labStatusName(value)])];
    return `${pageHeading("ایده‌ها و تجربه‌ها", "Lab", "ایده‌ها، آزمایش‌ها و محصولاتی که هنوز کامل نشده‌اند.", action)}${state.labNeedsMigration ? '<div class="panel lab-schema-notice">ساختار دیتابیس Lab هنوز اعمال نشده است. پس از اجرای migration، فهرست و ویرایشگر در دسترس می‌شوند.</div>' : ""}<div class="section-toolbar lab-toolbar"><label class="search-field"><img src="/assets/cms-figma-search.svg" alt=""><input id="labSearch" type="search" placeholder="جست‌وجو بین پست‌ها…"></label>${statusTabs}${labFilterMenu("وضعیت پروژه", "projectStatus", projectStatusOptions, state.labProjectStatusFilter)}${labFilterMenu("نوع پروژه", "type", typeOptions, state.labTypeFilter)}</div><div class="content-table-wrap"><table class="content-table lab-content-table"><thead><tr><th>پست</th><th>نوع محتوا</th><th>وضعیت پروژه</th><th>انتشار</th><th>آخرین تغییر</th><th>عملیات</th></tr></thead><tbody id="labCollectionRows">${rows || `<tr><td colspan="6" class="collection-empty-cell">هنوز پستی در Lab نیست.</td></tr>`}</tbody></table></div>`;
  }
  function renderOverview() {
    const publishedProjects = state.projects.filter(x => x.status === "published").length;
    const publishedArticles = state.articles.filter(x => x.status === "published").length;
    const recent = [...state.projects.map(x => ({ ...x, kind: "project" })), ...state.articles.map(x => ({ ...x, kind: "article" }))].sort((a, b) => new Date(b.updated_at || b.created_at || 0) - new Date(a.updated_at || a.created_at || 0)).slice(0, 5);
    const rowsHtml = recent.length ? recent.map(item => `<div class="recent-row">${item.cover_url ? `<img class="recent-thumb" src="${esc(item.cover_url)}" alt="">` : `<span class="recent-thumb empty">▧</span>`}<div class="recent-copy"><strong>${esc(titleOf(item))}</strong><small>${item.kind === "project" ? "پروژه" : "مقاله"} · ${esc(item.slug || "بدون نشانی")}</small></div>${statusMarkup(item.status)}</div>`).join("") : `<div class="empty-state"><div class="empty-illustration">✳</div><h3>هنوز محتوایی ندارید</h3><p>اولین پروژه یا مقاله‌تان را از همین‌جا اضافه کنید.</p></div>`;
    return `${pageHeading("پنل مدیریت", "سلام، خوش اومدی 👋", "نمایی سریع از وضعیت محتوای پورتفولیوی شما.", `<button class="button button-primary" data-create="project">＋ افزودن پروژه</button>`)}
      <section class="stats-grid">${statCard("همه پروژه‌ها", state.projects.length, `${publishedProjects} مورد منتشرشده`, "▧")}${statCard("مقاله‌ها", state.articles.length, `${publishedArticles} مورد منتشرشده`, "▤")}${statCard("پیش‌نویس‌ها", [...state.projects, ...state.articles].filter(x => x.status === "draft").length, "آماده برای تکمیل یا انتشار", "◷")}${statCard("رسانه‌ها", state.media.length, "تصویر در کتابخانه رسانه", "▣")}</section>
      <section class="dashboard-grid"><article class="panel"><div class="panel-head"><div><h2>آخرین تغییرات</h2><p>محتواهایی که اخیراً به‌روزرسانی شده‌اند</p></div><button class="text-link" data-go="projects">همه محتواها ←</button></div><div class="recent-list">${rowsHtml}</div></article><article class="panel"><div class="panel-head"><div><h2>دسترسی سریع</h2><p>از اینجا شروع کن</p></div></div><div class="quick-actions"><button class="quick-action" data-create="project"><span class="quick-icon">＋</span><span><strong>پروژه جدید</strong><small>مورد تازه به پورتفولیو اضافه کن</small></span><span class="quick-arrow">←</span></button><button class="quick-action" data-create="article"><span class="quick-icon">✎</span><span><strong>مقاله جدید</strong><small>یک یادداشت یا مقاله بنویس</small></span><span class="quick-arrow">←</span></button><button class="quick-action" data-go="media"><span class="quick-icon">▧</span><span><strong>مدیریت رسانه‌ها</strong><small>تصویرهایت را مرتب کن</small></span><span class="quick-arrow">←</span></button><button class="quick-action" data-go="settings"><span class="quick-icon">⚙</span><span><strong>تنظیمات سایت</strong><small>اطلاعات عمومی و شبکه‌ها</small></span><span class="quick-arrow">←</span></button></div></article></section>`;
  }
  function renderCollection(type) {
    const project = type === "projects", data = project ? state.projects : state.articles, label = project ? "پروژه" : "مقاله";
    const rowsHtml = data.length ? data.map((item, index) => project ? projectRow(item, index, data.length) : articleRow(item)).join("") : "";
    const action = `<button class="button button-primary" data-create="${project ? "project" : "article"}"><span>افزودن ${label}</span><img src="/assets/cms-figma-add.svg" alt=""></button>`;
    const filters = project ? `<div class="project-filter-tabs" role="group" aria-label="فیلتر وضعیت پروژه"><button type="button" class="${state.projectListFilter === "all" ? "is-active" : ""}" data-project-filter="all">همه</button><button type="button" class="${state.projectListFilter === "published" ? "is-active" : ""}" data-project-filter="published">منتشرشده</button><button type="button" class="${state.projectListFilter === "draft" ? "is-active" : ""}" data-project-filter="draft">مخفی</button><button type="button" class="${state.projectListFilter === "archived" ? "is-active" : ""}" data-project-filter="archived">بایگانی</button></div>` : `<div class="project-filter-tabs article-filter-tabs" role="group" aria-label="فیلتر وضعیت مقاله"><button type="button" class="${state.articleListFilter === "all" ? "is-active" : ""}" data-article-filter="all">همه</button><button type="button" class="${state.articleListFilter === "published" ? "is-active" : ""}" data-article-filter="published">منتشرشده</button><button type="button" class="${state.articleListFilter === "draft" ? "is-active" : ""}" data-article-filter="draft">پیش‌نویس</button><button type="button" class="${state.articleListFilter === "hidden" ? "is-active" : ""}" data-article-filter="hidden">مخفی</button><button type="button" class="${state.articleListFilter === "archived" ? "is-active" : ""}" data-article-filter="archived">بایگانی</button></div>`;
    return `${pageHeading(project ? "پورتفولیو" : "انتشارات", project ? "پروژه‌ها" : "مقاله‌ها", project ? "نمونه‌کار ها و پروژه های خود را مدیریت کنید." : "مقاله‌ها و یادداشت‌هایی که در بخش Thoughts منتشر می‌کنید.", action)}
      <div class="section-toolbar"><label class="search-field"><img src="/assets/cms-figma-search.svg" alt=""><input id="searchInput" type="search" placeholder="جست‌وجوی ${project ? "پروژه" : "مقاله"}…"></label>${filters}</div>
      <div class="content-table-wrap"><table class="content-table ${project ? "projects-content-table" : "articles-content-table"}"><thead><tr><th>${project ? "پروژه" : "مقاله"}</th><th>${project ? "دسته‌بندی" : "تاریخ انتشار"}</th><th>وضعیت</th><th>آخرین ویرایش</th><th>عملیات</th></tr></thead><tbody id="collectionRows">${rowsHtml}</tbody></table>${data.length ? "" : `<div class="empty-state"><div class="empty-illustration">${project ? "▧" : "▤"}</div><h3>هنوز ${label}ی اضافه نشده</h3><p>با اولین ${label}، محتوای این بخش اینجا نمایش داده می‌شود.</p><button class="button button-primary button-small" data-create="${project ? "project" : "article"}">＋ افزودن ${label}</button></div>`}</div>`;
  }
  function articleRow(item) {
    const published = item.status === "published", archived = item.status === "archived";
    const visibilityLabel = published ? "مخفی‌کردن" : "انتشار";
    const visibilityIcon = published ? "cms-figma-action-eye-slash.svg" : "cms-figma-action-eye.svg";
    return `<tr class="article-list-row"><td><div class="table-title">${imgOrPlaceholder(item.cover_url)}<span><strong>${esc(titleOf(item))}</strong><small>/${esc(item.slug || "")}</small></span></div></td><td>${localDate(item.published_at || item.updated_at)}</td><td>${statusMarkup(item.status)}</td><td>${localDate(item.updated_at || item.created_at)}</td><td><div class="row-actions project-row-actions article-row-actions" dir="ltr"><button type="button" class="icon-button project-row-icon" data-edit="${esc(item.id)}" data-type="articles" title="ویرایش" aria-label="ویرایش"><img src="/assets/cms-figma-action-edit.svg" alt=""></button><button type="button" class="icon-button project-row-icon" data-article-toggle="${esc(item.id)}" title="${visibilityLabel}" aria-label="${visibilityLabel}"><img src="/assets/${visibilityIcon}" alt=""></button><details class="row-menu"><summary class="icon-button project-row-icon" aria-label="عملیات بیشتر" title="عملیات بیشتر"><img src="/assets/cms-figma-action-more.svg" alt=""></summary><div><button type="button" data-article-duplicate="${esc(item.id)}">ساخت کپی</button><button type="button" data-article-archive="${esc(item.id)}" data-archived="${archived ? "false" : "true"}">${archived ? "بازگردانی از بایگانی" : "بایگانی"}</button><button type="button" class="is-danger" data-delete="${esc(item.id)}" data-type="articles">حذف</button></div></details></div></td></tr>`;
  }
  function projectRow(item, index, total) {
    const stateLabel = item.status === "published" ? "منتشرشده" : item.status === "archived" ? "بایگانی" : "مخفی";
    const visibilityLabel = item.status === "published" ? "مخفی‌کردن" : "انتشار";
    const categories = String(item.category_en || item.category_fa || "").split(/\s*\|\s*/).map(value => value.trim()).filter(Boolean).slice(0, 2);
    const visibilityIcon = item.status === "published" ? "cms-figma-action-eye.svg" : "cms-figma-action-eye-slash.svg";
    return `<tr class="project-list-row" data-project-row="${esc(item.id)}"><td><div class="project-title-cell"><span class="project-title-copy"><strong>${esc(titleOf(item))}</strong><small>/${esc(item.slug || "")}</small></span>${imgOrPlaceholder(item.cover_url)}<button type="button" class="project-order-handle" data-project-order-handle="${esc(item.id)}" draggable="true" aria-label="برای جابه‌جایی پروژه بکشید" title="برای جابه‌جایی بکشید"><span></span><span></span><span></span></button></div></td><td>${categories.length ? categories.map(esc).join(" · ") : "بدون دسته‌بندی"}</td><td><span class="status-badge ${item.status === "published" ? "status-published" : item.status === "archived" ? "status-archived" : "status-draft"}">${stateLabel}</span></td><td>${localDate(item.updated_at || item.created_at)}</td><td><div class="row-actions project-row-actions" dir="ltr"><details class="row-menu"><summary class="icon-button project-row-icon" aria-label="عملیات بیشتر" title="عملیات بیشتر"><img src="/assets/cms-figma-action-more.svg" alt=""></summary><div><button type="button" data-project-duplicate="${esc(item.id)}">ساخت یک کپی</button>${item.status === "archived" ? `<button type="button" data-project-archive="${esc(item.id)}" data-archived="false">خروج از بایگانی</button>` : `<button type="button" data-project-archive="${esc(item.id)}" data-archived="true">انتقال به بایگانی</button>`}<button type="button" class="is-danger" data-delete="${esc(item.id)}" data-type="project">حذف پروژه</button></div></details><button class="icon-button project-row-icon is-danger" data-delete="${esc(item.id)}" data-type="project" title="حذف" aria-label="حذف"><img src="/assets/cms-figma-action-trash.svg" alt=""></button><button class="icon-button project-row-icon" data-edit="${esc(item.id)}" data-type="project" title="ویرایش" aria-label="ویرایش"><img src="/assets/cms-figma-action-edit.svg" alt=""></button><button class="icon-button project-row-icon" data-project-toggle="${esc(item.id)}" title="${visibilityLabel}" aria-label="${visibilityLabel}"><img src="/assets/${visibilityIcon}" alt=""></button></div></td></tr>`;
  }
  function renderArchive() {
    const items = state.projects.filter(item => item.status === "archived");
    const rows = items.map((item, index) => projectRow(item, index, items.length)).join("");
    return `${pageHeading("مدیریت محتوا", "آرشیو", "پروژه‌هایی که از فهرست اصلی کنار گذاشته‌اید.")}<div class="content-table-wrap"><table class="content-table projects-content-table"><thead><tr><th>پروژه</th><th>دسته‌بندی</th><th>وضعیت</th><th>آخرین ویرایش</th><th>عملیات</th></tr></thead><tbody>${rows || `<tr><td colspan="5" class="collection-empty-cell">آرشیو خالی است.</td></tr>`}</tbody></table></div>`;
  }
  function renderMedia() {
    const cards = state.media.map(file => `<article class="media-card" data-media-name="${esc(file.name.toLowerCase())}"><img src="${esc(file.url)}" alt="${esc(file.name)}" loading="lazy"><div class="media-meta"><span title="${esc(file.name)}">${esc(file.name)}</span><button class="icon-button" data-copy="${esc(file.url)}" title="کپی نشانی">⧉</button><button class="icon-button" data-media-delete="${esc(file.name)}" title="حذف تصویر">⌫</button></div></article>`).join("");
    return `${pageHeading("کتابخانه", "رسانه‌ها", "تصاویر کاور و فایل‌های استفاده‌شده در محتوای سایت.", `<label class="button button-primary" for="mediaUpload">↑ آپلود تصویر</label><input type="file" id="mediaUpload" accept="image/jpeg,image/png,image/webp" multiple hidden>`)}<div class="media-toolbar"><label class="search-field"><img src="/assets/cms-figma-search.svg" alt=""><input id="mediaSearch" type="search" placeholder="جست‌وجوی نام تصویر…"></label><span>${state.media.length.toLocaleString("fa-IR")} تصویر</span></div><div class="media-grid" id="mediaGrid">${cards}<label class="upload-card" id="uploadCard" for="mediaUpload"><span class="upload-symbol">↑</span><strong>تصویرها را اینجا رها کنید</strong><small>JPG و PNG پیش از آپلود به WebP تبدیل می‌شوند</small></label></div>`;
  }
  const settingGroups = {
    identity: { title: "هویت سایت", description: "نام و نقش در کل سایت، آواتار و آیکون مرورگر را از اینجا مدیریت کن.", fields: [["name_en", "نام سایت · انگلیسی"], ["name_fa", "نام سایت · فارسی"], ["role_en", "عنوان شغلی · انگلیسی"], ["role_fa", "عنوان شغلی · فارسی"], ["avatar_url", "آواتار سایت", "image"], ["site_icon_url", "آیکون مرورگر", "image"], ["site_description_en", "توضیح سایت · انگلیسی", "textarea"], ["site_description_fa", "توضیح سایت · فارسی", "textarea"]] },
    profile: { title: "هدر پروفایل", description: "معرفی یک‌خطی و دو فایل رزومه.", fields: [["profile_intro_en", "معرفی یک‌خطی", "textarea"], ["resume_fa_url", "نشانی فایل رزومهٔ فارسی"], ["resume_en_url", "نشانی فایل رزومهٔ انگلیسی"]] },
    biography: { title: "بیوگرافی", description: "متن معرفی در بخش بیوگرافی صفحهٔ پروفایل.", fields: [["bio_en", "متن بیوگرافی", "textarea"]] },
    skills: { title: "مهارت‌ها و ابزارها", description: "برای هر گروه یک عنوان و مهارت‌ها را هرکدام در یک خط وارد کن.", fields: [["profile_skills", "گروه‌های مهارت", "profile-skills"], ["profile_tools", "ابزارها", "lines"]] },
    experience: { title: "تجربه‌ها", description: "برای موقعیت فعلی، تاریخ پایان را خالی بگذار.", fields: [["profile_experience", "سوابق شغلی", "profile-experience"]] },
    education: { title: "تحصیلات و دوره‌ها", description: "تحصیلات را جداگانه ثبت کن و دوره‌ها را زیر مرحله‌های مسیر یادگیری بچین.", fields: [["profile_education", "تحصیلات", "profile-education"], ["profile_courses_heading", "عنوان مسیر یادگیری"], ["profile_courses_intro", "توضیح مسیر یادگیری", "textarea"], ["profile_courses", "دوره‌ها", "profile-courses"]] },
    contact: { title: "راه‌های ارتباطی", description: "ایمیل و مسیرهای ارتباطی که در صفحهٔ پروفایل نمایش داده می‌شوند.", fields: [["email", "ایمیل"], ["location", "موقعیت مکانی"], ["linkedin_url", "LinkedIn"], ["behance_url", "Behance"], ["instagram_url", "Instagram"], ["github_url", "GitHub"], ["telegram_url", "Telegram"], ["website_url", "وب‌سایت"]] },
    homepage: { title: "صفحه اصلی", description: "متن‌های اصلی و معرفی صفحه نخست.", fields: [["hero_title_fa", "عنوان اصلی (فارسی)"], ["hero_title_en", "عنوان اصلی (انگلیسی)"], ["hero_subtitle_fa", "زیرعنوان (فارسی)", "textarea"], ["hero_subtitle_en", "زیرعنوان (انگلیسی)", "textarea"], ["about_fa", "درباره من (فارسی)", "textarea"], ["about_en", "درباره من (انگلیسی)", "textarea"]] }
  };
  const parseProfileArray = key => { try { const value = JSON.parse(state.settings[key] || "[]"); return Array.isArray(value) ? value : []; } catch { return []; } };
  const profileText = (key, label, value = "", type = "text", placeholder = "") => `<div class="field"><label>${label}${type === "textarea" ? `<textarea data-profile-field="${key}" rows="3" placeholder="${placeholder}">${esc(value)}</textarea>` : `<input data-profile-field="${key}" value="${esc(value)}" placeholder="${placeholder}" dir="auto">`}</label></div>`;
  const profileFieldDefinitions = {
    "profile-skills": [["name", "عنوان گروه"], ["items", "مهارت‌ها · هر مهارت در یک خط", "textarea"]],
    "profile-experience": [["role", "نقش"], ["company", "شرکت"], ["start", "تاریخ شروع", "text", "مثلاً Sep 2024"], ["end", "تاریخ پایان", "text", "خالی = هنوز فعال"], ["description", "توضیحات", "textarea"]],
    "profile-education": [["degree", "مدرک / رشته"], ["institution", "دانشگاه یا مؤسسه"], ["start", "تاریخ شروع"], ["end", "تاریخ پایان", "text", "در صورت ادامه، خالی بگذار"], ["description", "توضیحات", "textarea"]],
    "profile-courses": [["stage", "مرحلهٔ مسیر یادگیری"], ["stage_date", "بازهٔ مرحله"], ["title", "نام دوره"], ["provider", "برگزارکننده"], ["date", "تاریخ دوره"], ["url", "نشانی دوره یا گواهی"]]
  };
  function profileRows(group, title, hint, entries) {
    const rows = entries.length ? entries : [{}];
    const addLabel = { "profile-skills": "افزودن گروه", "profile-experience": "افزودن سابقه", "profile-education": "افزودن تحصیلات", "profile-courses": "افزودن دوره" }[group] || "افزودن مورد";
    return `<section class="profile-repeat-group" data-profile-group="${group}"><div class="profile-repeat-heading"><div><h3>${title}</h3><p>${hint}</p></div><button type="button" class="button button-quiet" data-profile-add="${group}">＋ ${addLabel}</button></div><div class="profile-repeat-rows">${rows.map(entry => profileRowMarkup(group, entry)).join("")}</div></section>`;
  }
  function profileRowSummary(group, entry = {}) {
    const dateRange = [entry.start, entry.end || (entry.start ? "تا امروز" : "")].filter(Boolean).join(" – ");
    const items = String(entry.items || "").split(/\r?\n/).map(item => item.trim()).filter(Boolean);
    const title = group === "profile-skills" ? entry.name : group === "profile-experience" ? entry.role : group === "profile-education" ? entry.degree : entry.title || entry.stage;
    const meta = group === "profile-skills" ? `${items.length} مهارت` : group === "profile-experience" ? [entry.company, dateRange].filter(Boolean).join(" · ") : group === "profile-education" ? [entry.institution, dateRange].filter(Boolean).join(" · ") : [entry.stage, entry.stage_date, entry.provider].filter(Boolean).join(" · ");
    return { title: title || "مورد تازه", meta: meta || "برای تکمیل، این مورد را باز کن" };
  }
  function profileRowMarkup(group, entry = {}, isNew = false) {
    const rowClass = group === "profile-courses" ? "profile-course-row" : group === "profile-experience" || group === "profile-education" ? "profile-detail-row" : group === "profile-skills" ? "profile-skills-row" : "";
    const summary = profileRowSummary(group, entry);
    return `<article class="profile-repeat-row ${rowClass}"><details class="profile-entry" ${isNew ? "open" : ""}><summary class="profile-entry-summary"><span class="profile-entry-copy"><strong data-profile-summary-title>${esc(summary.title)}</strong><span data-profile-summary-meta>${esc(summary.meta)}</span></span><span class="profile-entry-toggle"><span class="profile-entry-edit-label">ویرایش</span><span class="profile-entry-close-label">بستن</span><span class="profile-entry-chevron" aria-hidden="true">⌄</span></span></summary><div class="profile-entry-fields">${profileFieldDefinitions[group].map(([key, label, type, placeholder]) => profileText(key, label, entry[key] || "", type || "text", placeholder || "")).join("")}<button type="button" class="icon-button is-danger" data-profile-remove aria-label="حذف مورد">⌫ حذف</button></div></details></article>`;
  }
  function refreshProfileRowSummary(row) {
    const group = row.closest("[data-profile-group]")?.dataset.profileGroup;
    const entry = Object.fromEntries([...row.querySelectorAll("[data-profile-field]")].map(field => [field.dataset.profileField, field.value]));
    const summary = profileRowSummary(group, entry);
    const title = row.querySelector("[data-profile-summary-title]"), meta = row.querySelector("[data-profile-summary-meta]");
    if (title) title.textContent = summary.title;
    if (meta) meta.textContent = summary.meta;
  }
  function renderSettings() {
    const isIdentityPage = state.page === "identity";
    const group = settingGroups[isIdentityPage ? "identity" : state.settingsTab];
    const fields = group.fields.map(([key, label, type]) => {
      if (type === "profile-skills") return profileRows(type, label, "گروه‌های مهارت به‌صورت بخش‌های بازشونده و برچسب‌های هاور نمایش داده می‌شوند.", parseProfileArray(key));
      if (type === "profile-experience" || type === "profile-education" || type === "profile-courses") return profileRows(type, label, type === "profile-experience" ? "نقش، شرکت، بازهٔ زمانی و شرح مسئولیت‌ها." : type === "profile-education" ? "مدرک، مؤسسه، بازهٔ زمانی و توضیح اختیاری." : "نام مرحله و بازه‌اش را برای دوره‌های همان مرحله تکرار کن تا مسیر به‌صورت گروه‌بندی‌شده نمایش داده شود.", parseProfileArray(key));
      if (type === "lines") return `<div class="field full"><label for="setting-${key}">${label}</label><textarea id="setting-${key}" name="${key}" rows="5" placeholder="Figma&#10;FigJam&#10;Adobe Photoshop">${esc(state.settings[key] || "")}</textarea></div>`;
      if (type === "image") { const value = state.settings[key] || ""; return `<div class="field full site-image-field"><label for="setting-${key}">${label}</label><div class="site-image-control"><input id="setting-${key}" name="${key}" value="${esc(value)}" dir="ltr" placeholder="نشانی تصویر یا بارگذاری از دستگاه" data-site-image-url="${key}"><label class="button button-quiet button-small" for="setting-${key}-upload">↑ بارگذاری تصویر</label><input id="setting-${key}-upload" type="file" accept="image/jpeg,image/png,image/webp" data-setting-upload="${key}" hidden></div><div class="site-image-preview ${key === "site_icon_url" ? "is-icon" : ""}"><img src="${esc(value || "/assets/cms-default-avatar.svg")}" alt="پیش‌نمایش ${label}" data-site-image-preview="${key}"><span>تصویر فعلی</span></div></div>`; }
      return `<div class="field ${type === "textarea" ? "full" : ""}"><label for="setting-${key}">${label}</label>${type === "textarea" ? `<textarea id="setting-${key}" name="${key}" rows="4">${esc(state.settings[key] || "")}</textarea>` : `<input id="setting-${key}" name="${key}" value="${esc(state.settings[key] || "")}" dir="${key.endsWith("_url") || key === "email" ? "ltr" : "auto"}">`}</div>`;
    }).join("");
    const resumeUploads = !isIdentityPage && state.settingsTab === "profile" ? `<div class="profile-resume-upload"><label class="button button-quiet" for="resumeFaUpload">↑ بارگذاری PDF رزومهٔ فارسی</label><input id="resumeFaUpload" type="file" accept="application/pdf,.pdf" data-resume-upload="resume_fa_url" hidden><label class="button button-quiet" for="resumeEnUpload">↑ بارگذاری PDF رزومهٔ انگلیسی</label><input id="resumeEnUpload" type="file" accept="application/pdf,.pdf" data-resume-upload="resume_en_url" hidden><p class="field-hint">پس از بارگذاری، نشانی فایل در فیلد رزومه قرار می‌گیرد.</p></div>` : "";
    const settingsNav = isIdentityPage ? "" : `<aside class="panel settings-nav">${Object.entries(settingGroups).filter(([key]) => key !== "identity").map(([key, value]) => `<button class="settings-tab ${state.settingsTab === key ? "active" : ""}" data-settings-tab="${key}">${value.title}</button>`).join("")}</aside>`;
    return `${pageHeading("سایت", group.title, group.description)}<div class="settings-layout ${isIdentityPage ? "settings-layout-single" : ""}">${settingsNav}<section class="panel settings-form"><h2>${group.title}</h2><p>${group.description}</p><form id="settingsForm"><div class="form-grid">${fields}</div>${resumeUploads}<div style="display:flex;justify-content:flex-start;margin-top:19px"><button class="button button-primary" type="submit">ذخیره تغییرات</button></div></form></section></div>`;
  }
  function bindPage() {
    $$('[data-go]').forEach(el => el.addEventListener("click", () => navigate(el.dataset.go)));
    $$('[data-create]').forEach(el => el.addEventListener("click", () => openEditor(el.dataset.create)));
    $$('[data-settings-tab]').forEach(el => el.addEventListener("click", () => { state.settingsTab = el.dataset.settingsTab; render(); }));
    const settingsForm = $("#settingsForm");
    settingsForm?.addEventListener("click", event => {
      const add = event.target.closest("[data-profile-add]");
      if (add) {
        const group = add.dataset.profileAdd, rows = add.closest(".profile-repeat-group")?.querySelector(".profile-repeat-rows");
        rows?.insertAdjacentHTML("beforeend", profileRowMarkup(group, {}, true));
        rows?.lastElementChild?.querySelector("[data-profile-field]")?.focus();
        return;
      }
      const remove = event.target.closest("[data-profile-remove]");
      if (remove) remove.closest(".profile-repeat-row")?.remove();
    });
    settingsForm?.addEventListener("input", event => { const row = event.target.closest(".profile-repeat-row"); if (row) refreshProfileRowSummary(row); const key = event.target.dataset.siteImageUrl; if (key) { const preview = settingsForm.querySelector(`[data-site-image-preview="${key}"]`); if (preview) preview.src = event.target.value || "/assets/cms-default-avatar.svg"; } });
    $$('[data-setting-upload]').forEach(input => input.addEventListener("change", () => { const target = settingsForm?.querySelector(`[name="${input.dataset.settingUpload}"]`); if (input.files?.length && target) void uploadFiles(input.files, false, target); }));
    $$('[data-resume-upload]').forEach(input => input.addEventListener("change", () => { if (input.files?.[0]) void uploadResume(input.files[0], input.dataset.resumeUpload); }));
    const search = $("#searchInput");
    if (state.page === "lab") bindLabPage();
    if (search && state.page === "projects") {
      const filterProjects = () => {
        const query = search.value.trim().toLocaleLowerCase("fa");
        const filtered = state.projects.filter(item => (state.projectListFilter === "all" || item.status === state.projectListFilter) && `${item.title_fa || ""} ${item.title_en || ""} ${item.slug || ""} ${item.category_fa || ""} ${item.category_en || ""}`.toLocaleLowerCase("fa").includes(query));
        $("#collectionRows").innerHTML = filtered.length ? filtered.map((item, index) => projectRow(item, index, filtered.length)).join("") : `<tr><td colspan="5" class="collection-empty-cell">موردی با این مشخصات پیدا نشد.</td></tr>`;
        bindRowActions(); bindProjectRowActions();
      };
      search.addEventListener("input", filterProjects);
      $$('[data-project-filter]').forEach(button => button.addEventListener("click", () => { state.projectListFilter = button.dataset.projectFilter; $$("[data-project-filter]").forEach(item => item.classList.toggle("is-active", item === button)); filterProjects(); }));
      bindProjectRowActions();
    } else if (search) {
      const filterArticles = () => { const query = search.value.trim().toLocaleLowerCase("fa"); const filtered = state.articles.filter(item => (state.articleListFilter === "all" || item.status === state.articleListFilter) && `${item.title_fa || ""} ${item.title_en || ""} ${item.slug || ""}`.toLocaleLowerCase("fa").includes(query)); $("#collectionRows").innerHTML = filtered.length ? filtered.map(articleRow).join("") : `<tr><td colspan="5" class="collection-empty-cell">موردی با این مشخصات پیدا نشد.</td></tr>`; bindRowActions(); bindArticleRowActions(); };
      search.addEventListener("input", filterArticles);
      $$('[data-article-filter]').forEach(button => button.addEventListener("click", () => { state.articleListFilter = button.dataset.articleFilter; $$('[data-article-filter]').forEach(item => item.classList.toggle("is-active", item === button)); filterArticles(); }));
      bindArticleRowActions();
    }
    bindRowActions();
    const form = $("#settingsForm"); if (form) form.addEventListener("submit", saveSettings);
    const upload = $("#mediaUpload"); if (upload) upload.addEventListener("change", () => uploadFiles(upload.files));
    const mediaSearch = $("#mediaSearch"); if (mediaSearch) mediaSearch.addEventListener("input", () => { const query = mediaSearch.value.trim().toLowerCase(); $$(".media-card", $("#mediaGrid")).forEach(card => { card.hidden = !card.dataset.mediaName.includes(query); }); });
    const drop = $("#uploadCard"); if (drop) { for (const event of ["dragenter", "dragover"]) drop.addEventListener(event, e => { e.preventDefault(); drop.classList.add("dragging"); }); for (const event of ["dragleave", "drop"]) drop.addEventListener(event, e => { e.preventDefault(); drop.classList.remove("dragging"); if (event === "drop") uploadFiles(e.dataTransfer.files); }); }
    $$('[data-copy]').forEach(el => el.addEventListener("click", async () => { try { await navigator.clipboard.writeText(el.dataset.copy); toast("نشانی تصویر کپی شد."); } catch { toast("کپی نشانی انجام نشد.", true); } }));
    $$('[data-media-delete]').forEach(el => el.addEventListener("click", () => deleteMedia(el.dataset.mediaDelete)));
  }
  function bindLabPage() {
    const filter = () => {
      const query = $("#labSearch").value.trim().toLowerCase();
      const type = state.labTypeFilter, projectStatus = state.labProjectStatusFilter;
      const data = state.labPosts.filter(item => `${item.title} ${item.slug} ${item.short_description}`.toLowerCase().includes(query) && (type === "all" || item.content_type === type) && (projectStatus === "all" || item.project_status === projectStatus) && (state.labListFilter === "all" || item.status === state.labListFilter)).sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
      $("#labCollectionRows").innerHTML = data.length ? data.map(labRow).join("") : '<tr><td colspan="6" class="collection-empty-cell">موردی با این مشخصات پیدا نشد.</td></tr>';
      bindRowActions(); bindLabRowActions();
    };
    ["#labSearch"].forEach(selector => $(selector)?.addEventListener("input", filter));
    $$('[data-lab-filter]').forEach(button => button.addEventListener("click", () => { state.labListFilter = button.dataset.labFilter; $$('[data-lab-filter]').forEach(item => item.classList.toggle("is-active", item === button)); filter(); }));
    $$('[data-lab-option]').forEach(button => button.addEventListener("click", () => {
      const filterName = button.dataset.labOption;
      const stateKey = filterName === "type" ? "labTypeFilter" : "labProjectStatusFilter";
      state[stateKey] = button.dataset.value;
      const menu = button.closest(".lab-filter-menu");
      if (menu) {
        menu.open = false;
        menu.querySelector("summary span").textContent = button.dataset.value === "all" ? menu.querySelector("summary span").dataset.defaultLabel : button.textContent.trim();
        menu.querySelectorAll('[data-lab-option]').forEach(option => option.setAttribute("aria-selected", String(option === button)));
      }
      filter();
    }));
    bindLabRowActions();
  }
  function bindLabRowActions() {
    $$('.lab-filter-menu, .lab-row-actions .row-menu').forEach(menu => { if (menu.dataset.bound) return; menu.dataset.bound = "1"; menu.addEventListener("toggle", () => { if (!menu.open) return; if (menu.matches(".lab-filter-menu")) document.querySelectorAll(".lab-filter-menu[open]").forEach(other => { if (other !== menu) other.open = false; }); requestAnimationFrame(() => { const panel = menu.querySelector(":scope > div"), rect = menu.querySelector("summary").getBoundingClientRect(); if (!panel) return; panel.style.position = "fixed"; panel.style.left = `${Math.max(8, Math.min(rect.left, innerWidth - panel.offsetWidth - 8))}px`; panel.style.top = `${Math.max(8, Math.min(rect.bottom + 5, innerHeight - panel.offsetHeight - 8))}px`; }); }); });
    $$('[data-lab-toggle]').forEach(button => button.addEventListener("click", () => void setLabPublication(button.dataset.labToggle)));
    $$('[data-lab-duplicate]').forEach(button => button.addEventListener("click", () => void duplicateLab(button.dataset.labDuplicate)));
    $$('[data-lab-archive]').forEach(button => button.addEventListener("click", () => void archiveLab(button.dataset.labArchive, button.dataset.archived === "true")));
    const canReorder = state.labListFilter === "all" && !$("#labSearch")?.value.trim() && state.labTypeFilter === "all" && state.labProjectStatusFilter === "all";
    $$('.lab-list-row').forEach(row => { row.dataset.labRow = row.querySelector("[data-lab-order-handle]")?.dataset.labOrderHandle || ""; });
    $$('[data-lab-order-handle]').forEach(handle => {
      if (handle.dataset.bound) return;
      handle.dataset.bound = "1"; handle.draggable = canReorder; handle.title = canReorder ? "برای جابه‌جایی پست بکشید" : "برای جابه‌جایی، فیلترها را روی همه بگذارید";
      handle.addEventListener("dragstart", event => { if (!canReorder) { event.preventDefault(); return; } state.draggedLabId = handle.dataset.labOrderHandle; event.dataTransfer.effectAllowed = "move"; event.dataTransfer.setData("text/plain", state.draggedLabId); handle.closest("tr")?.classList.add("is-dragging"); });
      handle.addEventListener("dragend", () => { state.draggedLabId = ""; $$(".lab-list-row").forEach(row => row.classList.remove("is-dragging", "is-drop-target")); });
      handle.addEventListener("keydown", event => { if (!canReorder || (event.key !== "ArrowUp" && event.key !== "ArrowDown")) return; event.preventDefault(); void moveLab(handle.dataset.labOrderHandle, event.key === "ArrowUp" ? "up" : "down"); });
    });
    $$(".lab-list-row").forEach(row => {
      if (row.dataset.dragBound) return; row.dataset.dragBound = "1";
      row.addEventListener("dragover", event => { if (!state.draggedLabId || row.dataset.labRow === state.draggedLabId) return; event.preventDefault(); row.classList.add("is-drop-target"); });
      row.addEventListener("dragleave", event => { if (!row.contains(event.relatedTarget)) row.classList.remove("is-drop-target"); });
      row.addEventListener("drop", event => { event.preventDefault(); row.classList.remove("is-drop-target"); const sourceId = event.dataTransfer.getData("text/plain") || state.draggedLabId; if (sourceId && sourceId !== row.dataset.labRow) void moveLabTo(sourceId, row.dataset.labRow); });
    });
  }
  async function setLabPublication(id) {
    const item = state.labPosts.find(post => post.id === id); if (!item) return;
    if (item.status === "archived") { toast("برای نمایش پست بایگانی‌شده، ابتدا از منوی بیشتر آن را بازیابی کن.", true); return; }
    const status = item.status === "published" ? "draft" : "published";
    if (status === "draft" && !confirm("این پست از سایت برداشته شود؟ پیش‌نویس آن در پنل می‌ماند.")) return;
    try { await updateRecord("lab_posts", id, { status, published_at: status === "published" ? item.published_at || new Date().toISOString() : item.published_at }); if (status === "draft" && $("#editorDialog").open && $("#editorDialog").dataset.id === id) closeEditor(); await loadData(); render(); toast(status === "published" ? "پست Lab منتشر شد." : "پست از سایت برداشته شد."); }
    catch (error) { toast(error.message, true); }
  }
  async function archiveLab(id, archived = true) { const item = state.labPosts.find(post => post.id === id); if (!item) return; try { await updateRecord("lab_posts", id, { status: archived ? "archived" : "draft" }); await loadData(); render(); toast(archived ? "پست به بایگانی منتقل شد." : "پست از بایگانی بازگردانده شد."); } catch (error) { toast(error.message, true); } }
  async function duplicateLab(id) { const item = state.labPosts.find(post => post.id === id); if (!item) return; const { id: ignoredId, created_at, updated_at, published_at, ...copy } = item; copy.title = `${item.title} — Copy`; copy.slug = `${makeSlug(item.slug || item.title)}-copy-${Date.now().toString(36).slice(-4)}`; copy.status = "draft"; copy.published_at = null; copy.sort_order = Math.max(-1, ...state.labPosts.map(post => post.sort_order ?? 0)) + 1; try { await persist("lab", copy); await loadData(); render(); toast("یک پیش‌نویس کپی شد."); } catch (error) { toast(error.message, true); } }
  async function moveLabTo(id, targetId) {
    const ordered = [...state.labPosts].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
    const from = ordered.findIndex(item => item.id === id), to = ordered.findIndex(item => item.id === targetId); if (from < 0 || to < 0) return;
    const [item] = ordered.splice(from, 1); ordered.splice(to, 0, item);
    try { await Promise.all(ordered.map((post, position) => request(rest("lab_posts", `id=eq.${encodeURIComponent(post.id)}`), { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ sort_order: position }) }))); await loadData(); render(); toast("ترتیب پست‌های Lab به‌روزرسانی شد."); }
    catch (error) { toast(error.message, true); }
  }
  async function moveLab(id, direction) {
    const ordered = [...state.labPosts].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)); const index = ordered.findIndex(item => item.id === id), nextIndex = direction === "up" ? index - 1 : index + 1; if (index < 0 || nextIndex < 0 || nextIndex >= ordered.length) return;
    [ordered[index], ordered[nextIndex]] = [ordered[nextIndex], ordered[index]];
    try { await Promise.all(ordered.map((post, position) => request(rest("lab_posts", `id=eq.${encodeURIComponent(post.id)}`), { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ sort_order: position }) }))); await loadData(); render(); toast("ترتیب پست‌های Lab به‌روزرسانی شد."); }
    catch (error) { toast(error.message, true); }
  }
  function bindRowActions() { $$('[data-edit]').forEach(el => { if (!el.dataset.bound) { el.dataset.bound = "1"; el.addEventListener("click", () => openEditor(el.dataset.type, el.dataset.edit)); } }); $$('[data-delete]').forEach(el => { if (!el.dataset.bound) { el.dataset.bound = "1"; el.addEventListener("click", () => openDeleteConfirmation(el.dataset.type, el.dataset.delete)); } }); }
  function bindProjectRowActions() {
    $$('.row-menu').forEach(menu => { if (menu.dataset.bound) return; menu.dataset.bound = "1"; menu.addEventListener("toggle", () => { if (!menu.open) return; requestAnimationFrame(() => { const panel = menu.querySelector(":scope > div"), rect = menu.querySelector("summary").getBoundingClientRect(); if (!panel) return; panel.style.position = "fixed"; panel.style.left = `${Math.max(8, Math.min(rect.left, innerWidth - panel.offsetWidth - 8))}px`; panel.style.top = `${Math.max(8, Math.min(rect.bottom + 5, innerHeight - panel.offsetHeight - 8))}px`; }); }); });
    $$('[data-project-toggle]').forEach(button => { if (button.dataset.bound) return; button.dataset.bound = "1"; button.addEventListener("click", () => { const project = state.projects.find(item => item.id === button.dataset.projectToggle); if (project) void setProjectStatus(project.id, project.status === "published" ? "draft" : "published"); }); });
    $$('[data-project-duplicate]').forEach(button => { if (button.dataset.bound) return; button.dataset.bound = "1"; button.addEventListener("click", () => void duplicateProject(button.dataset.projectDuplicate)); });
    $$('[data-project-archive]').forEach(button => { if (button.dataset.bound) return; button.dataset.bound = "1"; button.addEventListener("click", () => void archiveProject(button.dataset.projectArchive, button.dataset.archived === "true")); });
    $$('[data-project-move]').forEach(button => { if (button.dataset.bound) return; button.dataset.bound = "1"; button.addEventListener("click", () => void moveProject(button.dataset.projectId, button.dataset.projectMove)); });
    let draggedId = "";
    $$('[data-project-order-handle]').forEach(handle => {
      if (handle.dataset.bound) return;
      handle.dataset.bound = "1";
      handle.addEventListener("dragstart", event => { draggedId = handle.dataset.projectOrderHandle; event.dataTransfer.effectAllowed = "move"; event.dataTransfer.setData("text/plain", draggedId); handle.closest("tr")?.classList.add("is-dragging"); });
      handle.addEventListener("dragend", () => { draggedId = ""; $$(".project-list-row").forEach(row => row.classList.remove("is-dragging", "is-drop-target")); });
      handle.addEventListener("keydown", event => { if (event.key === "ArrowUp" || event.key === "ArrowDown") { event.preventDefault(); void moveProject(handle.dataset.projectOrderHandle, event.key === "ArrowUp" ? "up" : "down"); } });
    });
    $$(".project-list-row").forEach(row => {
      if (row.dataset.dragBound) return;
      row.dataset.dragBound = "1";
      row.addEventListener("dragover", event => { if (!draggedId || row.dataset.projectRow === draggedId) return; event.preventDefault(); row.classList.add("is-drop-target"); });
      row.addEventListener("dragleave", event => { if (!row.contains(event.relatedTarget)) row.classList.remove("is-drop-target"); });
      row.addEventListener("drop", event => { event.preventDefault(); row.classList.remove("is-drop-target"); const sourceId = event.dataTransfer.getData("text/plain") || draggedId; if (sourceId && sourceId !== row.dataset.projectRow) void moveProjectTo(sourceId, row.dataset.projectRow); });
    });
  }
  function bindArticleRowActions() {
    $$('.article-row-actions .row-menu').forEach(menu => { if (menu.dataset.bound) return; menu.dataset.bound = "1"; menu.addEventListener("toggle", () => { if (!menu.open) return; requestAnimationFrame(() => { const panel = menu.querySelector(":scope > div"), rect = menu.querySelector("summary").getBoundingClientRect(); if (!panel) return; panel.style.position = "fixed"; panel.style.left = `${Math.max(8, Math.min(rect.left, innerWidth - panel.offsetWidth - 8))}px`; panel.style.top = `${Math.max(8, Math.min(rect.bottom + 5, innerHeight - panel.offsetHeight - 8))}px`; }); }); });
    $$('[data-article-toggle]').forEach(button => { if (button.dataset.bound) return; button.dataset.bound = "1"; button.addEventListener("click", () => { const article = state.articles.find(item => item.id === button.dataset.articleToggle); if (article) void setArticleStatus(article.id, article.status === "published" ? "hidden" : "published"); }); });
    $$('[data-article-duplicate]').forEach(button => { if (button.dataset.bound) return; button.dataset.bound = "1"; button.addEventListener("click", () => void duplicateArticle(button.dataset.articleDuplicate)); });
    $$('[data-article-archive]').forEach(button => { if (button.dataset.bound) return; button.dataset.bound = "1"; button.addEventListener("click", () => void archiveArticle(button.dataset.articleArchive, button.dataset.archived === "true")); });
  }
  async function setArticleStatus(id, status) {
    const article = state.articles.find(item => item.id === id); if (!article) return;
    try { await updateRecord("articles", id, { status, published_at: status === "published" ? new Date().toISOString() : article.published_at || null }); await loadData(); render(); toast(status === "published" ? "مقاله منتشر شد." : "مقاله از سایت مخفی شد."); }
    catch (error) { toast(error.message, true); }
  }
  async function duplicateArticle(id) {
    const source = state.articles.find(item => item.id === id); if (!source) return;
    const { id: _id, created_at: _created, updated_at: _updated, ...copy } = source;
    copy.title_en = `${source.title_en || source.title_fa || "Article"} — Copy`; copy.slug = `${makeSlug(source.slug || source.title_en || source.title_fa || "article")}-copy-${Date.now().toString(36).slice(-4)}`; copy.status = "draft"; copy.published_at = null;
    try { await persist("article", copy); await loadData(); render(); toast("کپی مقاله به‌صورت پیش‌نویس ساخته شد."); }
    catch (error) { toast(error.message, true); }
  }
  async function archiveArticle(id, archived = true) { await setArticleStatus(id, archived ? "archived" : "draft"); }
  async function moveProjectTo(id, targetId) {
    const ordered = [...state.projects].sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
    const from = ordered.findIndex(item => item.id === id), to = ordered.findIndex(item => item.id === targetId);
    if (from < 0 || to < 0) return;
    const [item] = ordered.splice(from, 1); ordered.splice(to, 0, item);
    try {
      await Promise.all(ordered.map((project, position) => request(rest("projects", `id=eq.${encodeURIComponent(project.id)}`), { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ sort_order: position }) })));
      await loadData(); render(); toast("ترتیب پروژه‌ها به‌روزرسانی شد.");
    } catch (error) { toast(error.message, true); }
  }
  async function moveProject(id, direction) {
    const ordered = [...state.projects].sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
    const index = ordered.findIndex(item => item.id === id), nextIndex = direction === "up" ? index - 1 : index + 1;
    if (index < 0 || nextIndex < 0 || nextIndex >= ordered.length) return;
    [ordered[index], ordered[nextIndex]] = [ordered[nextIndex], ordered[index]];
    try {
      await Promise.all(ordered.map((item, position) => request(rest("projects", `id=eq.${encodeURIComponent(item.id)}`), { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ sort_order: position }) })));
      await loadData(); render(); toast("ترتیب پروژه‌ها به‌روزرسانی شد.");
    } catch (error) { toast(error.message, true); }
  }
  function navigate(page) { state.page = page; if (page === "settings") state.settingsTab = "profile"; $("#sidebar").classList.remove("open"); $(".mobile-backdrop")?.remove(); render(); }
  function field(label, name, value = "", type = "text", opts = {}) { const full = opts.full ? " full" : ""; const hint = opts.hint ? `<small class="field-hint">${opts.hint}</small>` : ""; if (type === "status") return `<div class="field${full}"><label>${label}</label><select class="field-control" name="status"><option value="draft" ${value !== "published" ? "selected" : ""}>پیش‌نویس</option><option value="published" ${value === "published" ? "selected" : ""}>منتشرشده</option></select>${hint}</div>`; if (type === "textarea") return `<div class="field${full}"><label for="f-${name}">${label}</label><textarea id="f-${name}" name="${name}" rows="${opts.rows || 3}" ${opts.required ? "required" : ""}>${esc(value)}</textarea>${hint}</div>`; return `<div class="field${full}"><label for="f-${name}">${label}</label><input id="f-${name}" name="${name}" type="${type}" value="${esc(value)}" ${opts.required ? "required" : ""} ${opts.dir ? `dir="${opts.dir}"` : ""}>${hint}</div>`; }
  function toLocalDateTime(value) { const date = value ? new Date(value) : new Date(); date.setMinutes(date.getMinutes() - date.getTimezoneOffset()); return date.toISOString().slice(0, 16); }
  function openEditor(kind, id = "") {
    if (kind === "lab") { openLabEditor(id); return; }
    $("#editorFooter").innerHTML = '<button class="button button-quiet" type="button" data-close-editor>انصراف</button><button class="button button-primary" id="saveButton" value="save">ذخیره تغییرات</button>';
    $("#editorFooter [data-close-editor]")?.addEventListener("click", closeEditor);
    const isProject = kind === "project" || kind === "projects", type = isProject ? "project" : "article", collection = isProject ? state.projects : state.articles, item = collection.find(row => row.id === id) || {};
    state.projectEditorBaseline = null; state.projectEditorReturnPage = state.page;
    $("#editorEyebrow").textContent = isProject ? "پروژه‌های پورتفولیو" : "انتشارات"; $("#editorTitle").textContent = `${id ? "ویرایش" : "افزودن"} ${isProject ? "پروژه" : "مقاله"}`;
    const dialog = $("#editorDialog"); dialog.dataset.kind = type; dialog.dataset.id = id; dialog.classList.toggle("is-project-editor", isProject || type === "article"); dialog.classList.remove("is-project-chooser", "is-lab-editor");
    if (isProject) {
      if (!id) { openProjectChooser(); return; }
      const project = { ...item, content_sections: window.CMSProjectEditor.normalize(item) };
      mountProjectEditor(project);
      openProjectPage();
      return;
    }
    if (type === "article") {
      const article = { ...item, status: item.status || "draft", article_type: item.article_type || "Article", article_images: asArray(item.article_images) };
      mountArticleEditor(article);
      openProjectPage();
      return;
    }
    const articleImages = asArray(item.article_images).map(image => typeof image === "string" ? { src: image } : image).filter(image => image?.src && image.src !== item.cover_url);
    const imageLines = articleImages.map(image => `${image.src || ""}${image.alt ? ` | ${image.alt}` : ""}`).filter(Boolean).join("\n");
    const readingTime = item.reading_time || Math.max(1, Math.ceil(String(item.body_en || "").trim().split(/\s+/).filter(Boolean).length / 200));
    const coverUrl = item.cover_url || "";
    const coverField = `<div class="field full article-cover-field"><label for="articleCoverUrl">تصویر کاور پست</label><div class="article-cover-controls"><input id="articleCoverUrl" name="cover_url" type="url" value="${esc(coverUrl)}" dir="ltr" placeholder="https://…" data-article-cover-url><label class="button button-quiet button-small" for="articleCoverUpload">↑ آپلود کاور</label><input id="articleCoverUpload" type="file" accept="image/jpeg,image/png,image/webp" hidden></div><small class="field-hint">این تصویر فقط برای کارت پست استفاده می‌شود و جدا از اسلایدهاست.</small><img class="article-cover-preview" src="${esc(coverUrl)}" alt="پیش‌نمایش کاور" data-article-cover-preview ${coverUrl ? "" : "hidden"}></div>`;
    const slidesField = `<div class="field full article-slides-field"><label for="articleImageUrls">اسلایدهای پست · هر نشانی در یک خط</label><textarea id="articleImageUrls" name="article_image_urls" rows="4" dir="ltr" placeholder="https://…">${esc(imageLines)}</textarea><div class="article-image-upload"><label class="button button-quiet button-small" for="articleImageUpload">↑ آپلود اسلایدها</label><input id="articleImageUpload" type="file" accept="image/jpeg,image/png,image/webp" multiple hidden><small class="field-hint">اسلایدها فقط داخل پست نمایش داده می‌شوند؛ نسبت تصویرشان می‌تواند با کاور متفاوت باشد.</small></div></div>`;
    const articleFields = [field("نوع", "article_type", item.article_type || "Article", "text", { hint: "مثلاً Article، Note یا Reflection؛ این عنوان در جزئیات پست نمایش داده می‌شود." }), field("زمان مطالعه · دقیقه", "reading_time", readingTime, "number", { required: true, hint: "زمان خواندن پست را به دقیقه وارد کن." }), field("عنوان", "title_en", item.title_en, "text", { full: true, required: true }), field("زیرعنوان", "excerpt_en", item.excerpt_en, "textarea", { full: true, rows: 2 }), coverField, slidesField, field("متن اصلی", "body_en", item.body_en, "textarea", { full: true, rows: 8 }), `${field("تاریخ انتشار", "published_at_input", toLocalDateTime(item.published_at), "datetime-local", { full: true, required: true, hint: "تاریخ اصلی انتشار را انتخاب کن." })}`];
    const projectFields = [field("عنوان فارسی", "title_fa", item.title_fa, "text", { required: true }), field("عنوان انگلیسی", "title_en", item.title_en), field("نشانی (slug)", "slug", item.slug, "text", { required: true, dir: "ltr", hint: "برای آدرس صفحه استفاده می‌شود؛ انگلیسی و بدون فاصله." }), field("دسته‌بندی (فارسی)", "category_fa", item.category_fa), field("دسته‌بندی (انگلیسی)", "category_en", item.category_en), field("سال", "year", item.year || new Date().getFullYear(), "number"), field("خلاصه فارسی", "summary_fa", item.summary_fa, "textarea", { full: true }), field("خلاصه انگلیسی", "summary_en", item.summary_en, "textarea", { full: true }), field("کاور پروژه", "cover_url", item.cover_url, "url", { full: true, dir: "ltr", hint: "از کتابخانهٔ رسانه‌ها یک نشانی تصویر وارد کنید." }), ...["overview", "solution", "results"].flatMap(section => [field(`${section === "overview" ? "معرفی" : section === "solution" ? "راه‌حل" : "نتایج"} · فارسی`, `${section}_fa`, item[`${section}_fa`], "textarea", { full: true, rows: 3 }), field(`${section === "overview" ? "Overview" : section === "solution" ? "Solution" : "Results"} · English`, `${section}_en`, item[`${section}_en`], "textarea", { full: true, rows: 3 }), field(`اسلایدهای تصویر بخش ${section === "overview" ? "معرفی" : section === "solution" ? "راه‌حل" : "نتایج"}`, `images_${section}`, (item[`${section}_images`] || []).map(image => image.src || image).join("\n"), "textarea", { full: true, rows: 2, hint: "نشانی هر تصویر را در یک خط بگذار؛ تصاویر در سایت به شکل اسلاید نمایش داده می‌شوند." })])];
    const fields = [...(isProject ? projectFields : [...articleFields, field("نشانی (slug)", "slug", item.slug, "text", { required: true, full: true, dir: "ltr", hint: "برای آدرس صفحه استفاده می‌شود؛ انگلیسی و بدون فاصله." })]), field("وضعیت انتشار", "status", item.status || "draft", "status")];
    $("#editorFields").innerHTML = `<div class="form-grid">${fields.join("")}</div>`;
    const slugInput = $("[name=slug]", $("#editorFields")), titleFa = $("[name=title_fa]", $("#editorFields")), titleEn = $("[name=title_en]", $("#editorFields")); const syncSlug = () => { if (!id && slugInput && !slugInput.dataset.touched) slugInput.value = makeSlug(titleEn?.value || titleFa?.value || ""); }; titleFa?.addEventListener("input", syncSlug); titleEn?.addEventListener("input", syncSlug); slugInput?.addEventListener("input", () => { slugInput.dataset.touched = "1"; });
    dialog.dataset.kind = type; dialog.dataset.id = id; dialog.showModal();
  }
  function setLabFooter(post = {}) {
    const footer = $("#editorFooter");
    footer.innerHTML = `<span class="field-hint lab-save-state">${post.status === "published" ? "این پست در سایت منتشر شده است." : "تغییرات تا انتشار در سایت نمایش داده نمی‌شوند."}</span><div><button class="button button-quiet" type="button" data-close-editor>انصراف</button>${post.id && post.status === "published" ? '<button class="button button-quiet" type="button" id="labUnpublish">برداشتن از سایت</button>' : ""}<button class="button button-quiet" type="button" id="labSaveDraft">ذخیرهٔ پیش‌نویس</button><button class="button button-primary" type="button" id="labPublish">انتشار در سایت</button></div>`;
    footer.querySelector("[data-close-editor]").addEventListener("click", closeEditor);
  }
  function openLabEditor(id = "", initial = null) {
    const dialog = $("#editorDialog"), post = initial || state.labPosts.find(item => item.id === id) || { content_type: "seed", project_status: "seed", status: "draft" };
    dialog.dataset.kind = "lab"; dialog.dataset.id = post.id || ""; dialog.classList.remove("is-project-editor", "is-project-chooser"); dialog.classList.add("is-lab-editor");
    $("#editorEyebrow").textContent = "Lab · ایده‌ها و آزمایش‌ها"; $("#editorTitle").textContent = post.id ? "ویرایش پست Lab" : "پست Lab تازه";
    setLabFooter(post);
    if (!id && !initial) {
      dialog.dataset.labChooser = "1"; $("#editorTitle").textContent = "از چه نوع محتوایی شروع می‌کنی؟";
      $("#editorFields").innerHTML = window.CMSLabEditor.renderChooser();
      state.projectEditorController?.abort(); state.projectEditorController = new AbortController();
      $("#editorFields").addEventListener("click", event => { const choice = event.target.closest("[data-lab-template]"); if (!choice) return; const selected = window.CMSLabEditor.fromTemplate(choice.dataset.labTemplate); dialog.dataset.labChooser = ""; $("#editorTitle").textContent = "پست Lab تازه"; mountLabEditor(selected); }, { signal: state.projectEditorController.signal });
    } else { dialog.dataset.labChooser = ""; mountLabEditor(post); }
    dialog.showModal();
  }
  function mountLabEditor(post) {
    state.projectEditorController?.abort(); state.projectEditorController = new AbortController(); const signal = state.projectEditorController.signal;
    const form = $("#editorForm"); form.classList.remove("is-project-form"); $("#editorFields").innerHTML = window.CMSLabEditor.render(post);
    const fields = $("#editorFields"), title = $('[data-lab-field="title"]', fields), slug = $('[data-lab-field="slug"]', fields);
    title.required = true; slug.required = true;
    const syncSlug = () => { if (!post.id && !slug.dataset.touched) slug.value = makeSlug(title.value); }; title.addEventListener("input", syncSlug); slug.addEventListener("input", () => { slug.dataset.touched = "1"; });
    const updatePreview = () => window.CMSLabEditor.preview(form);
    $("#labPreviewFrame")?.addEventListener("load", updatePreview, { signal });
    fields.addEventListener("input", updatePreview, { signal }); fields.addEventListener("change", event => {
      if (event.target.matches(".lab-cover-upload,.lab-thumb-upload,.lab-image-upload") && event.target.files?.length) void uploadFiles(event.target.files, false, fields.querySelector(`[data-lab-field="${event.target.matches(".lab-cover-upload") ? "cover_image" : event.target.matches(".lab-thumb-upload") ? "thumbnail_image" : "images"}"]`));
      if (event.target.matches("[data-lab-section-type]")) { const current = window.CMSLabEditor.read(form); const index = Number(event.target.closest(".lab-section-card").dataset.labSection); current.sections[index] = { type: event.target.value, title: current.sections[index].title || "", intro: current.sections[index].intro || "" }; mountLabEditor({ ...post, ...current }); return; }
      if (event.target.id === "labTemplateSelect" && event.target.value) { const current = window.CMSLabEditor.read(form); current.sections = event.target.value === "blank" ? [] : window.CMSLabEditor.fromTemplate(event.target.value).sections; if (event.target.value !== "blank") current.content_type = event.target.value; mountLabEditor({ ...post, ...current }); }
      updatePreview();
    }, { signal });
    fields.addEventListener("click", async event => {
      const pick = event.target.closest("[data-lab-pick]"); if (pick) { state.labMediaTarget = pick.dataset.labPick; await showProjectMediaPicker(state.labMediaTarget); }
      const select = event.target.closest("[data-select-media]"); if (select) { const target = state.labMediaTarget === "images" ? fields.querySelector('[data-lab-field="images"]') : fields.querySelector(`[data-lab-field="${CSS.escape(state.labMediaTarget)}"]`); if (target) { target.value = target.multiple ? `${target.value}\n${select.dataset.selectMedia}` : select.dataset.selectMedia; target.dispatchEvent(new Event("input", { bubbles: true })); } $("#projectMediaPicker").hidden = true; }
      if (event.target.closest("[data-close-media-picker]")) $("#projectMediaPicker").hidden = true;
      if (event.target.id === "projectMediaSearch") renderProjectMediaChoices();
      if (event.target.closest("[data-lab-add-section]")) { const current = window.CMSLabEditor.read(form); current.sections.push({ type: $("#labAddSectionType").value, title: "", intro: "", body: "" }); mountLabEditor({ ...post, ...current }); }
      const remove = event.target.closest("[data-lab-section-remove]"); if (remove) { const current = window.CMSLabEditor.read(form); current.sections.splice(Number(remove.dataset.labSectionRemove), 1); mountLabEditor({ ...post, ...current }); }
      const hide = event.target.closest("[data-lab-section-hide]"); if (hide) { const current = window.CMSLabEditor.read(form); const section = current.sections[Number(hide.dataset.labSectionHide)]; section.hidden = !section.hidden; mountLabEditor({ ...post, ...current }); }
      const preview = event.target.closest("[data-lab-preview-refresh]"); if (preview) updatePreview();
    }, { signal });
    const list = $("#labSectionList"); let dragged = null;
    list?.addEventListener("dragstart", event => { dragged = event.target.closest(".lab-section-card"); if (dragged) event.dataTransfer.effectAllowed = "move"; }, { signal });
    list?.addEventListener("dragover", event => { const target = event.target.closest(".lab-section-card"); if (!target || !dragged || target === dragged) return; event.preventDefault(); const rect = target.getBoundingClientRect(); list.insertBefore(dragged, event.clientY < rect.top + rect.height / 2 ? target : target.nextSibling); }, { signal });
    list?.addEventListener("drop", event => { event.preventDefault(); const current = window.CMSLabEditor.read(form); mountLabEditor({ ...post, ...current }); }, { signal });
    $("#labSaveDraft").onclick = () => void saveLabPost("draft"); $("#labPublish").onclick = () => void saveLabPost("published"); $("#labUnpublish")?.addEventListener("click", () => void setLabPublication(post.id)); updatePreview();
  }
  async function saveLabPost(status) {
    const form = $("#editorForm"), id = $("#editorDialog").dataset.id || ""; if (!form.reportValidity()) return;
    const buttons = [$("#labSaveDraft"), $("#labPublish")].filter(Boolean); buttons.forEach(button => button.disabled = true);
    try {
      const payload = window.CMSLabEditor.read(form); payload.status = status; payload.slug = makeSlug(payload.slug || payload.title);
      if (!payload.slug) throw new Error("عنوان یا نشانی پست را وارد کن.");
      const duplicate = await rows("lab_posts", `select=id&slug=eq.${encodeURIComponent(payload.slug)}&limit=1`); if (duplicate.some(row => row.id !== id)) throw new Error("این نشانی قبلاً استفاده شده است.");
      payload.sort_order = id ? state.labPosts.find(item => item.id === id)?.sort_order ?? 0 : Math.max(-1, ...state.labPosts.map(item => item.sort_order ?? 0)) + 1;
      payload.published_at = status === "published" ? state.labPosts.find(item => item.id === id)?.published_at || new Date().toISOString() : state.labPosts.find(item => item.id === id)?.published_at || null;
      await persist("lab", payload, id); closeEditor(); toast(status === "published" ? "پست Lab منتشر شد." : "پیش‌نویس ذخیره شد."); await loadData(); render();
    } catch (error) { toast(error.message, true); } finally { buttons.forEach(button => button.disabled = false); }
  }
  function openProjectChooser() {
    const dialog = $("#editorDialog"); dialog.dataset.kind = "project"; dialog.dataset.id = "";
    state.projectEditorBaseline = null;
    $("#editorEyebrow").textContent = "پروژهٔ تازه"; $("#editorTitle").textContent = "داستان بعدی پورتفولیو را بساز";
    $("#editorFields").innerHTML = window.CMSProjectEditor.renderChooser();
    dialog.classList.add("is-project-editor", "is-project-chooser");
    state.projectEditorController?.abort(); state.projectEditorController = new AbortController();
    $("#editorFields").addEventListener("click", event => {
      if (event.target.closest("[data-close-project-chooser]")) { closeEditor(); return; }
      const card = event.target.closest("[data-choose-template]"); if (!card) return;
      const project = { status: "draft", year: new Date().getFullYear(), content_sections: window.CMSProjectEditor.fromTemplate(card.dataset.chooseTemplate) };
      dialog.close();
      setTimeout(() => {
        dialog.dataset.kind = "project"; dialog.dataset.id = "";
        $("#editorEyebrow").textContent = "ویرایشگر پروژه"; $("#editorTitle").textContent = "افزودن پروژه";
        dialog.classList.add("is-project-editor"); dialog.classList.remove("is-project-chooser");
        $("#editorFields").innerHTML = window.CMSProjectEditor.render(project); mountProjectEditor(project); openProjectPage();
      }, 0);
    }, { signal: state.projectEditorController.signal });
    if (!dialog.open) dialog.showModal();
  }
  $("#editorDialog").addEventListener("click", event => { if (event.target === $("#editorDialog") && !event.currentTarget.classList.contains("is-project-editor")) closeEditor(); });
  $("#editorDialog").addEventListener("close", () => { document.body.classList.remove("project-editor-page-open"); $("#editorDialog").classList.remove("is-project-editor", "is-project-chooser", "is-lab-editor"); state.projectEditorController?.abort(); state.projectEditorController = null; resetEditorFooter(); });
  $("#confirmDeleteButton").addEventListener("click", () => { const dialog = $("#deleteConfirmDialog"); if (!dialog.dataset.id || !dialog.dataset.type) return; void deleteItem(dialog.dataset.type, dialog.dataset.id); });
  $("#cancelDeleteButton").addEventListener("click", () => $("#deleteConfirmDialog").close());
  $("#deleteConfirmDialog").addEventListener("click", event => { if (event.target === $("#deleteConfirmDialog")) $("#deleteConfirmDialog").close(); });
  $$('[data-close-editor]').forEach(button => button.addEventListener("click", closeEditor));
  $("#editorForm").addEventListener("submit", async event => {
    if (["project", "lab", "article"].includes($("#editorDialog").dataset.kind)) { event.preventDefault(); return; }
    if (event.submitter?.value !== "save") return;
    event.preventDefault(); const form = new FormData(event.currentTarget), kind = $("#editorDialog").dataset.kind, id = $("#editorDialog").dataset.id; const payload = Object.fromEntries(form.entries());
    if (kind === "project") { payload.year = payload.year ? Number(payload.year) : null; for (const section of ["overview", "solution", "results"]) { payload[`${section}_images`] = (payload[`images_${section}`] || "").split("\n").map(src => src.trim()).filter(Boolean).map(src => ({ src })); delete payload[`images_${section}`]; } }
    if (kind === "article") { const existing = state.articles.find(item => item.id === id) || {}; payload.title_fa = existing.title_fa || ""; payload.excerpt_fa = existing.excerpt_fa || ""; payload.body_fa = existing.body_fa || ""; payload.article_images = (payload.article_image_urls || "").split(/\r?\n/).map(line => line.trim()).filter(Boolean).map(line => { const [src, ...alt] = line.split("|"); return { src: src.trim(), alt: alt.join("|").trim() }; }).filter(image => image.src && image.src !== payload.cover_url); payload.reading_time = Number(payload.reading_time) || 1; payload.published_at = new Date(payload.published_at_input).toISOString(); delete payload.article_image_urls; delete payload.published_at_input; }
    if (payload.status === "published" && kind === "project" && !id) payload.published_at = new Date().toISOString(); if (payload.status === "published" && kind === "project" && id) payload.published_at = state.projects.find(x => x.id === id)?.published_at || new Date().toISOString(); if (payload.status === "draft") payload.published_at = null;
    const button = $("#saveButton"); button.disabled = true; button.textContent = "در حال ذخیره…";
    try { await persist(kind, payload, id); $("#editorDialog").close(); toast("تغییرات ذخیره شد."); await loadData(); render(); } catch (error) { toast(error.message, true); } finally { button.disabled = false; button.textContent = "ذخیره تغییرات"; }
  });
  $("#editorForm").addEventListener("change", event => { if (event.target.id === "articleImageUpload" && event.target.files?.length) void uploadFiles(event.target.files, false, $("#articleImageUrls")); if (event.target.id === "articleCoverUpload" && event.target.files?.length) void uploadFiles(event.target.files, false, $("#articleCoverUrl")); });
  $("#editorForm").addEventListener("input", event => { if (event.target.matches("[data-article-cover-url]")) { const preview = $("[data-article-cover-preview]"); preview.src = event.target.value; preview.hidden = !event.target.value; } });
  function openDeleteConfirmation(type, id) {
    const dialog = $("#deleteConfirmDialog");
    const collections = { project: [state.projects, "پروژه"], articles: [state.articles, "مقاله"], lab: [state.labPosts, "ایده"] };
    const [items, sectionName] = collections[type] || collections.articles;
    const item = items.find(entry => entry.id === id);
    if (!item) { toast("محتوای موردنظر پیدا نشد؛ فهرست را تازه‌سازی کن.", true); return; }
    const title = item.title_en || item.title || item.title_fa || item.slug || "بدون عنوان";
    dialog.dataset.type = type; dialog.dataset.id = id;
    $("#deleteConfirmTitle").textContent = `مطمئنی می‌خوای ${sectionName} «${title}» رو حذف کنی؟`;
    $("#deleteConfirmError").textContent = "";
    $("#confirmDeleteButton").textContent = `حذف ${sectionName}`;
    $("#confirmDeleteButton").disabled = false;
    dialog.showModal();
  }
  async function deleteItem(type, id) {
    const button = $("#confirmDeleteButton"), errorMessage = $("#deleteConfirmError");
    const sectionName = type === "project" ? "پروژه" : type === "lab" ? "ایده" : "مقاله";
    button.disabled = true; button.textContent = "در حال حذف…"; errorMessage.textContent = "";
    try {
      await removeRecord(type, id);
      $("#deleteConfirmDialog").close();
      toast(`${sectionName} حذف شد.`);
      await loadData(); render();
    } catch (error) {
      errorMessage.textContent = error.message;
      button.disabled = false; button.textContent = `حذف ${sectionName}`;
    }
  }
  async function saveSettings(event) {
    event.preventDefault(); const form = event.currentTarget; const data = Object.fromEntries(new FormData(form).entries());
    const groupKeys = { "profile-skills": "profile_skills", "profile-experience": "profile_experience", "profile-education": "profile_education", "profile-courses": "profile_courses" };
    for (const [group, key] of Object.entries(groupKeys)) {
      const section = form.querySelector(`[data-profile-group="${group}"]`); if (!section) continue;
      data[key] = JSON.stringify([...section.querySelectorAll(".profile-repeat-row")].map(row => Object.fromEntries([...row.querySelectorAll("[data-profile-field]")].map(field => [field.dataset.profileField, field.value.trim()]))).filter(row => Object.values(row).some(Boolean)));
    }
    const button = form.querySelector('[type="submit"]'); if (button) button.disabled = true;
    try {
      const content = { ...state.homeContent, cmsSettings: { ...(state.homeContent.cmsSettings || {}), ...data } };
      await request(rest("site_settings", "on_conflict=id"), { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify({ id: "home", content, updated_by: state.user?.id || null }) });
      state.homeContent = content; Object.assign(state.settings, data); toast("تنظیمات سایت ذخیره شد.");
    }
    catch (error) { toast(error.message, true); }
    finally { if (button) button.disabled = false; }
  }
  async function loadMedia() {
    state.projectMediaBucketMissing = false;
    try { const files = await request("/storage/v1/object/list/project-media", { method: "POST", body: JSON.stringify({ prefix: "", limit: 100, offset: 0, sortBy: { column: "created_at", order: "desc" } }) }); state.media = (files || []).filter(x => x.name).map(x => ({ name: x.name, url: `${base}/storage/v1/object/public/project-media/${x.name}` })); } catch (error) { state.media = []; state.projectMediaBucketMissing = true; console.warn("Media library:", error.message); }
  }
  async function uploadFiles(fileList, keepPickerOpen = false, target = null) {
    const allowedTypes = ["image/jpeg", "image/png", "image/webp"]; const files = [...fileList].filter(file => allowedTypes.includes(file.type)); if (!files.length) { toast("فرمت‌های مجاز: JPG، PNG و WebP.", true); return; }
    const uploaded = [];
    for (const file of files) {
      if (file.size > 12 * 1024 * 1024) { toast(`حجم «${file.name}» بیشتر از ۱۲ مگابایت است.`, true); continue; }
      const safeName = file.name.normalize("NFKD").replace(/\.[^.]+$/, "").replace(/[^\w.-]+/g, "-").replace(/^-+|-+$/g, "") || "image";
      try {
        const webp = await toWebP(file);
        const path = `${Date.now()}-${globalThis.crypto?.randomUUID?.() || Math.random().toString(36).slice(2, 9)}-${safeName}.webp`;
        await request(`/storage/v1/object/project-media/${encodeURIComponent(path)}`, { method: "POST", headers: { "Content-Type": "image/webp", "x-upsert": "false" }, body: webp });
        uploaded.push(`${base}/storage/v1/object/public/project-media/${encodeURIComponent(path)}`);
        toast(`تصویر «${file.name}» به WebP تبدیل و آپلود شد.`);
      } catch (error) { toast(`«${file.name}»: ${error.message}`, true); }
    }
    await loadMedia();
    if (target && uploaded.length) { target.value = target.dataset.projectField === "images" || target.dataset.articleField === "article_images_text" ? [target.value, ...uploaded].filter(Boolean).join("\n") : uploaded.at(-1); target.dispatchEvent(new Event("input", { bubbles: true })); }
    else if (keepPickerOpen && !$("#projectMediaPicker")?.hidden) renderProjectMediaChoices(); else render();
  }
  async function toWebP(file) {
    let bitmap;
    try { bitmap = await createImageBitmap(file); }
    catch { throw new Error("مرورگر نتوانست این تصویر را باز کند."); }
    try {
      const canvas = document.createElement("canvas");
      canvas.width = bitmap.width; canvas.height = bitmap.height;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("تبدیل تصویر در این مرورگر پشتیبانی نمی‌شود.");
      context.drawImage(bitmap, 0, 0);
      const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/webp", 0.82));
      if (!blob || blob.type !== "image/webp") throw new Error("تبدیل به WebP در این مرورگر پشتیبانی نمی‌شود.");
      return blob;
    } finally { bitmap.close(); }
  }
  async function uploadResume(file, key) {
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) { toast("فقط فایل PDF برای رزومه پذیرفته می‌شود.", true); return; }
    if (file.size > 15 * 1024 * 1024) { toast("حجم رزومه نباید بیشتر از ۱۵ مگابایت باشد.", true); return; }
    const safeName = file.name.normalize("NFKD").replace(/[^\w.-]+/g, "-").replace(/^-+|-+$/g, "") || "resume.pdf"; const path = `${Date.now()}-${safeName}`;
    try {
      await request(`/storage/v1/object/project-media/${encodeURIComponent(path)}`, { method: "POST", headers: { "Content-Type": "application/pdf", "x-upsert": "false" }, body: file });
      const field = $(`#settingsForm [name="${key}"]`); if (field) field.value = `${base}/storage/v1/object/public/project-media/${encodeURIComponent(path)}`;
      toast("فایل رزومه بارگذاری شد؛ برای ثبت نهایی «ذخیره تغییرات» را بزن.");
    } catch (error) { toast(error.message, true); }
  }
  async function deleteMedia(name) { if (!confirm("این تصویر از کتابخانه رسانه حذف شود؟")) return; try { await request("/storage/v1/object/project-media", { method: "DELETE", body: JSON.stringify({ prefixes: [name] }) }); toast("تصویر حذف شد."); await loadMedia(); render(); } catch (error) { toast(error.message, true); } }
  async function loadData() {
    setConnection("در حال همگام‌سازی");
    state.articlesNeedMigration = false; state.labNeedsMigration = false;
    const results = await Promise.all([rows("projects", "select=id,slug,title,category,year,description,hero,facts,sections,external_url,seo,status,featured,sort_order,published_at,created_at,updated_at&order=sort_order.asc,updated_at.desc"), rows("articles", "select=id,title_fa,title_en,slug,excerpt_fa,excerpt_en,body_fa,body_en,article_type,reading_time,article_images,cover_url,status,published_at,created_at,updated_at&order=updated_at.desc").catch(error => { state.articlesNeedMigration = true; console.warn("Articles CMS schema is not ready:", error.message); return []; }), rows("lab_posts", "select=*&order=sort_order.asc,updated_at.desc").catch(error => { state.labNeedsMigration = true; console.warn("Lab CMS schema is not ready:", error.message); return []; }), rows("site_settings", "select=id,content&id=eq.home"), loadMedia()]);
    state.projects = (results[0] || []).map(editorProject); state.articles = results[1] || []; state.labPosts = results[2] || []; state.homeContent = results[3]?.find(row => row.id === "home")?.content || {}; state.settings = state.homeContent.cmsSettings || {};
    const missing = [state.articlesNeedMigration && "مقاله‌ها", state.labNeedsMigration && "Lab", state.projectMediaBucketMissing && "کتابخانه رسانه"].filter(Boolean);
    setConnection(config.demo ? "دموی محلی" : missing.length ? `نیاز به migration: ${missing.join("، ")}` : "همگام‌سازی شد", config.demo || !missing.length);
  }
  function showAuth() { $("#authScreen").hidden = false; $("#sitePickerScreen").hidden = true; $("#setupScreen").hidden = true; $(".app-shell").style.visibility = "hidden"; }
  function showPortfolioPicker() {
    $("#authScreen").hidden = true; $("#setupScreen").hidden = true; $(".app-shell").style.visibility = "hidden";
    const user = state.user?.email || "مدیر"; $("#pickerUserEmail").textContent = user;
    $("#portfolioChoices").innerHTML = window.CMSDemoAPI.sites().map(site => `<button class="portfolio-choice" type="button" data-site-id="${esc(site.id)}"><span class="portfolio-choice-mark">${esc(site.initials)}</span><span class="portfolio-choice-copy"><strong>${esc(site.name)}</strong><small>${esc(site.domain)} · ${esc(site.description)}</small></span><span class="portfolio-choice-arrow">←</span></button>`).join("");
    $("#sitePickerScreen").hidden = false;
  }
  async function openPortfolio(siteId) {
    try { const site = window.CMSDemoAPI.selectSite(siteId); await loadData(); $("#activePortfolioLabel").textContent = site.name; showApp(); render(); }
    catch (error) { toast(error.message, true); }
  }
  function showSetup() { $("#setupScreen").hidden = false; $("#authScreen").hidden = true; $(".app-shell").style.visibility = "hidden"; }
  function showApp() { $("#setupScreen").hidden = true; $("#authScreen").hidden = true; $("#sitePickerScreen").hidden = true; $(".app-shell").style.visibility = "visible"; $("#userEmail").textContent = state.user?.email || "مدیر سایت"; $("#topAvatar").textContent = (state.user?.email || "S").slice(0, 1).toUpperCase(); $("#userAvatar").textContent = (state.user?.email || "S").slice(0, 1).toUpperCase(); }
  function clearRecoveryUrl() { history.replaceState(null, "", `${location.pathname}${location.search}`); }
  function showLoginMessage(message, success = false) { const el = $("#loginMessage"); el.textContent = message; el.classList.toggle("success", success); }
  function handleRecoveryLink() {
    const hash = new URLSearchParams(location.hash.replace(/^#/, ""));
    const query = new URLSearchParams(location.search);
    const error = hash.get("error_description") || query.get("error_description");
    if (error) {
      clearRecoveryUrl();
      showAuth();
      showLoginMessage("این لینک بازیابی منقضی یا قبلاً استفاده شده است. دوباره لینک بازیابی بگیرید.");
      return false;
    }
    if (hash.get("type") !== "recovery" || !hash.get("access_token")) return false;
    state.token = hash.get("access_token");
    state.refreshToken = hash.get("refresh_token") || "";
    state.expiresAt = Date.now() + Number(hash.get("expires_in") || 3600) * 1000;
    clearRecoveryUrl();
    showAuth();
    $("#loginForm").hidden = true;
    $("#forgotPasswordForm").hidden = true;
    $("#passwordUpdateForm").hidden = false;
    return true;
  }
  async function signIn(email, password) { const data = await request("/auth/v1/token?grant_type=password", { method: "POST", body: JSON.stringify({ email, password }) }, false); state.token = data.access_token; state.refreshToken = data.refresh_token; state.expiresAt = Date.now() + (data.expires_in || 3600) * 1000; state.user = data.user; const admins = await rows("cms_admins", `select=user_id&user_id=eq.${encodeURIComponent(data.user.id)}&limit=1`); if (!admins.length) { state.token = ""; state.refreshToken = ""; throw new Error("این حساب دسترسی مدیریت ندارد. شناسهٔ کاربر باید در cms_admins ثبت شود."); } saveSession(); if (config.demo) { showPortfolioPicker(); return; } await loadData(); showApp(); render(); }
  async function restoreSession() { try { const saved = JSON.parse(sessionStorage.getItem("cms-session") || "null"); if (!saved || !saved.token || !saved.refreshToken) return false; state.token = saved.token; state.refreshToken = saved.refreshToken; state.expiresAt = saved.expires; state.user = saved.user; if (state.expiresAt < Date.now() + 60000) await refreshSession(); await request("/auth/v1/user"); if (config.demo) { const active = window.CMSDemoAPI.activeSiteId(); if (active) { await openPortfolio(active); return true; } showPortfolioPicker(); return true; } await loadData(); return true; } catch { sessionStorage.removeItem("cms-session"); state.token = ""; state.refreshToken = ""; return false; } }
  $("#loginForm").addEventListener("submit", async event => { event.preventDefault(); const message = $("#loginMessage"), submit = $("button[type=submit]", event.currentTarget); message.textContent = ""; submit.disabled = true; submit.firstChild.textContent = "در حال ورود…"; const form = new FormData(event.currentTarget); try { await signIn(form.get("email"), form.get("password")); } catch (error) { message.textContent = error.message.includes("Invalid login") ? "ایمیل یا گذرواژه درست نیست." : error.message; } finally { submit.disabled = false; submit.innerHTML = "ورود به پنل <span>←</span>"; } });
  $("#forgotPasswordButton").addEventListener("click", () => { $("#loginForm").hidden = true; $("#forgotPasswordForm").hidden = false; $("#recoveryMessage").textContent = ""; });
  $("#backToLoginButton").addEventListener("click", () => { $("#forgotPasswordForm").hidden = true; $("#loginForm").hidden = false; });
  $("#forgotPasswordForm").addEventListener("submit", async event => {
    event.preventDefault();
    const form = new FormData(event.currentTarget), email = String(form.get("email") || "").trim();
    const submit = $("button[type=submit]", event.currentTarget), message = $("#recoveryMessage");
    submit.disabled = true; message.textContent = ""; message.classList.remove("success");
    try {
      if (config.demo) { message.textContent = "دموی محلی ایمیل ارسال نمی‌کند. اگر گذرواژه را فراموش کرده‌ای، دمو را از منوی کناری بازنشانی کن."; return; }
      const redirectTo = `${location.origin}/admin`;
      await request(`/auth/v1/recover?redirect_to=${encodeURIComponent(redirectTo)}`, { method: "POST", body: JSON.stringify({ email }) }, false);
      message.textContent = "اگر این ایمیل حساب مدیر داشته باشد، لینک بازیابی برایش ارسال می‌شود.";
      message.classList.add("success");
    } catch (error) { message.textContent = error.message; }
    finally { submit.disabled = false; }
  });
  $("#passwordUpdateForm").addEventListener("submit", async event => {
    event.preventDefault();
    const form = new FormData(event.currentTarget), password = String(form.get("password") || ""), confirmPassword = String(form.get("passwordConfirm") || "");
    const submit = $("button[type=submit]", event.currentTarget), message = $("#passwordUpdateMessage");
    message.textContent = ""; submit.disabled = true;
    try {
      if (password !== confirmPassword) throw new Error("دو گذرواژه با هم یکسان نیستند.");
      if (password.length < 8) throw new Error("گذرواژه باید دست‌کم ۸ نویسه داشته باشد.");
      await request("/auth/v1/user", { method: "PUT", body: JSON.stringify({ password }) });
      state.token = ""; state.refreshToken = ""; state.user = null; sessionStorage.removeItem("cms-session");
      $("#passwordUpdateForm").hidden = true; $("#loginForm").hidden = false;
      showLoginMessage("گذرواژه تغییر کرد. حالا با گذرواژهٔ تازه وارد شوید.", true);
    } catch (error) { message.textContent = error.message; }
    finally { submit.disabled = false; }
  });
  if (config.demo) {
    const resetButton = $("#resetDemoButton");
    resetButton.hidden = false;
    $("#demoSiteLink").hidden = true;
    $("#switchPortfolioButton").hidden = false;
    $("#demoCredentials").hidden = false;
    $(".auth-footnote").textContent = "این حساب و همهٔ داده‌هایش فقط در همین مرورگر دمو هستند.";
    resetButton.addEventListener("click", () => { if (confirm("همهٔ تغییرهای این دمو پاک و محتوای نمونه دوباره ساخته شود؟")) window.CMSDemoAPI.reset(); });
  }
  if (config.demo) {
    $("#portfolioChoices").addEventListener("click", event => { const choice = event.target.closest("[data-site-id]"); if (choice) openPortfolio(choice.dataset.siteId); });
    $("#switchPortfolioButton").addEventListener("click", () => { window.CMSDemoAPI.clearSite(); showPortfolioPicker(); });
  }
  $("#logoutButton").addEventListener("click", async () => { try { if (state.token) await request("/auth/v1/logout", { method: "POST" }); } catch {} sessionStorage.removeItem("cms-session"); if (config.demo) window.CMSDemoAPI.clearSite(); state.token = ""; state.refreshToken = ""; state.user = null; showAuth(); });
  $$(".nav-item").forEach(el => el.addEventListener("click", () => { if (document.body.classList.contains("project-editor-page-open")) closeEditor(); navigate(el.dataset.page); }));
  $("#menuButton").addEventListener("click", toggleSidebar);
  if (!configReady()) showSetup(); else if (config.demo) {
    window.CMSDemoAPI.initialize().then(async () => {
      const restored = await restoreSession();
      if (!restored) showAuth();
    });
  } else if (!handleRecoveryLink()) restoreSession().then(ok => { if (ok) { showApp(); render(); } else showAuth(); });
})();
