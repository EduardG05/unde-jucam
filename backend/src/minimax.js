function alegeTerenul(timpi, terenuri) {
  const clasament = terenuri.map((teren, k) => {
    const timpiTeren = timpi.map((randJucator) => randJucator[k]);
    return {
      teren: teren,
      timp_maxim: Math.max(...timpiTeren),
      suma: timpiTeren.reduce((total, t) => total + t, 0)
    };
  });
  clasament.sort((a, b) => {
    if (a.timp_maxim !== b.timp_maxim) {
      return a.timp_maxim - b.timp_maxim;
    }
    return a.suma - b.suma;
  });
  return {
    recomandat: clasament[0],
    clasament: clasament
  };
}

module.exports = { alegeTerenul };
