"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { PerspectiveCamera, Vector3 } from "three";
import {
  readJourneyProgress,
  subscribeJourneyProgress,
} from "../scroll/journeyProgress";
import { sampleJourney, snapToWaypoint, type CameraPose } from "./interpolate";
import { waypointsFor } from "./waypoints";

// Time constant of the follow smoothing (seconds). Small: the camera tracks
// the scroll closely and never makes the visitor wait for it.
const FOLLOW_TAU = 0.18;
const SETTLE_EPSILON = 0.0005;

const DEG = Math.PI / 180;
/** Vertical fov (degrees) that yields the given horizontal fov at `aspect`. */
const vfovForHfov = (hfov: number, aspect: number) =>
  (2 * Math.atan(Math.tan((hfov * DEG) / 2) / aspect)) / DEG;

/**
 * The single writer of camera transforms. Reads native scroll progress, samples
 * the waypoint journey and applies position, orientation (look-at target) and
 * fov. Nothing else in the app may write to the camera.
 *
 * With `prefers-reduced-motion: reduce` there is no cinematic travel: the pose
 * snaps to the nearest waypoint instead of interpolating along the scroll.
 */
export function JourneyCamera() {
  const invalidate = useThree((s) => s.invalidate);
  const frameloop = useThree((s) => s.frameloop);
  // Frames are only requested while the canvas is running ("always"); in
  // "demand" (offscreen, hidden tab, lost context) nothing may force a render.
  const running = useRef(frameloop === "always");
  useEffect(() => {
    running.current = frameloop === "always";
  }, [frameloop]);
  const reduced = useRef(false);
  const target = useRef(0); // progress requested by the scroll position
  const current = useRef(0); // smoothed progress actually rendered
  const pose = useRef<CameraPose>({
    position: [0, 0, 0],
    target: [0, 0, 0],
    fov: 45,
    minHfov: 0,
  });
  const look = useRef(new Vector3());

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    reduced.current = mq.matches;
    const onChange = (e: MediaQueryListEvent) => {
      reduced.current = e.matches;
      if (running.current) invalidate(); // re-pose immediately on a runtime change
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [invalidate]);

  useEffect(() => {
    target.current = readJourneyProgress();
    current.current = target.current;
    if (running.current) invalidate();
    return subscribeJourneyProgress((p) => {
      if (p === target.current) return;
      target.current = p;
      if (running.current) invalidate();
    });
  }, [invalidate]);

  useFrame(({ camera, size }, delta) => {
    // Reduced motion: no scroll-linked travel and no smoothing. The camera
    // rests on the waypoint nearest to the scroll position and jumps between
    // them (the nav anchors land exactly on a waypoint).
    const goal = reduced.current
      ? snapToWaypoint(target.current)
      : target.current;
    const diff = goal - current.current;
    if (reduced.current || Math.abs(diff) < SETTLE_EPSILON) {
      current.current = goal;
    } else {
      const elapsed = Math.min(delta, 0.05);
      current.current += diff * (1 - Math.exp(-elapsed / FOLLOW_TAU));
      if (running.current) invalidate(); // keep going until settled
    }

    const p = sampleJourney(
      current.current,
      pose.current,
      waypointsFor(size.width / size.height),
    );
    camera.position.set(p.position[0], p.position[1], p.position[2]);
    look.current.set(p.target[0], p.target[1], p.target[2]);
    camera.lookAt(look.current);
    if (camera instanceof PerspectiveCamera) {
      // On portrait viewports widen the vertical fov until the horizontal span
      // reaches the waypoint's floor, so the composed subject still fits.
      const fov =
        p.minHfov > 0
          ? Math.max(p.fov, vfovForHfov(p.minHfov, camera.aspect))
          : p.fov;
      if (camera.fov !== fov) {
        camera.fov = fov;
        camera.updateProjectionMatrix();
      }
    }
  });

  return null;
}
