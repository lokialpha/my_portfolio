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
  document.querySelectorAll(".feature, .project, .services > a, .about > div:last-child, .skill-groups > div, .experience li, #inquiry")
    .forEach(element => reveal.observe(element));
}
