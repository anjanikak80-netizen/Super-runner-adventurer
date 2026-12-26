// ============================================================
// PETUALANGAN ANJANI DAN NABIL: HARTA KARUN YANG HILANG - Game data
// ============================================================

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const GROUND_Y = 590;
export const SAVE_KEY = 'sra_lost_treasure_save_v2';
export const TOTAL_LEVELS = 21;

export const DIFFICULTY_LABEL = { easy: 'Easy', normal: 'Normal', hard: 'Hard' };

export const CHARACTERS = [
  {
    id: 'max', name: 'Max', title: 'The Explorer', role: 'Penjelajah Cepat',
    desc: 'Penjelajah pemberani dengan topi petualang dan syal jingga. Larinya paling cepat di tim!',
    ability: {
      name: 'Speed Dash', desc: 'Meluncur cepat ke depan, kebal sementara, dan menabrak monster untuk 2 damage.',
      plus: 'Dash lebih jauh, cooldown lebih cepat, dan damage menjadi 3.',
      cooldown: 4.5, cooldownPlus: 3.6
    },
    speed: 390, jump: 760, power: 2, colors: { main: '#ff8a3d', dark: '#2f7d4a', skin: '#ffd2a1', accent: '#ffe36e' },
    unlock: null
  },
  {
    id: 'luna', name: 'Luna', title: 'The Magician', role: 'Penyihir Pelindung',
    desc: 'Penyihir muda ceria dengan topi bintang. Perisainya melindungi teman dan menolak serangan.',
    ability: {
      name: 'Magic Shield', desc: 'Membuat perisai energi selama 5 detik yang menahan serangan dan melukai monster di dekatnya.',
      plus: 'Perisai bertahan 6,5 detik dan meledak saat aktif.',
      cooldown: 8, cooldownPlus: 6.4
    },
    speed: 330, jump: 765, power: 2, colors: { main: '#8c6bff', dark: '#4b2b8f', skin: '#ffe0c4', accent: '#7df3ff' },
    unlock: null
  },
  {
    id: 'rocky', name: 'Rocky', title: 'The Strong', role: 'Penghancur Batu',
    desc: 'Raksasa baik hati yang kuat. Sekali menghantam tanah, batu dan monster di sekitarnya langsung goyah.',
    ability: {
      name: 'Power Smash', desc: 'Menghantam tanah: 3 damage ke monster di sekitar, menghancurkan batu, dan memecahkan lantai rapuh.',
      plus: 'Jangkauan hantaman lebih luas dan damage menjadi 4.',
      cooldown: 5.5, cooldownPlus: 4.4
    },
    speed: 302, jump: 780, power: 3, colors: { main: '#ff6b5e', dark: '#2e5aa7', skin: '#f4b183', accent: '#ffd166' },
    unlock: null
  },
  {
    id: 'zippy', name: 'Zippy', title: 'The Inventor', role: 'Ahli Perangkap',
    desc: 'Penemu cilik dengan kacamata besar. Dia selalu punya alat rahasia di tasnya.',
    ability: {
      name: 'Gadget Trap', desc: 'Melempar perangkap gadget yang meledak saat monster menyentuhnya (2 damage + pingsan).',
      plus: 'Perangkap lebih cepat siap dan meledak lebih besar (3 damage).',
      cooldown: 5.5, cooldownPlus: 4.3
    },
    speed: 342, jump: 770, power: 2, colors: { main: '#22c7c1', dark: '#1d5c7a', skin: '#ffcfa3', accent: '#ffb84d' },
    unlock: null
  },
  {
    id: 'nova', name: 'Nova', title: 'The Star Mage', role: 'Karakter Rahasia',
    desc: 'Mage bintang legendaris yang muncul setelah 4 bos dikalahkan. Serangannya berkilau seperti bintang jatuh!',
    ability: {
      name: 'Star Burst', desc: 'Melepaskan 5 bintang energi ke segala arah. Setiap bintang memberi 2 damage.',
      plus: 'Melepaskan 7 bintang dengan cooldown lebih cepat.',
      cooldown: 7, cooldownPlus: 5.6
    },
    speed: 348, jump: 772, power: 2, colors: { main: '#ff7ad9', dark: '#3b2a8c', skin: '#ffe0cc', accent: '#ffe66d' },
    unlock: { bosses: 4, text: 'Kalahkan 4 bos dunia' }
  }
];

export const WORLDS = [
  {
    id: 'jungle', num: 1, name: 'Mystery Jungle', nameId: 'Hutan Misteri', theme: 'jungle',
    tagline: 'Hutan tropis penuh rahasia',
    desc: 'Pohon raksasa, air terjun, jembatan kayu, dan kuil kuno menyimpan peta menuju harta karun pertama.',
    boss: {
      id: 'konga', name: 'King Konga', title: 'Penjaga Hutan', hp: 16,
      desc: 'Raja hutan yang suka melempar kelapa. Hantam tanahnya membuat mahkotanya terbuka!',
      weakness: 'Setelah Hantaman Tanah, mahkotanya terbuka dan dia kebal!',
      move: 'ground', summon: 'slime',
      attacks: [
        { type: 'projectile', minPhase: 1, anim: 'throw', count: 2, speed: 420, gravity: 620, damage: 1, vulnerable: false },
        { type: 'slam', minPhase: 1, anim: 'slam', damage: 1, vulnerable: true, weakTime: 2.4 },
        { type: 'summon', minPhase: 2, anim: 'roar', count: 2, vulnerable: false },
        { type: 'spread', minPhase: 2, anim: 'throw', count: 4, speed: 360, gravity: 500, damage: 1, vulnerable: false },
        { type: 'charge', minPhase: 3, anim: 'charge', speed: 520, damage: 1, vulnerable: true, weakTime: 2.2 }
      ]
    },
    palette: { sky1: '#7de6ff', sky2: '#d8ffb0', sun: '#fff3a6', far: '#57a773', mid: '#2f8f62', near: '#1c5d4a', ground: '#3f9c5a', groundDark: '#6b4a2b', top: '#7ed957', fog: 'rgba(215,255,190,0.18)' },
    levels: [
      {
        name: 'Jejak di Rimba', en: 'Trail of the Jungle', difficulty: 'easy', length: 4500, gate: 'sequence', parTime: 130,
        goal: 'Ikuti jejak daun, selesaikan teka-teki simbol, dan buka gerbang kuil.',
        enemies: [{ type: 'slime', count: 4 }, { type: 'spider', count: 2 }], sideKills: 4,
        hidden: 'map', powerups: ['heart', 'shield', 'potion']
      },
      {
        name: 'Kunci Kuil Kuno', en: 'Key of the Ancient Temple', difficulty: 'easy', length: 4800, gate: 'keyswitches', parTime: 145,
        goal: 'Temukan Kunci Kuno, aktifkan dua sakelar batu, lalu buka gerbang ganda.',
        enemies: [{ type: 'slime', count: 3 }, { type: 'spider', count: 3 }, { type: 'mushroom', count: 2 }], sideKills: 5,
        hidden: 'compass', powerups: ['boots', 'heart', 'compass']
      },
      {
        name: 'Raja Rimba', en: 'King of the Jungle', difficulty: 'easy', length: 3900, gate: 'boss', parTime: 150,
        goal: 'Masuki arena kuil dan kalahkan King Konga!',
        enemies: [], sideKills: 0, hidden: 'relic_jungle', powerups: []
      }
    ]
  },
  {
    id: 'desert', num: 2, name: 'Desert of Gold', nameId: 'Gurun Emas', theme: 'desert',
    tagline: 'Gurun pasir dan piramida misterius',
    desc: 'Badai pasir bertiup, pasir hisap mengintai, dan piramida menyimpan ruang rahasia penuh emas.',
    boss: {
      id: 'titan', name: 'Sand Titan', title: 'Raksasa Pasir', hp: 20,
      desc: 'Raksasa pasir berbadan batu dengan inti emas. Setelah menabrak, ia tertidur sejenak!',
      weakness: 'Setelah menabrak dinding, inti emasnya terbuka lebar!',
      move: 'ground', summon: 'scorpion',
      attacks: [
        { type: 'projectile', minPhase: 1, anim: 'throw', count: 3, speed: 400, gravity: 560, damage: 1, vulnerable: false },
        { type: 'rain', minPhase: 1, anim: 'cast', count: 4, damage: 1, vulnerable: false, hazard: 'rock' },
        { type: 'charge', minPhase: 2, anim: 'charge', speed: 500, damage: 1, vulnerable: true, weakTime: 2.5 },
        { type: 'spread', minPhase: 2, anim: 'throw', count: 5, speed: 340, gravity: 320, damage: 1, vulnerable: false },
        { type: 'slam', minPhase: 3, anim: 'slam', damage: 1, vulnerable: true, weakTime: 2.2 },
        { type: 'summon', minPhase: 3, anim: 'roar', count: 2, vulnerable: false }
      ]
    },
    palette: { sky1: '#ffd27d', sky2: '#ffeec2', sun: '#fff7d6', far: '#e2a45f', mid: '#d18b48', near: '#b26f38', ground: '#f0c36b', groundDark: '#9b6434', top: '#ffe09a', fog: 'rgba(255,220,150,0.2)' },
    levels: [
      {
        name: 'Gerbang Pasir', en: 'Gates of Sand', difficulty: 'easy', length: 4700, gate: 'sequence', parTime: 140,
        goal: 'Seberangi bukit pasir, hindari pasir hisap, dan pecahkan teka-teki gerbang piramida.',
        enemies: [{ type: 'scorpion', count: 3 }, { type: 'snake', count: 3 }], sideKills: 4,
        hidden: 'relic_desert', powerups: ['jump', 'heart', 'map']
      },
      {
        name: 'Rahasia Piramida', en: 'Pyramid Secret', difficulty: 'normal', length: 5000, gate: 'keyswitches', parTime: 155,
        goal: 'Ambil Kunci Firaun di ruang rahasia, aktifkan dua sakelar, dan buka pintu piramida.',
        enemies: [{ type: 'snake', count: 3 }, { type: 'scorpion', count: 3 }, { type: 'golem', count: 2 }], sideKills: 5,
        hidden: 'compass', powerups: ['hammer', 'potion', 'shield']
      },
      {
        name: 'Amukan Sand Titan', en: 'Wrath of the Sand Titan', difficulty: 'normal', length: 4000, gate: 'boss', parTime: 165,
        goal: 'Masuki arena piramida dan kalahkan Sand Titan!',
        enemies: [], sideKills: 0, hidden: 'mystery', powerups: []
      }
    ]
  },
  {
    id: 'ice', num: 3, name: 'Ice Mountain', nameId: 'Gunung Salju', theme: 'ice',
    tagline: 'Pegunungan salju yang licin',
    desc: 'Lantai es licin, longsoran salju, gua beku, dan jembatan es rapuh menanti para pemberani.',
    boss: {
      id: 'frost', name: 'Frost Giant', title: 'Raksasa Es', hp: 22,
      desc: 'Raksasa salju berjenggot es. Hantaman saljunya membuat tubuhnya retak dan lemah.',
      weakness: 'Setelah menghantam tanah, kristal es di punggungnya menjadi lemah!',
      move: 'ground', summon: 'icebat',
      attacks: [
        { type: 'spread', minPhase: 1, anim: 'throw', count: 4, speed: 330, gravity: 380, damage: 1, vulnerable: false },
        { type: 'rain', minPhase: 1, anim: 'cast', count: 5, damage: 1, vulnerable: false, hazard: 'ice' },
        { type: 'slam', minPhase: 2, anim: 'slam', damage: 1, vulnerable: true, weakTime: 2.4 },
        { type: 'charge', minPhase: 2, anim: 'charge', speed: 470, damage: 1, vulnerable: true, weakTime: 2.4 },
        { type: 'summon', minPhase: 3, anim: 'roar', count: 2, vulnerable: false },
        { type: 'spread', minPhase: 3, anim: 'throw', count: 6, speed: 360, gravity: 300, damage: 1, vulnerable: false }
      ]
    },
    palette: { sky1: '#8fd6ff', sky2: '#e8f8ff', sun: '#ffffff', far: '#b6dff5', mid: '#9ac8e8', near: '#6ea5d1', ground: '#dff3ff', groundDark: '#6e8fb5', top: '#ffffff', fog: 'rgba(220,245,255,0.28)' },
    levels: [
      {
        name: 'Jalur Salju', en: 'Snowy Trail', difficulty: 'normal', length: 4800, gate: 'sequence', parTime: 150,
        goal: 'Menyeberangi jembatan es, hindari longsoran, dan pecahkan teka-teki kristal.',
        enemies: [{ type: 'yeti', count: 2 }, { type: 'icebat', count: 4 }], sideKills: 5,
        hidden: 'map', powerups: ['boots', 'heart', 'shield']
      },
      {
        name: 'Gua Es Beku', en: 'Frozen Ice Cave', difficulty: 'normal', length: 5100, gate: 'keyswitches', parTime: 165,
        goal: 'Temukan Kunci Kristal di gua es, aktifkan dua sakelar beku, dan buka gerbang.',
        enemies: [{ type: 'yeti', count: 3 }, { type: 'icebat', count: 4 }, { type: 'golem', count: 1 }], sideKills: 6,
        hidden: 'hammer', powerups: ['jump', 'potion', 'compass']
      },
      {
        name: 'Frost Giant', en: 'The Frost Giant', difficulty: 'normal', length: 4100, gate: 'boss', parTime: 175,
        goal: 'Masuki puncak gunung dan kalahkan Frost Giant!',
        enemies: [], sideKills: 0, hidden: 'relic_ice', powerups: []
      }
    ]
  },
  {
    id: 'dragon', num: 4, name: 'Dragon Island', nameId: 'Pulau Naga', theme: 'dragon',
    tagline: 'Pulau vulkanik penuh naga kecil',
    desc: 'Gunung berapi memuntahkan batu, sungai lava berpijar, dan gua api menyimpan telur naga.',
    boss: {
      id: 'dragon', name: 'Fire Dragon', title: 'Naga Api', hp: 24,
      desc: 'Naga api lucu namun panas! Ia terbang dan menyemburkan bola api. Serang saat ia kelelahan setelah menukik!',
      weakness: 'Setelah menukik dan menghantam tanah, sayapnya melemah!',
      move: 'ground', summon: 'dragonling',
      attacks: [
        { type: 'projectile', minPhase: 1, anim: 'throw', count: 3, speed: 430, gravity: 480, damage: 1, vulnerable: false },
        { type: 'spread', minPhase: 1, anim: 'cast', count: 5, speed: 360, gravity: 260, damage: 1, vulnerable: false },
        { type: 'charge', minPhase: 2, anim: 'charge', speed: 560, damage: 1, vulnerable: true, weakTime: 2.3 },
        { type: 'rain', minPhase: 2, anim: 'cast', count: 6, damage: 1, vulnerable: false, hazard: 'fire' },
        { type: 'slam', minPhase: 3, anim: 'slam', damage: 1, vulnerable: true, weakTime: 2.2 },
        { type: 'summon', minPhase: 3, anim: 'roar', count: 2, vulnerable: false }
      ]
    },
    palette: { sky1: '#4b234f', sky2: '#ff8b4d', sun: '#ffe17d', far: '#7a2f4b', mid: '#5d2439', near: '#3d1830', ground: '#6b3b3f', groundDark: '#2a1522', top: '#ff8c42', fog: 'rgba(255,120,60,0.14)' },
    levels: [
      {
        name: 'Pantai Abu Panas', en: 'Ashen Shore', difficulty: 'normal', length: 4900, gate: 'sequence', parTime: 160,
        goal: 'Hindari batu runtuh, seberangi celah lava, dan pecahkan teka-teki api.',
        enemies: [{ type: 'lavamon', count: 3 }, { type: 'dragonling', count: 3 }], sideKills: 5,
        hidden: 'relic_dragon', powerups: ['heart', 'jump', 'potion']
      },
      {
        name: 'Jembatan Lava', en: 'Lava Bridge', difficulty: 'hard', length: 5200, gate: 'keyswitches', parTime: 170,
        goal: 'Temukan Kunci Api di gua lava, aktifkan dua sakelar, dan buka gerbang batu.',
        enemies: [{ type: 'lavamon', count: 4 }, { type: 'dragonling', count: 3 }, { type: 'golem', count: 2 }], sideKills: 6,
        hidden: 'compass', powerups: ['shield', 'hammer', 'boots']
      },
      {
        name: 'Fire Dragon', en: 'Fire Dragon', difficulty: 'hard', length: 4200, gate: 'boss', parTime: 180,
        goal: 'Masuki gua api dan kalahkan Fire Dragon!',
        enemies: [], sideKills: 0, hidden: 'mystery', powerups: []
      }
    ]
  },
  {
    id: 'sea', num: 5, name: 'Underwater Kingdom', nameId: 'Kerajaan Bawah Laut', theme: 'sea',
    tagline: 'Istana karang di dasar samudra',
    desc: 'Berenang bersama gelembung, ikuti arus bawah laut, dan temukan harta karun kapal karam.',
    boss: {
      id: 'seamonster', name: 'Sea Monster', title: 'Raksasa Laut', hp: 26,
      desc: 'Kraken ramah yang suka meniup gelembung. Setelah menyedot air, tentakelnya lelah dan bisa diserang!',
      weakness: 'Setelah pusaran air mereda, tubuhnya terbuka untuk diserang!',
      move: 'float', summon: 'jelly',
      attacks: [
        { type: 'projectile', minPhase: 1, anim: 'throw', count: 3, speed: 330, gravity: 0, damage: 1, vulnerable: false, hazard: 'bubble' },
        { type: 'pull', minPhase: 1, anim: 'cast', count: 0, damage: 0, vulnerable: true, weakTime: 2.6 },
        { type: 'spread', minPhase: 2, anim: 'throw', count: 5, speed: 310, gravity: 0, damage: 1, vulnerable: false, hazard: 'bubble' },
        { type: 'summon', minPhase: 2, anim: 'roar', count: 2, vulnerable: false },
        { type: 'burst', minPhase: 3, anim: 'cast', count: 8, speed: 280, gravity: 0, damage: 1, vulnerable: true, weakTime: 2.4, hazard: 'bubble' },
        { type: 'rain', minPhase: 3, anim: 'cast', count: 5, damage: 1, vulnerable: false, hazard: 'bubble' }
      ]
    },
    palette: { sky1: '#0f4c9c', sky2: '#37c7e0', sun: '#c8fbff', far: '#1d6fa3', mid: '#1a5b8c', near: '#123f6e', ground: '#e8c47a', groundDark: '#7b5b51', top: '#ffe6a6', fog: 'rgba(80,220,255,0.16)' },
    levels: [
      {
        name: 'Taman Karang', en: 'Coral Garden', difficulty: 'normal', length: 5000, gate: 'sequence', parTime: 170,
        goal: 'Berenang mengikuti gelembung, hindari arus deras, dan pecahkan teka-teki karang.',
        enemies: [{ type: 'jelly', count: 4 }, { type: 'sea', count: 4 }], sideKills: 5,
        hidden: 'map', powerups: ['heart', 'boots', 'shield']
      },
      {
        name: 'Harta Kapal Karam', en: 'Sunken Treasure', difficulty: 'hard', length: 5300, gate: 'keyswitches', parTime: 180,
        goal: 'Temukan Kunci Laut di kapal karam, aktifkan dua sakelar karang, dan buka gerbang istana.',
        enemies: [{ type: 'jelly', count: 4 }, { type: 'sea', count: 4 }, { type: 'scarab', count: 2 }], sideKills: 6,
        hidden: 'compass', powerups: ['jump', 'potion', 'hammer']
      },
      {
        name: 'Sea Monster', en: 'The Sea Monster', difficulty: 'hard', length: 4300, gate: 'boss', parTime: 190,
        goal: 'Masuki palung istana dan kalahkan Sea Monster!',
        enemies: [], sideKills: 0, hidden: 'relic_sea', powerups: []
      }
    ]
  },
  {
    id: 'castle', num: 6, name: 'Shadow Castle', nameId: 'Kastil Bayangan', theme: 'castle',
    tagline: 'Kastil misterius penuh teka-teki',
    desc: 'Lorong rahasia, pintu terkunci, perangkap, dan hantu lucu berkeliaran di kastil tua.',
    boss: {
      id: 'darkknight', name: 'Dark Knight', title: 'Ksatria Bayangan', hp: 28,
      desc: 'Ksatria berzirah ungu dengan pedang bulan sabit. Setelah menabrak dinding, perisainya terbuka!',
      weakness: 'Setelah menabrak dinding, perisai sihirnya pecah dan dia terhuyung!',
      move: 'ground', summon: 'ghost',
      attacks: [
        { type: 'charge', minPhase: 1, anim: 'charge', speed: 540, damage: 1, vulnerable: true, weakTime: 2.5 },
        { type: 'spread', minPhase: 1, anim: 'throw', count: 4, speed: 350, gravity: 150, damage: 1, vulnerable: false, hazard: 'shadow' },
        { type: 'projectile', minPhase: 2, anim: 'throw', count: 3, speed: 420, gravity: 380, damage: 1, vulnerable: false, hazard: 'shadow' },
        { type: 'summon', minPhase: 2, anim: 'roar', count: 2, vulnerable: false },
        { type: 'rain', minPhase: 3, anim: 'cast', count: 6, damage: 1, vulnerable: false, hazard: 'shadow' },
        { type: 'spread', minPhase: 3, anim: 'throw', count: 6, speed: 370, gravity: 100, damage: 1, vulnerable: false, hazard: 'shadow' }
      ]
    },
    palette: { sky1: '#17123d', sky2: '#5b3b8c', sun: '#f6e6ff', far: '#2c235c', mid: '#241b4b', near: '#171132', ground: '#473b6b', groundDark: '#1d1738', top: '#7a67a8', fog: 'rgba(120,90,200,0.16)' },
    levels: [
      {
        name: 'Gerbang Bayangan', en: 'Shadow Gate', difficulty: 'hard', length: 5100, gate: 'sequence', parTime: 175,
        goal: 'Jelajahi lorong gelap, hindari perangkap, dan pecahkan teka-teki bulan.',
        enemies: [{ type: 'ghost', count: 4 }, { type: 'armor', count: 3 }], sideKills: 6,
        hidden: 'mystery', powerups: ['heart', 'shield', 'compass']
      },
      {
        name: 'Labirin Cermin', en: 'Mirror Maze', difficulty: 'hard', length: 5400, gate: 'keyswitches', parTime: 185,
        goal: 'Temukan Kunci Bayangan di lorong rahasia, aktifkan dua sakelar, dan buka gerbang labirin.',
        enemies: [{ type: 'ghost', count: 5 }, { type: 'armor', count: 3 }, { type: 'golem', count: 2 }], sideKills: 7,
        hidden: 'hammer', powerups: ['boots', 'potion', 'jump']
      },
      {
        name: 'Dark Knight', en: 'The Dark Knight', difficulty: 'hard', length: 4400, gate: 'boss', parTime: 195,
        goal: 'Masuki ruang singgasana dan kalahkan Dark Knight!',
        enemies: [], sideKills: 0, hidden: 'relic_castle', powerups: []
      }
    ]
  },
  {
    id: 'temple', num: 7, name: 'The Lost Treasure Temple', nameId: 'Kuil Harta Karun', theme: 'temple',
    tagline: 'Kuil legendaris sang penjaga harta',
    desc: 'Kuil terakhir dengan jebakan kuno, puzzle besar, dan penjaga harta karun paling legendaris.',
    boss: {
      id: 'guardian', name: 'The Treasure Guardian', title: 'Penjaga Harta Karun', hp: 34,
      desc: 'Patung emas raksasa yang bangun untuk menguji para petualang sejati. Gunakan semua kemampuanmu!',
      weakness: 'Setelah sinar emasnya padam, inti permata di dadanya terbuka!',
      move: 'ground', summon: 'scarab',
      attacks: [
        { type: 'slam', minPhase: 1, anim: 'slam', damage: 1, vulnerable: true, weakTime: 2.3 },
        { type: 'beam', minPhase: 1, anim: 'cast', count: 0, damage: 1, vulnerable: true, weakTime: 2.5 },
        { type: 'rain', minPhase: 2, anim: 'cast', count: 6, damage: 1, vulnerable: false, hazard: 'gold' },
        { type: 'spread', minPhase: 2, anim: 'throw', count: 6, speed: 370, gravity: 300, damage: 1, vulnerable: false, hazard: 'gold' },
        { type: 'charge', minPhase: 3, anim: 'charge', speed: 540, damage: 1, vulnerable: true, weakTime: 2.3 },
        { type: 'summon', minPhase: 3, anim: 'roar', count: 2, vulnerable: false },
        { type: 'burst', minPhase: 3, anim: 'cast', count: 9, speed: 310, gravity: 260, damage: 1, vulnerable: false, hazard: 'gold' }
      ]
    },
    palette: { sky1: '#2a1b5e', sky2: '#ffb65c', sun: '#fff3b0', far: '#5e3a7a', mid: '#4a2d67', near: '#2e1c4f', ground: '#8d6a4a', groundDark: '#3c273c', top: '#ffd166', fog: 'rgba(255,205,100,0.15)' },
    levels: [
      {
        name: 'Kuil Terlarang', en: 'The Forbidden Temple', difficulty: 'hard', length: 5200, gate: 'sequence', parTime: 185,
        goal: 'Lewati jebakan kuno, panjat jalur rahasia, dan pecahkan teka-teki matahari.',
        enemies: [{ type: 'scarab', count: 4 }, { type: 'guard', count: 3 }, { type: 'golem', count: 2 }], sideKills: 6,
        hidden: 'map', powerups: ['heart', 'shield', 'jump']
      },
      {
        name: 'Ruang Teka-teki Besar', en: 'The Great Puzzle Chamber', difficulty: 'hard', length: 5500, gate: 'keyswitches', parTime: 200,
        goal: 'Temukan Kunci Matahari, aktifkan dua sakelar kuno, dan buka pintu ruang final.',
        enemies: [{ type: 'scarab', count: 4 }, { type: 'guard', count: 4 }, { type: 'armor', count: 2 }], sideKills: 7,
        hidden: 'hammer', powerups: ['boots', 'potion', 'compass']
      },
      {
        name: 'Sang Penjaga Harta', en: 'The Treasure Guardian', difficulty: 'hard', length: 4500, gate: 'boss', parTime: 210,
        goal: 'Masuki ruang final dan kalahkan The Treasure Guardian!',
        enemies: [], sideKills: 0, hidden: 'relic_temple', powerups: []
      }
    ]
  }
];

// Flatten level list with stable IDs and global indices.
export const LEVELS = [];
WORLDS.forEach((world, wi) => {
  world.levels.forEach((lv, li) => {
    lv.id = `w${wi + 1}l${li + 1}`;
    lv.worldIndex = wi;
    lv.levelIndex = li;
    lv.index = wi * 3 + li;
    lv.isBoss = lv.gate === 'boss';
    lv.world = world;
    LEVELS.push(lv);
  });
});

export const MONSTERS = {
  slime:    { name: 'Jungle Slime', hp: 2, speed: 58,  damage: 1, behavior: 'hopper',  w: 52, h: 44, coins: 1, xp: 15, color: '#6ee06e', desc: 'Lendir lucu yang melompat-lompat di hutan.' },
  spider:   { name: 'Giant Spider', hp: 2, speed: 80,  damage: 1, behavior: 'walker',  w: 62, h: 46, coins: 1, xp: 18, color: '#9b6bff', desc: 'Laba-laba ungu dengan delapan kaki mungil.' },
  mushroom: { name: 'Angry Mushroom', hp: 3, speed: 68,  damage: 1, behavior: 'walker',  w: 54, h: 52, coins: 1, xp: 20, color: '#ff6b6b', desc: 'Jamur merah yang mudah tersinggung.' },
  scorpion: { name: 'Desert Scorpion', hp: 3, speed: 96,  damage: 1, behavior: 'charger', w: 64, h: 46, coins: 2, xp: 24, color: '#ff9f45', desc: 'Kalajengking oranye dengan capit besar.' },
  snake:    { name: 'Sand Snake', hp: 2, speed: 88,  damage: 1, behavior: 'walker',  w: 56, h: 50, coins: 1, xp: 20, color: '#b7d94c', desc: 'Ular gurun yang menari di atas pasir.' },
  golem:    { name: 'Stone Golem', hp: 4, speed: 48,  damage: 1, behavior: 'walker',  w: 66, h: 68, coins: 3, xp: 32, color: '#9aa5b1', desc: 'Golem batu berlumut yang lambat tapi kuat.' },
  yeti:     { name: 'Snow Monster', hp: 4, speed: 72,  damage: 1, behavior: 'hopper',  w: 68, h: 68, coins: 3, xp: 34, color: '#e9f7ff', desc: 'Yeti salju berbulu tebal yang suka melompat.' },
  icebat:   { name: 'Ice Bat', hp: 2, speed: 118, damage: 1, behavior: 'flyer',   w: 54, h: 40, coins: 2, xp: 22, color: '#7ad7ff', desc: 'Kelelawar es kecil dengan telinga besar.' },
  lavamon:  { name: 'Lava Monster', hp: 4, speed: 84,  damage: 1, behavior: 'charger', w: 60, h: 58, coins: 3, xp: 36, color: '#ff7a3d', desc: 'Makhluk magma yang panas dan bersemangat.' },
  dragonling:{ name: 'Baby Dragon', hp: 3, speed: 96,  damage: 1, behavior: 'flyer',   w: 64, h: 52, coins: 3, xp: 34, color: '#ff9b54', desc: 'Naga kecil yang belajar menyemburkan api.' },
  sea:      { name: 'Sea Creature', hp: 3, speed: 104, damage: 1, behavior: 'flyer',   w: 62, h: 48, coins: 2, xp: 28, color: '#35d0ba', desc: 'Ikan penjaga lucu dengan sirip pelangi.' },
  jelly:    { name: 'Spark Jelly', hp: 2, speed: 78,  damage: 1, behavior: 'flyer',   w: 48, h: 54, coins: 2, xp: 24, color: '#ff8fd8', desc: 'Ubur-ubur merah muda yang berkilau.' },
  ghost:    { name: 'Shadow Ghost', hp: 2, speed: 92,  damage: 1, behavior: 'flyer',   w: 54, h: 56, coins: 2, xp: 28, color: '#b9c7ff', desc: 'Hantu lucu yang suka mengintip dari balik pintu.' },
  armor:    { name: 'Haunted Armor', hp: 4, speed: 64,  damage: 1, behavior: 'walker',  w: 58, h: 66, coins: 3, xp: 36, color: '#8e7de0', desc: 'Zirah kosong yang berjalan dengan riang.' },
  scarab:   { name: 'Golden Scarab', hp: 3, speed: 110, damage: 1, behavior: 'charger', w: 56, h: 44, coins: 3, xp: 34, color: '#ffcc4d', desc: 'Kumbang emas penjaga kuil.' },
  guard:    { name: 'Temple Sentry', hp: 5, speed: 80,  damage: 1, behavior: 'charger', w: 66, h: 68, coins: 4, xp: 44, color: '#f2c15c', desc: 'Patung penjaga bermata zamrud.' }
};

export const BOSS_LIST = WORLDS.map((w) => ({ ...w.boss, worldIndex: w.num - 1, theme: w.theme, worldId: w.id }));

export const ITEMS = {
  coin:        { name: 'Gold Coin', nameId: 'Koin Emas', desc: 'Mata uang utama. Kumpulkan sebanyak mungkin!', kind: 'currency' },
  gem:         { name: 'Diamond', nameId: 'Permata', desc: 'Permata langka bernilai tinggi untuk koleksi.', kind: 'currency' },
  key:         { name: 'Ancient Key', nameId: 'Kunci Kuno', desc: 'Membuka gerbang berkunci di level petualangan.', kind: 'special' },
  map:         { name: 'Treasure Map', nameId: 'Peta Harta Karun', desc: 'Menunjukkan lokasi rahasia dan menambah bonus harta.', kind: 'power' },
  potion:      { name: 'Magic Potion', nameId: 'Ramuan Sihir', desc: 'Mengisi ulang kemampuan khusus saat itu juga.', kind: 'power' },
  shield:      { name: 'Energy Shield', nameId: 'Perisai Energi', desc: 'Melindungi dari satu serangan selama 8 detik.', kind: 'power' },
  boots:       { name: 'Speed Boots', nameId: 'Sepatu Cepat', desc: 'Kecepatan lari +35% selama 8 detik.', kind: 'power' },
  jump:        { name: 'Super Jump', nameId: 'Lompat Super', desc: 'Lompatan lebih tinggi selama 10 detik.', kind: 'power' },
  heart:       { name: 'Health Heart', nameId: 'Hati Kesehatan', desc: 'Memulihkan 1 nyawa hati (maksimal 3).', kind: 'power' },
  compass:     { name: 'Golden Compass', nameId: 'Kompas Emas', desc: 'Menandai arah item tersembunyi selama level berlangsung.', kind: 'power' },
  hammer:      { name: 'Magic Hammer', nameId: 'Palu Sihir', desc: 'Kemampuan khusus memberi +1 damage dan menghancurkan batu selama 10 detik.', kind: 'power' },
  mystery:     { name: 'Mystery Chest', nameId: 'Peti Misteri', desc: 'Peti kejutan berisi koin, permata, atau benda ajaib.', kind: 'special' },
  gift:        { name: 'Treasure Gift', nameId: 'Kado Harta', desc: 'Kado misterius yang berisi senjata acak dengan efek sinematik.', kind: 'power', icon: 'mystery' },
  grow:        { name: 'Grow Mushroom', nameId: 'Tumbuh Besar', desc: 'Membesar 1.5x, +2 hati, dan +1 damage selama 12 detik.', kind: 'power', icon: 'jump' },
  lightning:   { name: 'Lightning Strike', nameId: 'Petir', desc: 'Menyambar semua monster di layar dengan petir.', kind: 'power', icon: 'potion' },
  invuln:      { name: 'Invulnerability', nameId: 'Anti Serangan', desc: 'Kebal terhadap semua serangan selama 8 detik.', kind: 'power', icon: 'shield' },
  shoot:       { name: 'Blaster', nameId: 'Senjata Tembak', desc: 'Memberikan senjata tembak selama 15 detik.', kind: 'power', icon: 'compass' },
  axe:         { name: 'Big Axe', nameId: 'Kapak Besar', desc: 'Kapak besar untuk menyerang musuh dari dekat selama 15 detik.', kind: 'power', icon: 'hammer' }
};

export const RELICS = {
  relic_jungle: { name: 'Jungle Idol', nameId: 'Patung Rimba', desc: 'Relik suku hutan yang tersembunyi di atas pepohonan.', world: 0 },
  relic_desert: { name: 'Sun Scarab', nameId: 'Kalung Matahari', desc: 'Permata matahari dari ruang rahasia piramida.', world: 1 },
  relic_ice:    { name: 'Frost Crystal', nameId: 'Kristal Beku', desc: 'Kristal es abadi dari puncak gunung.', world: 2 },
  relic_dragon: { name: 'Dragon Scale', nameId: 'Sisik Naga', desc: 'Sisik naga api yang hangat dan berkilau.', world: 3 },
  relic_sea:    { name: 'Pearl Crown', nameId: 'Mahkota Mutiara', desc: 'Mahkota kerajaan bawah laut.', world: 4 },
  relic_castle: { name: 'Shadow Key', nameId: 'Kunci Bayangan', desc: 'Kunci misterius dari ruang singgasana.', world: 5 },
  relic_temple: { name: 'Sun Disc', nameId: 'Cakram Matahari', desc: 'Harta karun terbesar sepanjang sejarah.', world: 6 }
};

export function getItemInfo(id) {
  if (ITEMS[id]) return { id, icon: ITEMS[id].icon || id, ...ITEMS[id], relic: false };
  if (RELICS[id]) return { id, icon: 'relic', ...RELICS[id], relic: true };
  return { id: 'coin', icon: 'coin', ...ITEMS.coin, relic: false };
}

export const ALL_COLLECTIBLE_IDS = [...Object.keys(ITEMS), ...Object.keys(RELICS)];

export const ANIMALS = [
  { id: 'monkey',  name: 'Monyet Kecil',  world: 0, color: '#b9783f' },
  { id: 'fennec',  name: 'Rubah Gurun',   world: 1, color: '#f4c27a' },
  { id: 'penguin', name: 'Pinguin Bayi',  world: 2, color: '#3a4a6b' },
  { id: 'dino',    name: 'Bayi Naga',     world: 3, color: '#ff8b4d' },
  { id: 'turtle',  name: 'Penyu Mungil',  world: 4, color: '#5bc98f' },
  { id: 'cat',     name: 'Kucing Hitam',  world: 5, color: '#3a3556' },
  { id: 'phoenix', name: 'Burung Emas',   world: 6, color: '#ffcb47' }
];

export const WEAPONS = [
  { id: 'sword_wood', name: 'Pedang Kayu', nameId: 'Pedang Kayu', desc: 'Pedang latihan. +1 damage pada kemampuan khusus.', cost: 120, icon: 'hammer', bonus: 1, maxHp: 0 },
  { id: 'sword_iron', name: 'Pedang Besi', nameId: 'Pedang Besi', desc: 'Pedang andal. +2 damage pada kemampuan khusus.', cost: 300, icon: 'hammer', bonus: 2, maxHp: 0 },
  { id: 'bow_mini', name: 'Busur Mini', nameId: 'Busur Mini', desc: 'Serangan jarak jauh tambahan saat kemampuan. +1 damage.', cost: 450, icon: 'compass', bonus: 1, maxHp: 0, ranged: true },
  { id: 'shield_big', name: 'Perisai Besar', nameId: 'Perisai Besar', desc: '+1 hati maksimal dan +1 damage kemampuan.', cost: 600, icon: 'shield', bonus: 1, maxHp: 1 },
  { id: 'star_staff', name: 'Tongkat Bintang', nameId: 'Tongkat Bintang', desc: 'Tongkat sihir. +3 damage pada kemampuan khusus.', cost: 900, icon: 'relic', bonus: 3, maxHp: 0 },
  { id: 'axe_big', name: 'Kapak Besar', nameId: 'Kapak Besar', desc: 'Kapak besar. +2 damage dan serangan jarak dekat.', cost: 750, icon: 'hammer', bonus: 2, maxHp: 0, melee: true }
];

export function getWeapon(id) { return WEAPONS.find((w) => w.id === id) || null; }

// ---------- Outfit customization (pakaian, rambut, sepatu, aksesori) ----------
export const DEFAULT_OUTFIT = { clothes: 'classic', hair: 'natural', shoes: 'classic', accessory: 'none' };

export const OUTFIT_CLOTHES = [
  { id: 'classic', name: 'Warna Asli', main: null },
  { id: 'ocean', name: 'Biru Laut', main: '#2563eb', main2: '#4f8cff', shirt: '#e8f3ff', pants: '#16306b', pants2: '#21408f', boots: '#0f766e', boots2: '#22b8a8', accent: '#ffcb47', accent2: '#ffe27a' },
  { id: 'flame', name: 'Merah Api', main: '#dc2f3f', main2: '#f25563', shirt: '#ffe9d6', pants: '#4a1f2e', pants2: '#6b2c41', boots: '#6b3a1e', boots2: '#93552c', accent: '#ffcb47', accent2: '#ffe27a' },
  { id: 'star', name: 'Ungu Bintang', main: '#7c3aed', main2: '#a47bff', shirt: '#f2e9ff', pants: '#2e1a66', pants2: '#43288f', boots: '#c026d3', boots2: '#ef86ff', accent: '#ffe27a', accent2: '#fff3b0' },
  { id: 'forest', name: 'Hijau Rimba', main: '#1f9d55', main2: '#3cc774', shirt: '#f2ffe2', pants: '#1f3d2b', pants2: '#2f6040', boots: '#7a4a1f', boots2: '#a86a30', accent: '#ffd166', accent2: '#ffe9a8' },
  { id: 'gold', name: 'Emas Raja', main: '#d99a1c', main2: '#f5c043', shirt: '#fff7e0', pants: '#3b2a8c', pants2: '#5646b8', boots: '#8a5631', boots2: '#b07a45', accent: '#7c3aed', accent2: '#a78bfa' },
  { id: 'teal', name: 'Toska Laut', main: '#0d9488', main2: '#2dd4bf', shirt: '#e6fffb', pants: '#0f3d4a', pants2: '#176075', boots: '#0369a1', boots2: '#38bdf8', accent: '#ffcb47', accent2: '#ffe27a' },
  { id: 'pink', name: 'Merah Muda', main: '#ec4899', main2: '#f77fbd', shirt: '#fff0f7', pants: '#4a1d4a', pants2: '#6b2a66', boots: '#8b5cf6', boots2: '#b79bff', accent: '#ffe27a', accent2: '#fff3b0' }
];

export const OUTFIT_HAIR = [
  { id: 'natural', name: 'Warna Asli' },
  { id: 'black', name: 'Hitam', hair: '#2b2330', hair2: '#40354a' },
  { id: 'gold', name: 'Emas', hair: '#f0b429', hair2: '#ffd970' },
  { id: 'pink', name: 'Merah Muda', hair: '#f0559b', hair2: '#ff8cc6' },
  { id: 'blue', name: 'Biru', hair: '#3b7ddd', hair2: '#6fa8ff' },
  { id: 'green', name: 'Hijau', hair: '#2fa86a', hair2: '#63d99a' },
  { id: 'white', name: 'Putih', hair: '#eef0ff', hair2: '#ffffff' },
  { id: 'red', name: 'Merah', hair: '#cf3b2a', hair2: '#f2634b' }
];

export const OUTFIT_SHOES = [
  { id: 'classic', name: 'Warna Asli' },
  { id: 'red', name: 'Merah', boots: '#d92d3f', boots2: '#f45b6a' },
  { id: 'blue', name: 'Biru', boots: '#2563eb', boots2: '#60a5fa' },
  { id: 'gold', name: 'Emas', boots: '#d99a1c', boots2: '#f7cf5c' },
  { id: 'green', name: 'Hijau', boots: '#1f9d55', boots2: '#4ade80' },
  { id: 'pink', name: 'Pink', boots: '#ec4899', boots2: '#f9a8d4' },
  { id: 'white', name: 'Putih', boots: '#eef2ff', boots2: '#ffffff' },
  { id: 'black', name: 'Hitam', boots: '#2f3345', boots2: '#4b5068' }
];

export const OUTFIT_ACCESSORIES = [
  { id: 'none', name: 'Tanpa Aksesori' },
  { id: 'cape', name: 'Jubah Pahlawan' },
  { id: 'wings', name: 'Sayap Bintang' },
  { id: 'halo', name: 'Halo Emas' },
  { id: 'sparkles', name: 'Kilau Bintang' }
];

export const ACHIEVEMENTS = [
  { id: 'first_step', name: 'Langkah Pertama', desc: 'Selesaikan level pertamamu.', stat: 'levelsCleared', target: 1, icon: 'boots', reward: { xp: 100, coins: 50 } },
  { id: 'chest_opener', name: 'Pembuka Peti', desc: 'Buka 10 peti harta karun.', stat: 'chests', target: 10, icon: 'mystery', reward: { xp: 150, coins: 100 } },
  { id: 'coin_collector', name: 'Kolektor Koin', desc: 'Kumpulkan total 500 koin emas.', stat: 'coinsEarned', target: 500, icon: 'coin', reward: { xp: 200, coins: 100 } },
  { id: 'gem_hunter', name: 'Pemburu Permata', desc: 'Kumpulkan total 25 permata.', stat: 'gemsEarned', target: 25, icon: 'gem', reward: { xp: 200, coins: 100 } },
  { id: 'monster_slayer', name: 'Penakluk Monster', desc: 'Kalahkan 50 monster.', stat: 'kills', target: 50, icon: 'heart', reward: { xp: 250, coins: 100 } },
  { id: 'boss_buster', name: 'Penantang Bos', desc: 'Kalahkan bos pertamamu.', stat: 'bossesDefeated', target: 1, icon: 'hammer', reward: { xp: 250, coins: 150 } },
  { id: 'world_trotter', name: 'Penjelajah Dunia', desc: 'Buka 4 dunia petualangan.', stat: 'worldsUnlocked', target: 4, icon: 'compass', reward: { xp: 300, coins: 150 } },
  { id: 'half_way', name: 'Setengah Jalan', desc: 'Kalahkan 4 bos dunia.', stat: 'bossesDefeated', target: 4, icon: 'map', reward: { xp: 400, coins: 250 } },
  { id: 'gold_medalist', name: 'Kolektor Medali Emas', desc: 'Dapatkan 10 medali Gold atau Legendary.', stat: 'goldPlus', target: 10, icon: 'shield', reward: { xp: 350, coins: 200 } },
  { id: 'team_player', name: 'Sahabat Tim', desc: 'Selesaikan satu level dalam mode Team Adventure.', stat: 'coopClears', target: 1, icon: 'potion', reward: { xp: 300, coins: 200 } },
  { id: 'arcade_champion', name: 'Juara Arcade', desc: 'Menangkan satu sesi Arcade Challenge.', stat: 'arcadeWins', target: 1, icon: 'relic', reward: { xp: 300, coins: 200 } },
  { id: 'untouchable', name: 'Tanpa Cedera', desc: 'Selesaikan 3 level tanpa kehilangan nyawa.', stat: 'noDamageClears', target: 3, icon: 'jump', reward: { xp: 300, coins: 150 } },
  { id: 'ability_master', name: 'Master Kemampuan', desc: 'Buka Ability Master dengan 3 Star Core.', stat: 'starCores', target: 3, icon: 'relic', reward: { xp: 300, coins: 150 } },
  { id: 'relic_keeper', name: 'Penjaga Relik', desc: 'Temukan 7 relik dunia.', stat: 'relicsFound', target: 7, icon: 'compass', reward: { xp: 500, coins: 300 } },
  { id: 'perfect_team', name: 'Tim Legendaris', desc: 'Dapatkan medali Legendary dalam Team Adventure.', stat: 'coopLegendary', target: 1, icon: 'heart', reward: { xp: 500, coins: 300 } },
  { id: 'legendary_adventurer', name: 'Petualang Legendaris', desc: 'Kalahkan ketujuh bos dan selesaikan semua dunia.', stat: 'bossesDefeated', target: 7, icon: 'relic', reward: { xp: 1000, coins: 500 } }
];

export const ARCADE_TITLES = [
  { min: 5000, name: 'Legendary Adventurer', color: '#ffd166', icon: '🌟' },
  { min: 4300, name: 'Jungle Champion', color: '#8ef0a1', icon: '🌿' },
  { min: 3400, name: 'Monster Slayer', color: '#ff9d7a', icon: '⚔️' },
  { min: 2500, name: 'Master Explorer', color: '#7fd8ff', icon: '🧭' },
  { min: 0, name: 'Treasure Hunter', color: '#ffe9a8', icon: '💎' }
];

export const REWARD_TIERS = [
  { id: 'legendary', name: 'Legendary Treasure', min: 85, color: '#ffd166', icon: '👑' },
  { id: 'gold', name: 'Gold Treasure', min: 65, color: '#ffc83d', icon: '🏆' },
  { id: 'silver', name: 'Silver Treasure', min: 40, color: '#cfd8e6', icon: '🥈' },
  { id: 'bronze', name: 'Bronze Treasure', min: 0, color: '#d9955f', icon: '🥉' }
];

export function getArcadeTitle(score) {
  return ARCADE_TITLES.find((t) => score >= t.min) || ARCADE_TITLES[ARCADE_TITLES.length - 1];
}

export const PUZZLE_SYMBOLS = ['moon', 'star', 'sun', 'leaf', 'eye', 'wave'];

// Mood lingkungan per level (selaras dengan levelVariant di run-core.js).
export const LEVEL_MOODS = [
  { id: 'day', name: 'Pagi Cerah', emoji: '☀️' },
  { id: 'sunset', name: 'Senja Emas', emoji: '🌇' },
  { id: 'night', name: 'Malam Bintang', emoji: '🌙' },
  { id: 'dawn', name: 'Fajar Aura', emoji: '🌅' }
];
export function levelMood(worldIndex, levelIndex) {
  const v = ((worldIndex * 3 + (levelIndex || 0)) % LEVEL_MOODS.length + LEVEL_MOODS.length) % LEVEL_MOODS.length;
  return LEVEL_MOODS[v];
}

export const ARCADE_CONFIG = {
  seed: 7772026, timeLimit: 90, length: 4100, generation: 'arcade',
  enemies: [{ type: 'slime', count: 3 }, { type: 'spider', count: 2 }, { type: 'mushroom', count: 2 }],
  hidden: 'mystery', sideKills: 7, powerups: ['boots', 'shield', 'heart']
};

export const TUTORIAL_STEPS = [
  { icon: '🏃', title: 'Bergerak & Melompat', text: 'Keyboard: P1 memakai A / D untuk berlari dan W untuk melompat; P2 memakai panah kiri / kanan dan panah atas. Tablet/ponsel: tombol Kiri / Kanan di kiri layar, tombol Lompat di kanan. Tahan tombol lompat sedikit lebih lama untuk lompatan lebih tinggi.' },
  { icon: '⛷️', title: 'Meluncur', text: 'Saat berlari, tekan tombol Aksi (⚡) di kanan layar, atau S (P1) / panah bawah (P2) di keyboard, untuk meluncur melewati celah sempit dan rintangan. Kamu kebal saat meluncur!' },
  { icon: '✨', title: 'Kemampuan Khusus', text: 'Saat berdiri, tekan tombol Aksi (⚡) di kanan layar, atau S (P1) / panah bawah (P2) di keyboard, untuk memakai kemampuan khusus. Setiap karakter punya kemampuan berbeda dengan cooldown.' },
  { icon: '👾', title: 'Mengalahkan Monster', text: 'Injak kepala monster dari atas, atau gunakan kemampuan khusus. Monster memberi koin dan skor. Hati = kesehatan, nyawa = kesempatan.' },
  { icon: '🤝', title: 'Bermain Bersama', text: 'Dalam Team Adventure, sentuh teman yang pingsan untuk membangkitkannya. Buka gerbang dengan dua sakelar, dan selesaikan level bersama untuk bonus tim!' }
];

export const STORY_INTRO = 'Tujuh dunia legendaris menyimpan pecahan menuju Kuil Harta Karun. Pilih karaktermu, kumpulkan relik, kalahkan para bos, dan temukan harta karun yang hilang!';

export function getLevelTitle(level) {
  return `Dunia ${level.worldIndex + 1} • ${level.name}`;
}

export function getWorldByIndex(i) {
  return WORLDS[i];
}

export function getCharacter(id) {
  return CHARACTERS.find((c) => c.id === id) || CHARACTERS[0];
}

export function getLevel(id) {
  return LEVELS.find((l) => l.id === id) || null;
}

export function getUnlockedCharacters(profile) {
  return CHARACTERS.map((c) => ({
    ...c,
    unlocked: !c.unlock || (profile.stats.bossesDefeated >= c.unlock.bosses)
  }));
}
