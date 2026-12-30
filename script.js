const root = document.documentElement;
const theme = document.querySelector(".theme");
const menu = document.querySelector(".menu");
const nav = document.querySelector("#nav");
const links = Array.from(nav.querySelectorAll("a"));
const mobile = window.matchMedia("(max-width: 940px)");

for (const photo of document.querySelectorAll(".photo-flip")) {
  const quote = photo.querySelector(".portrait-quote");
  const announcement = photo.parentElement.querySelector(".photo-announcement");
  photo.disabled = false;
  photo.addEventListener("click", () => {
    const flipped = photo.getAttribute("aria-pressed") === "true";
    photo.setAttribute("aria-pressed", String(!flipped));
    if (quote && announcement) announcement.textContent = flipped ? "" : quote.textContent.trim();
  });
}

theme.setAttribute("aria-pressed", String(root.dataset.theme === "dark"));
theme.addEventListener("click", () => {
  const dark = root.dataset.theme !== "dark";
  root.dataset.theme = dark ? "dark" : "light";
  theme.setAttribute("aria-pressed", String(dark));
  try {
    localStorage.setItem("aungaung-theme", root.dataset.theme);
  } catch {
    // Private browsing may disable storage. The toggle still works for this visit.
  }
});

function showMenu(open) {
  menu.setAttribute("aria-expanded", String(open));
  menu.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
  nav.classList.toggle("open", open);
  if (open) links[0].focus({ preventScroll: true });
}

menu.addEventListener("click", () => showMenu(!nav.classList.contains("open")));
document.addEventListener("click", (event) => {
  if (nav.classList.contains("open") && !menu.contains(event.target)) showMenu(false);
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && nav.classList.contains("open")) {
    showMenu(false);
    menu.focus();
  }
});
document.addEventListener("focusin", (event) => {
  if (nav.classList.contains("open") && !nav.contains(event.target) && !menu.contains(event.target)) {
    showMenu(false);
  }
});
mobile.addEventListener("change", () => showMenu(false));

const sections = links.map(link => document.querySelector(link.hash));
const header = document.querySelector(".header");
let current = links[0];
let frame;

function indicateSection() {
  frame = null;
  const guide = header.offsetHeight + Math.min(120, innerHeight / 4);
  const atEnd = scrollY + innerHeight >= root.scrollHeight - 2;
  const index = atEnd ? links.length - 1 : sections.findLastIndex(el => el.getBoundingClientRect().top <= guide);
  const active = links[Math.max(0, index)];
  if (current !== active) {
    current.removeAttribute("aria-current");
    active.setAttribute("aria-current", "location");
    current = active;
  }
}

function scheduleSectionCheck() {
  if (!frame) frame = requestAnimationFrame(indicateSection);
}
window.addEventListener("scroll", scheduleSectionCheck, { passive: true });
window.addEventListener("resize", scheduleSectionCheck);
window.addEventListener("load", scheduleSectionCheck);

const copy = document.querySelector(".copy");
const email = document.querySelector("#email");
const message = document.querySelector(".message");
let clearMessage;
copy.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(email.textContent);
    message.textContent = "Email address copied";
  } catch {
    const selection = window.getSelection();
    selection.selectAllChildren(email);
    message.textContent = "Email selected. Use Copy to save it.";
  }
  clearTimeout(clearMessage);
  clearMessage = setTimeout(() => { message.textContent = ""; }, 3500);
});

// Keep the project content in the HTML and open only the selected preview.
const projectDialog = document.querySelector("#project-dialog");
const projectTitle = projectDialog.querySelector("#project-title");
const projectContent = projectDialog.querySelector(".dialog-content");
const projectActions = projectDialog.querySelector(".dialog-actions");
for (const button of document.querySelectorAll(".open-project")) {
  button.addEventListener("click", () => {
    const project = button.closest("article");
    const details = project.querySelector("template").content.cloneNode(true);
    projectTitle.textContent = project.querySelector("h3").textContent;
    const image = details.querySelector("img");
    const preview = document.createElement("a");
    preview.href = image.src;
    preview.target = "_blank";
    preview.rel = "noopener";
    preview.title = "Open full-size screenshot";
    image.replaceWith(preview);
    preview.append(image);
    preview.after(project.querySelector(".stack").cloneNode(true));
    projectActions.replaceChildren(details.querySelector("a.pill"));
    projectContent.replaceChildren(details);
    projectDialog.showModal();
    projectContent.scrollTop = 0;
  });
}
projectDialog.addEventListener("click", event => {
  if (event.target !== projectDialog) return;
  const box = projectDialog.getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right ||
      event.clientY < box.top || event.clientY > box.bottom) projectDialog.close();
});

function setupProjects(section) {
  const projects = Array.from(section.querySelectorAll(".project"));
  const count = projects.length;
  if (count < 3 || !CSS.supports("width", "1cqi") || !CSS.supports("transform-style", "preserve-3d")) return;

  const viewer = section.querySelector(".work-viewer");
  const stage = viewer.querySelector(".project-stage");
  const wheel = stage.querySelector(".project-wheel");
  const picker = viewer.querySelector(".project-picker");
  const announcement = viewer.querySelector(".project-announcement");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const step = 360 / count;
  const slices = 20;
  // Each image spans 94% of one turn step. The remaining arc separates the projects.
  const arc = step * .94 / slices;
  const radius = 1 / (2 * slices * Math.tan(arc * Math.PI / 360));
  wheel.style.setProperty("--slices", slices);
  wheel.style.setProperty("--radius-ratio", radius);

  projects.forEach((project, index) => {
    const face = document.createElement("div");
    face.className = "project-face";
    face.dataset.index = index;
    face.style.setProperty("--angle", index * step + "deg");
    face.style.setProperty("--image", `url("${project.querySelector(".cover img").src}")`);
    for (let i = 0; i < slices; i++) {
      const slice = document.createElement("span");
      slice.className = "project-slice";
      slice.style.setProperty("--arc", (i - (slices - 1) / 2) * arc + "deg");
      slice.style.setProperty("--offset", i / (slices - 1) * 100 + "%");
      face.append(slice);
    }
    wheel.append(face);

    const name = project.querySelector("h3").textContent;
    const dot = document.createElement("button");
    dot.type = "button";
    dot.setAttribute("aria-label", "Show " + name);
    dot.title = name;
    dot.addEventListener("click", () => select(index));
    picker.append(dot);

    const actions = document.createElement("div");
    actions.className = "project-actions";
    const link = project.querySelector("template").content.querySelector("a.pill").cloneNode(true);
    link.className = "text-link";
    actions.append(project.querySelector(".open-project"), link);
    project.append(actions);
  });

  let current = 0;
  let rotation = 0;
  function turn(angle) {
    wheel.style.setProperty("--rotation", angle + "deg");
  }

  function select(index) {
    // Keep the angle continuous when wrapping between the last and first projects.
    const next = (index + count) % count;
    let distance = next - current;
    if (Math.abs(distance) > count / 2) distance -= Math.sign(distance) * count;
    rotation -= distance * step;
    turn(rotation);
    current = next;
    projects.forEach((project, i) => {
      project.inert = i !== current;
      if (i === current) picker.children[i].setAttribute("aria-current", "true");
      else picker.children[i].removeAttribute("aria-current");
    });
    const name = projects[current].querySelector("h3").textContent;
    announcement.textContent = `${name}, project ${current + 1} of ${count}`;
  }

  viewer.querySelector(".previous-project").addEventListener("click", () => select(current - 1));
  viewer.querySelector(".next-project").addEventListener("click", () => select(current + 1));
  section.addEventListener("keydown", event => {
    if (projectDialog.open || event.target.closest(".section-head") || event.altKey || event.metaKey || event.ctrlKey) return;
    const targets = { ArrowLeft: current - 1, ArrowRight: current + 1, Home: 0, End: count - 1 };
    if (!Object.hasOwn(targets, event.key)) return;
    event.preventDefault();
    select(targets[event.key]);
    picker.children[current].focus({ preventScroll: true });
  });

  let drag;
  stage.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button !== 0) return;
    drag = {
      id: event.pointerId, x: event.clientX, y: event.clientY,
      face: event.target.closest(".project-face"), offset: 0
    };
    stage.setPointerCapture(event.pointerId);
  });
  stage.addEventListener("pointermove", event => {
    if (event.pointerId !== drag?.id) return;
    const dx = event.clientX - drag.x;
    if (!stage.classList.contains("dragging")) {
      const dy = event.clientY - drag.y;
      if (Math.hypot(dx, dy) < 6) return;
      // A drag that ends back at its starting point must not open the dialog.
      drag.face = null;
      if (Math.abs(dx) < Math.abs(dy)) return;
      stage.classList.add("dragging");
    }
    drag.offset = Math.max(-1, Math.min(1, dx / (stage.offsetHeight * 1.3)));
    if (!reduced.matches) turn(rotation + drag.offset * step);
  });
  stage.addEventListener("pointerup", event => {
    if (event.pointerId !== drag?.id) return;
    const { face, offset } = drag;
    drag = null;
    stage.classList.remove("dragging");
    if (offset) {
      select(Math.abs(offset) > .14 ? current - Math.sign(offset) : current);
      picker.children[current].focus({ preventScroll: true });
    } else if (face) {
      const index = Number(face.dataset.index);
      if (index === current) {
        const details = projects[index].querySelector(".open-project");
        details.focus({ preventScroll: true });
        details.click();
      } else {
        select(index);
        picker.children[current].focus({ preventScroll: true });
      }
    }
  });
  stage.addEventListener("lostpointercapture", event => {
    if (event.pointerId !== drag?.id) return;
    drag = null;
    stage.classList.remove("dragging");
    turn(rotation);
  });

  function selectFromHash() {
    const index = projects.findIndex(project => "#" + project.id === location.hash);
    if (index >= 0) {
      select(index);
      section.scrollIntoView({ behavior: "instant" });
    }
  }
  section.classList.add("carousel");
  section.setAttribute("aria-roledescription", "carousel");
  select(0);
  viewer.hidden = false;
  selectFromHash();
  window.addEventListener("hashchange", selectFromHash);
}
setupProjects(document.querySelector("#projects"));

const inquiry = document.querySelector("#inquiry");
const service = inquiry.elements.service;
const formStatus = document.querySelector("#form-status");
const draft = document.querySelector("#draft");
const initialStatus = formStatus.textContent;
function resetFeedback() {
  formStatus.textContent = initialStatus;
  draft.hidden = true;
  draft.value = "";
}

for (const link of document.querySelectorAll("[data-service]")) {
  link.addEventListener("click", event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    service.value = link.dataset.service;
    resetFeedback();
  });
}

inquiry.addEventListener("input", event => {
  event.target.setCustomValidity("");
  resetFeedback();
});
function prepareEmail() {
  for (const field of [inquiry.elements.name, inquiry.elements.message]) {
    field.setCustomValidity(field.value.trim() ? "" : "Please enter more than spaces.");
  }
  if (!inquiry.reportValidity()) return;
  const fields = new FormData(inquiry);
  const topic = service.selectedOptions[0].textContent;
  const sender = fields.get("name").trim();
  const subject = topic + " — " + sender;
  const body = [
    "Hi Ace,",
    fields.get("message").trim(),
    sender + "\n" + fields.get("email").trim()
  ].join("\n\n");
  return {subject, body};
}

inquiry.addEventListener("submit", event => {
  event.preventDefault();
  const letter = prepareEmail();
  if (!letter) return;
  const url = inquiry.action + "?subject=" + encodeURIComponent(letter.subject) +
    "&body=" + encodeURIComponent(letter.body.replaceAll("\n", "\r\n"));
  if (url.length > 2000) {
    showDraft(letter, "This message is too long for an email link. Copy it into an email to " + email.textContent + ".");
    return;
  }
  formStatus.textContent = "Send from your email app. If it didn’t open, copy the message and email it to " + email.textContent + ".";
  window.location.href = url;
});

function showDraft(letter, instructions) {
  formStatus.textContent = instructions;
  draft.value = letter.subject + "\n\n" + letter.body;
  draft.hidden = false;
  draft.select();
}

inquiry.querySelector(".copy-draft").addEventListener("click", async () => {
  const letter = prepareEmail();
  if (!letter) return;
  try {
    await navigator.clipboard.writeText(letter.subject + "\n\n" + letter.body);
    draft.hidden = true;
    formStatus.textContent = "Message copied. Paste it into an email to " + email.textContent + ".";
  } catch {
    showDraft(letter, "Your message is selected. Copy it into an email to " + email.textContent + ".");
  }
});

// Nothing starts hidden, even if scripts or animation are unavailable.
if ("IntersectionObserver" in window && matchMedia("(prefers-reduced-motion: no-preference)").matches) {
  const reveal = new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) {
      if (!isIntersecting) continue;
      target.classList.add("enter");
      target.addEventListener("animationend", () => target.classList.remove("enter"), {once: true});
      reveal.unobserve(target);
    }
  });
  document.querySelectorAll(".services > a, .about > div:last-child, .skill-groups > div, .experience li, #inquiry")
    .forEach(element => reveal.observe(element));
}
