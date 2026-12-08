// Portadas de disco (public/discos/d0…d131.webp, armadas con scripts/componer-discos.py) y su color dominante,
// calculado igual que en src/lib/customCover.ts (histograma de matiz sobre la foto a 20×20).
export const DISC_COUNT = 132;
/** ¿Es el número de un disco que existe? (para limpiar portadas guardadas) */
export const isDisc = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 0 && (n as number) < DISC_COUNT;
export const discImg = (i: number) => `${import.meta.env.BASE_URL}discos/d${i}.webp`;
/** La foto del disco muy desenfocada y diminuta (fondo de la píldora de la materia). d0 no tiene. */
export const discBlur = (i: number) => (i ? `${import.meta.env.BASE_URL}discos/blur/d${i}.webp` : null);
export const DISC_COLORS: string[] = [
  '#353b3d', // d0
  '#68190e', // d1
  '#6d5750', // d2
  '#fe4522', // d3
  '#d40d13', // d4
  '#728c79', // d5
  '#453025', // d6
  '#e5dedd', // d7
  '#f62008', // d8
  '#722206', // d9
  '#ac4f1c', // d10
  '#b4aaa6', // d11
  '#62310a', // d12
  '#6a4832', // d13
  '#d0b5bb', // d14
  '#6e7073', // d15
  '#b4a18b', // d16
  '#d15d04', // d17
  '#ad967b', // d18
  '#7c380a', // d19
  '#cbbea4', // d20
  '#a2adbb', // d21
  '#b89150', // d22
  '#494f26', // d23
  '#a27949', // d24
  '#987d2f', // d25
  '#716858', // d26
  '#c58419', // d27
  '#80ae6c', // d28
  '#a1845f', // d29
  '#d2a971', // d30
  '#5c596e', // d31
  '#654e22', // d32
  '#ae9f36', // d33
  '#333830', // d34
  '#704e1c', // d35
  '#bb8008', // d36
  '#917024', // d37
  '#c07447', // d38
  '#d6a717', // d39
  '#9c9c9c', // d40
  '#6e7d90', // d41
  '#3e8510', // d42
  '#a7a5af', // d43
  '#bdb24f', // d44
  '#5e8b1c', // d45
  '#7ca489', // d46
  '#7a9702', // d47
  '#5d4f45', // d48
  '#506b3f', // d49
  '#448011', // d50
  '#55614d', // d51
  '#747061', // d52
  '#dad5c4', // d53
  '#3f6f63', // d54
  '#4e686c', // d55
  '#68573b', // d56
  '#41909e', // d57
  '#77ad9f', // d58
  '#6a714c', // d59
  '#6aa0b0', // d60
  '#38899a', // d61
  '#d2fffb', // d62
  '#5f7a76', // d63
  '#385257', // d64
  '#61759e', // d65
  '#618a93', // d66
  '#397fca', // d67
  '#5e7582', // d68
  '#427bb9', // d69
  '#486690', // d70
  '#697883', // d71
  '#1a3e58', // d72
  '#8cabb0', // d73
  '#5e757e', // d74
  '#84ade3', // d75
  '#c2d3e9', // d76
  '#338516', // d77
  '#3b66ae', // d78
  '#5a6e9a', // d79
  '#8077b4', // d80
  '#94bed6', // d81
  '#123153', // d82
  '#362f1a', // d83
  '#636f83', // d84
  '#5079b0', // d85
  '#456d7f', // d86
  '#233849', // d87
  '#2c2c2c', // d88
  '#6a72b4', // d89
  '#a3b6cb', // d90
  '#5088e6', // d91
  '#5cc3e6', // d92
  '#759bb0', // d93
  '#464936', // d94
  '#b4bfc7', // d95
  '#7e9fb0', // d96
  '#a77668', // d97
  '#4f678e', // d98
  '#7b5ac4', // d99
  '#243fb4', // d100
  '#8cb5fb', // d101
  '#312f41', // d102
  '#0214a2', // d103
  '#758597', // d104
  '#5a6475', // d105
  '#444444', // d106
  '#81c3f1', // d107
  '#9c7866', // d108
  '#48628c', // d109
  '#02253f', // d110
  '#3f558d', // d111
  '#4a565a', // d112
  '#998fc8', // d113
  '#99745f', // d114
  '#4b2c36', // d115
  '#c16ad2', // d116
  '#2a213d', // d117
  '#5d3b50', // d118
  '#8e6683', // d119
  '#d5919a', // d120
  '#867f63', // d121
  '#664f62', // d122
  '#a61a26', // d123
  '#490100', // d124
  '#9a3445', // d125
  '#840605', // d126
  '#583230', // d127
  '#8f8480', // d128
  '#cf1b31', // d129
  '#ad3f47', // d130
  '#fc130a', // d131
];

/** Clave para ordenar por color: matiz (los rojos casi magenta van primero, junto a los rojos) y, al
 *  final, los grises por claridad. */
export function hueKey(hex: string) {
  const [r, g, b] = [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16) / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  if (!max || d / max < 0.12) return 2 + max; // grises
  let h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h = (h * 60 + 360) % 360;
  return ((h + 15) % 360) / 360; // 345°–360° cuentan como rojo, al principio
}
/** Discos en orden de color (d0, la caja vacía, primero). Los números no cambian. */
export const DISC_ORDER: number[] = [0, ...Array.from({ length: DISC_COUNT - 1 }, (_, i) => i + 1)
  .sort((a, b) => hueKey(DISC_COLORS[a]) - hueKey(DISC_COLORS[b]))];
