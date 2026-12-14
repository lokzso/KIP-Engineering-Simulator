import { useEffect, useRef, useState } from "react";
import {
  BoxGeometry,
  Scene,
  Group,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  HemisphereLight,
  DirectionalLight,
  WebGLRenderer,
  Color,
} from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { cabinet } from "./model";
import { useApp } from "../store";

export default function Three() {
  const ref = useRef<HTMLDivElement>(null);
  const { p, door } = useApp();
  const [error, fail] = useState(false);
  useEffect(() => {
    const root = ref.current!;
    let renderer: WebGLRenderer;
    try {
      renderer = new WebGLRenderer({ antialias: true });
    } catch {
      fail(true);
      return;
    }
    const scene = new Scene(),
      camera = new PerspectiveCamera(40, 1, 1, 7000);
    const b = cabinet(p),
      { width: w, height: h } = b;
    scene.background = new Color(0x10161e);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.minDistance = 150;
    controls.maxDistance = 3500;
    root.append(renderer.domElement);
    const light = new DirectionalLight(0xffffff, 2.6);
    light.position.set(-3, 4, 5);
    scene.add(new HemisphereLight(0xf0faff, 0x6e7c93, 1.9), light);
    const frame = new Group(),
      cover = new Group();
    scene.add(frame, cover);
    frame.position.set(-w / 2, h / 2, 0);
    cover.position.set(-w / 2, h / 2, 130);
    cover.rotation.y = door ? 0 : -1.93;
    const meshes: Mesh<BoxGeometry, MeshStandardMaterial>[] = [];
    function block(
      parent: Group,
      x: number,
      y: number,
      z: number,
      width: number,
      height: number,
      d: number,
      color: number,
    ) {
      const a = new Mesh(
        new BoxGeometry(width, height, d),
        new MeshStandardMaterial({ color, roughness: 0.58, metalness: 0.17 }),
      );
      a.position.set(x, -y, z);
      parent.add(a);
      meshes.push(a);
    }
    const gray = 0x8797aa;
    block(frame, w / 2, h / 2, -10, w, h, 10, gray);
    for (const x of [5, w - 5]) block(frame, x, h / 2, 58, 10, h, 135, gray);
    for (const y of [5, h - 5]) block(frame, w / 2, y, 58, w, 10, 135, gray);
    if (b.panel) block(frame, w / 2, h / 2, 0, w - 36, h - 36, 7, 0xb5c2cc);
    for (const y of b.rails)
      block(frame, w / 2, y, 10, w - 55, 35, 12, 0x657584);
    for (const y of b.ducts)
      block(frame, w / 2, y, 27, w - 55, 25, 47, 0xd0d8df);
    block(cover, w / 2, h / 2, 0, w, h, 9, 0xb3bdc7);
    block(cover, w - 31, h / 2, 11, 11, 68, 17, 0x313945);
    for (const a of b.mounts) {
      const parent = a.door ? cover : frame,
        c = p.parts.find((q) => q.id === a.id);
      block(
        parent,
        a.x,
        a.y,
        a.door ? 11 : 43,
        a.w - 2,
        a.h,
        a.door ? 22 : 56,
        a.door ? 0x242933 : 0xe5ebf1,
      );
      block(
        parent,
        a.x,
        a.y,
        a.door ? 28 : 74,
        a.w - 10,
        a.door ? 36 : 26,
        10,
        a.door
          ? c?.kind === "lamp"
            ? 0xffc640
            : c?.kind === "stop"
              ? 0xdd4747
              : 0x229c74
          : 0x304463,
      );
      if (!a.door)
        for (const off of [-1, 1])
          block(parent, a.x, a.y + off * 32, 73, 14, 10, 6, 0x798694);
    }
    function render() {
      renderer.render(scene, camera);
    }
    function resize() {
      const { clientWidth: x, clientHeight: y } = root;
      if (!x || !y) return;
      renderer.setSize(x, y);
      camera.aspect = x / y;
      camera.updateProjectionMatrix();
      const radius = Math.max(h, w / camera.aspect);
      camera.position.set(radius * 0.56, radius * 0.43, radius * 1.68);
      controls.update();
      render();
    }
    const observer = new ResizeObserver(resize);
    observer.observe(root);
    controls.addEventListener("change", render);
    resize();
    return () => {
      observer.disconnect();
      controls.dispose();
      meshes.forEach((m) => {
        m.geometry.dispose();
        m.material.dispose();
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [p, door]);
  return (
    <div className="grow min-h-0 overflow-hidden" ref={ref}>
      {error && <p className="p-4">WebGL 2 недоступен. Вернитесь к виду 2D.</p>}
    </div>
  );
}
