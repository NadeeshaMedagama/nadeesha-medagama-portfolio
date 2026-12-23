"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import {
  overOpenSpace,
  pointer,
  pointerEffectsAllowed,
  sameScene,
  type SceneTarget,
} from "@/lib/pointer";
import { hoverables, live, scenePointer, sceneState } from "./state";

/**
 * The scene's side of the mouse:
 *
 * - feeds the pointer to the scene (scenePointer) for the objects that lean,
 *   part or brighten near it;
 * - hangs a small warm light just in front of the camera along the pointer's
 *   ray, so nearby surfaces catch it as the mouse moves;
 * - casts a ray at the hoverable objects (project displays, skill nodes)
 *   every other frame, and tells the page what is under the pointer, but only
 *   where nothing on the page covers it.
 *
 * Desktop mouse only; with touch the light stays off and nothing is cast.
 */
export function PointerField() {
  const camera = useThree((state) => state.camera);
  const light = useRef<THREE.PointLight>(null);
  const raycaster = useMemo(() => new THREE.Raycaster(), []);
  const easedRay = useMemo(() => new THREE.Raycaster(), []);
  const allowed = useRef(false);
  const tick = useRef(0);
  // What the last ray found, and for how many casts in a row.
  const candidate = useRef<SceneTarget>(null);
  const steady = useRef(0);
  const objects = useMemo<THREE.Object3D[]>(() => [], []);

  useEffect(() => {
    const capable = window.matchMedia("(hover: hover) and (pointer: fine)");
    const update = () => (allowed.current = pointerEffectsAllowed());
    update();
    capable.addEventListener("change", update);
    const stop = pointer.track();
    return () => {
      capable.removeEventListener("change", update);
      stop();
      pointer.setScene(null);
    };
  }, []);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1);
    const on = allowed.current && pointer.inside;
    scenePointer.presence = THREE.MathUtils.damp(scenePointer.presence, on ? 1 : 0, 3, dt);
    if (on) scenePointer.target.set(pointer.nx, pointer.ny);
    else scenePointer.target.lerp(new THREE.Vector2(), 1 - Math.exp(-2 * dt));
    if (sceneState.still) scenePointer.eased.copy(scenePointer.target);
    else scenePointer.eased.lerp(scenePointer.target, 1 - Math.exp(-5 * dt));

    raycaster.setFromCamera(scenePointer.target, camera);
    scenePointer.ray.copy(raycaster.ray);

    const lamp = light.current;
    if (lamp) {
      easedRay.setFromCamera(scenePointer.eased, camera);
      lamp.position.copy(easedRay.ray.origin).addScaledVector(easedRay.ray.direction, 6.5);
      lamp.color.copy(live.colors.amberSoft);
      lamp.intensity = scenePointer.presence * (9 + live.mix * 13);
    }

    if (!on) {
      pointer.setScene(null);
      return;
    }
    tick.current = (tick.current + 1) % 2;
    if (tick.current) return;

    objects.length = 0;
    for (const [object, hoverable] of hoverables) if (hoverable.enabled()) objects.push(object);
    let target: SceneTarget = null;
    if (objects.length > 0) {
      const hit = raycaster.intersectObjects(objects, false)[0];
      if (hit) target = hoverables.get(hit.object)?.target(hit.instanceId) ?? null;
      // Only where nothing on the page is in the way.
      if (target && !overOpenSpace(document.elementFromPoint(pointer.x, pointer.y))) target = null;
    }
    // Change only once two casts in a row agree (about 70 ms). While the page
    // scrolls, lines of text pass under the pointer and the gaps between them
    // would otherwise switch the hover (and the cursor) on and off.
    if (sameScene(target, candidate.current)) steady.current += 1;
    else {
      candidate.current = target;
      steady.current = 1;
    }
    if (steady.current >= 2) pointer.setScene(target);
  }, -1);

  return <pointLight ref={light} intensity={0} distance={14} decay={1.6} />;
}
