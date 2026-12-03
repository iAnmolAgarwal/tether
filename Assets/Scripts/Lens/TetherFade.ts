/**
 * TetherFade: fades everything drawn under one object, and switches its
 * colliders, without the views knowing. Plain module.
 *
 * Owns: scaling the opacity of every Text, UI Kit rounded plate and flat mesh
 * under a root from its own value, and putting it back. A view may change a
 * colour while faded: the new colour becomes the one faded from.
 * Must not: decide when to fade.
 */
import { RoundedRectangle } from "SpectaclesUIKit.lspkg/Scripts/Visuals/RoundedRectangle/RoundedRectangle";

/** One faded value: how to read and write it, the value it fades from, and what was last written. */
interface Target {
  read: () => number;
  write: (alpha: number) => void;
  base: number;
  set: number;
  done: () => void;
}

export class LayerFader {
  private targets: Target[] | null = null;

  /** Draws everything under `root` at `share` of its own opacity; 1 puts it back. */
  apply(root: SceneObject, share: number): void {
    if (share >= 1 && !this.targets) {
      return;
    }
    if (!this.targets) {
      this.targets = [];
      this.collect(root, this.targets);
    }
    for (const t of this.targets) {
      const now = t.read();
      // Changed by its owner since the last write: that is its new full value.
      if (Math.abs(now - t.set) > 1e-3) {
        t.base = now;
      }
      t.set = t.base * Math.min(1, share);
      t.write(t.set);
    }
    if (share >= 1) {
      this.targets.forEach((t) => t.done());
      this.targets = null;
    }
  }

  /** Switches every collider under `root`, so a faded control cannot be pressed. */
  static setColliders(root: SceneObject, on: boolean): void {
    const found = root.getComponents("Physics.ColliderComponent") as ColliderComponent[];
    found.forEach((c) => {
      if (c.enabled !== on) c.enabled = on;
    });
    for (let i = 0; i < root.getChildrenCount(); i++) {
      LayerFader.setColliders(root.getChild(i), on);
    }
  }

  private collect(o: SceneObject, out: Target[]): void {
    const add = (read: () => number, write: (a: number) => void, done: () => void): void => {
      const base = read();
      out.push({ read, write, base, set: base, done });
    };
    const plate = o.getComponent(RoundedRectangle.getTypeName()) as RoundedRectangle;
    if (plate && !isNull(plate)) {
      add(
        () => plate.opacity,
        (a) => (plate.opacity = a),
        () => undefined,
      );
    }
    const text = o.getComponent("Component.Text") as Text;
    if (text && !isNull(text)) {
      add(
        () => text.textFill.color.a,
        (a) => {
          const c = text.textFill.color;
          const next = new vec4(c.r, c.g, c.b, a);
          text.textFill.color = next;
          text.outlineSettings.fill.color = next;
        },
        () => undefined,
      );
    }
    const mesh = o.getComponent("Component.RenderMeshVisual") as RenderMeshVisual;
    if ((!plate || isNull(plate)) && mesh && !isNull(mesh) && mesh.enabled && mesh.mainMaterial) {
      const pass = mesh.mainMaterial.mainPass;
      const blend = pass.blendMode;
      add(
        () => pass.baseColor.a,
        (a) => {
          const c = pass.baseColor;
          pass.blendMode = BlendMode.Normal;
          pass.baseColor = new vec4(c.r, c.g, c.b, a);
        },
        () => (pass.blendMode = blend),
      );
    }
    for (let i = 0; i < o.getChildrenCount(); i++) {
      this.collect(o.getChild(i), out);
    }
  }
}
