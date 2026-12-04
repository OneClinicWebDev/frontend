import api from "@/services/api";

const CHAVE_FILA = "oneclinic:fila_offline";
const ouvintes = new Set();

let sincronizando = false;

const gerarId = () => {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
};

const lerFila = () => {
  try {
    const bruto = localStorage.getItem(CHAVE_FILA);
    if (!bruto) return [];
    const lista = JSON.parse(bruto);
    return Array.isArray(lista) ? lista : [];
  } catch {
    return [];
  }
};

const notificar = (lista = lerFila()) => {
  ouvintes.forEach((ouvinte) => {
    try {
      ouvinte(lista);
    } catch {
    }
  });
};

const salvarFila = (lista) => {
  try {
    localStorage.setItem(CHAVE_FILA, JSON.stringify(lista));
  } catch {
  }
  notificar(lista);
};

const extrairMensagemErro = (error) => {
  const data = error?.response?.data;

  if (!data) {
    return "O servidor recusou o envio.";
  }

  if (typeof data === "string") {
    return data;
  }

  const primeira = Object.values(data)
    .flat(Infinity)
    .find((valor) => typeof valor === "string");

  return primeira || "O servidor recusou o envio.";
};

export function ehFalhaTemporaria(error) {
  if (!error) return false;

  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return true;
  }

  if (!error.response) {
    return true;
  }

  const status = error.response.status;
  return status === 408 || status === 429 || status >= 500;
}

export function assinarFila(ouvinte) {
  ouvintes.add(ouvinte);
  ouvinte(lerFila());
  return () => {
    ouvintes.delete(ouvinte);
  };
}

export function enfileirar(item) {
  const atual = lerFila();
  const novoItem = {
    id: gerarId(),
    rotulo: item.rotulo || "Cadastro pendente",
    metodo: item.metodo || "post",
    url: item.url,
    payload: item.payload,
    rascunhoChave: item.rascunhoChave || null,
    formulario: item.formulario || null,
    status: "pendente",
    erro: null,
    criadoEm: Date.now(),
  };

  salvarFila([...atual, novoItem]);
  return novoItem;
}

export function removerDaFila(id) {
  const atual = lerFila();
  const proxima = atual.filter((item) => item.id !== id);
  salvarFila(proxima);
}

export async function enviarFila() {
  if (sincronizando) {
    return { enviados: [], rejeitados: [] };
  }

  const pendentes = lerFila().filter((item) => item.status !== "rejeitado");

  if (pendentes.length === 0) {
    return { enviados: [], rejeitados: [] };
  }

  sincronizando = true;

  const enviados = [];
  const rejeitados = [];
  const idsEnviados = new Set();
  const mapaRejeitados = new Map();

  try {
    for (const item of pendentes) {
      try {
        await api.request({
          method: item.metodo,
          url: item.url,
          data: item.payload,
          timeout: 20000,
        });
        enviados.push(item);
        idsEnviados.add(item.id);
      } catch (error) {
        if (ehFalhaTemporaria(error)) {
          break;
        }

        const itemRejeitado = {
          ...item,
          status: "rejeitado",
          erro: extrairMensagemErro(error),
        };
        rejeitados.push(itemRejeitado);
        mapaRejeitados.set(item.id, itemRejeitado);
      }
    }

    if (idsEnviados.size > 0 || mapaRejeitados.size > 0) {
      const filaAtualizada = lerFila()
        .filter((item) => !idsEnviados.has(item.id))
        .map((item) => mapaRejeitados.get(item.id) || item);

      salvarFila(filaAtualizada);
    }

    return { enviados, rejeitados };
  } finally {
    sincronizando = false;
  }
}

export function iniciarSincronizacao(aoConcluir, intervaloMs = 30000) {
  const executar = async () => {
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      return;
    }

    const existePendente = lerFila().some((item) => item.status !== "rejeitado");
    if (!existePendente) {
      return;
    }

    const resultado = await enviarFila();
    if (
      typeof aoConcluir === "function" &&
      (resultado.enviados.length > 0 || resultado.rejeitados.length > 0)
    ) {
      aoConcluir(resultado);
    }
  };

  const aoAlterarStorage = (event) => {
    if (event.key === CHAVE_FILA) {
      notificar();
    }
  };

  window.addEventListener("online", executar);
  window.addEventListener("storage", aoAlterarStorage);

  const temporizador = setInterval(executar, intervaloMs);
  executar();

  return () => {
    window.removeEventListener("online", executar);
    window.removeEventListener("storage", aoAlterarStorage);
    clearInterval(temporizador);
  };
}