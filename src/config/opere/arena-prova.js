/**
 * Dieci livelli di PROVA dell'Arena, scritti da tools/prova-arena.mjs. Non sono in ELENCO
 * (src/config/quadri.js): il gioco pubblicato non li vede.
 */
export const MODALITA_TARATURA = "anteprima";

export const QUADRI = [
  {
    "numero": 201,
    "nome": "gradini201",
    "atto": "arenaProva",
    "obiettivi": [
      {
        "tipo": "gradini",
        "quanti": 1
      }
    ],
    "maxMosse": 19,
    "griglia": null
  },
  {
    "numero": 202,
    "nome": "gradini202",
    "atto": "arenaProva",
    "obiettivi": [
      {
        "tipo": "gradini",
        "quanti": 2
      }
    ],
    "maxMosse": 25,
    "griglia": null
  },
  {
    "numero": 203,
    "nome": "gradini203",
    "atto": "arenaProva",
    "obiettivi": [
      {
        "tipo": "gradini",
        "quanti": 2
      }
    ],
    "maxMosse": 19,
    "griglia": ".........\n.........\n..#...#..\n..#...#..\n..#...#..\n.........\n.........\n.........\n........."
  },
  {
    "numero": 204,
    "nome": "gradini204",
    "atto": "arenaProva",
    "obiettivi": [
      {
        "tipo": "gradini",
        "quanti": 3
      }
    ],
    "maxMosse": 19,
    "griglia": null
  },
  {
    "numero": 205,
    "nome": "gradini205",
    "atto": "arenaProva",
    "obiettivi": [
      {
        "tipo": "gradini",
        "quanti": 3
      }
    ],
    "maxMosse": 34,
    "griglia": ".........\n.........\n.........\n##.....##\n.........\n.........\n...###...\n.........\n........."
  },
  {
    "numero": 206,
    "nome": "gradini206",
    "atto": "arenaProva",
    "obiettivi": [
      {
        "tipo": "gradini",
        "quanti": 4
      }
    ],
    "maxMosse": 29,
    "griglia": null
  },
  {
    "numero": 207,
    "nome": "gradini207",
    "atto": "arenaProva",
    "obiettivi": [
      {
        "tipo": "gradini",
        "quanti": 4
      }
    ],
    "maxMosse": 27,
    "griglia": ".........\n.........\n.........\n##.....##\n.........\n.........\n...###...\n.........\n........."
  },
  {
    "numero": 208,
    "nome": "gradini208",
    "atto": "arenaProva",
    "obiettivi": [
      {
        "tipo": "gradini",
        "quanti": 4
      }
    ],
    "maxMosse": 26,
    "griglia": ".........\n.........\n..#...#..\n..#...#..\n..#...#..\n.........\n.........\n.........\n........."
  },
  {
    "numero": 209,
    "nome": "gradini209",
    "atto": "arenaProva",
    "obiettivi": [
      {
        "tipo": "gradini",
        "quanti": 5
      }
    ],
    "maxMosse": 23,
    "griglia": null
  },
  {
    "numero": 210,
    "nome": "gradini210",
    "atto": "arenaProva",
    "obiettivi": [
      {
        "tipo": "gradini",
        "quanti": 5
      }
    ],
    "maxMosse": 31,
    "griglia": "#.......#\n#.......#\n.........\n...###...\n.........\n.........\n##.....##\n.........\n........."
  }
];

export const ATTI = [{ id: 'arenaProva', da: 201, a: 210 }];
