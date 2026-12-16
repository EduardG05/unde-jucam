export function arataTab(id) {
  document.querySelectorAll("#taburi .tab").forEach((buton) => {
    buton.classList.toggle("activ", buton.dataset.tab === id);
  });
  document.querySelectorAll("#panou-lateral .tab-continut").forEach((sectiune) => {
    sectiune.hidden = sectiune.id !== id;
  });
}

document.querySelectorAll("#taburi .tab").forEach((buton) => {
  buton.addEventListener("click", () => arataTab(buton.dataset.tab));
});
