/** Seconds a core takes to put itself back together, just before it can be taken again. */
const BACK = .6;
/** 0..1: how far a core has been rebuilt. It is whole exactly when it can be taken again. */
export const built = off => off > 0 ? Math.max(0, 1 - off / BACK) * .82 : 1;
