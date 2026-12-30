// Dados da loja. É o único ficheiro a mudar de cliente para cliente.
export const NEGOCIO = {
  // Número de WhatsApp da loja, com indicativo. Exemplo: '+351 912 345 678'.
  // Vazio = modo de demonstração: o pedido é mostrado, mas não abre o WhatsApp.
  whatsapp: '',

  nome: 'Batidos da Praça',
  morada: 'Praça da República, 12',
  telefone: '',                 // opcional: mostra "Ligar para a loja" se o WhatsApp falhar
  pagamento: 'Pagas na loja, ao levantar.',

  // Horas a que se pode levantar. De domingo (0) a sábado (6).
  // Pausa para almoço: [['10:00', '13:00'], ['15:00', '20:00']]. Fechado: []. Fecha às 2h da manhã: ['18:00', '26:00'].
  horario: {
    0: [['10:00', '23:00']],
    1: [['10:00', '20:00']], 2: [['10:00', '20:00']], 3: [['10:00', '20:00']],
    4: [['10:00', '20:00']], 5: [['10:00', '20:00']],
    6: [['10:00', '23:00']],
  },
  fechado: [],                  // dias sem encomendas: ['2027-01-01']
  fuso: 'Europe/Lisbon',        // Açores: 'Atlantic/Azores'
  preparo: 10,                  // minutos até o pedido estar pronto
  intervalo: 15,                // de quantos em quantos minutos se pode marcar
  diasAFrente: 1,               // 0 = só hoje, 1 = hoje e amanhã

  // Entregas: null = só levantar na loja. Para ligar: { taxa: 2.5, minimo: 10, zona: 'Centro da cidade' }
  entrega: null,
  pagamentoEntrega: 'Pagas na entrega.',
};
