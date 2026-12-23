"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { gsap } from "gsap";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import type { Pose, WorldLayout } from "@/lib/immersive/layout";
import { story } from "@/lib/immersive/story";
import { smoothingWheel } from "@/lib/smoothScroll";
import { scenePointer, sceneState } from "./state";

/**
 * The camera choreography.
 *
 * The beats on the page, in order, give the camera's stations. Its position
 * follows a smooth curve through them (and through any `via` points, which
 * steer it around objects), and a paused GSAP timeline, one second per beat,
 * eases every value from one station to the next: the point on the curve,
 * where the camera looks, its field of view, the composition shift, the key
 * light and how much of the light path is lit.
 *
 * Every frame the timeline is seeked to the story position, which itself eases
 * toward the position the scroll gives. So the scene is a pure function of
 * scroll, scrubbed: reversing the scroll reverses the scene, and nothing
 * drifts.
 */

interface Rig {
  u: number;
  lx: number;
  ly: number;
  lz: number;
  fov: number;
  shift: number;
  fx: number;
  fy: number;
  fz: number;
  reveal: number;
  lift: number;
  dolly: number;
}

interface Built {
  ids: string[];
  curve: THREE.CatmullRomCurve3;
  timeline: gsap.core.Timeline;
  rig: Rig;
}

const v = (p: [number, number, number]) => new THREE.Vector3(p[0], p[1], p[2]);

/** How far along the light path a point is, 0 to 1: the nearest of 400 samples. */
function pathPosition(path: THREE.Vector3[], point: THREE.Vector3): number {
  let best = 0;
  let bestDistance = Infinity;
  path.forEach((sample, i) => {
    const distance = sample.distanceToSquared(point);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = i;
    }
  });
  return best / (path.length - 1);
}

function build(layout: WorldLayout, ids: string[]): Built {
  const pathCurve = new THREE.CatmullRomCurve3(layout.path.map(v), false, "centripetal");
  const pathSamples = pathCurve.getSpacedPoints(399);

  // A beat without a pose of its own (not expected) holds the previous one.
  const poses: Pose[] = [];
  ids.forEach((id, i) => {
    poses.push(layout.poses[id] ?? poses[i - 1] ?? layout.poses["hero-start"]!);
  });

  const points: THREE.Vector3[] = [];
  const stations: number[] = [];
  poses.forEach((pose, i) => {
    if (i > 0) pose.via?.forEach((point) => points.push(v(point)));
    stations.push(points.length);
    points.push(v(pose.cam));
  });
  if (points.length === 1) points.push(points[0]!.clone().add(new THREE.Vector3(0, 0, -0.01)));
  const curve = new THREE.CatmullRomCurve3(points, false, "centripetal", 0.5);
  const t = (i: number) => stations[i]! / (points.length - 1);

  const values = (pose: Pose, i: number): Rig => ({
    u: t(i),
    lx: pose.look[0],
    ly: pose.look[1],
    lz: pose.look[2],
    fov: pose.fov,
    shift: pose.shift,
    fx: pose.focus[0],
    fy: pose.focus[1],
    fz: pose.focus[2],
    // The path is lit up to just past the scene in view.
    reveal: Math.min(1, pathPosition(pathSamples, v(pose.look)) + 0.015),
    lift: pose.portrait?.lift ?? 0,
    dolly: pose.portrait?.dolly ?? 1,
  });

  const rig = values(poses[0]!, 0);
  const timeline = gsap.timeline({ paused: true });
  poses.forEach((pose, i) => {
    if (i === 0) return;
    timeline.fromTo(
      rig,
      values(poses[i - 1]!, i - 1),
      { ...values(pose, i), duration: 1, ease: "power2.inOut", immediateRender: false },
      i - 1,
    );
  });
  // The first beat holds the starting values.
  if (poses.length === 1) timeline.set(rig, values(poses[0]!, 0), 0);
  return { ids, curve, timeline, rig };
}

export function CameraRig({ layout }: { layout: WorldLayout }) {
  const camera = useThree((state) => state.camera) as THREE.PerspectiveCamera;
  const built = useRef<Built | null>(null);
  const look = useRef(new THREE.Vector3());
  const position = useRef(new THREE.Vector3());

  useEffect(() => {
    const rebuild = () => {
      const ids = story.beats;
      if (ids.length === 0) return;
      const current = built.current;
      if (current && current.ids.join() === ids.join()) return;
      current?.timeline.kill();
      built.current = build(layout, ids);
      sceneState.index = new Map(ids.map((id, i) => [id, i]));
      // Start where the page already is (a reload or a link to a section), without a fly-in.
      sceneState.story = story.target;
    };
    rebuild();
    const unsubscribe = story.subscribe(rebuild);

    return () => {
      unsubscribe();
      built.current?.timeline.kill();
      built.current = null;
    };
  }, [layout]);

  useFrame((state, delta) => {
    const current = built.current;
    if (!current) return;
    const dt = Math.min(delta, 0.1);
    const last = current.ids.length - 1;
    story.syncNow();
    const target = Math.min(last, Math.max(0, story.target));

    // Ease toward the scroll position: slow enough to feel cinematic, quick
    // enough to stay close. With smooth scrolling the scroll itself already
    // glides, so the camera follows it more tightly instead of smoothing twice.
    const follow = smoothingWheel() ? 7 : 4.2;
    if (sceneState.still) sceneState.story = target;
    else sceneState.story = THREE.MathUtils.damp(sceneState.story, target, follow, dt);
    if (Math.abs(sceneState.story - target) < 1e-4) sceneState.story = target;

    current.timeline.seek(sceneState.story, true);
    const rig = current.rig;

    current.curve.getPoint(Math.min(1, Math.max(0, rig.u)), position.current);
    look.current.set(rig.lx, rig.ly, rig.lz);

    // A slight parallax with the mouse, and a slow breath when idle.
    const pointer = sceneState.pointer;
    if (!sceneState.still) {
      pointer.lerp(scenePointer.target, 1 - Math.exp(-2.5 * dt));
      const time = state.clock.elapsedTime;
      position.current.x += pointer.x * 0.45 + Math.sin(time * 0.21) * 0.12;
      position.current.y += pointer.y * 0.28 + Math.sin(time * 0.17) * 0.08;
    }

    // Narrow screens: centre the subject and widen the view so it still fits.
    const aspect = state.size.width / Math.max(1, state.size.height);
    const shiftScale = THREE.MathUtils.clamp((aspect - 0.9) / 0.5, 0, 1);
    // 0 on a landscape screen, 1 on a phone held upright.
    const portrait = THREE.MathUtils.clamp((1 - aspect) / 0.45, 0, 1);
    // 0 on a wide screen, 1 on a square one: text covers more of a narrower screen.
    const narrow = THREE.MathUtils.clamp((1.6 - aspect) / 0.6, 0, 1);
    const fov = aspect < 1 ? Math.min(72, rig.fov * (1 + (1 - aspect) * 0.6)) : rig.fov;
    const shift = rig.shift * shiftScale;

    // Step back from what the camera looks at: a little on narrower landscape
    // screens, and on portrait ones as far as the pose asks.
    const dolly = aspect >= 1 ? 1 + narrow * 0.3 : 1.3 + (rig.dolly - 1.3) * portrait;
    if (dolly !== 1) position.current.sub(look.current).multiplyScalar(dolly).add(look.current);
    camera.position.copy(position.current);
    camera.lookAt(look.current);

    camera.fov = fov;
    camera.filmOffset =
      -shift * aspect * 2 * Math.tan(THREE.MathUtils.degToRad(fov / 2)) * camera.getFilmWidth();
    camera.updateProjectionMatrix();
    // Portrait: raise the subject on screen (a vertical lens shift; filmOffset is horizontal only).
    const lift = rig.lift * portrait;
    if (lift !== 0) {
      camera.projectionMatrix.elements[9] = -lift * 2;
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    }

    sceneState.focus.set(rig.fx, rig.fy, rig.fz);
    sceneState.reveal = rig.reveal;
  }, -2);

  return null;
}
