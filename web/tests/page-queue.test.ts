import { describe, expect, it } from "vitest";
import { createPageQueue } from "../src/components/pdf/page-queue";

/** Un dibujante de mentira: anota qué empezó y deja terminar cada página a mano. */
function fakeDrawer() {
  const started: number[] = [];
  const finish = new Map<number, () => void>();
  const draw = (page: number) =>
    new Promise<void>((done) => {
      started.push(page);
      finish.set(page, done);
    });
  const end = async (page: number) => {
    finish.get(page)?.();
    await new Promise((tick) => setTimeout(tick, 0));
  };
  return { started, draw, end };
}

describe("cola de páginas del PDF", () => {
  it("dibuja de a pocas y primero la más cercana al centro", async () => {
    const { started, draw, end } = fakeDrawer();
    const queue = createPageQueue(draw, (page) => Math.abs(page - 10), 1);
    [3, 12, 9, 20].forEach((page) => queue.want(page));
    expect(started).toEqual([3]); // la primera pedida arranca enseguida: no había otra
    await end(3);
    expect(started).toEqual([3, 9]);
    await end(9);
    expect(started).toEqual([3, 9, 12]);
  });

  it("no dibuja lo que dejó de hacer falta antes de empezar", async () => {
    const { started, draw, end } = fakeDrawer();
    const queue = createPageQueue(draw, (page) => page, 1);
    queue.want(1);
    queue.want(2);
    queue.want(3);
    queue.drop(2);
    await end(1);
    await end(3);
    expect(started).toEqual([1, 3]);
  });

  it("frenada no empieza nada; al soltarla sigue por lo más cercano", () => {
    const { started, draw } = fakeDrawer();
    const queue = createPageQueue(draw, (page) => Math.abs(page - 30), 2);
    queue.hold(true);
    [5, 28, 31, 40].forEach((page) => queue.want(page));
    expect(started).toEqual([]);
    queue.hold(false);
    expect(started).toEqual([31, 28]);
  });

  it("una página que se está dibujando y se vuelve a pedir se redibuja después, no a la vez", async () => {
    const { started, draw, end } = fakeDrawer();
    const queue = createPageQueue(draw, () => 0, 2);
    queue.want(7);
    queue.want(7);
    expect(started).toEqual([7]);
    await end(7);
    expect(started).toEqual([7, 7]);
  });

  it("si una página falla, las demás siguen", async () => {
    const started: number[] = [];
    const queue = createPageQueue(
      (page) => {
        started.push(page);
        return page === 1 ? Promise.reject(new Error("no se pudo")) : Promise.resolve();
      },
      (page) => page,
      1,
    );
    queue.want(1);
    queue.want(2);
    await new Promise((tick) => setTimeout(tick, 0));
    expect(started).toEqual([1, 2]);
  });
});
