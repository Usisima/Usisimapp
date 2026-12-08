// Tinte de cada fondo desenfocado de disco (public/discos/blur/dN.webp): el color medio de sus
// tercios de arriba, centro y abajo. La pill de un matemático lo pinta debajo de la foto blur, así
// desde el primer cuadro tiene el tono que tendrá cuando la foto llegue (sin el tirón de un
// degradado claro a la foto, más oscura). Generado con PIL: cada blur reducido a 1×3 (BOX).
// Si cambian los discos, hay que regenerarlo.
const T: string[] = [
  '', '791b0e 4d120b 372220', '705c5b 725d5a 726057', 'fe5318 fe781c fe8225', 'e10b08 dc1315 d7131a', '9eab9e 717a68 6a5d54',
  '422e23 463125 473227', 'e4dddc e7dfdf e7dcdd', 'f71905 f33315 f81a02', '49200b 772306 641101', 'aa511f b3531d a64a19', 'd3d1cd a19993 223029',
  '6e3910 633009 4f2605', '5c5b49 634c38 654330', 'c0c0c2 beb3b5 c6b6bc', '6b6b6c 707174 6e6f72', 'b5a28d b6a18b b39f89', 'd45b05 ac5903 c46a02',
  'a58d76 9a8270 b0987e', '5f2504 7a3507 8a420f', 'cec3ae ccb9a3 c9bda0', 'b7c6d6 7b7f80 616163', 'c39c5a b99252 ab8444', '3f4527 4b4f21 646943',
  'b48c62 956836 99754b', 'b09a46 8c762e 554709', '8e7f70 8b7e6f 5c5646', '8f5e11 e09920 946010', '82af67 92ab7b a0a389', 'a17f5a 8e7a5e 9f8561',
  'd7b17f d6b07b cca063', '766f7e 696472 615b61', '413514 67542c 393723', 'bfad40 ad9d34 988d2c', '70706c 2e3029 22271c', '825a1f 66471b 39210a',
  'ba7b0a ca8c0b 835902', '8a681e 907125 98782a', 'a2664a b56a44 d8874c', 'e0b01a d7a916 c89915', 'd4d4d4 8f8f8f 717171', '747e8c 6a7a8d 62798f',
  'ccb6b9 9b7043 418112', 'a2a0aa adaab1 9b979d', '868231 939246 bbb04d', '508b1d 6a9825 3e7008', '71997b 84ac95 8db49c', '85a602 7e9b03 637a01',
  '3c3833 554a42 5e5047', 'b0bb9f 5f784b 3e5a2c', '4f8916 4b8b0e 568e21', '6c7269 a6a796 5d6853', '777c84 666652 706b5e', 'd4d3c1 cdcdbd caceb9',
  '47756b 40665c 3c6b5d', '677e80 58615f 4a453e', '2b4438 4f4634 4c452d', '3e8c9a 40909e 4492a0', '79afa1 a6bdae 9db6a7', '839389 6e7e6a 626e59',
  '6ca2b2 72a5b2 73a4b0', '428e9c 37899b 348597', 'd4d9f8 f2f5fe d3fffb', '8cb1b1 56706e 515d59', '3e5859 3f5f58 314d4d', '6179a9 6e7283 5d709a',
  '335259 6a97a0 7da7b1', '3486dd 4185cb 356ca6', '485760 6c7e87 475156', '427ab7 427bbc 427ab9', '4e6f9b 4b6993 496185', '82929a 586977 596570',
  '01050b 264152 291f11', 'c7dbe3 9abac0 4e7275', '8e9e92 889586 72877e', '8db2e8 8eb1e6 74a6dd', 'c8d8ec 999d9a 757363', '5a914f 4c8b24 2b7d06',
  '2050a2 26539c a0b9e4', '6177a6 5d719c 4d6088', '857bb5 b698b3 9e7c81', '93bed6 c3c6d5 cbb5c2', '0c2847 193b60 092643', '362f1b 37301b 342f1a',
  '4b5261 6f7d93 1b2024', '3465a5 7090be a2adc1', '6b7585 556374 506778', '142e48 293c4c 33404b', '252525 3c3c3c 212121', '728682 6b78a3 666bb6',
  '93a7bc acc1d5 b5cce1', '5f9ef9 4e84e6 4275cf', '43b6dd 67c9eb 71ceed', '7d9ba9 98a89f 8ba6a2', 'c4c6cc 898c86 34351e', 'afbdc6 b7c1c8 bcbfbf',
  'afcada 55656f 493c3a', '514331 a0786b b16f7a', '5a729c 526c91 3e5578', '6d55b0 54469e 5b4198', '142064 243eb0 0f1748', '9fc1fc 8db3f8 91b8fa',
  '2e2d3f 353349 3d353f', '03169f 0313a3 01149d', '7d8c9d 6c7b8c 3d4a58', '676d7b 787a80 4c4949', '454545 5b5b5b 2d2d2d', '79bbea 85bfed 67a9e2',
  '828471 878377 8d7c72', '445b8b 536e8d 3c5060', '022641 022640 021d32', '2f477a 475d96 626f9c', '384246 4d595d 374043', '9b91c2 a88485 856b63',
  '755c55 67686b 958574', '5b3c3a 362628 271d1b', 'ae58c3 b464d0 c57de0', '160e16 312137 19151c', '664657 4e3340 2e1e23', '8f6a89 8f6986 895c76',
  'ddafb2 d89ba0 d18491', '867c6b a29891 897e6f', '554152 685165 594457', 'b01c28 ad222e 860e17', '650101 380100 400100', 'a43c4d a13b4b 872636',
  'a1090c 91090a 790302', '5c3b38 5a3231 542928', '958c92 8e8683 717076', 'd31e34 cf1c31 c7172d', 'ba6e72 a72d37 c6827d', 'fd160b fa1009 fb140b',
];

/** Degradado vertical con el tono de la foto blur (url …/discos/blur/dN.webp), o null si no se conoce. */
export function tinteBlur(blur: string | null | undefined): string | null {
  const n = blur ? /\/blur\/d(\d+)\.webp$/.exec(blur)?.[1] : undefined;
  const t = n ? T[Number(n)] : '';
  if (!t) return null;
  const [a, b, c] = t.split(' ');
  return `linear-gradient(#${a}, #${b}, #${c})`;
}

/** Valor de --blur para .mate-sq (base.css pinta `var(--blur) center / 100% 100%`): la foto blur con su
 *  tamaño y, debajo, su tinte, que recibe el «center / 100% 100%» de base.css. */
export function blurVar(blur: string | null | undefined) {
  if (!blur) return 'none';
  const t = tinteBlur(blur);
  return t ? `url("${blur}") center / 100% 100%, ${t}` : `url("${blur}")`;
}
