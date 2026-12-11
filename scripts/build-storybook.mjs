import { mkdir, writeFile } from "node:fs/promises";
import * as T from "three";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { dedup, meshopt, prune, weld } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";

// GLTFExporter uses FileReader to assemble binary chunks in the browser.
globalThis.FileReader = class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer();
    this.onloadend();
  }
};

const sphere = new T.SphereGeometry(1, 24, 16);
const materials = new Map();
const boxes = new Map();
const clay = (color) => {
  if (!materials.has(color)) materials.set(color, new T.MeshStandardMaterial({ color, roughness: .73 }));
  return materials.get(color);
};

function group(parent, name, x = 0, y = 0, z = 0) {
  const node = new T.Group();
  node.name = name;
  node.position.set(x, y, z);
  parent.add(node);
  return node;
}

function mesh(parent, geom, color, x, y, z) {
  const node = new T.Mesh(geom, clay(color));
  node.position.set(x, y, z);
  parent.add(node);
  return node;
}

function ball(parent, color, x, y, z, sx, sy = sx, sz = sx) {
  const node = mesh(parent, sphere, color, x, y, z);
  node.scale.set(sx, sy, sz);
  return node;
}

function box(parent, color, x, y, z, w, h, d, radius = .08) {
  const key = [w,h,d,radius].join();
  if (!boxes.has(key)) boxes.set(key, new RoundedBoxGeometry(w, h, d, 2, radius));
  return mesh(parent, boxes.get(key), color, x, y, z);
}

function line(parent, color, points, radius) {
  const path = new T.CatmullRomCurve3(points.map(([x,y,z]) => new T.Vector3(x,y,z)));
  return mesh(parent, new T.TubeGeometry(path, 10, radius, 6), color, 0, 0, 0);
}

function shape(parent, color, points, depth, bevel) {
  const silhouette = new T.Shape();
  silhouette.moveTo(...points[0]);
  for (const [x,y] of points.slice(1)) silhouette.lineTo(x,y);
  silhouette.closePath();
  return mesh(parent, new T.ExtrudeGeometry(silhouette, {
    depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, steps: 1,
  }), color, 0, 0, -depth / 2);
}

function star(parent, name, x, y, z, size, color) {
  const node = group(parent, name, x, y, z);
  const points = Array.from({ length: 10 }, (_, i) => {
    const angle = Math.PI / 2 + i * Math.PI / 5;
    const radius = size * (i % 2 ? .57 : 1);
    return [Math.cos(angle) * radius, Math.sin(angle) * radius];
  });
  shape(node, color, points, .065, size * .115);
  return node;
}

function book(parent, name, x, y, z, color) {
  const node = group(parent, name, x, y, z);
  box(node, color, 0, 0, 0, .53, .47, .13);
  box(node, "#fff0d9", .035, 0, .03, .41, .37, .12, .035);
  box(node, color, 0, 0, .098, .53, .47, .055, .025);
  star(node, "Medallion", .065, .02, .133, .082, "#ffe49a");
  return node;
}

function pages(parent, name, direction) {
  const side = group(parent, name, 0, 0, 0);
  box(side, "#8c68bc", direction * 1.43, -.29, 0, 2.93, .21, 2.54, .10);
  box(side, "#bea1e9", direction * 1.43, -.21, 0, 2.86, .10, 2.46, .045);
  box(side, "#edcfa7", direction * 1.42, -.12, 0, 2.76, .21, 2.34, .095);
  for (let i = 0; i < 4; i++) {
    box(side, i % 2 ? "#fff0d2" : "#f2ddbb", direction * 1.42, -.13 + i * .046, 0, 2.78 - i * .025, .047, 2.35 - i * .024, .022);
  }
  box(side, "#fff4d9", direction * 1.39, .08, 0, 2.65, .18, 2.24, .08);
  for (let i = 0; i < 3; i++) {
    box(side, "#eee0c3", direction * (1.03 + i * .11), .17, .73 + i * .13, 1.39 - i * .16, .011, .033, .005)
      .rotation.y = direction * -.055;
  }
  return side;
}

function child(parent, name, skin, hair, shirt, shorts, sneaker, waving) {
  const node = group(parent, name);
  const body = group(node, name + "Body");
  for (const sign of [-1, 1]) {
    ball(body, shorts, sign * .225, .41, .005, .235, .32, .235);
    ball(body, skin, sign * .225, .245, .045, .132, .20, .135);
    ball(body, "#fff1df", sign * .235, .105, .11, .16, .13, .19);
    ball(body, sneaker, sign * .245, .095, .20, .206, .121, .269);
    ball(body, "#fff4e6", sign * .245, .046, .23, .207, .056, .264);
    box(body, "#fff6e7", sign * .245, .177, .24, .157, .024, .043, .012);
  }
  ball(body, shirt, 0, .78, .01, .47, .49, .32);
  ball(body, waving ? "#bfeace" : "#ffe1a0", 0, 1.09, .01, .24, .14, .24);
  ball(body, skin, 0, 1.17, .02, .16, .19, .155);
  if (waving) {
    star(body, "Shirt star", .04, .79, .33, .125, "#fff0a9").rotation.z = -.13;
  }

  const head = group(body, name + "Head", 0, 1.57, .015);
  ball(head, hair, 0, .087, -.15, .56, .57, .48);
  ball(head, skin, 0, 0, .025, .519, .515, .458);
  for (const sign of [-1, 1]) {
    ball(head, skin, sign * .48, -.045, .01, .118, .146, .085);
    ball(head, waving ? "#c57d64" : "#ad634f", sign * .526, -.055, .071, .054, .075, .025);
    ball(head, waving ? "#df8c7e" : "#cc7865", sign * .328, -.135, .344, .104, .052, .025).rotation.y = sign * .42;
    const eye = group(head, name + (sign === -1 ? "EyeL" : "EyeR"), sign * .203, .037, .433);
    eye.rotation.y = sign * .16;
    ball(eye, "#fff8ec", 0, 0, -.005, .119, .137, .051);
    const pupil = group(eye, eye.name + "Pupil", .012, -.002, .038);
    ball(pupil, "#3c252c", 0, 0, 0, .073, .091, .029);
    ball(pupil, "#fffaf2", -.023, .034, .024, .023);
    ball(pupil, "#fff6e8", .021, -.027, .026, .008);
    line(head, hair, [[sign*.112,.223,.405],[sign*.190,.250,.402],[sign*.269,.232,.372]], .023);
  }
  ball(head, skin, 0, -.061, .478, .091, .069, .063);
  const smile = new T.Shape();
  smile.moveTo(-.132, .024);
  smile.bezierCurveTo(-.061, -.015, .061, -.015, .132, .024);
  smile.bezierCurveTo(.117, -.079, -.117, -.079, -.132, .024);
  mesh(head, new T.ShapeGeometry(smile), "#6e3540", 0, -.19, .474);
  const teeth = new T.Shape();
  teeth.moveTo(-.096, .01);
  teeth.quadraticCurveTo(0, -.030, .096, .01);
  teeth.quadraticCurveTo(0, -.052, -.096, .01);
  mesh(head, new T.ShapeGeometry(teeth), "#fff1de", 0, -.19, .476);
  ball(head, "#d77e7e", 0, -.229, .476, .052, .013, .005);

  if (waving) {
    for (let i = 0; i < 7; i++) {
      const x = (i - 3) * .139;
      ball(head, hair, x, .405 - Math.abs(x) * .31, .266, .151, .163, .171);
      ball(head, i % 2 ? "#33252c" : hair, x * .86, .485 - Math.abs(x) * .28, -.023, .164, .146, .222);
    }
    line(head, "#4b3335", [[-.345,.439,.34],[-.288,.482,.389],[-.225,.457,.402]], .017);
  } else {
    ball(head, hair, .0, .34, .01, .53, .268, .432);
    const fringe = ball(head, hair, -.206, .303, .319, .328, .132, .162);
    fringe.rotation.z = .26;
    ball(head, "#34262e", .287, .386, -.127, .252, .216, .247);
    const ribbon = star(head, "Hair clip", -.393, .228, .358, .093, "#ffe6a5");
    ribbon.rotation.z = -.22;
    for (let i = 0; i < 3; i++) {
      line(head, "#49303a", [[-.37 + .07*i,.337 + .02*i,.42],[-.22 + .09*i,.43 + .015*i,.399],[.045 + .07*i,.46 + .012*i,.358]], .012);
    }
    // A small behind-the-ear hearing device, part of the character design.
    line(head, "#b785ed", [[.509,.093,-.005],[.571,.077,.013],[.574,-.045,.039],[.527,-.064,.086]], .026);
    ball(head, "#e4bbff", .526, -.052, .10, .034);
  }

  for (const sign of [-1, 1]) {
    const arm = group(body, name + (sign === 1 ? "ArmR" : "ArmL"), sign * .402, .955, .025);
    if (waving && sign === 1) {
      ball(arm, shirt, .094, -.093, .013, .168, .226, .172).rotation.z = .76;
      line(arm, skin, [[.13,-.12,.074],[.315,-.072,.096],[.406,.184,.13]], .100);
      const hand = group(arm, "WaveHand", .43, .201, .13);
      ball(hand, skin, 0, .074, 0, .13, .142, .073);
      for (let i = 0; i < 4; i++) {
        const finger = ball(hand, skin, (i - 1.5) * .058, .193 + (i === 0 || i === 3 ? 0 : .036), .002, .039, .107, .037);
        finger.rotation.z = (1.5 - i) * .16;
      }
      ball(hand, skin, -.115, .094, .009, .047, .089, .045).rotation.z = .62;
      continue;
    }
    ball(arm, shirt, sign * .068, -.103, .008, .167, .226, .162).rotation.z = sign * .28;
    line(arm, skin, [[0,-.14,.029],[sign*.06,-.29,.109],[sign*(waving ? .04 : -.115),-.32,.36]], .098);
    ball(arm, skin, sign * (waving ? .04 : -.12), -.305, .377, .12, .115, .104);
  }
  if (!waving) {
    const reader = group(body, "ReaderBook", 0, .637, .406);
    for (const sign of [-1, 1]) {
      const cover = group(reader, "ReaderPage", 0, 0, 0);
      cover.rotation.y = sign * -.24;
      box(cover, "#edab49", sign*.214, 0, 0, .447, .435, .070, .033);
      box(cover, "#fff1cb", sign*.207, .020, -.03, .392, .407, .059, .025);
      box(cover, "#f5bc60", sign*.214, -.01, .034, .433, .408, .035, .016);
      if (sign === 1) star(cover, "Book star", .21, .018, .061, .096, "#fff0af");
    }
  }
  return node;
}

function tree(parent, name, x, y, z, color) {
  const node = group(parent, name, x, y, z);
  ball(node, "#b9876e", 0, .29, 0, .069, .36, .075);
  ball(node, color, 0, .63, .005, .287, .40, .25);
  ball(node, color, -.169, .54, .06, .187, .245, .154);
  ball(node, color, .167, .57, .045, .163, .22, .157);
  return node;
}

function cloud(parent, name, x, y, z, size) {
  const node = group(parent, name, x, y, z);
  ball(node, "#fff4eb", -.27*size, 0, 0, .36*size, .178*size, .218*size);
  ball(node, "#fff7ed", 0, .105*size, 0, .38*size, .283*size, .252*size);
  ball(node, "#fff0e9", .31*size, -.018*size, 0, .38*size, .173*size, .207*size);
}

const scene = new T.Scene();
const story = group(scene, "Story");
const bookRoot = group(story, "Storybook");
const bottom = group(bookRoot, "Bottom", 0, 0, 0);
pages(bottom, "RightPage", 1);
const lid = group(bookRoot, "BookHinge", 0, -.057, 0);
pages(lid, "LeftPage", -1);
const emblem = group(lid, "CoverEmblem", -1.42, -.414, 0);
emblem.rotation.x = Math.PI / 2;
box(emblem, "#a584d6", 0, 0, -.025, 1.56, 1.62, .08, .039).rotation.z = .12;
star(emblem, "CoverStar", 0, 0, .04, .43, "#ffe199");
star(emblem, "CoverSparkle", -.47, .42, .016, .105, "#f9dba9");
star(emblem, "CoverSparkleTwo", .52, -.35, .016, .084, "#f9dba9");
ball(bookRoot, "#a984ce", 0, -.233, 0, .155, .135, 1.286);
const ribbon = shape(bookRoot, "#eea193", [[-.14,.18],[.13,.18],[.13,-.37],[0,-.25],[-.14,-.37]], .027, .018);
ribbon.position.set(.15, -.14, 1.233);
ribbon.rotation.x = -.48;

const reader = child(story, "Reader", "#a8664f", "#30232d", "#ee9d91", "#a78ad9", "#a487d4", false);
reader.position.set(-.97, .17, .05);
reader.rotation.y = .10;
const friend = child(story, "Friend", "#bd7d59", "#31242d", "#89cbb1", "#9a9bd2", "#e9a75e", true);
friend.position.set(.93, .18, .13);
friend.rotation.y = -.12;

const pieces = group(story, "Popups");
tree(pieces, "PopupTreeA", -2.37, .16, -.57, "#9bd7b9");
tree(pieces, "PopupTreeB", 2.42, .16, -.52, "#b5d9a3");
tree(pieces, "PopupTreeC", 1.99, .16, -.78, "#87c4ac").scale.setScalar(.7);
const pencils = group(pieces, "PopupPencil", -2.03, .53, .52);
pencils.rotation.z = .28;
mesh(pencils, new T.CylinderGeometry(.086,.086,.67,8), "#eaae66", 0, 0, 0);
mesh(pencils, new T.ConeGeometry(.086,.196,8), "#ffe0a8", 0, .435, 0);
mesh(pencils, new T.ConeGeometry(.035,.079,8), "#765986", 0, .521, 0);
ball(pencils, "#f4a5ad", 0, -.369, 0, .087, .098, .087);
book(pieces, "PopupBook", 2.15, .36, .55, "#a891d7").rotation.z = -.17;
const tile = group(pieces, "PopupTile", -1.65, .42, .80);
tile.rotation.y = .22;
box(tile, "#b3dfc8", 0, 0, 0, .35, .45, .11, .042);
ball(tile, "#fff0a6", -.066, .063, .062, .061);
const mountain = shape(tile, "#79ae9b", [[-.135,-.116],[-.021,.035],[.049,-.039],[.087,.006],[.134,-.116]], .016, .008);
mountain.position.z = .062;
star(pieces, "PopupStarL", -2.43, 1.39, .17, .22, "#ffd993").rotation.z = .24;
star(pieces, "PopupStarR", 2.35, 1.62, .18, .25, "#f9cb93").rotation.z = -.29;
star(pieces, "PopupStarTop", -.01, 2.54, -.61, .14, "#ffdc9e");
cloud(pieces, "PopupCloud", .03, .44, -.92, .88);
cloud(scene, "CloudL", -3.5, 1.22, -1.48, 1.22);
cloud(scene, "CloudR", 3.45, 1.63, -1.55, .91);
cloud(scene, "CloudBack", -.51, 2.90, -2.40, 1.16);
star(scene, "FarStarL", -3.16, 2.05, -.91, .13, "#f4bda2");
star(scene, "FarStarR", 3.09, .36, -.51, .16, "#c4b2e3");

await MeshoptEncoder.ready;
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  "meshopt.decoder": MeshoptDecoder,
  "meshopt.encoder": MeshoptEncoder,
});
const binary = await new GLTFExporter().parseAsync(scene, { binary: true });
const doc = await io.readBinary(new Uint8Array(binary));
await doc.transform(weld(), dedup(), prune(), meshopt({ encoder: MeshoptEncoder, level: "medium" }));
const output = new URL("../assets/storybook.glb", import.meta.url);
await mkdir(new URL("../assets/", import.meta.url), { recursive: true });
const bytes = await io.writeBinary(doc);
await writeFile(output, bytes);
console.log(`Wrote ${Math.round(bytes.byteLength / 1024)} KB storybook model.`);
