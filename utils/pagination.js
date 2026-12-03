const MAX_PAGE_SIZE = 100;
const MAX_OFFSET = 1_000_000;

function parsePagination(limitValue, offsetValue, defaultLimit = 50) {
  const parsedLimit = Number(limitValue);
  const parsedOffset = Number(offsetValue);

  return {
    limit: Number.isSafeInteger(parsedLimit) && parsedLimit > 0
      ? Math.min(parsedLimit, MAX_PAGE_SIZE)
      : defaultLimit,
    offset: Number.isSafeInteger(parsedOffset) && parsedOffset >= 0
      ? Math.min(parsedOffset, MAX_OFFSET)
      : 0
  };
}

module.exports = { parsePagination };
