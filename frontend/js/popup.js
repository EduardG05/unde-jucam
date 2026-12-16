import { cerereApi } from "./api.js";

async function notaMedie(event) {
  const element = document.createElement("p");
  try {
    const rezultat = await cerereApi("/api/terenuri/" + event.graphic.attributes.id_teren + "/recenzii", "GET");
    element.textContent = rezultat.numar_recenzii > 0
      ? "Nota medie: " + rezultat.nota_medie + " (" + rezultat.numar_recenzii + " recenzii)"
      : "Nota medie: nicio recenzie inca";
  } catch {
    element.textContent = "Nota medie: indisponibila";
  }
  return element;
}

export const sablonPopup = {
  title: "{nume}",
  outFields: ["*"],
  actions: [
    { type: "button", id: "vezi-meciuri", title: "Vezi meciuri", icon: "calendar" },
    { type: "button", id: "recenzie", title: "Recenzie", icon: "star" }
  ],
  content: [
    {
      type: "fields",
      fieldInfos: [
        { fieldName: "adresa", label: "Adresa" },
        { fieldName: "sector", label: "Sector" },
        { fieldName: "telefon", label: "Telefon" },
        { fieldName: "jucatori_echipa", label: "Jucatori pe echipa" },
        { fieldName: "pret_ora", label: "Pret pe ora (lei)" },
        { fieldName: "acoperit_iarna", label: "Acoperit cu balon iarna" },
        { fieldName: "nocturna", label: "Nocturna" },
        { fieldName: "gratuit", label: "Gratuit" }
      ]
    },
    {
      type: "custom",
      creator: notaMedie
    }
  ]
};
