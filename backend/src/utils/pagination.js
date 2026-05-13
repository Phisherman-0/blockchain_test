export const paginate = (items, page, limit) => items.slice((page - 1) * limit, page * limit);
export default paginate;
