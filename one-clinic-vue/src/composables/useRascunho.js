export function chaveRascunhoCliente(clienteId = null) {
  return clienteId
    ? `oneclinic:rascunho:cliente:${clienteId}`
    : "oneclinic:rascunho:cliente:novo";
}

export function gravarRascunho(chave, dados) {
  if (!chave) return null;

  const registro = {
    dados,
    salvoEm: Date.now(),
  };

  try {
    localStorage.setItem(chave, JSON.stringify(registro));
  } catch {
    return null;
  }

  return registro;
}

export function lerRascunho(chave) {
  if (!chave) return null;

  try {
    const bruto = localStorage.getItem(chave);
    if (!bruto) return null;

    const parsed = JSON.parse(bruto);
    if (!parsed || typeof parsed !== "object" || !parsed.dados) {
      return null;
    }

    return parsed;
  } catch {
    return null;
  }
}

export function removerRascunho(chave) {
  if (!chave) return;

  try {
    localStorage.removeItem(chave);
  } catch {
  }
}

export function criarGravadorDeRascunho(atrasoMs = 500) {
  let temporizador = null;

  const cancelar = () => {
    if (temporizador !== null) {
      clearTimeout(temporizador);
      temporizador = null;
    }
  };

  const agendar = (chave, dados) => {
    cancelar();
    temporizador = setTimeout(() => {
      temporizador = null;
      gravarRascunho(chave, dados);
    }, atrasoMs);
  };

  const imediato = (chave, dados) => {
    cancelar();
    return gravarRascunho(chave, dados);
  };

  return {
    agendar,
    imediato,
    cancelar,
  };
}