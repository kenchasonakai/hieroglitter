document.addEventListener("submit", async (event) => {
  const form = event.target;
  if (!(form instanceof HTMLFormElement) || !form.hasAttribute("data-favorite")) return;
  event.preventDefault();
  const response = await fetch(form.action, {
    method: "POST",
    body: new FormData(form),
    headers: { "X-Requested-With": "fetch" },
  });
  if (!response.ok) return;
  const count = await response.text();
  const slot = form.querySelector("[data-count]");
  if (slot) slot.textContent = `(${count})`;
});

document.addEventListener("click", async (event) => {
  const target = event.target;
  if (!(target instanceof Element)) return;
  const link = target.closest("#more-link");
  if (!(link instanceof HTMLAnchorElement)) return;
  event.preventDefault();
  const url = new URL(link.href);
  url.searchParams.set("partial", "1");
  const response = await fetch(url);
  if (!response.ok) return;
  const html = await response.text();
  const template = document.createElement("template");
  template.innerHTML = html;
  const list = document.querySelector("#post-pagenate");
  if (!list) return;
  for (const item of template.content.querySelectorAll("li")) list.append(item);
  const next = template.content.querySelector("#more-link");
  if (next) link.replaceWith(next);
  else link.remove();
});
