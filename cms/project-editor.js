(() => {
  const syncStatus = window.CMS_CONFIG?.demo ? "ذخیرهٔ محلی" : "همگام‌سازی شد";
  const esc = value => String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
  const uid = () => globalThis.crypto?.randomUUID?.() || `section-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const templates = [
    { id: "case-study", title: "مطالعه موردی", description: "از تعریف مسئله تا نتایج پروژه", icon: "01" },
    { id: "visual", title: "نمایش بصری", description: "برای نمایش رابط‌های کاربری", icon: "02" },
    { id: "short", title: "روایت کوتاه", description: "معرفی مختصر پروژه و ایده اصلی", icon: "03" },
    { id: "blank", title: "شروع از صفر", description: "بخش‌های روایتت رو خودت بچین", icon: "+" },
  ];
  const textBlock = (id, titleEn) => ({ id, type: "text", title_fa: "", title_en: titleEn, label_en: titleEn, heading_en: titleEn, nav_label_en: titleEn, show_in_navigation: true, body_fa: "", body_en: "" });
  const imageText = images => (images || []).map(image => {
    const src = image.src || image;
    const details = [image.alt || "", image.size || "", image.title || "", image.description || ""];
    while (details.length && !details.at(-1)) details.pop();
    return [src, ...details].join(" | ");
  }).join("\n");
  const categories = value => String(value || "").split(/\s*[|·]\s*/).map(category => category.trim()).filter(Boolean).slice(0, 2);
  const isRole = label => /^(role|my role|نقش|نقش من)$/i.test(String(label || "").trim());
  const isHeroFact = label => /^(category|year|دسته‌بندی|سال)$/i.test(String(label || "").trim());
  const factLines = facts => (Array.isArray(facts) ? facts : []).filter(fact => !isRole(fact.label) && !isHeroFact(fact.label)).map(fact => `${fact.label || ""} | ${fact.value || ""}`).join("\n");
  const parseFacts = value => String(value || "").split(/\r?\n/).map(line => line.split("|").map(part => part.trim())).filter(parts => parts[0] && parts[1]).map(([label, ...value]) => ({ label, value: value.join(" | ") }));
  const parseImages = value => value.split(/\r?\n/).map(line => line.trim()).filter(Boolean).map(line => {
    const [src, alt, size, title, ...description] = line.split("|").map(part => part.trim());
    const url = src.trim();
    let fallback = url.split(/[/?#]/).filter(Boolean).pop() || "";
    try { fallback = decodeURIComponent(fallback); } catch {}
    fallback = fallback.replace(/\.[a-z0-9]{2,5}$/i, "").replace(/[-_]+/g, " ");
    return { src: url, alt: alt || fallback, ...(size === "narrow" ? { size } : {}), ...(title ? { title } : {}), ...(description.length ? { description: description.join(" | ") } : {}) };
  });
  function renderImageItems(value, label) {
    const images = parseImages(value);
    if (!images.length) return `<p class="project-image-empty">هنوز تصویری اضافه نشده</p>`;
    return images.map((image, index) => `<figure class="project-image-item"><img src="${esc(image.src)}" alt="${esc(image.alt || label)}" loading="lazy"><figcaption><span>تصویر ${String(index + 1).padStart(2, "0")}</span><div class="project-image-item-actions"><button type="button" data-project-image-move="up" data-project-image-index="${index}" aria-label="جابجایی تصویر به بالا"${index === 0 ? " disabled" : ""}>↑</button><button type="button" data-project-image-remove="${index}" aria-label="حذف تصویر">×</button><button type="button" data-project-image-move="down" data-project-image-index="${index}" aria-label="جابجایی تصویر به پایین"${index === images.length - 1 ? " disabled" : ""}>↓</button></div></figcaption></figure>`).join("");
  }
  function fromTemplate(id) {
    if (id === "visual") return [textBlock("overview", "Overview"), { id: uid(), type: "gallery", title_fa: "", title_en: "Gallery", images: [] }];
    if (id === "short") return [textBlock("overview", "Overview")];
    if (id === "blank") return [];
    return [textBlock("overview", "Overview"), textBlock("solution", "Solution"), textBlock("results", "Results")];
  }
  function renderChooser() {
    return `<div class="project-chooser-shell"><header class="project-chooser-close"><span>بستن</span><button type="button" data-close-project-chooser aria-label="بستن انتخاب قالب"><img src="/assets/cms-figma-action-close.svg" alt=""></button></header><section class="project-chooser"><header><h3>چطور می‌خوای پروژه‌ات رو روایت کنی؟</h3><p>یک ساختار متناسب با پروژه‌ات انتخاب کن. می‌تونی همه بخش‌ها رو بعداً ویرایش کنی.</p></header><div class="project-chooser-grid">${templates.map(template => `<button type="button" class="project-chooser-card" data-choose-template="${template.id}"><span class="chooser-card-preview chooser-preview-${template.id}" aria-hidden="true"><img src="/assets/cms-project-template-${template.id}.png" alt="" loading="eager"></span><span class="project-chooser-card-copy"><strong>${template.title}</strong><small>${template.description}</small></span></button>`).join("")}</div></section></div>`;
  }
  function renderWorkspaceHeader({ backLabel = "بازگشت به پروژه‌ها", title = "ویرایش پروژه", breadcrumbs = null } = {}) {
    const navigation = Array.isArray(breadcrumbs)
      ? `<nav class="project-workspace-breadcrumb article-workspace-breadcrumb" aria-label="مسیر راهنما"><button type="button" class="article-breadcrumb-menu" data-project-sidebar-toggle aria-label="بازکردن منوی کناری" aria-expanded="false"><i></i><i></i><i></i></button>${breadcrumbs.map((crumb, index) => `${index ? '<span class="article-crumb-divider" aria-hidden="true">|</span>' : ""}${crumb.page ? `<button type="button" data-article-crumb="${esc(crumb.page)}">${esc(crumb.label)}</button>` : `<strong aria-current="page">${esc(crumb.label)}</strong>`}`).join("")}</nav>`
      : `<div class="project-workspace-breadcrumb"><button type="button" class="project-back-button" data-project-back><img class="project-back-icon" src="/assets/cms-project-tabs-left.svg?v=842-2569" alt="">${backLabel}</button><strong>${title}</strong><span></span><small>پورتفولیو</small><button type="button" data-project-sidebar-toggle aria-label="بازکردن منوی کناری" aria-expanded="false"><i></i><i></i><i></i></button></div>`;
    return `<header class="project-workspace-header"><div class="project-workspace-sync"><span class="project-workspace-avatar">S</span><span class="project-workspace-status">${syncStatus}<i></i></span></div>${navigation}</header>`;
  }
  function normalize(item = {}) {
    if (Array.isArray(item.content_sections) && item.content_sections.length) return structuredClone(item.content_sections).filter(block => !["figma", "prototype", "embed"].includes(block.type));
    return ["overview", "solution", "results"].filter(key => item[`${key}_fa`] || item[`${key}_en`] || item[`${key}_images`]?.length).map((key, index) => ({
      id: key, type: "text", title_fa: "", title_en: item[`${key}_en`] || ["Overview", "Solution", "Results"][index],
      body_fa: item[`${key}_fa`] || "", body_en: item[`${key}_en`] || "",
      images: (item[`${key}_images`] || []).map(image => typeof image === "string" ? { src: image, alt: "" } : image),
    }));
  }
  function field(label, key, value, options = {}) {
    const cls = options.full ? "project-field project-field--full" : "project-field";
    const input = options.multiline
      ? `<textarea data-project-field="${key}" aria-label="${label}" rows="${options.rows || 4}" placeholder="${options.placeholder || ""}" ${options.dir ? `dir="${options.dir}"` : ""}>${esc(value)}</textarea>`
      : `<input data-project-field="${key}" aria-label="${label}" type="${options.type || "text"}" value="${esc(value)}" placeholder="${options.placeholder || ""}" ${options.required ? "required" : ""} ${options.dir ? `dir="${options.dir}"` : ""}>`;
    return `<label class="${cls}"><span>${label}</span>${input}</label>`;
  }
  const mediaField = (label, key, value, multiple = false) => {
    const images = multiple ? parseImages(value) : value ? [{ src: value, alt: label }] : [];
    return `<div class="project-image-field"><span>${label}</span>${multiple ? `<textarea class="project-image-value project-image-metadata" data-project-field="${key}" aria-label="جزئیات تصاویر" dir="ltr" rows="3" placeholder="Image URL | alt text | wide or narrow | title | description">${esc(value)}</textarea>` : `<input class="project-image-value" data-project-field="${key}" value="${esc(value)}" type="hidden">`}<div class="project-image-preview-list${multiple ? " is-manageable" : ""}"${multiple ? ` data-project-image-list="${key}"` : ""}>${multiple ? renderImageItems(value, label) : images.length ? images.map(image => `<img src="${esc(image.src)}" alt="${esc(image.alt || label)}">`).join("") : `<img class="is-placeholder" src="/assets/cms-project-template-visual.png" alt="">`}</div>${multiple ? `<small class="project-image-format">هر خط: نشانی تصویر | متن جایگزین | wide یا narrow | تیتر تصویر | توضیح تصویر</small>` : ""}<div class="project-image-actions"><label class="button button-primary project-upload-button">آپلود تصویر<input type="file" accept="image/jpeg,image/png,image/webp" data-project-upload="${key}" ${multiple ? "multiple" : ""} hidden></label><button type="button" class="button button-secondary" data-pick-media="${key}">انتخاب از گالری</button></div></div>`;
  };
  const categoryOptions = ["Product Design", "UX & Research", "UI & Interaction", "Service Design", "Web & Platform"];
  function categoryField(item) {
    const selected = categories(item.category_en || item.category_fa);
    const options = [...new Set([...categoryOptions, ...selected])];
    return `<div class="project-category-field"><div class="project-category-label"><span>دسته‌بندی</span><small>(حداکثر ۲ مورد)</small></div><input type="hidden" data-project-field="category" value="${esc(selected[0] || "")}"><input type="hidden" data-project-field="category_2" value="${esc(selected[1] || "")}"><div class="project-category-options">${options.map(category => `<button type="button" class="project-category-chip${selected.includes(category) ? " is-selected" : ""}" data-project-category="${esc(category)}">${esc(category)}</button>`).join("")}</div></div>`;
  }
  function sectionTitle(block, index) { return block.title_en || block.title_fa || (block.type === "text" ? (["Overview", "The Challenge", "Solution", "Results"][index] || "New section") : ({ gallery: "Gallery", image: "Image", note: "Note", quote: "Quote", code: "Code", figma: "Prototype", prototype: "Prototype", embed: "Video", columns: "Two columns", divider: "Divider", metrics: "Results", beforeAfter: "Before and after" }[block.type] || "Section")); }
  function sectionMetaFields(block) {
    const label = block.label_en ?? block.title_en ?? block.title_fa ?? "";
    const heading = block.heading_en ?? label;
    const navigation = block.nav_label_en ?? label;
    return `<div class="project-fields project-section-meta">${field("لیبل بالای تیتر", "title", label, { placeholder: "Overview" })}${field("تیتر اصلی بخش", "heading", heading, { placeholder: "عنوانی که روی سایت دیده می‌شود" })}${field("عنوان در منوی صفحه", "nav_label", navigation, { placeholder: "Overview" })}<label class="project-field"><span>نمایش در منوی صفحه</span><select data-project-field="show_in_navigation"><option value="yes"${block.show_in_navigation === false ? "" : " selected"}>نمایش داده شود</option><option value="no"${block.show_in_navigation === false ? " selected" : ""}>نمایش داده نشود</option></select></label><label class="project-field"><span>نمایش بخش در سایت</span><select data-project-field="hidden"><option value="no"${block.hidden ? "" : " selected"}>نمایش داده شود</option><option value="yes"${block.hidden ? " selected" : ""}>مخفی شود</option></select></label></div>`;
  }
  function blockFields(block, index, activeTab) {
    const type = block.type, name = sectionTitle(block, index), id = block.id || uid();
    const heading = `<header class="project-section-heading"><div><span class="project-block-index">${String(index + 1).padStart(2, "0")}</span><strong>${esc(name)}</strong></div><button type="button" class="button button-destructive-secondary button-small project-delete-section" data-block-remove="${index}">حذف بخش</button></header>`;
    let controls = "";
    if (type === "text") controls = `${sectionMetaFields(block)}${field("متن بخش", "body", block.body_en || block.body_fa, { full: true, multiline: true, rows: 4 })}${mediaField("تصویر این بخش", "images", imageText(block.images), true)}`;
    if (type === "gallery") controls = `${sectionMetaFields(block)}${mediaField("تصویرهای گالری", "images", imageText(block.images), true)}`;
    if (type === "image") controls = `${sectionMetaFields(block)}${mediaField("تصویر", "image_src", block.image_src)}${field("توضیح تصویر", "image_alt", block.image_alt, { full: true })}`;
    if (type === "note") controls = `${sectionMetaFields(block)}${field("متن یادداشت", "body", block.body_en || block.body_fa, { full: true, multiline: true, rows: 4 })}`;
    if (type === "quote") controls = `${sectionMetaFields(block)}${field("نقل‌قول", "quote", block.quote_en || block.quote_fa, { full: true, multiline: true })}${field("نام گوینده", "author", block.author, { full: true })}`;
    if (type === "code") controls = `${sectionMetaFields(block)}${field("زبان برنامه‌نویسی", "language", block.language || "text")}${field("کد", "code", block.code, { full: true, multiline: true, rows: 8, dir: "ltr", placeholder: "کد را اینجا وارد کن" })}`;
    if (type === "figma" || type === "prototype") controls = `${field("لینک پروتوتایپ فیگما", "prototype_url", block.prototype_url || block.figma_url, { full: true, dir: "ltr", type: "url", placeholder: "https://www.figma.com/proto/…" })}<small class="project-field-note">لینک Prototype فیگما را وارد کن؛ پروتوتایپ بدون عنوان و در عرض کامل صفحه نمایش داده می‌شود.</small>`;
    if (type === "embed") controls = `${field("نشانی ویدیو", "embed_url", block.embed_url, { full: true, dir: "ltr", type: "url", placeholder: "YouTube، Vimeo یا فایل MP4" })}<small class="project-field-note">ویدیو بی‌صدا، خودکار و تکرارشونده در عرض کامل پخش می‌شود.</small>`;
    if (type === "divider") controls = `<small class="project-field-note">یک خط جداکننده بین این بخش و بخش بعدی صفحه نمایش داده می‌شود.</small>`;
    if (type === "columns") controls = `${sectionMetaFields(block)}<div class="project-fields">${field("عنوان ستون اول", "left_title", block.left_title, { full: true })}${field("متن ستون اول", "left_body", block.left_body, { full: true, multiline: true, rows: 4 })}${field("عنوان ستون دوم", "right_title", block.right_title, { full: true })}${field("متن ستون دوم", "right_body", block.right_body, { full: true, multiline: true, rows: 4 })}</div>`;
    if (type === "metrics") controls = `${sectionMetaFields(block)}${field("نتایج · هر خط: عنوان | مقدار", "items", (block.items || []).map(item => [item.label_en || item.label_fa, item.value].join(" | ")).join("\n"), { full: true, multiline: true, rows: 3, placeholder: "Conversion rate | 24%" })}`;
    if (type === "beforeAfter") controls = `${sectionMetaFields(block)}<div class="project-fields">${mediaField("تصویر قبل", "before_src", block.before_src)}${mediaField("تصویر بعد", "after_src", block.after_src)}${field("توضیح تصویر قبل", "before_alt", block.before_alt)}${field("توضیح تصویر بعد", "after_alt", block.after_alt)}</div>`;
    return `<section class="project-section-panel${activeTab === id ? " is-active" : ""}" id="projectSectionPanel-${index}" tabindex="-1" data-block-id="${esc(id)}" data-block-type="${type}" data-block-index="${index}" ${activeTab === id ? "" : "hidden"}>${heading}<div class="project-section-fields">${controls}</div></section>`;
  }
  function render(item = {}) {
    const sections = normalize(item), activeTab = item.activeTab || "details";
    const tabs = `<button type="button" class="project-tab${activeTab === "details" ? " is-active" : ""}" data-project-tab="details" aria-controls="projectDetailsPanel" aria-current="${activeTab === "details" ? "location" : "false"}">اطلاعات پروژه</button>${sections.map((block, index) => `<button type="button" class="project-tab${activeTab === (block.id || "") ? " is-active" : ""}" data-project-tab="${esc(block.id || "")}" data-project-section-tab draggable="true" title="برای جابه‌جایی بکشید" aria-controls="projectSectionPanel-${index}" aria-current="${activeTab === (block.id || "") ? "location" : "false"}">${esc(sectionTitle(block, index))}</button>`).join("")}`;
    const sectionGroups = [
      ["چیدمان صفحه", [["columns", "دو ستون", "cms-add-section-code"], ["divider", "جداکننده", "cms-add-section-divider"]]],
      ["تصویر و رسانه", [["image", "تصویر", "cms-add-section-image"], ["gallery", "گالری تصاویر", "cms-add-section-image"]]],
      ["متن و روایت", [["text", "متن", "cms-add-section-text"], ["note", "یادداشت", "cms-add-section-note"], ["quote", "نقل قول", "cms-add-section-quote"], ["code", "کد", "cms-add-section-code"]]],
      ["نتایج", [["metrics", "نتایج و آمار", "cms-add-section-text"], ["beforeAfter", "قبل و بعد", "cms-add-section-image"]]],
    ];
    const sectionMenu = sectionGroups.map(([group, options]) => `<section><strong>${group}</strong>${options.map(([type, label, icon]) => `<button type="button" role="menuitem" data-project-add="${type}"><span>${label}</span><img src="/assets/${icon}.svg" alt=""></button>`).join("")}</section>`).join(`<span class="project-add-menu-divider" aria-hidden="true"></span>`);
    const projectExtras = `${field("نقش من در پروژه", "role", item.role ?? (item.facts || []).find(fact => isRole(fact.label))?.value ?? "", { placeholder: "Product Designer" })}${field("توضیح کاور برای دسترس‌پذیری", "cover_alt", item.cover_alt || item.hero?.alt || item.title_en || item.title || "", { placeholder: "توصیف کوتاه تصویر" })}${field("دیگر مشخصات · هر خط: عنوان | مقدار", "facts", factLines(item.facts), { full: true, multiline: true, rows: 3, placeholder: "Client | Company name" })}${field("لینک بیرونی پروژه", "external_url", item.external_url || "", { dir: "ltr", type: "url", placeholder: "https://example.com" })}${field("عنوان صفحه در جست‌وجو", "seo_title", item.seo_title || item.seo?.title || "")}${field("توضیح صفحه در جست‌وجو", "seo_description", item.seo_description || item.seo?.description || "", { full: true, multiline: true, rows: 2 })}`;
    const details = `<section class="project-details-panel${activeTab === "details" ? " is-active" : ""}" id="projectDetailsPanel" tabindex="-1" ${activeTab === "details" ? "" : "hidden"}><h4>اطلاعات پروژه</h4><div class="project-details-layout"><div class="project-cover-card"><input type="hidden" data-project-field="cover_url" value="${esc(item.cover_url || "")}"><div class="project-cover-preview">${item.cover_url ? `<img src="${esc(item.cover_url)}" alt="کاور پروژه">` : `<img src="/assets/cms-project-template-visual.png" alt="">`}</div><strong>کاور پروژه</strong><small>کاور پروژه را آپلود کنید یا از گالری تصاویر انتخاب کنید</small><div class="project-image-actions"><button type="button" class="button button-secondary" data-pick-media="cover_url">انتخاب از گالری</button><label class="button button-primary project-upload-button">آپلود تصویر<input type="file" accept="image/jpeg,image/png,image/webp" data-project-upload="cover_url" hidden></label></div></div><div class="project-basics"><div class="project-basics-grid">${field("عنوان", "title", item.title_en || item.title_fa, { required: true, placeholder: "عنوان پروژه" })}${field("نشانی صفحه (Slug)", "slug", item.slug, { required: true, dir: "ltr", placeholder: "نشانی صفحه" })}${field("خلاصه", "summary", item.summary_en || item.summary_fa, { placeholder: "خلاصه کوتاه پروژه" })}${field("سال", "year", item.year || new Date().getFullYear(), { placeholder: "2026 یا 2024–2026" })}${categoryField(item)}${projectExtras}</div></div></div></section>`;
    const preview = `<aside class="project-preview-panel" hidden><header><strong>پیش‌نمایش زنده</strong><button type="button" class="icon-button" data-preview-close aria-label="بستن پیش‌نمایش">×</button></header><div class="project-preview-switch"><button type="button" data-preview-device="mobile">موبایل</button><button type="button" data-preview-device="tablet">تبلت</button><button type="button" data-preview-device="desktop" class="is-active">دسکتاپ</button></div><div class="project-preview-stage"><iframe class="project-live-frame is-desktop" id="projectLivePreview" data-preview-src="/admin/project-preview" title="پیش‌نمایش زندهٔ پروژه" loading="lazy"></iframe></div></aside>`;
    const history = `<section class="project-history-view${activeTab === "history" ? " is-active" : ""}" id="projectHistoryView" ${activeTab === "history" ? "" : "hidden"}><header><button type="button" class="button button-secondary" id="refreshProjectHistory">به‌روزرسانی <img src="/assets/cms-project-history.svg" alt=""></button><strong>تاریخچه تغییرات</strong></header><div class="project-history-table"><div class="project-history-table-header" aria-hidden="true"><span>عملیات</span><span>ساعت</span><span>تاریخ</span><span>نوع</span></div><div id="projectHistoryList" class="project-history-list"><span class="field-hint project-history-empty">در حال بارگذاری تاریخچه…</span></div></div></section>`;
    const unpublishButton = item.status === "published" ? `<button type="button" class="button button-destructive-secondary" id="unpublishProject">برداشتن از سایت</button>` : "";
    const saveButton = `<button type="button" class="button button-secondary" id="saveProjectDraft">${item.status === "published" ? "ذخیره تغییرات" : "ذخیره به‌عنوان پیش‌نویس"}</button>`;
    const publishButton = `<button type="button" class="button button-primary" id="publishProject">انتشار در سایت</button>`;
    return `<div class="project-editor-shell">${renderWorkspaceHeader()}<div class="project-editor" data-active-tab="${esc(activeTab)}"><div class="project-editor-intro"><div><span class="eyebrow">ویرایشگر پروژه</span><h3>روایت پروژه را بساز</h3><p>اطلاعات پایه را کامل کن، سکشن‌ها را بچین و پیش‌نمایش را قبل از انتشار ببین.</p></div><div class="project-editor-progress"><span id="projectCompletion">۰٪</span></div></div><div class="project-editor-toolbar"><div class="project-editor-toolbar-actions"><button type="button" class="button button-secondary project-header-action${activeTab === "history" ? " button-primary is-active" : ""}" data-project-tab="history" aria-label="تاریخچه انتشار" aria-pressed="${activeTab === "history"}"><span>تاریخچه انتشار</span><img class="project-header-action-icon" src="/assets/cms-project-history.svg" alt=""></button><button type="button" class="button button-secondary project-header-action" data-preview-toggle aria-expanded="false" aria-pressed="false"${activeTab === "history" ? " hidden" : ""}><span>پیش‌نمایش</span><img class="project-header-action-icon" src="/assets/cms-project-preview.svg" alt=""></button></div><nav class="project-tabs" aria-label="بخش‌های پروژه"><div class="project-add-menu"><button type="button" class="project-add-tab" aria-label="افزودن بخش" aria-haspopup="menu" aria-expanded="false"><img src="/assets/cms-figma-add.svg" alt=""></button><div class="project-add-menu-list" role="menu" aria-label="افزودن بخش" hidden>${sectionMenu}</div></div><span class="project-tabs-divider" aria-hidden="true"></span><button type="button" class="project-tabs-scroll" data-project-tabs-scroll="previous" aria-label="رفتن به بخش‌های قبلی" hidden><img src="/assets/cms-project-tabs-right.svg?v=842-2630" alt=""></button><div class="project-tabs-scroller">${tabs}</div><button type="button" class="project-tabs-scroll" data-project-tabs-scroll="next" aria-label="رفتن به بخش‌های بعدی" hidden><img src="/assets/cms-project-tabs-left.svg?v=842-2569" alt=""></button></nav></div><div class="project-editor-workspace">${preview}<div class="project-editor-main">${details}${sections.map((block, index) => blockFields(block, index, activeTab)).join("")}${history}</div></div><input type="hidden" name="status" value="${esc(item.status || "draft")}"><input type="hidden" data-project-field="sort_order" value="${esc(item.sort_order ?? 0)}"><div id="projectMediaPicker" class="project-media-picker" hidden><div class="project-media-picker-head"><strong>انتخاب تصویر از کتابخانه</strong><button type="button" class="icon-button" data-close-media-picker aria-label="بستن">×</button></div><div class="project-media-picker-tools"><input id="projectMediaSearch" placeholder="جست‌وجوی تصویر…"><label class="button button-primary button-small" for="projectMediaUpload">＋ آپلود تصویر</label><input id="projectMediaUpload" type="file" accept="image/jpeg,image/png,image/webp" multiple hidden></div><div id="projectMediaGrid" class="project-media-grid"></div></div><div class="project-editor-actions">${unpublishButton}<span id="projectEditorMessage" role="status"></span><div class="project-editor-action-buttons">${saveButton}${publishButton}</div></div></div></div>`;
  }
  function read(form) {
    const values = {};
    form.querySelectorAll(".project-details-panel [data-project-field], [data-project-field='sort_order']").forEach(control => { values[control.dataset.projectField] = control.value.trim(); });
    const sections = [...form.querySelectorAll(".project-section-panel")].map(card => {
      const value = key => card.querySelector(`[data-project-field="${key}"]`)?.value.trim() || "";
      const title = value("title");
      const block = { id: card.dataset.blockId || uid(), type: card.dataset.blockType, title_fa: "", title_en: title, label_en: title, heading_en: value("heading") || title, nav_label_en: value("nav_label") || title, show_in_navigation: value("show_in_navigation") !== "no", hidden: value("hidden") === "yes" };
      if (block.type === "text") Object.assign(block, { body_fa: "", body_en: value("body"), images: parseImages(value("images")) });
      if (block.type === "gallery") Object.assign(block, { images: parseImages(value("images")) });
      if (block.type === "image") Object.assign(block, { image_src: value("image_src"), image_alt: value("image_alt") });
      if (block.type === "note") Object.assign(block, { body_fa: "", body_en: value("body") });
      if (block.type === "quote") Object.assign(block, { quote_fa: "", quote_en: value("quote"), author: value("author") });
      if (block.type === "code") Object.assign(block, { language: value("language"), code: value("code") });
      if (block.type === "figma" || block.type === "prototype") Object.assign(block, { prototype_url: value("prototype_url") });
      if (block.type === "embed") Object.assign(block, { embed_url: value("embed_url") });
      if (block.type === "columns") Object.assign(block, { left_title: value("left_title"), left_body: value("left_body"), right_title: value("right_title"), right_body: value("right_body") });
      if (block.type === "metrics") Object.assign(block, { items: value("items").split(/\r?\n/).map(line => line.split("|").map(part => part.trim())).filter(parts => parts.some(Boolean)).map(([label = "", metric = ""]) => ({ label_fa: "", label_en: label, value: metric })) });
      if (block.type === "beforeAfter") Object.assign(block, { before_src: value("before_src"), after_src: value("after_src"), before_alt: value("before_alt"), after_alt: value("after_alt") });
      return block;
    });
    const category = [values.category, values.category_2].map(value => value?.trim()).filter(Boolean).slice(0, 2).join(" | ");
    return { title: values.title, title_en: values.title, title_fa: "", slug: values.slug, category, category_en: category, category_fa: "", year: values.year || "", role: values.role || "", facts: parseFacts(values.facts), summary: values.summary, summary_en: values.summary, summary_fa: "", cover_url: values.cover_url, cover_alt: values.cover_alt || "", external_url: values.external_url || "", seo_title: values.seo_title || "", seo_description: values.seo_description || "", sort_order: Number(values.sort_order) || 0, content_sections: sections };
  }
  function preview(form, device = "desktop") {
    const project = window.CMSProjectData?.databaseProject(read(form));
    const previewNode = document.querySelector("#projectLivePreview");
    if (!previewNode) return;
    previewNode.className = `project-live-frame is-${device}`;
    previewNode.style.width = device === "mobile" ? "390px" : device === "tablet" ? "768px" : "100%";
    if (project) previewNode.contentWindow?.postMessage({ type: "cms:project-preview", project }, location.origin);
  }
  window.CMSProjectEditor = { render, renderChooser, renderWorkspaceHeader, read, preview, fromTemplate, normalize, renderImageItems };
})();
