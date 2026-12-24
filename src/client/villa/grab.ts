type Start = { x: number; y: number; left: number; top: number };
type Pointer = Pick<PointerEvent, 'pointerType' | 'button' | 'clientX' | 'clientY' | 'pointerId'>;

const SHAKY_HAND = 5;

/** Lets a mouse pull the villa around. Fingers can do that without our help. */
export function createGrab() {
  let start: Start | null = null;
  let hasMoved = false;

  return {
    press({ scrollLeft: left, scrollTop: top }: HTMLElement, pointer: Pointer): void {
      hasMoved = false;
      const isMouse = pointer.pointerType === 'mouse' && pointer.button === 0;
      start = isMouse ? { x: pointer.clientX, y: pointer.clientY, left, top } : null;
    },
    /** Whether the villa moves along. */
    pull(element: HTMLElement, { clientX, clientY, pointerId }: Pointer): boolean {
      if (!start) return false;
      const [right, down] = [clientX - start.x, clientY - start.y];
      if (!hasMoved && Math.hypot(right, down) <= SHAKY_HAND) return false;
      // Goes on when the mouse leaves the window.
      if (!hasMoved) element.setPointerCapture(pointerId);
      hasMoved = true;
      element.scrollTo({ left: start.left - right, top: start.top - down });
      return true;
    },
    letGo(): void {
      start = null;
    },
    /** The click at the end of a pull is not meant for anybody. Says so once. */
    wasPull(): boolean {
      const wasMoved = hasMoved;
      hasMoved = false;
      return wasMoved;
    },
  };
}
