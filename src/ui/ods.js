// Mensagens educativas sobre a ODS 11 (metas 11.5 e 11.6), mostradas a cada semente coletada.
const FACTS = [
  "ODS 11.6: Árvores filtram a poluição e deixam o ar da cidade mais limpo.",
  "ODS 11.6: Lixo separado vira reciclagem, em vez de parar no Capibaribe.",
  "ODS 11.6: Menos fumaça de escapamento e chaminé = ar melhor para respirar.",
  "ODS 11.5: Bueiro sem lixo escoa a chuva e evita alagamento.",
  "ODS 11.6: Uma praça arborizada fica mais fresca nos dias quentes do Recife.",
  "ODS 11.5: Cidade preparada (drenagem, alerta e áreas verdes) sofre menos com enchentes.",
  "ODS 11.6: Coleta seletiva reduz o lixo que vai para aterros e canais.",
];

export function odsMessage(collected, goal) {
  if (collected >= goal) return "🌳 Meta atingida! A cidade foi reflorestada. Siga até a bandeira!";
  return FACTS[(collected - 1) % FACTS.length];
}
