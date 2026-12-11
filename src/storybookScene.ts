import {
  AmbientLight, CircleGeometry, Color, DirectionalLight, Group, HemisphereLight, MathUtils, Mesh,
  MeshBasicMaterial, PerspectiveCamera, Scene, SRGBColorSpace,
  WebGLRenderer,
} from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { gsap } from "gsap";
import modelUrl from "../assets/storybook.glb?url";

export type StorybookScene = {
  show: (seconds: number) => void;
  dispose: () => void;
};

export async function mountStorybook(
  canvas: HTMLCanvasElement,
  gl: WebGL2RenderingContext,
  signal: AbortSignal,
  onContextLost: () => void,
): Promise<StorybookScene | undefined> {
  const response = await fetch(modelUrl, { signal });
  if (!response.ok) throw new Error("The storybook model could not be loaded.");
  const bytes = await response.arrayBuffer();
  const model = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes, "");
  const scene = new Scene();
  scene.add(model.scene);
  let renderer: WebGLRenderer | undefined;
  let observer: ResizeObserver | undefined;
  let timeline: gsap.core.Timeline | undefined;
  const release = () => {
    observer?.disconnect();
    timeline?.kill();
    scene.traverse((object) => {
      if (!(object instanceof Mesh)) return;
      object.geometry.dispose();
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      materials.forEach((material) => material.dispose());
    });
    renderer?.dispose();
    canvas.removeEventListener("webglcontextlost", onContextLost);
  };
  if (signal.aborted) {
    release();
    return;
  }

  try {
    renderer = new WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true });
    const surface = renderer;
    surface.outputColorSpace = SRGBColorSpace;
    surface.setClearColor(0x000000, 0);
    scene.add(new HemisphereLight("#fff4ec", "#ad93c9", 2.05));
    scene.add(new AmbientLight("#fcddd5", .24));
    const key = new DirectionalLight("#fff4d9", 2.2);
    key.position.set(-3, 6, 4.5);
    scene.add(key);
    const fill = new DirectionalLight("#d8defe", .9);
    fill.position.set(4, 2.5, 3);
    scene.add(fill);
    const rim = new DirectionalLight("#ffdfaf", 1.8);
    rim.position.set(2, 4, -4);
    scene.add(rim);

    const find = (name: string) => model.scene.getObjectByName(name)!;
    const story = find("Story");
    const book = find("Storybook");
    const lid = find("BookHinge");
    const left = find("Reader");
    const right = find("Friend");
    const leftHead = find("ReaderHead");
    const rightHead = find("FriendHead");
    const arm = find("FriendArmR");
    const popups = find("Popups");
    const cloudL = find("CloudL");
    const cloudR = find("CloudR");
    find("CloudBack").position.x = -2.07;
    find("PopupStarTop").position.y = 2.25;
    const eyes = ["Reader", "Friend"].flatMap((child) => ["EyeL", "EyeR"].map((eye) => ({
      eye: find(child + eye),
      pupil: find(child + eye + "Pupil"),
      blinkTimes: child === "Reader" ? [2.26, 4.65] : [2.69, 4.88],
    })));

    const groundShadow = new Group();
    const shadowDisc = new CircleGeometry(.5, 48);
    for (let i = 0; i < 17; i++) {
      const shade = new Mesh(shadowDisc, new MeshBasicMaterial({
        color: new Color("#86629c"), transparent: true, opacity: .019, depthWrite: false,
      }));
      shade.rotation.x = -Math.PI / 2;
      shade.scale.set(5.65 - i * .185, 3.25 - i * .105, 1);
      // Rounded shadows use the same cheap disc at decreasing radii.
      groundShadow.add(shade);
    }
    groundShadow.position.set(0, -.605, .11);
    scene.add(groundShadow);

    const camera = new PerspectiveCamera(33, 1, .1, 48);
    let width = 0;
    let height = 0;
    let currentTime = 0;
    const pose = { zoom: 0, readerY: -.13, friendY: -.13 };
    story.rotation.y = -.075;
    story.position.x = -1.43;
    lid.rotation.z = -Math.PI;
    left.scale.setScalar(.01);
    right.scale.setScalar(.01);
    left.position.y = -.13;
    right.position.y = -.13;
    for (const item of popups.children) {
      item.userData.rest = item.position.y;
      item.position.y -= .39;
      item.scale.multiplyScalar(.001);
    }
    const restingScale = popups.children.map((item) => item.scale.x * 1000);

    timeline = gsap.timeline({ paused: true })
      .to(story.rotation, { y: .10, duration: .8, ease: "sine.inOut" }, 0)
      .to(story.rotation, { y: -.035, duration: 1.5, ease: "sine.inOut" }, .83)
      .to(story.position, { x: 0, duration: .8, ease: "power3.inOut" }, .71)
      .to(lid.rotation, { z: .025, duration: .80, ease: "power3.inOut" }, .71)
      .to(lid.rotation, { z: 0, duration: .24, ease: "power2.out" }, 1.51)
      .to(pose, { readerY: .17, duration: .73, ease: "back.out(1.6)" }, 1.48)
      .to(pose, { friendY: .18, duration: .73, ease: "back.out(1.6)" }, 1.64)
      .to([left.scale, right.scale], { x: 1, y: 1, z: 1, duration: .7, ease: "back.out(1.45)", stagger: .16 }, 1.48)
      .to(popups.children.map((item) => item.position), {
        y: (index: number) => popups.children[index].userData.rest, duration: .55, stagger: .047, ease: "back.out(2)",
      }, 1.14)
      .to(popups.children.map((item) => item.scale), {
        x: (index: number) => restingScale[index], y: (index: number) => restingScale[index],
        z: (index: number) => restingScale[index], duration: .55, stagger: .047, ease: "back.out(1.5)",
      }, 1.14)
      .to([leftHead.rotation, rightHead.rotation], { x: -.16, duration: .4, ease: "sine.inOut", stagger: .1 }, 2.94)
      .to([leftHead.rotation, rightHead.rotation], { x: -.035, duration: .38, ease: "sine.inOut" }, 4.63)
      .to(pose, { zoom: 1, duration: .95, ease: "power2.in" }, 5);

    const show = (seconds: number) => {
      currentTime = seconds;
      timeline?.seek(seconds, true);
      popups.visible = seconds >= 1.14;
      left.visible = seconds >= 1.48;
      right.visible = seconds >= 1.64;
      const bob = Math.sin(seconds * 2.6) * .075;
      const settling = 1 - .55 * MathUtils.smoothstep(seconds, 1.45, 2.5);
      book.position.y = bob * settling;
      left.position.x = -.99 + Math.sin(seconds * 2.25) * .024;
      right.position.x = .91 + Math.cos(seconds * 2.1) * .035;
      left.position.y = pose.readerY + book.position.y;
      right.position.y = pose.friendY + book.position.y;
      left.rotation.z = Math.sin(seconds * 3.0) * .035;
      right.rotation.z = Math.sin(seconds * 3.3 + 1) * .037;
      arm.rotation.z = Math.sin((seconds - 1.85) * 11) * .33
        * MathUtils.smoothstep(seconds, 1.85, 2.18) * (1 - MathUtils.smoothstep(seconds, 3.0, 3.55));
      eyes.forEach(({ eye, pupil, blinkTimes }) => {
        eye.scale.y = 1 - .94 * Math.max(0, ...blinkTimes.map((time) => 1 - Math.abs(seconds - time) / .10));
        pupil.position.y = .036 * MathUtils.smoothstep(seconds, 2.9, 3.4);
      });
      cloudL.position.y = 1.22 + Math.sin(seconds * 1.1) * .095;
      cloudR.position.y = 1.63 + Math.sin(seconds * 1.2 + 2) * .081;
      groundShadow.scale.setScalar(.98 - .095 * book.position.y);
      const reveal = MathUtils.smoothstep(seconds, .7, 2.15);
      const distance = Math.max(8.9 + 1.25 * reveal, 10.8 / camera.aspect);
      const landing = .30 + 1.13 * reveal;
      camera.position.set(.10, 3.02, distance * (1 - .53 * pose.zoom));
      camera.lookAt(0, landing - 1.18 * pose.zoom, 0);
      surface.render(scene, camera);
    };

    const resize = () => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (!w || !h || (w === width && h === height)) return;
      width = w;
      height = h;
      surface.setPixelRatio(Math.min(devicePixelRatio, w < 680 ? 1.35 : 1.65));
      surface.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      show(currentTime);
    };

    observer = new ResizeObserver(resize);
    observer.observe(canvas);
    canvas.addEventListener("webglcontextlost", onContextLost);
    resize();
    return { show, dispose: release };
  } catch (error) {
    release();
    throw error;
  }
}
