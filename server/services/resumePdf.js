import PDFDocument from "pdfkit";

// Renders a resume as a real-text, ATS-friendly PDF (single column, standard fonts,
// selectable text, clickable links). Writes into `stream` (e.g. an Express response).

const PAGE = { size: "LETTER", margin: 46 };
const COLORS = { text: "#111111", muted: "#4b5563", rule: "#9ca3af", link: "#1d4ed8" };
const FONT = { regular: "Helvetica", bold: "Helvetica-Bold", italic: "Helvetica-Oblique" };
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// The built-in PDF fonts only cover Latin text; map common symbols so nothing renders as garbage
const clean = (value) =>
  String(value ?? "")
    .replace(/₹\s?/g, "Rs. ")
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[^\x09\x0A\x0D\x20-\x7E -ÿ•–—…€]/g, "")
    .trim();

// "2024-05" -> "May 2024"; anything else is kept as typed
const formatDate = (value) => {
  const v = clean(value);
  const m = v.match(/^(\d{4})-(\d{2})$/);
  if (m) return `${MONTHS[Number(m[2]) - 1]} ${m[1]}`;
  // "2022 - 2026" / "2022-2026" -> "2022 – 2026" (hyphenated words are left alone)
  return v.replace(/\s+[-–]\s+/g, " – ").replace(/(\d{4})[-–](\d{4})/g, "$1 – $2");
};

const dateRange = (start, end, current) => {
  const s = formatDate(start);
  const e = current ? "Present" : formatDate(end);
  if (s && e && s !== e) return `${s} – ${e}`;
  return s || e;
};

// Multi-line descriptions become bullets; leading "-", "*", "•" or "1." markers are dropped
const toBullets = (text) =>
  clean(text)
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*(?:[-*•▪◦]|\d+[.)])\s*/, "").trim())
    .filter(Boolean);

// "https://www.linkedin.com/in/jane/" -> "linkedin.com/in/jane"
const displayUrl = (url) =>
  clean(url).replace(/^https?:\/\//i, "").replace(/^www\./i, "").replace(/\/+$/, "");

const hrefOf = (url) => {
  const u = clean(url);
  if (!u) return null;
  if (/^mailto:/i.test(u) || /^https?:\/\//i.test(u)) return u;
  return /^[\w.-]+\.[a-z]{2,}/i.test(u) ? `https://${u}` : null;
};

const filled = (obj, keys) => keys.some((k) => clean(obj?.[k]));

export const renderResumePdf = (resume, stream) => {
  const doc = new PDFDocument({ ...PAGE, info: { Title: `${clean(resume.personalInfo?.fullName) || "Resume"} - Resume` } });
  doc.pipe(stream);

  const left = PAGE.margin;
  const width = doc.page.width - PAGE.margin * 2;
  const right = left + width;
  const bottom = () => doc.page.height - PAGE.margin;

  const ensureSpace = (needed) => {
    if (doc.y + needed > bottom()) doc.addPage();
  };

  const section = (title) => {
    ensureSpace(48);
    doc.moveDown(0.6);
    doc.font(FONT.bold).fontSize(10.5).fillColor(COLORS.text)
      .text(title.toUpperCase(), left, doc.y, { characterSpacing: 1 });
    const y = doc.y + 1.5;
    doc.moveTo(left, y).lineTo(right, y).lineWidth(0.7).strokeColor(COLORS.rule).stroke();
    doc.y = y + 5;
  };

  // Bold title on the left, date right-aligned on the same line
  const headingRow = (title, date) => {
    ensureSpace(30);
    const y = doc.y;
    const dateWidth = date ? Math.min(150, doc.font(FONT.regular).fontSize(9.5).widthOfString(date) + 4) : 0;
    doc.font(FONT.bold).fontSize(10.5).fillColor(COLORS.text)
      .text(title, left, y, { width: width - dateWidth - 8 });
    const afterTitle = doc.y;
    if (date) {
      doc.font(FONT.regular).fontSize(9.5).fillColor(COLORS.muted)
        .text(date, right - dateWidth, y + 1, { width: dateWidth, align: "right" });
    }
    doc.y = Math.max(afterTitle, doc.y);
    doc.fillColor(COLORS.text);
  };

  const subRow = (text) => {
    if (!text) return;
    doc.font(FONT.italic).fontSize(9.5).fillColor(COLORS.muted).text(text, left, doc.y, { width });
    doc.fillColor(COLORS.text);
  };

  const bullets = (items) => {
    for (const item of items) {
      ensureSpace(14);
      const y = doc.y + 1.5;
      doc.font(FONT.regular).fontSize(9.8).fillColor(COLORS.text).text("•", left + 4, y);
      doc.text(item, left + 14, y, { width: width - 14, lineGap: 1.2 });
    }
  };

  const paragraph = (text) => {
    doc.font(FONT.regular).fontSize(9.8).fillColor(COLORS.text)
      .text(text, left, doc.y + 1.5, { width, lineGap: 1.5, align: "left" });
  };

  // "Label: value" on one line, label in bold
  const labelled = (label, value) => {
    ensureSpace(14);
    doc.font(FONT.bold).fontSize(9.8).fillColor(COLORS.text)
      .text(`${label}: `, left, doc.y + 1.5, { continued: true, width });
    doc.font(FONT.regular).text(value, { width });
  };

  // Writes "a | b | c" (centered or left-aligned), with clickable items where a link is given
  const linkLine = (items, fontSize, { align = "center", sep = "  |  " } = {}) => {
    const parts = items.filter((i) => i.text);
    if (!parts.length) return;
    doc.font(FONT.regular).fontSize(fontSize);
    const total = parts.reduce((w, p, i) => w + doc.widthOfString(p.text) + (i ? doc.widthOfString(sep) : 0), 0);
    let x = align === "center" ? left + Math.max(0, (width - total) / 2) : left;
    const y = doc.y;
    if (total > width) {
      // Too long for one line: let it wrap centered, without per-item links
      doc.fillColor(COLORS.muted).text(parts.map((p) => p.text).join(sep), left, y, { width, align });
      return;
    }
    parts.forEach((p, i) => {
      if (i) {
        doc.fillColor(COLORS.rule).text(sep, x, y, { width: doc.widthOfString(sep) + 1, lineBreak: false });
        x += doc.widthOfString(sep);
      }
      // An explicit width is required for pdfkit to size the clickable area
      const w = doc.widthOfString(p.text);
      doc.fillColor(p.link ? COLORS.link : COLORS.muted)
        .text(p.text, x, y, { width: w + 1, lineBreak: false, ...(p.link && { link: p.link }) });
      x += w;
    });
    doc.y = y + fontSize + 4;
    doc.x = left;
  };

  const info = resume.personalInfo || {};
  const education = (resume.education || []).filter((e) => filled(e, ["institution", "degree", "field"]));
  const experience = (resume.experience || []).filter((e) => filled(e, ["company", "position"]));
  const projects = (resume.projects || []).filter((p) => filled(p, ["name"]));
  const certifications = (resume.certifications || []).filter((c) => filled(c, ["name"]));
  const achievements = (resume.achievements || []).filter((a) => filled(a, ["description"]));
  const technical = (resume.skills?.technical || []).map(clean).filter(Boolean);
  const soft = (resume.skills?.soft || []).map(clean).filter(Boolean);

  // ---------- Header ----------
  doc.font(FONT.bold).fontSize(22).fillColor(COLORS.text)
    .text(clean(info.fullName) || "Your Name", left, doc.y, { width, align: "center", characterSpacing: 0.5 });
  doc.moveDown(0.25);
  linkLine(
    [
      { text: clean(info.email), link: clean(info.email) ? `mailto:${clean(info.email)}` : null },
      { text: clean(info.phone), link: clean(info.phone) ? `tel:${clean(info.phone).replace(/[^\d+]/g, "")}` : null },
      { text: clean(info.location) },
    ],
    9.5
  );
  linkLine(
    ["linkedin", "github", "portfolio"].map((k) => ({ text: displayUrl(info[k]), link: hrefOf(info[k]) })),
    9.5
  );

  // ---------- Sections ----------
  const renderSummary = () => {
    if (!clean(info.objective)) return;
    section("Professional Summary");
    paragraph(clean(info.objective));
  };

  const renderExperience = () => {
    if (!experience.length) return;
    section("Experience");
    experience.forEach((exp, i) => {
      if (i) doc.moveDown(0.45);
      headingRow(clean(exp.position) || clean(exp.company), dateRange(exp.startDate, exp.endDate, exp.current));
      subRow([clean(exp.position) ? clean(exp.company) : "", clean(exp.location)].filter(Boolean).join(" · "));
      bullets([...toBullets(exp.description), ...(exp.achievements || []).map(clean).filter(Boolean)]);
    });
  };

  const renderProjects = () => {
    if (!projects.length) return;
    section("Projects");
    projects.forEach((proj, i) => {
      if (i) doc.moveDown(0.45);
      // A start date without an end date means the project is ongoing
      headingRow(clean(proj.name), dateRange(proj.startDate, proj.endDate, Boolean(clean(proj.startDate)) && !clean(proj.endDate)));
      if (clean(proj.technologies)) labelled("Tech Stack", clean(proj.technologies));
      // Older resumes have a single "link" that is often a GitHub repo
      const links = [
        { label: /github\.com/i.test(proj.link || "") ? "GitHub" : "Live", url: proj.link },
        { label: "GitHub", url: proj.github },
      ].filter((l) => hrefOf(l.url));
      if (links.length) {
        ensureSpace(14);
        doc.y += 1.5;
        linkLine(links.map((l) => ({ text: `${l.label}: ${displayUrl(l.url)}`, link: hrefOf(l.url) })), 9.3, { align: "left", sep: "   ·   " });
        doc.y -= 2;
        doc.fillColor(COLORS.text);
      }
      bullets(toBullets(proj.description));
    });
  };

  const renderEducation = () => {
    if (!education.length) return;
    section("Education");
    education.forEach((edu, i) => {
      if (i) doc.moveDown(0.45);
      const degree = [clean(edu.degree), clean(edu.field)].filter(Boolean).join(", ");
      headingRow(clean(edu.institution) || degree, dateRange(edu.startDate, edu.endDate, false));
      const gpa = clean(edu.gpa);
      const gpaText = gpa ? (/gpa|%|percent/i.test(gpa) ? gpa : `CGPA: ${gpa}`) : "";
      subRow([clean(edu.institution) ? degree : "", gpaText].filter(Boolean).join(" · "));
      bullets(toBullets(edu.description));
    });
  };

  const renderSkills = () => {
    if (!technical.length && !soft.length) return;
    section("Skills");
    if (technical.length) labelled("Technical", technical.join(", "));
    if (soft.length) labelled("Soft Skills", soft.join(", "));
  };

  const renderCertifications = () => {
    if (!certifications.length) return;
    section("Certifications & Training");
    certifications.forEach((cert, i) => {
      if (i) doc.moveDown(0.3);
      headingRow(clean(cert.name), formatDate(cert.date));
      subRow([clean(cert.issuer), clean(cert.location)].filter(Boolean).join(" · "));
    });
  };

  const renderAchievements = () => {
    if (!achievements.length) return;
    section("Achievements");
    bullets(achievements.flatMap((a) => toBullets(a.description)));
  };

  // Freshers lead with education; experienced candidates lead with experience
  renderSummary();
  if (experience.length) {
    renderExperience();
    renderProjects();
    renderEducation();
  } else {
    renderEducation();
    renderProjects();
  }
  renderSkills();
  renderCertifications();
  renderAchievements();

  doc.end();
};

export const resumeFileName = (resume) =>
  `${(clean(resume.personalInfo?.fullName) || "resume").replace(/[^\w]+/g, "_").replace(/^_|_$/g, "").toLowerCase() || "resume"}_resume.pdf`;
