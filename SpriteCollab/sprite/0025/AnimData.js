// --- CONFIGURAÇÃO NATIVA DE ANIMAÇÃO DO PIKACHU (XML ADAPTADO) ---
const xmlPikachu = {
    ShadowSize: 1, // Size padrão de sombra do console
    
    // Lista mestre com larguras, alturas, quantidade de frames e durações individuais
    Walk: {
        index: 0,
        width: 32,
        height: 40,
        frames: 4,
        durations: [8, 10, 8, 10] // Tempo exato de vida de cada frame de passo
    },
    Attack: {
        index: 1,
        width: 80,
        height: 80,
        frames: 10,
        rushFrame: 1,
        hitFrame: 3,
        returnFrame: 6,
        durations: [2, 4, 1, 1, 1, 2, 2, 2, 2, 4] // Fila rápida do soco/investida
    },
    QuickStrike: {
        index: 2,
        width: 120,
        height: 136,
        frames: 10,
        hitFrame: 3,
        returnFrame: 6,
        durations: [2, 4, 1, 1, 1, 2, 2, 2, 2, 2]
    },
    Shoot: {
        index: 3,
        width: 40,
        height: 56,
        frames: 11,
        hitFrame: 2,
        returnFrame: 4,
        durations: [1, 2, 6, 2, 2, 2, 2, 2, 2, 2, 2]
    },
    Shock: {
        index: 4,
        width: 48,
        height: 64,
        frames: 13,
        hitFrame: 6,
        returnFrame: 10,
        durations: [8, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1] // Descarga elétrica
    },
    Sleep: {
        index: 5,
        width: 32,
        height: 40,
        frames: 2,
        durations: [30, 35] // Respiração pesada dormindo
    },
    Hurt: {
        index: 6,
        width: 48,
        height: 64,
        frames: 2,
        durations: [2, 8] // Frame rápido de impacto de dano
    },
    Idle: {
        index: 7,
        width: 40,
        height: 56,
        frames: 6,
        durations: [40, 2, 3, 3, 3, 2] // Repouso clássico com o pulinho cadenciado
    },
    Swing: {
        index: 8,
        width: 80,
        height: 96,
        frames: 9,
        hitFrame: 5,
        returnFrame: 5,
        durations: [2, 1, 2, 2, 3, 2, 2, 1, 1]
    },
    Double: {
        index: 9,
        width: 64,
        height: 64,
        frames: 16,
        durations: [2, 2, 2, 2, 2, 2, 3, 3, 3, 2, 3, 2, 2, 2, 2, 2]
    },
    Hop: {
        index: 10,
        width: 40,
        height: 88,
        frames: 11,
        hitFrame: 9,
        durations: [2, 1, 2, 3, 4, 4, 3, 2, 1, 2, 2]
    },
    Charge: {
        index: 11,
        width: 40,
        height: 40,
        frames: 10,
        hitFrame: 5,
        returnFrame: 9,
        durations: [2, 2, 2, 2, 2, 2, 2, 2, 2, 2]
    },
    Rotate: {
        index: 12,
        width: 32,
        height: 40,
        frames: 9,
        hitFrame: 8,
        durations: [2, 2, 2, 2, 2, 2, 2, 2, 2]
    },
    EventSleep: {
        index: 13,
        width: 24,
        height: 32,
        frames: 2,
        durations: [30, 35]
    },
    Wake: {
        index: 14,
        width: 40,
        height: 40,
        frames: 5,
        durations: [8, 6, 4, 14, 10]
    },
    Eat: {
        index: 15,
        width: 24,
        height: 48,
        frames: 4,
        durations: [6, 8, 6, 8]
    },
    Tumble: {
        index: 16,
        width: 24,
        height: 40,
        frames: 8,
        durations: [3, 3, 3, 3, 3, 3, 3, 3]
    },
    Pose: {
        index: 17,
        width: 32,
        height: 40,
        frames: 3,
        durations: [12, 2, 8]
    },
    Pull: {
        index: 18,
        width: 32,
        height: 40,
        frames: 8,
        durations: [10, 12, 10, 12, 10, 12, 10, 12]
    },
    Pain: {
        index: 19,
        width: 40,
        height: 48,
        frames: 12,
        durations: [4, 1, 1, 1, 2, 1, 4, 2, 2, 2, 2, 2]
    },
    Float: {
        index: 20,
        width: 24,
        height: 32,
        frames: 4,
        durations: [9, 18, 9, 14]
    },
    DeepBreath: {
        index: 21,
        width: 24,
        height: 48,
        frames: 9,
        durations: [12, 6, 6, 6, 6, 6, 6, 10, 4]
    },
    Nod: {
        index: 22,
        width: 32,
        height: 48,
        frames: 3,
        durations: [6, 8, 6]
    },
    Sit: {
        index: 23,
        width: 32,
        height: 40,
        frames: 3,
        durations: [8, 8, 8]
    },
    LookUp: {
        index: 24,
        width: 32,
        height: 40,
        frames: 3,
        durations: [6, 6, 6]
    },
    Sink: {
        index: 25,
        width: 24,
        height: 40,
        frames: 12,
        durations: [6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6]
    },
    Trip: {
        index: 26,
        width: 40,
        height: 40,
        frames: 5,
        durations: [4, 6, 4, 4, 4]
    },
    Laying: {
        index: 27,
        width: 24,
        height: 32,
        frames: 1,
        durations: [12]
    },
    LeapForth: {
        index: 28,
        width: 24,
        height: 72,
        frames: 5,
        durations: [6, 1, 2, 2, 2]
    },
    Head: {
        index: 29,
        width: 24,
        height: 48,
        frames: 1,
        durations: [4]
    },
    Cringe: {
        index: 30,
        width: 24,
        height: 64,
        frames: 2,
        durations: [2, 8]
    },
    LostBalance: {
        index: 31,
        width: 32,
        height: 40,
        frames: 2,
        durations: [8, 8]
    },
    TumbleBack: {
        index: 32,
        width: 32,
        height: 40,
        frames: 10,
        durations: [3, 3, 3, 3, 3, 3, 3, 3, 3, 3]
    },
    Faint: {
        index: 33,
        width: 40,
        height: 40,
        frames: 4,
        durations: [8, 12, 4, 10]
    },
    HitGround: {
        index: 34,
        width: 40,
        height: 40,
        frames: 8,
        durations: [4, 4, 4, 4, 4, 6, 4, 4]
    }
};

