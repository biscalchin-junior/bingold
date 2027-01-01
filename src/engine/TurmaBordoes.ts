/**
 * Bordões do Tio Patinhas, Esquilos, Xaropinho e Chacrinha (no começo e no fim de cada número).
 * Frases escritas para o jogo; a escolha depende só do número, para reaproveitar o áudio gerado.
 */
export interface CharacterBordoes {
  openings: string[];
  endings: string[];
  moments: { 'nova-rodada': string; acerto: string; erro: string };
}

export const TURMA_BORDOES = {
  patinhas: {
    openings: ['Pelos meus milhões!', 'Ora essa!', 'Atenção, sobrinhos!', 'Este número vale ouro!', 'Não desperdicem!'],
    endings: ['Vale uma moeda!', 'Anotem, que papel custa caro!', 'Quem ganhar me paga a entrada!', 'Isso é dinheiro vivo!', 'Igual à minha moedinha número um!'],
    moments: {
      'nova-rodada': 'Nova rodada! E quem vai pagar por isso? Eu é que não!',
      acerto: 'Pelos meus milhões! Temos um ganhador! Só não me peça dinheiro!',
      erro: 'Ora essa! Ainda falta número! Conte de novo, moeda por moeda!',
    },
  },
  alvin: {
    openings: ['Ei, pessoal!', 'Se liga nessa!', 'Olha o show!', 'Um, dois, três e já!', 'Essa é pra galera!'],
    endings: ['Arrasei!', 'Canta comigo!', 'E o Dave nem viu!', 'Demais!', 'Uhul!'],
    moments: {
      'nova-rodada': 'Bis! Bis! Começou o show outra vez!',
      acerto: 'Temos um campeão! Quase tão bom quanto eu!',
      erro: 'Ih, ainda não foi! Nem eu conseguia errar assim!',
    },
  },
  simon: {
    openings: ['Segundo meus cálculos,', 'Atenção, por favor.', 'Cientificamente falando,', 'Alvin, silêncio!', 'Observem bem:'],
    endings: ['A probabilidade é fascinante!', 'Anotem com precisão!', 'Elementar, meus caros!', 'Não é chute, é lógica!', 'Confiram os óculos!'],
    moments: {
      'nova-rodada': 'Reiniciando o experimento. Alvin, não mexa no globo!',
      acerto: 'Resultado confirmado! A matemática não mente!',
      erro: 'Negativo. Pelos meus cálculos, ainda falta número.',
    },
  },
  theodore: {
    openings: ['Oba, oba!', 'Ai, que fofo!', 'Olha que gostoso!', 'Hum, hum!', 'Gente, gente!'],
    endings: ['Posso comer um biscoito?', 'Me deu uma fome!', 'Que delícia!', 'Eu adorei!', 'Dá um abraço!'],
    moments: {
      'nova-rodada': 'De novo? Oba! Mas antes, um lanchinho!',
      acerto: 'Eba! Alguém ganhou! Tem bolo para comemorar?',
      erro: 'Ah, ainda não... Não fica triste, toma um biscoito!',
    },
  },
  xaropinho: {
    openings: ['Rapaz!', 'Rapaiz, olha só!', 'Ô Ratinho, olha isso!', 'Presta atenção, rapaz!', 'Xi, rapaz!'],
    endings: ['Rapaaaz!', 'Eu que não vou anotar!', 'Anota aí, ô bobalhão!', 'Ha ha ha!', 'Quero meu queijo!'],
    moments: {
      'nova-rodada': 'Rapaz! Vai começar tudo de novo!',
      acerto: 'Rapaiz! Ganhou mesmo! Paga um queijo pra mim!',
      erro: 'Xi, rapaz! Faltou número! Tá enxergando não?',
    },
  },
  chacrinha: {
    openings: ['Alô, alô, Teresinha!', 'Atenção, minha gente!', 'Roda, roda e avisa!', 'Vocês querem bacalhau?', 'Olha aí, olha aí!'],
    endings: ['Quem não se comunica se trumbica!', 'Vocês querem bacalhau?', 'Eu vim para confundir!', 'É ou não é?', 'Alô, Teresinha!'],
    moments: {
      'nova-rodada': 'Alô, alô, Teresinha! Vai começar tudo outra vez!',
      acerto: 'É ganhador! Toca a buzina! Alô, Teresinha!',
      erro: 'Vai para o trono ou não vai? Ainda não vai! Olha a buzina!',
    },
  },
  pateta: {
    openings: ['Ahiuc!', 'Puxa!', 'Minha nossa!', 'Ora, ora!', 'Iá-hu-huu!'],
    endings: ['Ahiuc, ahiuc!', 'Iá-hu-huu-huiii!', 'Que coisa, né?', 'Puxa vida!', 'Essa eu sabia!'],
    moments: {
      'nova-rodada': 'Ahiuc! Vamos começar de novo!',
      acerto: 'Iá-hu-huu-huiii! Você ganhou! Ahiuc!',
      erro: 'Puxa! Ainda falta um pouquinho, ahiuc!',
    },
  },
  donald: {
    openings: ['Quá, quá!', 'Ora bolas!', 'Ei, ei, ei!', 'Atenção!', 'Mas que coisa!'],
    endings: ['Quá, quá, quá!', 'Ora bolas!', 'Que raiva!', 'Puxa, puxa!', 'Quem mexeu no meu chapéu?'],
    moments: {
      'nova-rodada': 'Quá! De novo? Ora bolas!',
      acerto: 'Quá, quá! Ganhou! E não fui eu! Que raiva!',
      erro: 'Ora bolas! Ainda não bateu! Quá!',
    },
  },
} satisfies Record<string, CharacterBordoes>;

export function turmaPhrase(bordoes: CharacterBordoes, number: number, announcement: string): string {
  const { openings, endings } = bordoes;
  return `${openings[number % openings.length]} ${announcement} ${endings[number % endings.length]}`;
}
