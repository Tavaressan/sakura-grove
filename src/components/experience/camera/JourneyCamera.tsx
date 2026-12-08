"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { PerspectiveCamera, Vector3 } from "three";
import {
  readJourneyProgress,
  subscribeJourneyProgress,
} from "../scroll/journeyProgress";
import { sampleJourney, type CameraPose } from "./interpolate";

// Time constant of the follow smoothing (seconds). Small: the camera tracks
// the scroll closely and never makes the visitor wait for it.
const FOLLOW_TAU = 0.18;
const SETTLE_EPSILON = 0.0005;

/**
 * The single writer of camera transforms. Reads native scroll progress, samples
 * the waypoint journey and applies position, orientation (look-at target) and
 * fov. Nothing else in the app may write to the camera.
 */
export function JourneyCamera() {
  const invalidate = useThree((s) => s.invalidate);
  const target = useRef(0); // progress requested by the scroll position
  const current = useRef(0); // smoothed progress actually rendered
  const pose = useRef<CameraPose>({
    position: [0, 0, 0],
    target: [0, 0, 0],
    fov: 45,
  });
  const look = useRef(new Vector3());

  useEffect(() => {
    target.current = readJourneyProgress();
    current.current = target.current;
    invalidate();
    // With frameloop="demand" a scroll change must request a frame.
    return subscribeJourneyProgress((p) => {
      target.current = p;
      invalidate();
    });
  }, [invalidate]);

  useFrame(({ camera }, delta) => {
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const diff = target.current - current.current;
    if (reduced || Math.abs(diff) < SETTLE_EPSILON) {
      current.current = target.current;
    } else {
      current.current += diff * (1 - Math.exp(-delta / FOLLOW_TAU));
      invalidate(); // keep going until settled when the loop is on demand
    }

    const p = sampleJourney(current.current, pose.current);
    camera.position.set(p.position[0], p.position[1], p.position[2]);
    look.current.set(p.target[0], p.target[1], p.target[2]);
    camera.lookAt(look.current);
    if (camera instanceof PerspectiveCamera && camera.fov !== p.fov) {
      camera.fov = p.fov;
      camera.updateProjectionMatrix();
    }
  });

  return null;
}
