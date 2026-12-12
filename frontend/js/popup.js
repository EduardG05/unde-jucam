export const sablonPopup = {
  title: "{nume}",
  actions: [
    { type: "button", id: "vezi-meciuri", title: "Vezi meciuri", icon: "calendar" }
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
    }
  ]
};
