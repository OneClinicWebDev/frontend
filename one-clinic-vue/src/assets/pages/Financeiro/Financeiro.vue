<template>
  <div class="g-page">
    <main class="g-content">
      <section class="g-painel">
        <nav class="g-tabs" aria-label="Seções do financeiro">
          <button
            v-for="t in abas"
            :key="t.id"
            type="button"
            :class="['g-tab', { ativa: aba === t.id }]"
            @click="aba = t.id"
          >
            {{ t.rotulo }}
          </button>
        </nav>
        <div class="g-painel-acoes">
          <button
            v-if="aba === 'faturas' || aba === 'acobrar'"
            type="button"
            class="g-btn g-btn-primario"
            @click="abrirFatura(null)"
          >
            Nova fatura
          </button>
          <button
            v-if="aba === 'cobrancas'"
            type="button"
            class="g-btn g-btn-primario"
            @click="novaCobrancaAberta = true"
          >
            Nova cobrança
          </button>
          <button
            v-if="aba === 'cobrancas' || aba === 'pagamentos'"
            type="button"
            class="g-btn g-btn-ghost"
            @click="abrirExtrato('cliente')"
          >
            Extrato do cliente
          </button>
          <button
            v-if="(aba === 'resumo' || aba === 'hoje') && ehAdmin"
            type="button"
            class="g-btn g-btn-ghost"
            @click="abrirExtrato('clinica')"
          >
            Extrato da clínica
          </button>
          <button
            v-if="aba === 'despesas' && ehAdmin"
            type="button"
            class="g-btn g-btn-primario"
            @click="abrirDespesa(null)"
          >
            Nova despesa
          </button>
        </div>
      </section>

      <PainelAlertas
        ref="painel"
        :prefixos="ehAdmin ? ['COBRANCA', 'DESPESA', 'MES'] : ['COBRANCA']"
      />

      <section v-if="aba === 'hoje'" class="g-card">
        <div class="g-filtros" style="margin-bottom: 14px">
          <label v-if="ehAdmin" class="g-campo">
            <span>Dia</span>
            <input v-model="diaCaixa" type="date" :max="hoje" />
          </label>
        </div>
        <div v-if="caixa" class="g-grid-stats">
          <div class="g-stat destaque-ok">
            <strong>{{ formatarMoeda(caixa.recebido) }}</strong
            ><span>Recebido em {{ formatarDataIso(caixa.data) }}</span>
          </div>
          <div class="g-stat">
            <strong>{{ caixa.quantidade_pagamentos }}</strong
            ><span>Recebimentos no dia</span>
          </div>
          <div
            :class="['g-stat', Number(caixa.em_atraso_valor) > 0 ? 'destaque-ruim' : '']"
          >
            <strong>{{ formatarMoeda(caixa.em_atraso_valor) }}</strong
            ><span>Em atraso ({{ caixa.em_atraso_cobrancas }} cobranças)</span>
          </div>
        </div>
        <div
          v-if="caixa && caixa.por_forma.length"
          class="g-lista-barras"
          style="margin-top: 18px"
        >
          <h3>Por forma de pagamento</h3>
          <div v-for="f in caixa.por_forma" :key="f.forma">
            <div class="g-resumo-linha">
              <span>{{ f.forma }} ({{ f.quantidade }})</span
              ><strong>{{ formatarMoeda(f.total) }}</strong>
            </div>
            <div class="g-barra">
              <span :style="{ width: percentual(f.total, caixa.recebido) }"></span>
            </div>
          </div>
        </div>
        <div v-if="caixa && !caixa.por_forma.length" class="g-vazio">
          <p>Nenhum recebimento neste dia.</p>
        </div>
        <div style="margin-top: 16px; display: flex; gap: 8px; flex-wrap: wrap">
          <button type="button" class="g-btn g-btn-ghost" @click="verAtrasadas">
            Ver cobranças em atraso
          </button>
        </div>
      </section>

      <section v-if="aba === 'acobrar'" class="g-card">
        <div class="g-filtros">
          <label class="g-campo g-busca"
            ><span>Buscar</span
            ><input
              v-model="fAco.busca"
              type="text"
              maxlength="100"
              placeholder="Cliente, procedimento ou profissional"
          /></label>
          <label class="g-campo"
            ><span>Realizados de</span><input v-model="fAco.de" type="date"
          /></label>
          <label class="g-campo"
            ><span>Até</span><input v-model="fAco.ate" type="date"
          /></label>
        </div>
        <p class="g-texto-apoio" style="margin-top: 10px">
          Atendimentos concluídos que ainda não têm cobrança e não fazem parte de pacote.
          Atendimentos de pacote já são cobrados na venda do pacote.
        </p>
        <div class="g-tabela-wrap" style="margin-top: 10px">
          <table v-if="aCobrar.length" class="g-tabela">
            <thead>
              <tr>
                <th>Realizado em</th>
                <th>Cliente</th>
                <th>Procedimento</th>
                <th>Profissional</th>
                <th class="num">Valor</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="p in aCobrar" :key="p.id">
                <td>{{ formatarDataHora(p.realizado_em) }}</td>
                <td>{{ p.cliente_nome }}</td>
                <td>{{ p.servico_nome }}</td>
                <td>{{ p.profissional_nome }}</td>
                <td class="num">{{ formatarMoeda(p.valor) }}</td>
                <td>
                  <div class="acoes">
                    <button
                      type="button"
                      class="g-btn g-btn-mini g-btn-primario"
                      @click="abrirFatura({ cliente: p.cliente, procedimento: p.id })"
                    >
                      Cobrar
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
          <div v-else-if="!carregando" class="g-vazio">
            <p>Nenhum atendimento aguardando cobrança.</p>
          </div>
          <div v-else class="g-vazio"><i class="pi pi-spin pi-spinner"></i></div>
        </div>
        <Paginacao
          :pagina="fAco.pagina"
          :total="totalACobrar"
          @mudar="(n) => (fAco.pagina = n)"
        />
      </section>

      <section v-if="aba === 'faturas'" class="g-card">
        <div class="g-filtros">
          <label class="g-campo g-busca"
            ><span>Buscar</span
            ><input
              v-model="fFat.busca"
              type="text"
              maxlength="100"
              placeholder="Descrição ou cliente"
          /></label>
          <label class="g-campo"
            ><span>Criadas de</span><input v-model="fFat.de" type="date"
          /></label>
          <label class="g-campo"
            ><span>Até</span><input v-model="fFat.ate" type="date"
          /></label>
        </div>
        <div class="g-tabela-wrap" style="margin-top: 14px">
          <table v-if="faturas.length" class="g-tabela">
            <thead>
              <tr>
                <th>Fatura</th>
                <th>Cliente</th>
                <th>Partes</th>
                <th class="num">Total</th>
                <th class="num">Falta</th>
                <th>Situação</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="f in faturas" :key="f.id">
                <td>
                  #{{ f.id
                  }}<span class="g-sub"
                    >{{ f.descricao || "Fatura combinada" }} ·
                    {{ formatarDataHora(f.created_at) }}</span
                  >
                </td>
                <td>{{ f.cliente_nome || "—" }}</td>
                <td>{{ f.partes.length }}</td>
                <td class="num">{{ formatarMoeda(f.total) }}</td>
                <td class="num">{{ formatarMoeda(f.saldo) }}</td>
                <td>
                  <span :class="['g-badge', classeCobranca(f)]">{{
                    STATUS_COBRANCA[f.status]
                  }}</span>
                </td>
                <td>
                  <div class="acoes">
                    <button
                      type="button"
                      class="g-btn g-btn-mini g-btn-ghost"
                      @click="abrirDetalheFatura(f)"
                    >
                      Abrir
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
          <div v-else-if="!carregando" class="g-vazio">
            <p>
              Nenhuma fatura no filtro. Use "Nova fatura" para combinar procedimentos e
              produtos.
            </p>
          </div>
          <div v-else class="g-vazio"><i class="pi pi-spin pi-spinner"></i></div>
        </div>
        <Paginacao
          :pagina="fFat.pagina"
          :total="totalFaturas"
          @mudar="(n) => (fFat.pagina = n)"
        />
      </section>

      <RelatoriosPanel v-if="aba === 'relatorios'" :permitidos="[]" @aviso="avisar" />

      <section v-if="aba === 'cobrancas'" class="g-card">
        <div class="g-filtros">
          <label class="g-campo g-busca"
            ><span>Buscar</span
            ><input
              v-model="fCob.busca"
              type="text"
              maxlength="100"
              placeholder="Descrição ou cliente"
          /></label>
          <label class="g-campo">
            <span>Situação</span>
            <select v-model="fCob.status">
              <option value="">Todas</option>
              <option
                v-for="(rotulo, valor) in STATUS_COBRANCA"
                :key="valor"
                :value="valor"
              >
                {{ rotulo }}
              </option>
            </select>
          </label>
          <label class="g-campo">
            <span>Origem</span>
            <select v-model="fCob.origem">
              <option value="">Todas</option>
              <option
                v-for="(rotulo, valor) in ORIGENS_COBRANCA"
                :key="valor"
                :value="valor"
              >
                {{ rotulo }}
              </option>
            </select>
          </label>
          <label class="g-campo">
            <span>Vencimento</span>
            <select v-model="fCob.situacao">
              <option value="">Todos</option>
              <option value="atrasadas">Somente em atraso</option>
            </select>
          </label>
          <label class="g-campo"
            ><span>Criadas de</span><input v-model="fCob.de" type="date"
          /></label>
          <label class="g-campo"
            ><span>Até</span><input v-model="fCob.ate" type="date"
          /></label>
        </div>
        <div class="g-tabela-wrap" style="margin-top: 14px">
          <table v-if="cobrancas.length" class="g-tabela">
            <thead>
              <tr>
                <th>Descrição</th>
                <th>Cliente</th>
                <th>Vencimento</th>
                <th class="num">Total</th>
                <th class="num">Falta</th>
                <th>Situação</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="c in cobrancas" :key="c.id">
                <td>
                  {{ c.descricao
                  }}<span class="g-sub"
                    >{{ ORIGENS_COBRANCA[c.origem_tipo] }} ·
                    {{ formatarDataHora(c.created_at) }}</span
                  >
                </td>
                <td>{{ c.cliente_nome || "—" }}</td>
                <td>{{ c.vencimento ? formatarDataIso(c.vencimento) : "—" }}</td>
                <td class="num">{{ formatarMoeda(c.valor_total) }}</td>
                <td class="num">{{ formatarMoeda(c.saldo) }}</td>
                <td>
                  <span :class="['g-badge', classeCobranca(c)]">{{
                    c.em_atraso ? "Em atraso" : STATUS_COBRANCA[c.status]
                  }}</span>
                </td>
                <td>
                  <div class="acoes">
                    <button
                      type="button"
                      class="g-btn g-btn-mini g-btn-ghost"
                      @click="abrirCobranca(c)"
                    >
                      {{
                        ["ABERTA", "PARCIAL"].includes(c.status) ? "Receber" : "Detalhes"
                      }}
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
          <div v-else-if="!carregando" class="g-vazio">
            <p>Nenhuma cobrança no filtro.</p>
          </div>
          <div v-else class="g-vazio"><i class="pi pi-spin pi-spinner"></i></div>
        </div>
        <Paginacao
          :pagina="fCob.pagina"
          :total="totalCobrancas"
          @mudar="(n) => (fCob.pagina = n)"
        />
      </section>

      <section v-if="aba === 'pagamentos'" class="g-card">
        <div class="g-filtros">
          <label class="g-campo">
            <span>Situação</span>
            <select v-model="fPag.status">
              <option value="">Todas</option>
              <option value="CONFIRMADO">Confirmados</option>
              <option value="ESTORNADO">Estornados</option>
            </select>
          </label>
          <label class="g-campo">
            <span>Forma</span>
            <select v-model="fPag.forma">
              <option value="">Todas</option>
              <option v-for="f in formas" :key="f.id" :value="f.id">{{ f.nome }}</option>
            </select>
          </label>
          <label class="g-campo">
            <span>Conta</span>
            <select v-model="fPag.conta">
              <option value="">Todas</option>
              <option v-for="c in contas" :key="c.id" :value="c.id">{{ c.nome }}</option>
            </select>
          </label>
          <label class="g-campo"
            ><span>De</span><input v-model="fPag.de" type="date"
          /></label>
          <label class="g-campo"
            ><span>Até</span><input v-model="fPag.ate" type="date"
          /></label>
        </div>
        <div class="g-tabela-wrap" style="margin-top: 14px">
          <table v-if="pagamentos.length" class="g-tabela">
            <thead>
              <tr>
                <th>Data</th>
                <th>Cobrança</th>
                <th>Forma / conta</th>
                <th class="num">Valor</th>
                <th class="num">Líquido</th>
                <th>Situação</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="p in pagamentos" :key="p.id">
                <td>{{ formatarDataIso(p.data_pagamento) }}</td>
                <td>
                  {{ p.descricao
                  }}<span class="g-sub">{{ p.cliente_nome || "Sem cliente" }}</span>
                </td>
                <td>
                  {{ p.forma_nome }}<span class="g-sub">{{ p.conta_nome }}</span>
                </td>
                <td class="num">{{ formatarMoeda(p.valor) }}</td>
                <td class="num">{{ formatarMoeda(p.valor_liquido) }}</td>
                <td>
                  <span :class="['g-badge', p.status === 'CONFIRMADO' ? 'ok' : 'ruim']">{{
                    p.status === "CONFIRMADO" ? "Confirmado" : "Estornado"
                  }}</span>
                </td>
                <td>
                  <div class="acoes">
                    <button
                      v-if="ehAdmin && p.status === 'CONFIRMADO'"
                      type="button"
                      class="g-btn g-btn-mini g-btn-ghost"
                      @click="pagamentoParaEstornar = p"
                    >
                      Estornar
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
          <div v-else-if="!carregando" class="g-vazio">
            <p>Nenhum pagamento no filtro.</p>
          </div>
          <div v-else class="g-vazio"><i class="pi pi-spin pi-spinner"></i></div>
        </div>
        <Paginacao
          :pagina="fPag.pagina"
          :total="totalPagamentos"
          @mudar="(n) => (fPag.pagina = n)"
        />
      </section>

      <section v-if="aba === 'despesas' && ehAdmin" class="g-card">
        <div class="g-filtros">
          <label class="g-campo g-busca"
            ><span>Buscar</span
            ><input
              v-model="fDes.busca"
              type="text"
              maxlength="100"
              placeholder="Descrição ou fornecedor"
          /></label>
          <label class="g-campo">
            <span>Situação</span>
            <select v-model="fDes.status">
              <option value="">Todas</option>
              <option
                v-for="(rotulo, valor) in STATUS_DESPESA"
                :key="valor"
                :value="valor"
              >
                {{ rotulo }}
              </option>
            </select>
          </label>
          <label class="g-campo">
            <span>Vencimento</span>
            <select v-model="fDes.situacao">
              <option value="">Todos</option>
              <option value="atrasadas">Somente vencidas</option>
            </select>
          </label>
          <label class="g-campo">
            <span>Categoria</span>
            <select v-model="fDes.categoria">
              <option value="">Todas</option>
              <option v-for="c in categoriasDespesa" :key="c.id" :value="c.id">
                {{ c.nome }}
              </option>
            </select>
          </label>
          <label class="g-campo"
            ><span>Vence de</span><input v-model="fDes.de" type="date"
          /></label>
          <label class="g-campo"
            ><span>Até</span><input v-model="fDes.ate" type="date"
          /></label>
        </div>
        <div class="g-tabela-wrap" style="margin-top: 14px">
          <table v-if="despesas.length" class="g-tabela">
            <thead>
              <tr>
                <th>Descrição</th>
                <th>Categoria</th>
                <th>Vencimento</th>
                <th class="num">Valor</th>
                <th>Situação</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="d in despesas" :key="d.id">
                <td>
                  {{ d.descricao
                  }}<span class="g-sub"
                    >{{ d.fornecedor || "Sem fornecedor"
                    }}{{
                      d.recorrencia !== "NENHUMA"
                        ? ` · ${d.recorrencia === "MENSAL" ? "mensal" : "anual"}`
                        : ""
                    }}</span
                  >
                </td>
                <td>{{ d.categoria_nome || "—" }}</td>
                <td>{{ formatarDataIso(d.vencimento) }}</td>
                <td class="num">{{ formatarMoeda(d.valor) }}</td>
                <td>
                  <span :class="['g-badge', classeDespesa(d)]">{{
                    d.status === "ABERTA" && d.vencimento < hoje
                      ? "Vencida"
                      : STATUS_DESPESA[d.status]
                  }}</span>
                  <span v-if="d.pago_em" class="g-sub"
                    >pago em {{ formatarDataIso(d.pago_em) }}</span
                  >
                </td>
                <td>
                  <div class="acoes">
                    <button
                      v-if="d.status === 'ABERTA'"
                      type="button"
                      class="g-btn g-btn-mini g-btn-primario"
                      @click="despesaParaPagar = d"
                    >
                      Pagar
                    </button>
                    <button
                      v-if="d.status === 'ABERTA'"
                      type="button"
                      class="g-btn g-btn-mini g-btn-ghost"
                      @click="abrirDespesa(d)"
                    >
                      Editar
                    </button>
                    <button
                      v-if="d.status === 'ABERTA'"
                      type="button"
                      class="g-btn g-btn-mini g-btn-ghost"
                      @click="acaoDespesa = { tipo: 'cancelar', despesa: d }"
                    >
                      Cancelar
                    </button>
                    <button
                      v-if="d.status === 'PAGA'"
                      type="button"
                      class="g-btn g-btn-mini g-btn-ghost"
                      @click="acaoDespesa = { tipo: 'estornar', despesa: d }"
                    >
                      Estornar
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
          <div v-else-if="!carregando" class="g-vazio">
            <p>Nenhuma despesa no filtro.</p>
          </div>
          <div v-else class="g-vazio"><i class="pi pi-spin pi-spinner"></i></div>
        </div>
        <Paginacao
          :pagina="fDes.pagina"
          :total="totalDespesas"
          @mudar="(n) => (fDes.pagina = n)"
        />
      </section>

      <section v-if="aba === 'resumo' && ehAdmin" class="g-card">
        <div class="g-filtros" style="margin-bottom: 14px">
          <label class="g-campo"
            ><span>De</span><input v-model="fRes.de" type="date" :max="fRes.ate || hoje"
          /></label>
          <label class="g-campo"
            ><span>Até</span><input v-model="fRes.ate" type="date" :min="fRes.de"
          /></label>
          <button type="button" class="g-btn g-btn-ghost" @click="periodoMesAtual">
            Mês atual
          </button>
          <button type="button" class="g-btn g-btn-ghost" @click="periodoUltimosDias(30)">
            Últimos 30 dias
          </button>
          <button type="button" class="g-btn g-btn-ghost" @click="periodoUltimosDias(90)">
            Últimos 90 dias
          </button>
        </div>
        <div v-if="resumo">
          <div class="g-grid-stats">
            <div class="g-stat">
              <strong>{{ formatarMoeda(resumo.receita_bruta) }}</strong
              ><span>Receita recebida</span>
            </div>
            <div class="g-stat">
              <strong>{{ formatarMoeda(resumo.taxas) }}</strong
              ><span>Taxas de pagamento</span>
            </div>
            <div class="g-stat">
              <strong>{{ formatarMoeda(resumo.receita_liquida) }}</strong
              ><span>Receita líquida</span>
            </div>
            <div class="g-stat">
              <strong>{{ formatarMoeda(resumo.despesas_pagas) }}</strong
              ><span>Despesas pagas</span>
            </div>
            <div
              :class="[
                'g-stat',
                Number(resumo.resultado) >= 0 ? 'destaque-ok' : 'destaque-ruim',
              ]"
            >
              <strong>{{ formatarMoeda(resumo.resultado) }}</strong
              ><span
                >Resultado{{
                  resumo.margem_percentual !== null
                    ? ` · margem ${String(resumo.margem_percentual).replace(".", ",")}%`
                    : ""
                }}</span
              >
            </div>
            <div class="g-stat">
              <strong>{{ formatarMoeda(resumo.a_receber_no_periodo) }}</strong
              ><span>A receber no período</span>
            </div>
            <div class="g-stat">
              <strong>{{ formatarMoeda(resumo.a_pagar_no_periodo) }}</strong
              ><span>A pagar no período</span>
            </div>
            <div class="g-stat">
              <strong>{{ formatarMoeda(resumo.vendas_produtos) }}</strong
              ><span
                >Vendas de produtos (custo
                {{ formatarMoeda(resumo.custo_produtos_vendidos) }})</span
              >
            </div>
            <div class="g-stat">
              <strong>{{ formatarMoeda(resumo.valor_em_estoque) }}</strong
              ><span>Valor em estoque (custo)</span>
            </div>
          </div>
          <div class="g-card" style="margin-top: 18px">
            <h3>Faturamento dos atendimentos</h3>
            <p class="g-texto-apoio">
              Soma dos atendimentos concluídos no período, com o valor registrado no
              momento da conclusão. É diferente de “Receita recebida”, que considera
              apenas os pagamentos lançados no Financeiro: atendimentos antigos podem ter
              sido faturados sem recebimento registrado aqui.
            </p>
            <div class="g-grid-stats" style="margin: 12px 0">
              <div class="g-stat destaque-ok">
                <strong>{{ formatarMoeda(resumo.atendimentos.total) }}</strong
                ><span>Faturado em atendimentos</span>
              </div>
              <div class="g-stat">
                <strong>{{ resumo.atendimentos.quantidade }}</strong
                ><span>Atendimentos concluídos</span>
              </div>
              <div class="g-stat">
                <strong>{{ formatarMoeda(resumo.atendimentos.ticket_medio) }}</strong
                ><span>Ticket médio</span>
              </div>
            </div>
            <div class="g-duas-colunas">
              <div>
                <h3>Por procedimento</h3>
                <div v-if="resumo.atendimentos.por_servico.length" class="g-lista-barras">
                  <div v-for="i in resumo.atendimentos.por_servico" :key="i.servico">
                    <div class="g-resumo-linha">
                      <span>{{ i.servico }} ({{ i.quantidade }})</span
                      ><strong>{{ formatarMoeda(i.total) }}</strong>
                    </div>
                    <div class="g-barra">
                      <span
                        :style="{ width: percentual(i.total, resumo.atendimentos.total) }"
                      ></span>
                    </div>
                  </div>
                </div>
                <p v-else class="g-texto-apoio">
                  Nenhum atendimento concluído no período.
                </p>
              </div>
              <div>
                <h3>Por profissional</h3>
                <div
                  v-if="resumo.atendimentos.por_profissional.length"
                  class="g-lista-barras"
                >
                  <div
                    v-for="i in resumo.atendimentos.por_profissional"
                    :key="i.profissional"
                  >
                    <div class="g-resumo-linha">
                      <span>{{ i.profissional }} ({{ i.quantidade }})</span
                      ><strong>{{ formatarMoeda(i.total) }}</strong>
                    </div>
                    <div class="g-barra">
                      <span
                        :style="{ width: percentual(i.total, resumo.atendimentos.total) }"
                      ></span>
                    </div>
                  </div>
                </div>
                <p v-else class="g-texto-apoio">
                  Nenhum atendimento concluído no período.
                </p>
              </div>
            </div>
          </div>
          <div class="g-duas-colunas" style="margin-top: 18px">
            <div class="g-card">
              <h3>Receita por origem</h3>
              <div v-if="resumo.por_origem.length" class="g-lista-barras">
                <div v-for="o in resumo.por_origem" :key="o.origem">
                  <div class="g-resumo-linha">
                    <span>{{ ORIGENS_COBRANCA[o.origem] || o.origem }}</span
                    ><strong>{{ formatarMoeda(o.total) }}</strong>
                  </div>
                  <div class="g-barra">
                    <span
                      :style="{ width: percentual(o.total, resumo.receita_bruta) }"
                    ></span>
                  </div>
                </div>
              </div>
              <p v-else class="g-texto-apoio">Sem receitas no período.</p>
            </div>
            <div class="g-card">
              <h3>Receita por forma de pagamento</h3>
              <div v-if="resumo.por_forma.length" class="g-lista-barras">
                <div v-for="f in resumo.por_forma" :key="f.forma">
                  <div class="g-resumo-linha">
                    <span>{{ f.forma }}</span
                    ><strong>{{ formatarMoeda(f.total) }}</strong>
                  </div>
                  <div class="g-barra">
                    <span
                      :style="{ width: percentual(f.total, resumo.receita_bruta) }"
                    ></span>
                  </div>
                </div>
              </div>
              <p v-else class="g-texto-apoio">Sem receitas no período.</p>
            </div>
            <div class="g-card">
              <h3>Despesas por categoria</h3>
              <div v-if="resumo.despesas_por_categoria.length" class="g-lista-barras">
                <div v-for="c in resumo.despesas_por_categoria" :key="c.categoria">
                  <div class="g-resumo-linha">
                    <span>{{ c.categoria }}</span
                    ><strong>{{ formatarMoeda(c.total) }}</strong>
                  </div>
                  <div class="g-barra">
                    <span
                      :style="{ width: percentual(c.total, resumo.despesas_pagas) }"
                    ></span>
                  </div>
                </div>
              </div>
              <p v-else class="g-texto-apoio">Sem despesas pagas no período.</p>
            </div>
          </div>
        </div>
        <div v-else class="g-vazio"><i class="pi pi-spin pi-spinner"></i></div>
      </section>

      <section v-if="aba === 'cadastros' && ehAdmin" class="g-duas-colunas">
        <div class="g-card">
          <h3>Contas</h3>
          <div class="g-tabela-wrap">
            <table class="g-tabela">
              <thead>
                <tr>
                  <th>Nome</th>
                  <th class="num">Saldo</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="c in contas" :key="c.id">
                  <td>
                    {{ c.nome
                    }}<span class="g-sub"
                      >{{ c.tipo === "CAIXA" ? "Caixa" : "Banco"
                      }}{{ c.ativa ? "" : " · inativa" }}</span
                    >
                  </td>
                  <td class="num">{{ formatarMoeda(c.saldo) }}</td>
                  <td>
                    <div class="acoes">
                      <button
                        type="button"
                        class="g-btn g-btn-mini g-btn-ghost"
                        @click="abrirCadastro('conta', c)"
                      >
                        Editar
                      </button>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <button
            type="button"
            class="g-btn g-btn-ghost"
            style="margin-top: 12px"
            @click="abrirCadastro('conta', null)"
          >
            Nova conta
          </button>
        </div>
        <div class="g-card">
          <h3>Formas de pagamento</h3>
          <div class="g-tabela-wrap">
            <table class="g-tabela">
              <thead>
                <tr>
                  <th>Nome</th>
                  <th class="num">Taxa</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="f in formasTodas" :key="f.id">
                  <td>
                    {{ f.nome
                    }}<span class="g-sub"
                      >{{
                        f.tipo === "CREDITO"
                          ? `até ${f.max_parcelas}x`
                          : `${f.prazo_recebimento_dias} dia(s)`
                      }}{{ f.ativa ? "" : " · inativa" }}</span
                    >
                  </td>
                  <td class="num">{{ String(f.taxa_percentual).replace(".", ",") }}%</td>
                  <td>
                    <div class="acoes">
                      <button
                        type="button"
                        class="g-btn g-btn-mini g-btn-ghost"
                        @click="abrirCadastro('forma', f)"
                      >
                        Editar
                      </button>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <button
            type="button"
            class="g-btn g-btn-ghost"
            style="margin-top: 12px"
            @click="abrirCadastro('forma', null)"
          >
            Nova forma
          </button>
        </div>
        <div class="g-card">
          <h3>Categorias financeiras</h3>
          <div class="g-tabela-wrap">
            <table class="g-tabela">
              <thead>
                <tr>
                  <th>Nome</th>
                  <th>Tipo</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="c in categoriasFin" :key="c.id">
                  <td>{{ c.nome }}<span v-if="!c.ativo" class="g-sub">inativa</span></td>
                  <td>{{ c.tipo === "RECEITA" ? "Receita" : "Despesa" }}</td>
                  <td>
                    <div class="acoes">
                      <button
                        type="button"
                        class="g-btn g-btn-mini g-btn-ghost"
                        @click="abrirCadastro('categoria', c)"
                      >
                        Editar
                      </button>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <button
            type="button"
            class="g-btn g-btn-ghost"
            style="margin-top: 12px"
            @click="abrirCadastro('categoria', null)"
          >
            Nova categoria
          </button>
        </div>
        <div class="g-card">
          <h3>Fechamento de mês</h3>
          <p class="g-texto-apoio">
            Mês fechado não aceita novos pagamentos, despesas nem estornos. Só é possível
            fechar meses já encerrados.
          </p>
          <div class="g-filtros" style="margin: 12px 0">
            <label class="g-campo">
              <span>Mês</span>
              <select v-model="fechar.mes">
                <option v-for="(nome, i) in MESES" :key="i" :value="i + 1">
                  {{ nome }}
                </option>
              </select>
            </label>
            <label class="g-campo"
              ><span>Ano</span
              ><input v-model="fechar.ano" type="text" inputmode="numeric" maxlength="4"
            /></label>
            <button
              type="button"
              class="g-btn g-btn-primario"
              :disabled="fechando"
              @click="fecharMes"
            >
              <i v-if="fechando" class="pi pi-spin pi-spinner"></i> Fechar mês
            </button>
          </div>
          <p v-if="erroFechar" class="g-erro" role="alert">{{ erroFechar }}</p>
          <div class="g-tabela-wrap">
            <table v-if="fechamentos.length" class="g-tabela">
              <thead>
                <tr>
                  <th>Mês</th>
                  <th>Fechado por</th>
                  <th>Em</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="f in fechamentos" :key="f.id">
                  <td>{{ MESES[f.mes - 1] }}/{{ f.ano }}</td>
                  <td>{{ f.fechado_por_nome || "—" }}</td>
                  <td>{{ formatarDataHora(f.fechado_em) }}</td>
                </tr>
              </tbody>
            </table>
            <p v-else class="g-texto-apoio">Nenhum mês fechado ainda.</p>
          </div>
        </div>
      </section>
    </main>

    <FaturaModal
      :aberto="faturaAberta"
      :eh-admin="ehAdmin"
      :inicial="faturaInicial"
      @fechar="faturaAberta = false"
      @salvo="aoSalvarFatura"
    />
    <FaturaDetalheModal
      :aberto="detalheFaturaAberto"
      :fatura-id="detalheFaturaId"
      :versao="versaoFatura"
      @fechar="detalheFaturaAberto = false"
      @abrir-cobranca="abrirCobranca"
    />
    <CobrancaModal
      :aberto="cobrancaAberta"
      :cobranca-id="cobrancaId"
      :eh-admin="ehAdmin"
      @fechar="cobrancaAberta = false"
      @alterado="aoAlterar"
    />
    <ExtratoModal
      :aberto="extratoAberto"
      :tipo="extratoTipo"
      @fechar="extratoAberto = false"
      @gerado="avisar"
    />
    <NovaCobrancaModal
      :aberto="novaCobrancaAberta"
      @fechar="novaCobrancaAberta = false"
      @salvo="aoSalvarCobranca"
    />
    <DespesaModal
      :aberto="despesaAberta"
      :despesa="despesaSelecionada"
      @fechar="despesaAberta = false"
      @salvo="aoSalvarDespesa"
    />
    <PagarDespesaModal
      :aberto="!!despesaParaPagar"
      :despesa="despesaParaPagar"
      @fechar="despesaParaPagar = null"
      @salvo="aoPagarDespesa"
    />
    <CadastroModal
      :aberto="cadastroAberto"
      :tipo="cadastroTipo"
      :item="cadastroItem"
      @fechar="cadastroAberto = false"
      @salvo="aoSalvarCadastro"
    />
    <MotivoModal
      :aberto="!!pagamentoParaEstornar"
      titulo="Estornar pagamento"
      texto="O valor volta a ficar em aberto na cobrança. O estorno exige que o mês atual esteja aberto e fica na auditoria."
      rotulo-botao="Estornar pagamento"
      :enviando="processando"
      :erro-externo="erroAcao"
      @fechar="pagamentoParaEstornar = null"
      @confirmar="estornarPagamento"
    />
    <MotivoModal
      :aberto="!!acaoDespesa"
      :titulo="
        acaoDespesa?.tipo === 'cancelar'
          ? 'Cancelar despesa'
          : 'Estornar pagamento da despesa'
      "
      :texto="
        acaoDespesa?.tipo === 'cancelar'
          ? 'A despesa deixa de contar nos valores a pagar.'
          : 'A despesa volta a ficar em aberto.'
      "
      :rotulo-botao="acaoDespesa?.tipo === 'cancelar' ? 'Cancelar despesa' : 'Estornar'"
      :enviando="processando"
      :erro-externo="erroAcao"
      @fechar="acaoDespesa = null"
      @confirmar="executarAcaoDespesa"
    />
    <AvisoToast :aviso="aviso" />
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from "vue";
import "@/assets/styles/gestao.css";
import { useAuthStore } from "@/store/auth";
import { useAviso } from "@/composables/useAviso";
import { faturaApi, financeiroApi } from "@/services/gestao";
import { formatarDataHora } from "@/utils/datas";
import {
  MESES,
  ORIGENS_COBRANCA,
  STATUS_COBRANCA,
  STATUS_DESPESA,
  formatarDataIso,
  formatarMoeda,
  hojeIso,
  mensagemErro,
  obterLista,
  primeiroDiaMesIso,
  somarDiasIso,
} from "@/utils/gestao";
import AvisoToast from "@/components/gestao/AvisoToast.vue";
import MotivoModal from "@/components/gestao/MotivoModal.vue";
import Paginacao from "@/components/gestao/Paginacao.vue";
import PainelAlertas from "@/components/gestao/PainelAlertas.vue";
import RelatoriosPanel from "@/components/gestao/RelatoriosPanel.vue";
import CobrancaModal from "./components/CobrancaModal.vue";
import NovaCobrancaModal from "./components/NovaCobrancaModal.vue";
import DespesaModal from "./components/DespesaModal.vue";
import PagarDespesaModal from "./components/PagarDespesaModal.vue";
import CadastroModal from "./components/CadastroModal.vue";
import ExtratoModal from "./components/ExtratoModal.vue";
import FaturaModal from "./components/FaturaModal.vue";
import FaturaDetalheModal from "./components/FaturaDetalheModal.vue";

const auth = useAuthStore();
const ehAdmin = computed(() => auth.isAdmin);
const { aviso, avisar } = useAviso();
const hoje = hojeIso();

const aba = ref("hoje");
const abas = computed(() => {
  const base = [
    { id: "hoje", rotulo: "Hoje" },
    { id: "acobrar", rotulo: "A cobrar" },
    { id: "faturas", rotulo: "Faturas" },
    { id: "cobrancas", rotulo: "Cobranças" },
    { id: "pagamentos", rotulo: "Pagamentos" },
  ];
  if (ehAdmin.value) base.push({ id: "despesas", rotulo: "Despesas" });
  base.push({ id: "relatorios", rotulo: "Relatórios" });
  if (ehAdmin.value) {
    base.push({ id: "resumo", rotulo: "Resumo" });
    base.push({ id: "cadastros", rotulo: "Cadastros e fechamento" });
  }
  return base;
});

const painel = ref(null);
const carregando = ref(false);
const processando = ref(false);
const erroAcao = ref("");

const caixa = ref(null);
const diaCaixa = ref(hoje);
const cobrancas = ref([]);
const totalCobrancas = ref(0);
const pagamentos = ref([]);
const totalPagamentos = ref(0);
const despesas = ref([]);
const totalDespesas = ref(0);
const resumo = ref(null);
const contas = ref([]);
const formas = ref([]);
const formasTodas = ref([]);
const categoriasFin = ref([]);
const fechamentos = ref([]);

const aCobrar = ref([]);
const totalACobrar = ref(0);
const faturas = ref([]);
const totalFaturas = ref(0);
const fAco = reactive({ busca: "", de: "", ate: "", pagina: 1 });
const fFat = reactive({ busca: "", de: "", ate: "", pagina: 1 });
const faturaAberta = ref(false);
const faturaInicial = ref(null);
const detalheFaturaAberto = ref(false);
const detalheFaturaId = ref(null);
const versaoFatura = ref(0);
const fCob = reactive({
  busca: "",
  status: "",
  origem: "",
  situacao: "",
  de: "",
  ate: "",
  pagina: 1,
});
const fPag = reactive({ status: "", forma: "", conta: "", de: "", ate: "", pagina: 1 });
const fDes = reactive({
  busca: "",
  status: "",
  situacao: "",
  categoria: "",
  de: "",
  ate: "",
  pagina: 1,
});
const fRes = reactive({ de: primeiroDiaMesIso(), ate: hoje });
const fechar = reactive({
  mes: new Date().getMonth() === 0 ? 12 : new Date().getMonth(),
  ano: String(
    new Date().getMonth() === 0 ? new Date().getFullYear() - 1 : new Date().getFullYear()
  ),
});
const fechando = ref(false);
const erroFechar = ref("");

const cobrancaAberta = ref(false);
const cobrancaId = ref(null);
const novaCobrancaAberta = ref(false);
const despesaAberta = ref(false);
const despesaSelecionada = ref(null);
const despesaParaPagar = ref(null);
const acaoDespesa = ref(null);
const pagamentoParaEstornar = ref(null);
const cadastroAberto = ref(false);
const cadastroTipo = ref("conta");
const cadastroItem = ref(null);

const categoriasDespesa = computed(() =>
  categoriasFin.value.filter((c) => c.tipo === "DESPESA" && c.ativo)
);

let temporizador = null;
let sequencia = 0;

const percentual = (parte, total) => {
  const t = Number(total);
  if (!t) return "0%";
  return `${Math.min(100, Math.max(0, (Number(parte) * 100) / t)).toFixed(1)}%`;
};

const classeCobranca = (c) => {
  if (c.em_atraso) return "ruim";
  return (
    { PAGA: "ok", PARCIAL: "atencao", ABERTA: "info", CANCELADA: "" }[c.status] || ""
  );
};

const classeDespesa = (d) => {
  if (d.status === "PAGA") return "ok";
  if (d.status === "CANCELADA") return "";
  return d.vencimento < hoje ? "ruim" : "info";
};

const carregarApoio = async () => {
  try {
    const [c, f] = await Promise.all([
      financeiroApi.contas({}),
      financeiroApi.formas({}),
    ]);
    contas.value = obterLista(c);
    formasTodas.value = obterLista(f);
    formas.value = formasTodas.value.filter((x) => x.ativa);
    if (ehAdmin.value) {
      categoriasFin.value = obterLista(await financeiroApi.categorias({}));
    }
  } catch (error) {
    avisar(
      mensagemErro(error, "Não foi possível carregar contas e formas de pagamento."),
      "error"
    );
  }
};

const carregar = async () => {
  const minha = ++sequencia;
  carregando.value = true;
  try {
    if (aba.value === "hoje") {
      const d = await financeiroApi.caixaDia(ehAdmin.value ? diaCaixa.value : hoje);
      if (minha === sequencia) caixa.value = d;
    } else if (aba.value === "acobrar") {
      const d = await faturaApi.aCobrar({
        busca: fAco.busca.trim().slice(0, 100),
        de: fAco.de,
        ate: fAco.ate,
        page: fAco.pagina,
      });
      if (minha !== sequencia) return;
      aCobrar.value = obterLista(d);
      totalACobrar.value = d.count || 0;
    } else if (aba.value === "faturas") {
      const d = await faturaApi.listar({
        busca: fFat.busca.trim().slice(0, 100),
        de: fFat.de,
        ate: fFat.ate,
        page: fFat.pagina,
      });
      if (minha !== sequencia) return;
      faturas.value = obterLista(d);
      totalFaturas.value = d.count || 0;
    } else if (aba.value === "cobrancas") {
      const d = await financeiroApi.cobrancas({
        busca: fCob.busca.trim().slice(0, 100),
        status: fCob.status,
        origem: fCob.origem,
        situacao: fCob.situacao,
        de: fCob.de,
        ate: fCob.ate,
        page: fCob.pagina,
      });
      if (minha !== sequencia) return;
      cobrancas.value = obterLista(d);
      totalCobrancas.value = d.count || 0;
    } else if (aba.value === "pagamentos") {
      const d = await financeiroApi.pagamentos({
        status: fPag.status,
        forma: fPag.forma,
        conta: fPag.conta,
        de: fPag.de,
        ate: fPag.ate,
        page: fPag.pagina,
      });
      if (minha !== sequencia) return;
      pagamentos.value = obterLista(d);
      totalPagamentos.value = d.count || 0;
    } else if (aba.value === "despesas") {
      const d = await financeiroApi.despesas({
        busca: fDes.busca.trim().slice(0, 100),
        status: fDes.status,
        situacao: fDes.situacao,
        categoria: fDes.categoria,
        de: fDes.de,
        ate: fDes.ate,
        page: fDes.pagina,
      });
      if (minha !== sequencia) return;
      despesas.value = obterLista(d);
      totalDespesas.value = d.count || 0;
    } else if (aba.value === "resumo") {
      if (!fRes.de || !fRes.ate || fRes.de > fRes.ate) {
        if (minha === sequencia)
          avisar(
            "Informe um período válido: a data inicial não pode ser maior que a final.",
            "error"
          );
        return;
      }
      const d = await financeiroApi.resumo(fRes.de, fRes.ate);
      if (minha === sequencia) resumo.value = d;
    } else if (aba.value === "cadastros") {
      await carregarApoio();
      const f = await financeiroApi.fechamentos({});
      if (minha === sequencia) fechamentos.value = obterLista(f);
    }
  } catch (error) {
    if (minha === sequencia)
      avisar(mensagemErro(error, "Não foi possível carregar os dados."), "error");
  } finally {
    if (minha === sequencia) carregando.value = false;
  }
};

const recarregarTudo = async () => {
  await carregar();
  painel.value?.recarregar();
};

watch(aba, carregar);
watch(diaCaixa, carregar);
watch(
  () => [fCob.status, fCob.origem, fCob.situacao, fCob.de, fCob.ate],
  () => {
    fCob.pagina = 1;
    carregar();
  }
);
watch(() => fCob.pagina, carregar);
watch(
  () => [fAco.de, fAco.ate],
  () => {
    fAco.pagina = 1;
    carregar();
  }
);
watch(() => fAco.pagina, carregar);
watch(
  () => [fFat.de, fFat.ate],
  () => {
    fFat.pagina = 1;
    carregar();
  }
);
watch(() => fFat.pagina, carregar);
watch(
  () => [fAco.busca, fFat.busca],
  () => {
    clearTimeout(temporizador);
    temporizador = setTimeout(() => {
      fAco.pagina = 1;
      fFat.pagina = 1;
      carregar();
    }, 350);
  }
);
watch(
  () => fCob.busca,
  () => {
    clearTimeout(temporizador);
    temporizador = setTimeout(() => {
      fCob.pagina = 1;
      carregar();
    }, 350);
  }
);
watch(
  () => [fPag.status, fPag.forma, fPag.conta, fPag.de, fPag.ate],
  () => {
    fPag.pagina = 1;
    carregar();
  }
);
watch(() => fPag.pagina, carregar);
watch(
  () => [fDes.status, fDes.situacao, fDes.categoria, fDes.de, fDes.ate],
  () => {
    fDes.pagina = 1;
    carregar();
  }
);
watch(() => fDes.pagina, carregar);
watch(
  () => fDes.busca,
  () => {
    clearTimeout(temporizador);
    temporizador = setTimeout(() => {
      fDes.pagina = 1;
      carregar();
    }, 350);
  }
);
watch(() => [fRes.de, fRes.ate], carregar);

const periodoMesAtual = () => {
  fRes.de = primeiroDiaMesIso();
  fRes.ate = hoje;
};

const periodoUltimosDias = (dias) => {
  fRes.de = somarDiasIso(hoje, -dias);
  fRes.ate = hoje;
};

const verAtrasadas = () => {
  fCob.situacao = "atrasadas";
  aba.value = "cobrancas";
};

const extratoAberto = ref(false);
const extratoTipo = ref("clinica");

const abrirExtrato = (tipo) => {
  extratoTipo.value = tipo;
  extratoAberto.value = true;
};

const abrirFatura = (inicial) => {
  faturaInicial.value = inicial;
  faturaAberta.value = true;
};

const abrirDetalheFatura = (f) => {
  detalheFaturaId.value = f.id;
  detalheFaturaAberto.value = true;
};

const aoSalvarFatura = (mensagem) => {
  faturaAberta.value = false;
  aoAlterar(mensagem);
};

const abrirCobranca = (c) => {
  cobrancaId.value = c.id;
  cobrancaAberta.value = true;
};

const abrirDespesa = (d) => {
  despesaSelecionada.value = d;
  despesaAberta.value = true;
};

const abrirCadastro = (tipo, item) => {
  cadastroTipo.value = tipo;
  cadastroItem.value = item;
  cadastroAberto.value = true;
};

const aoAlterar = (mensagem) => {
  versaoFatura.value += 1;
  avisar(mensagem);
  recarregarTudo();
};

const aoSalvarCobranca = (mensagem) => {
  novaCobrancaAberta.value = false;
  aoAlterar(mensagem);
};

const aoSalvarDespesa = (mensagem) => {
  despesaAberta.value = false;
  aoAlterar(mensagem);
};

const aoPagarDespesa = (mensagem) => {
  despesaParaPagar.value = null;
  aoAlterar(mensagem);
};

const aoSalvarCadastro = (mensagem) => {
  cadastroAberto.value = false;
  avisar(mensagem);
  carregarApoio().then(carregar);
};

const estornarPagamento = async (motivo) => {
  if (processando.value || !pagamentoParaEstornar.value) return;
  processando.value = true;
  erroAcao.value = "";
  try {
    await financeiroApi.estornarPagamento(pagamentoParaEstornar.value.id, { motivo });
    pagamentoParaEstornar.value = null;
    aoAlterar("Pagamento estornado.");
  } catch (error) {
    erroAcao.value = mensagemErro(error);
  } finally {
    processando.value = false;
  }
};

const executarAcaoDespesa = async (motivo) => {
  if (processando.value || !acaoDespesa.value) return;
  processando.value = true;
  erroAcao.value = "";
  const { tipo, despesa } = acaoDespesa.value;
  try {
    if (tipo === "cancelar") await financeiroApi.cancelarDespesa(despesa.id, { motivo });
    else await financeiroApi.estornarDespesa(despesa.id, { motivo });
    acaoDespesa.value = null;
    aoAlterar(
      tipo === "cancelar" ? "Despesa cancelada." : "Pagamento da despesa estornado."
    );
  } catch (error) {
    erroAcao.value = mensagemErro(error);
  } finally {
    processando.value = false;
  }
};

const fecharMes = async () => {
  if (fechando.value) return;
  erroFechar.value = "";
  const ano = Number(fechar.ano);
  if (!/^\d{4}$/.test(String(fechar.ano)) || ano < 2000 || ano > 2100) {
    erroFechar.value = "Informe um ano válido com 4 dígitos.";
    return;
  }
  if (
    !window.confirm(
      `Fechar ${
        MESES[fechar.mes - 1]
      }/${ano}? Depois disso não será possível lançar pagamentos, despesas ou estornos nesse mês.`
    )
  )
    return;
  fechando.value = true;
  try {
    await financeiroApi.fecharMes({ ano, mes: Number(fechar.mes) });
    avisar("Mês fechado.");
    carregar();
    painel.value?.recarregar();
  } catch (error) {
    erroFechar.value = mensagemErro(error);
  } finally {
    fechando.value = false;
  }
};

onMounted(async () => {
  await carregarApoio();
  carregar();
});

onBeforeUnmount(() => clearTimeout(temporizador));
</script>
