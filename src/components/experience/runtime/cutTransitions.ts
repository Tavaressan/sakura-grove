/**
 * Ends the transitions that the page has just started, but the fade of the scene over its
 * still: the lists of the page and what lies over the scene are the same elements, and
 * halfway between the two they show one over another. In a layout effect, before the paint.
 */
export function cutTransitions() {
  const stage = document.querySelector(".scene-stage");
  for (const animation of document.getAnimations()) {
    if (!(animation instanceof CSSTransition)) continue;
    const target = (animation.effect as KeyframeEffect | null)?.target;
    if (target?.closest("main") && !target.contains(stage)) animation.finish();
  }
}
