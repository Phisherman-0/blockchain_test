export const formatSui = (mist) => Number(mist) / 1_000_000_000;
export const toMist = (sui) => BigInt(Math.floor(Number(sui) * 1_000_000_000));

export default {
  formatSui,
  toMist,
};
